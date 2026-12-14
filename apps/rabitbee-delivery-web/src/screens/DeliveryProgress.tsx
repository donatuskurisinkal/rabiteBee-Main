import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient.ts';
import { AgentProfile } from '../App.tsx';
import { MapPin, Phone, MessageSquare, AlertCircle, ShoppingBag, CheckCircle, Navigation, IndianRupee } from 'lucide-react';
// @ts-ignore
import confetti from 'canvas-confetti';

interface DeliveryProgressProps {
  agent: AgentProfile;
  orderId: string | null;
  onDeliveryComplete: () => void;
}

export default function DeliveryProgress({ agent, orderId, onDeliveryComplete }: DeliveryProgressProps) {
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [btnLoading, setBtnLoading] = useState(false);
  const [progressStep, setProgressStep] = useState<1 | 2 | 3>(1); // 1: Go to Store, 2: Out for Delivery, 3: Deliver

  useEffect(() => {
    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_food_items(*, menu_items(*, restaurants(*)))')
        .eq('id', orderId)
        .single();

      if (!error && data) {
        setOrder(data);
        
        // Map order status to local progression steps
        const agentStatus = data.delivery_agent_status;
        if (agentStatus === 'accepted' || agentStatus === 'assigned') {
          setProgressStep(1);
        } else if (agentStatus === 'picked_up') {
          setProgressStep(2);
        } else if (agentStatus === 'out_for_delivery' || agentStatus === 'outfordelivery') {
          setProgressStep(3);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (nextStatus: 'picked_up' | 'out_for_delivery' | 'delivered') => {
    if (!orderId) return;
    setBtnLoading(true);
    
    try {
      const { data: session } = await supabase.auth.getSession();
      const token = session?.session?.access_token;
      
      if (!token) throw new Error('Unauthenticated');

      // Call update-order-delivery-status Edge Function
      const { data, error } = await supabase.functions.invoke('update-order-delivery-status', {
        body: { 
          orderId: order.id, 
          tenantId: agent.tenant_id, 
          deliveryAgentId: agent.id,
          status: nextStatus
        },
        headers: { Authorization: `Bearer ${token}` }
      });

      if (error) {
        // Fallback to direct DB updates if edge function fails
        const updateData: any = {
          delivery_agent_status: nextStatus,
          updated_at: new Date().toISOString(),
        };

        if (nextStatus === 'delivered') {
          updateData.status = 'delivered';
          updateData.delivered_at = new Date().toISOString();
        }

        const { error: dbError } = await supabase
          .from('orders')
          .update(updateData)
          .eq('id', orderId);

        if (dbError) throw dbError;

        if (nextStatus === 'delivered') {
          await supabase
            .from('delivery_agents')
            .update({ status: 'available' })
            .eq('id', agent.id);
        }
      }

      if (nextStatus === 'picked_up') {
        setProgressStep(2);
        // Automatically progress to out_for_delivery for simple flow
        await updateStatus('out_for_delivery');
      } else if (nextStatus === 'out_for_delivery') {
        setProgressStep(3);
        fetchOrderDetails();
      } else if (nextStatus === 'delivered') {
        // Launch confetti celebration!
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 }
        });
        
        setTimeout(() => {
          onDeliveryComplete();
        }, 1500);
      }
    } catch (e) {
      console.error(e);
      alert('Failed to update status. Please try again.');
    } finally {
      setBtnLoading(false);
    }
  };

  if (loading || !order) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ border: '4px solid #E2E8F0', borderTop: '4px solid #0E1A33', borderRadius: '50%', width: 36, height: 36, animation: 'spin 1s linear infinite' }} />
        <p style={{ marginTop: 12, color: '#64748B', fontSize: 14 }}>Fetching job details...</p>
      </div>
    );
  }

  const firstItem = order.order_food_items?.[0];
  const rest = firstItem?.menu_items?.restaurants || {};
  const isCOD = order.payment_mode === 'cash';

  return (
    <div style={styles.container}>
      {/* HEADER CARD */}
      <div className="card" style={styles.orderHeader}>
        <div style={styles.headerRow}>
          <div>
            <div style={styles.orderNum}>Order #{order.orderno || order.id.substring(0, 8).toUpperCase()}</div>
            <div style={styles.orderTime}>Placed on {new Date(order.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
          </div>
          <div style={styles.paymentBadge(isCOD)}>
            {isCOD ? 'COLLECT CASH' : 'PAID ONLINE'}
          </div>
        </div>
      </div>

      {/* MOCK GPS ROUTE MAP */}
      <div className="card" style={styles.mapCard}>
        <div style={styles.mapHeader}>
          <Navigation size={14} color="#0E1A33" />
          <span style={{ fontSize: 12, fontWeight: 700, color: '#0E1A33' }}>GPS Route Mapping (Mock)</span>
        </div>
        <div style={styles.mapVisual}>
          {/* SVG Map simulation with moving marker */}
          <svg viewBox="0 0 400 160" width="100%" height="100%">
            <defs>
              <linearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#EF4444" />
              </linearGradient>
            </defs>
            {/* Grid */}
            <path d="M 0,40 L 400,40 M 0,80 L 400,80 M 0,120 L 400,120 M 100,0 L 100,160 M 200,0 L 200,160 M 300,0 L 300,160" stroke="#F1F5F9" strokeWidth="2" />
            {/* Route Path */}
            <path d="M 60,60 L 160,60 L 160,110 L 340,110" fill="none" stroke="url(#routeGrad)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
            {/* Restaurant Dot */}
            <circle cx="60" cy="60" r="10" fill="#10B981" />
            <text x="60" y="45" textAnchor="middle" fontSize="10" fontWeight="800" fill="#10B981">STORE</text>
            {/* Customer Dot */}
            <circle cx="340" cy="110" r="10" fill="#EF4444" />
            <text x="340" y="95" textAnchor="middle" fontSize="10" fontWeight="800" fill="#EF4444">CUSTOMER</text>
            {/* Moving Agent Dot */}
            <circle cx={progressStep === 1 ? "100" : progressStep === 2 ? "160" : "260"} cy={progressStep === 1 ? "60" : progressStep === 2 ? "85" : "110"} r="8" fill="#F4C542" stroke="#0E1A33" strokeWidth="2">
              <animate attributeName="r" values="7;9;7" dur="1.5s" repeatCount="indefinite" />
            </circle>
          </svg>
        </div>
      </div>

      {/* STEP PROGRESS TRACKER */}
      <div className="card" style={{ padding: '20px 16px' }}>
        <div className="step-container">
          <div className={`step-row ${progressStep === 1 ? 'active' : 'completed'}`}>
            <div className="step-indicator">
              {progressStep > 1 ? <CheckCircle size={14} /> : '1'}
            </div>
            {progressStep > 1 && <div className="step-line" />}
            <div>
              <h4 style={styles.stepTitle}>Pick Up Order</h4>
              <p style={styles.stepDesc}>{rest.name || 'Restaurant'} • {rest.address || 'Address'}</p>
            </div>
          </div>

          <div className={`step-row ${progressStep === 2 ? 'active' : progressStep > 2 ? 'completed' : ''}`}>
            <div className="step-indicator">
              {progressStep > 2 ? <CheckCircle size={14} /> : '2'}
            </div>
            {progressStep > 2 && <div className="step-line" />}
            <div>
              <h4 style={styles.stepTitle}>Transit to Destination</h4>
              <p style={styles.stepDesc}>En route to customer drop-off</p>
            </div>
          </div>

          <div className={`step-row ${progressStep === 3 ? 'active' : ''}`}>
            <div className="step-indicator">3</div>
            <div>
              <h4 style={styles.stepTitle}>Deliver & Collect</h4>
              <p style={styles.stepDesc}>{order.user_address || 'Customer drop address'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* CUSTOMER CONTACT CARD */}
      <div className="card" style={styles.contactCard}>
        <h4 style={styles.sectionTitle}>Delivery Directions</h4>
        <div style={styles.contactRow}>
          <div style={styles.avatar}>C</div>
          <div style={{ flex: 1 }}>
            <div style={styles.customerName}>Customer Drop location</div>
            <div style={styles.customerPhone}>+91 {order.phone_number || 'OTP Verified'}</div>
          </div>
          <a href={`tel:${order.phone_number || ''}`} style={styles.actionIconBtn} title="Call Customer">
            <Phone size={16} />
          </a>
        </div>
        {order.note_for_delivery && (
          <div style={styles.noteBox}>
            <MessageSquare size={14} color="#B45309" />
            <span style={styles.noteText}>Customer note: "{order.note_for_delivery}"</span>
          </div>
        )}
      </div>

      {/* ITEMS LIST */}
      <div className="card">
        <h4 style={styles.sectionTitle}>Order Items ({order.order_food_items?.length || 0})</h4>
        <div style={styles.itemsList}>
          {order.order_food_items?.map((item: any, idx: number) => (
            <div key={idx} style={styles.itemRow}>
              <div style={styles.itemQty}>{item.quantity}x</div>
              <div style={styles.itemName}>{item.menu_items?.name || 'Food Item'}</div>
              <div style={styles.itemPrice}>₹{Number(item.price || 0).toFixed(2)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* COD CASH INSTRUCTION WARNING */}
      {isCOD && progressStep === 3 && (
        <div style={styles.codWarning}>
          <AlertCircle size={20} color="#B45309" />
          <div>
            <div style={styles.warningTitle}>Cash Collection Required</div>
            <p style={styles.warningDesc}>
              Please collect exactly <strong style={{ color: '#B45309', fontSize: 15 }}>₹{Number(order.final_amount || 0).toFixed(2)}</strong> from the customer before completing delivery.
            </p>
          </div>
        </div>
      )}

      {/* WORKFLOW PROGRESSION BUTTONS */}
      <div style={styles.btnWrapper}>
        {progressStep === 1 ? (
          <button 
            onClick={() => updateStatus('picked_up')} 
            disabled={btnLoading}
            className="btn btn-primary"
          >
            {btnLoading ? 'Updating...' : 'Arrived at Store & Picked Up'}
          </button>
        ) : (
          <button 
            onClick={() => updateStatus('delivered')} 
            disabled={btnLoading}
            className="btn btn-accent"
            style={{ fontWeight: 800 }}
          >
            {btnLoading ? 'Finalizing...' : isCOD ? 'Cash Collected & Delivered' : 'Confirm Delivered'}
          </button>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    flex: 1,
  },
  orderHeader: {
    padding: '16px',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNum: {
    fontSize: '18px',
    fontWeight: 800,
    color: '#0E1A33',
  },
  orderTime: {
    fontSize: '12px',
    color: '#64748B',
    marginTop: '2px',
  },
  paymentBadge: (isCOD: boolean) => ({
    backgroundColor: isCOD ? '#FEF3C7' : '#D1FAE5',
    color: isCOD ? '#B45309' : '#065F46',
    padding: '6px 12px',
    borderRadius: '99px',
    fontSize: '11px',
    fontWeight: 800,
    letterSpacing: '0.5px',
  }),
  mapCard: {
    padding: '16px',
  },
  mapHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '12px',
  },
  mapVisual: {
    width: '100%',
    height: '140px',
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    overflow: 'hidden',
  },
  stepTitle: {
    fontSize: '14px',
    fontWeight: 800,
    color: '#0E1A33',
  },
  stepDesc: {
    fontSize: '12px',
    color: '#64748B',
    marginTop: '1px',
  },
  sectionTitle: {
    fontSize: '14px',
    fontWeight: 800,
    color: '#0E1A33',
    marginBottom: '12px',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
  },
  contactCard: {
    padding: '16px',
  },
  contactRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  avatar: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: '#E2E8F0',
    color: '#475569',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontWeight: 700,
    fontSize: '15px',
  },
  customerName: {
    fontSize: '14px',
    fontWeight: 700,
    color: '#0E1A33',
  },
  customerPhone: {
    fontSize: '12px',
    color: '#64748B',
    marginTop: '1px',
  },
  actionIconBtn: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: '#F1F5F9',
    color: '#0E1A33',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    textDecoration: 'none',
    border: 'none',
    cursor: 'pointer',
  },
  noteBox: {
    backgroundColor: '#FEF3C7',
    border: '1px solid #FDE68A',
    borderRadius: '12px',
    padding: '12px',
    display: 'flex',
    gap: '8px',
    marginTop: '12px',
  },
  noteText: {
    fontSize: '12px',
    color: '#B45309',
    fontWeight: 500,
    flex: 1,
  },
  itemsList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '10px',
  },
  itemRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '13px',
  },
  itemQty: {
    fontWeight: 700,
    color: '#0E1A33',
    width: '30px',
  },
  itemName: {
    flex: 1,
    color: '#475569',
    fontWeight: 500,
  },
  itemPrice: {
    fontWeight: 600,
    color: '#0E1A33',
  },
  codWarning: {
    backgroundColor: '#FEF3C7',
    border: '1px solid #FDE68A',
    borderRadius: '16px',
    padding: '16px',
    display: 'flex',
    gap: '12px',
    marginBottom: '16px',
  },
  warningTitle: {
    fontSize: '13px',
    fontWeight: 800,
    color: '#B45309',
  },
  warningDesc: {
    fontSize: '12px',
    color: '#B45309',
    marginTop: '2px',
  },
  btnWrapper: {
    marginTop: '8px',
    marginBottom: '20px',
  },
};
