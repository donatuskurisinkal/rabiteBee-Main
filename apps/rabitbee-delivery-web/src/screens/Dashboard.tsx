import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabaseClient.ts';
import { AgentProfile } from '../App.tsx';
import { Bike, Power, MapPin, Bell, Check, X, ShieldAlert, Award, Star, IndianRupee } from 'lucide-react';

interface DashboardProps {
  agent: AgentProfile;
  activeOrderId: string | null;
  onOrderAccepted: (orderId: string) => void;
  onStatusChange: (online: boolean) => void;
}

export default function Dashboard({ agent, activeOrderId, onOrderAccepted, onStatusChange }: DashboardProps) {
  const [online, setOnline] = useState(agent.is_online);
  const [incomingOrder, setIncomingOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize sound alert
  useEffect(() => {
    audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-600.wav');
    audioRef.current.loop = true;
    
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Sync state
  useEffect(() => {
    setOnline(agent.is_online);
  }, [agent.is_online]);

  // Online / Offline toggle
  const toggleOnlineStatus = async () => {
    setLoading(true);
    try {
      const { data: session } = await supabase.auth.getSession();
      const token = session?.session?.access_token;
      
      if (!token) throw new Error('Unauthenticated');

      // Call Edge Function
      const { data, error } = await supabase.functions.invoke('update-delivery-agent-online-status', {
        body: { userId: session.session?.user?.id || '', tenantId: agent.tenant_id },
        headers: { Authorization: `Bearer ${token}` }
      });

      if (error) {
        // Fallback to direct DB update if function fails
        const { error: dbError } = await supabase
          .from('delivery_agents')
          .update({ is_online: !online })
          .eq('id', agent.id);

        if (dbError) throw dbError;
        setOnline(!online);
        onStatusChange(!online);
      } else if (data) {
        setOnline(!!data.is_online);
        onStatusChange(!!data.is_online);
      }
    } catch (e) {
      console.error('Error toggling status:', e);
      alert('Failed to update status. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Poll & subscribe for assigned pending orders
  useEffect(() => {
    if (!online || activeOrderId) {
      setIncomingOrder(null);
      if (audioRef.current) audioRef.current.pause();
      return;
    }

    // Function to check for pending assignments
    const checkForAssignments = async () => {
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*, order_food_items(*, menu_items(*, restaurants(*)))')
          .eq('delivery_agent_id', agent.id)
          .eq('delivery_agent_status', 'pending')
          .limit(1);

        if (!error && data && data.length > 0) {
          const order = data[0];
          
          // Grab restaurant details
          const firstItem = order.order_food_items?.[0];
          const rest = firstItem?.menu_items?.restaurants;
          
          setIncomingOrder({
            id: order.id,
            orderno: order.orderno || order.id.substring(0, 8).toUpperCase(),
            restaurantName: rest?.name || 'RabitBee Mandi / Resto',
            restaurantAddress: rest?.address || 'City Centre Hub',
            customerAddress: order.user_address || 'Delivery Address',
            totalAmount: order.final_amount || order.total_amount || 0,
            payout: 60.00 // standard payout
          });

          // Play sound
          if (audioRef.current && audioRef.current.paused) {
            audioRef.current.play().catch(e => console.log('Audio play failed:', e));
          }
        } else {
          setIncomingOrder(null);
          if (audioRef.current) audioRef.current.pause();
        }
      } catch (e) {
        console.error(e);
      }
    };

    checkForAssignments();

    // Subscribe to orders changes
    const channel = supabase
      .channel('agent-assignments')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'orders',
        filter: `delivery_agent_id=eq.${agent.id}`
      }, () => {
        checkForAssignments();
      })
      .subscribe();

    // Periodical fallback polling (10s)
    const interval = setInterval(checkForAssignments, 10000);

    return () => {
      channel.unsubscribe();
      clearInterval(interval);
      if (audioRef.current) audioRef.current.pause();
    };
  }, [online, activeOrderId, agent.id]);

  const handleAcceptOrder = async () => {
    if (!incomingOrder) return;
    setActionLoading(true);
    
    try {
      const { data: session } = await supabase.auth.getSession();
      const token = session?.session?.access_token;
      
      if (!token) throw new Error('Unauthenticated');

      // Call accept-order edge function
      const { data, error } = await supabase.functions.invoke('accept-order', {
        body: { 
          orderId: incomingOrder.id, 
          tenantId: agent.tenant_id, 
          deliveryAgentId: agent.id 
        },
        headers: { Authorization: `Bearer ${token}` }
      });

      if (error) {
        // Fallback to direct DB updates if edge function fails
        const { error: dbError1 } = await supabase
          .from('orders')
          .update({
            delivery_agent_status: 'accepted',
            assigned_at: new Date().toISOString(),
            status: 'confirmed'
          })
          .eq('id', incomingOrder.id);

        const { error: dbError2 } = await supabase
          .from('delivery_agents')
          .update({ status: 'busy' })
          .eq('id', agent.id);

        if (dbError1 || dbError2) throw dbError1 || dbError2;
      }
      
      // Stop audio & transition
      if (audioRef.current) audioRef.current.pause();
      onOrderAccepted(incomingOrder.id);
      setIncomingOrder(null);
    } catch (e) {
      console.error(e);
      alert('Failed to accept order. It might have been assigned to another partner.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectOrder = async () => {
    if (!incomingOrder) return;
    setActionLoading(true);
    
    try {
      const { data: session } = await supabase.auth.getSession();
      const token = session?.session?.access_token;
      
      if (!token) throw new Error('Unauthenticated');

      // Call reject-order edge function
      const { error } = await supabase.functions.invoke('reject-order', {
        body: { 
          tenantId: agent.tenant_id, 
          userId: session.session?.user?.id || '',
          orderId: incomingOrder.id,
          reason: 'Manual rejection',
          rejectionType: 'manual'
        },
        headers: { Authorization: `Bearer ${token}` }
      });

      if (error) {
        // Fallback to direct DB updates if edge function fails
        const { error: dbError1 } = await supabase
          .from('orders')
          .update({
            delivery_agent_id: null,
            delivery_agent_status: 'pending'
          })
          .eq('id', incomingOrder.id);

        const { error: dbError2 } = await supabase
          .from('delivery_agents')
          .update({ status: 'available' })
          .eq('id', agent.id);

        if (dbError1 || dbError2) throw dbError1 || dbError2;
      }
      
      if (audioRef.current) audioRef.current.pause();
      setIncomingOrder(null);
    } catch (e) {
      console.error(e);
      alert('Failed to reject order.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* ONLINE / OFFLINE TOGGLE */}
      <div className="card" style={styles.statusCard}>
        <div style={styles.statusLeft}>
          <div style={styles.statusTitle}>Duty Status</div>
          <p style={styles.statusDesc}>
            {online ? 'You are active and receiving orders' : 'You are currently offline'}
          </p>
        </div>
        <button 
          onClick={toggleOnlineStatus} 
          disabled={loading || activeOrderId != null}
          className={`status-pill ${online ? 'online' : 'offline'}`}
          style={{ opacity: activeOrderId ? 0.5 : 1 }}
          title={activeOrderId ? 'Cannot toggle duty during active delivery' : ''}
        >
          <Power size={14} />
          <span>{online ? 'ONLINE' : 'OFFLINE'}</span>
          <div className="pulse-dot" />
        </button>
      </div>

      {/* METRICS ROW */}
      <div style={styles.metricsRow}>
        <div className="card" style={styles.metricCard}>
          <Star size={18} color="#F4C542" fill="#F4C542" />
          <div style={styles.metricVal}>{agent.rating}</div>
          <div style={styles.metricLabel}>Your Rating</div>
        </div>
        <div className="card" style={styles.metricCard}>
          <IndianRupee size={18} color="#10B981" />
          <div style={styles.metricVal}>₹{agent.today_earnings.toFixed(2)}</div>
          <div style={styles.metricLabel}>Today's Pay</div>
        </div>
      </div>

      {/* ACTIVE STATUS BANNER */}
      {!online && (
        <div style={styles.offlineBanner}>
          <ShieldAlert size={28} color="#64748B" />
          <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 12, color: '#0E1A33' }}>Offline Mode</h3>
          <p style={{ fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 4, paddingLeft: 12, paddingRight: 12 }}>
            Switch your status to ONLINE above to start receiving delivery requests from nearby restaurants.
          </p>
        </div>
      )}

      {online && !incomingOrder && (
        <div style={styles.waitingBanner}>
          <div style={styles.pulseRadar}>
            <div className="pulse-dot" style={{ width: 16, height: 16 }} />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0E1A33' }}>Waiting for Orders</h3>
          <p style={{ fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 4 }}>
            Keep the portal open. We'll alert you with sound as soon as a delivery is assigned to you.
          </p>
        </div>
      )}

      {/* INCOMING ASSIGNMENT MODAL (SLIDE UP) */}
      {incomingOrder && (
        <div style={styles.incomingOverlay}>
          <div className="card" style={styles.incomingCard}>
            <div style={styles.incomingHeader}>
              <div style={styles.incomingAlertBadge}>
                <Bell size={16} style={{ animation: 'swing 1s infinite' }} />
                <span>NEW ASSIGNMENT</span>
              </div>
              <div style={styles.incomingPayout}>₹{incomingOrder.payout.toFixed(2)}</div>
            </div>

            <h2 style={{ fontSize: 20, fontWeight: 800, marginTop: 12, color: '#0E1A33' }}>Delivery Request</h2>
            <p style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>Order #{incomingOrder.orderno}</p>

            <div style={styles.routeBox}>
              <div style={styles.routeLine}>
                <div style={styles.routeDotGreen} />
                <div style={styles.routeDash} />
                <div style={styles.routeDotRed} />
              </div>
              <div style={styles.routeDetails}>
                <div>
                  <div style={styles.routeLabel}>Pick Up From</div>
                  <div style={styles.routeVal}>{incomingOrder.restaurantName}</div>
                  <div style={styles.routeSub}>{incomingOrder.restaurantAddress}</div>
                </div>
                <div style={{ marginTop: 16 }}>
                  <div style={styles.routeLabel}>Deliver To</div>
                  <div style={styles.routeVal}>{incomingOrder.customerAddress}</div>
                </div>
              </div>
            </div>

            <div style={styles.actionRow}>
              <button 
                onClick={handleRejectOrder} 
                disabled={actionLoading}
                style={{ ...styles.actionBtn, backgroundColor: '#FEF2F2', color: '#EF4444' }}
              >
                <X size={18} />
                Reject
              </button>
              <button 
                onClick={handleAcceptOrder} 
                disabled={actionLoading}
                style={{ ...styles.actionBtn, backgroundColor: '#10B981', color: 'white' }}
              >
                <Check size={18} />
                Accept Job
              </button>
            </div>
          </div>
        </div>
      )}
      <style>{`
        @keyframes swing {
          0%, 100% { transform: rotate(0); }
          20% { transform: rotate(15deg); }
          40% { transform: rotate(-15deg); }
          60% { transform: rotate(10deg); }
          80% { transform: rotate(-10deg); }
        }
      `}</style>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    flex: 1,
  },
  statusCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
  },
  statusLeft: {
    flex: 1,
    paddingRight: '12px',
  },
  statusTitle: {
    fontSize: '16px',
    fontWeight: 800,
    color: '#0E1A33',
  },
  statusDesc: {
    fontSize: '12px',
    color: '#64748B',
    marginTop: '2px',
  },
  metricsRow: {
    display: 'flex',
    gap: '16px',
  },
  metricCard: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    padding: '20px 12px',
  },
  metricVal: {
    fontSize: '20px',
    fontWeight: 800,
    color: '#0E1A33',
    marginTop: '6px',
  },
  metricLabel: {
    fontSize: '11px',
    color: '#64748B',
    fontWeight: 600,
    marginTop: '2px',
  },
  offlineBanner: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
  },
  waitingBanner: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
  },
  pulseRadar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    color: '#10B981',
    marginBottom: '16px',
  },
  incomingOverlay: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8, 16, 34, 0.6)',
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: 'flex-end',
    zIndex: 9999,
    padding: '16px',
    backdropFilter: 'blur(4px)',
  },
  incomingCard: {
    margin: 0,
    backgroundColor: 'white',
    borderRadius: '24px',
    padding: '24px',
    boxShadow: '0 -8px 32px rgba(14, 26, 51, 0.15)',
    animation: 'slideUp 0.3s ease-out',
  },
  incomingHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  incomingAlertBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#FEF3C7',
    color: '#D97706',
    padding: '6px 12px',
    borderRadius: '99px',
    fontSize: '11px',
    fontWeight: 800,
    letterSpacing: '0.5px',
  },
  incomingPayout: {
    fontSize: '24px',
    fontWeight: 900,
    color: '#10B981',
  },
  routeBox: {
    display: 'flex',
    backgroundColor: '#F8FAFC',
    borderRadius: '16px',
    padding: '16px',
    marginTop: '20px',
    border: '1px solid #E2E8F0',
  },
  routeLine: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    marginRight: '12px',
    paddingTop: '6px',
  },
  routeDotGreen: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    backgroundColor: '#10B981',
  },
  routeDotRed: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    backgroundColor: '#EF4444',
  },
  routeDash: {
    flex: 1,
    width: '2px',
    borderLeft: '2px dashed #CBD5E1',
    margin: '4px 0',
  },
  routeDetails: {
    flex: 1,
  },
  routeLabel: {
    fontSize: '11px',
    color: '#64748B',
    fontWeight: 600,
    textTransform: 'uppercase' as const,
  },
  routeVal: {
    fontSize: '14px',
    fontWeight: 700,
    color: '#0E1A33',
    marginTop: '2px',
  },
  routeSub: {
    fontSize: '12px',
    color: '#64748B',
    marginTop: '1px',
  },
  actionRow: {
    display: 'flex',
    gap: '16px',
    marginTop: '24px',
  },
  actionBtn: {
    flex: 1,
    padding: '14px',
    borderRadius: '12px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: 700,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '8px',
    transition: 'transform 0.2s',
  },
};
