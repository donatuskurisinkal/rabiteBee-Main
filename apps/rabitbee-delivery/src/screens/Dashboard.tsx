import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  ActivityIndicator, 
  Alert, 
  Modal 
} from 'react-native';
import { supabase } from '../lib/supabaseClient';
import { Power, Bell, Check, X, ShieldAlert, Star, IndianRupee } from 'lucide-react-native';


export type AgentProfile = {
  id: string;
  name: string;
  phone_number: string;
  is_online: boolean;
  vehicle_type: string;
  vehicle_number: string;
  today_earnings: number;
  rating: number;
  tenant_id: string;
};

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
      Alert.alert('Error', 'Failed to update status. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Poll & subscribe for assigned pending orders
  useEffect(() => {
    if (!online || activeOrderId) {
      setIncomingOrder(null);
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
        } else {
          setIncomingOrder(null);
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
      const { error } = await supabase.functions.invoke('accept-order', {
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
      
      onOrderAccepted(incomingOrder.id);
      setIncomingOrder(null);
    } catch (e) {
      console.error(e);
      Alert.alert('Failed to accept order', 'It might have been assigned to another partner.');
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
      
      setIncomingOrder(null);
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to reject order.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* ONLINE / OFFLINE TOGGLE */}
        <View style={styles.statusCard}>
          <View style={styles.statusLeft}>
            <Text style={styles.statusTitle}>Duty Status</Text>
            <Text style={styles.statusDesc}>
              {online ? 'You are active and receiving orders' : 'You are currently offline'}
            </Text>
          </View>
          <TouchableOpacity 
            onPress={toggleOnlineStatus} 
            disabled={loading || activeOrderId != null}
            style={[
              styles.statusPill, 
              online ? styles.onlinePill : styles.offlinePill,
              activeOrderId != null && { opacity: 0.5 }
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={online ? 'white' : '#64748B'} />
            ) : (
              <>
                <Power size={14} color="white" />
                <Text style={styles.statusPillText}>{online ? 'ONLINE' : 'OFFLINE'}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* METRICS ROW */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Star size={18} color="#F4C542" fill="#F4C542" />
            <Text style={styles.metricVal}>{agent.rating.toFixed(1)}</Text>
            <Text style={styles.metricLabel}>Your Rating</Text>
          </View>
          <View style={styles.metricCard}>
            <View style={styles.rupeeContainer}>
              <IndianRupee size={18} color="#10B981" />
            </View>
            <Text style={styles.metricVal}>₹{agent.today_earnings.toFixed(2)}</Text>
            <Text style={styles.metricLabel}>Today's Pay</Text>
          </View>
        </View>

        {/* DUTY STATE BANNER */}
        {!online ? (
          <View style={styles.offlineBanner}>
            <ShieldAlert size={48} color="#64748B" />
            <Text style={styles.bannerTitle}>Offline Mode</Text>
            <Text style={styles.bannerDesc}>
              Switch your status to ONLINE above to start receiving delivery requests from nearby restaurants.
            </Text>
          </View>
        ) : !incomingOrder ? (
          <View style={styles.waitingBanner}>
            <View style={styles.pulseRadar}>
              <View style={styles.pulseDot} />
            </View>
            <Text style={styles.bannerTitle}>Waiting for Orders</Text>
            <Text style={styles.bannerDesc}>
              Keep the portal open. We'll alert you with sound as soon as a delivery is assigned to you.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      {/* INCOMING ASSIGNMENT MODAL */}
      {incomingOrder ? (
        <Modal
          visible={true}
          transparent={true}
          animationType="slide"
        >
          <View style={styles.modalOverlay}>
            <View style={styles.incomingCard}>
              <View style={styles.incomingHeader}>
                <View style={styles.incomingAlertBadge}>
                  <Bell size={14} color="#D97706" />
                  <Text style={styles.incomingAlertBadgeText}>NEW ASSIGNMENT</Text>
                </View>
                <Text style={styles.incomingPayout}>₹{incomingOrder.payout.toFixed(2)}</Text>
              </View>

              <Text style={styles.incomingTitle}>Delivery Request</Text>
              <Text style={styles.orderNum}>Order #{incomingOrder.orderno}</Text>

              <View style={styles.routeBox}>
                <View style={styles.routeLine}>
                  <View style={styles.routeDotGreen} />
                  <View style={styles.routeDash} />
                  <View style={styles.routeDotRed} />
                </View>
                <View style={styles.routeDetails}>
                  <View>
                    <Text style={styles.routeLabel}>Pick Up From</Text>
                    <Text style={styles.routeVal}>{incomingOrder.restaurantName}</Text>
                    <Text style={styles.routeSub}>{incomingOrder.restaurantAddress}</Text>
                  </View>
                  <View style={{ marginTop: 16 }}>
                    <Text style={styles.routeLabel}>Deliver To</Text>
                    <Text style={styles.routeVal}>{incomingOrder.customerAddress}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity 
                  onPress={handleRejectOrder} 
                  disabled={actionLoading}
                  style={[styles.actionBtn, styles.rejectBtn]}
                >
                  <X size={18} color="#EF4444" />
                  <Text style={styles.rejectBtnText}>Reject</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  onPress={handleAcceptOrder} 
                  disabled={actionLoading}
                  style={[styles.actionBtn, styles.acceptBtn]}
                >
                  {actionLoading ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <>
                      <Check size={18} color="white" />
                      <Text style={styles.acceptBtnText}>Accept Job</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  statusCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusLeft: {
    flex: 1,
    paddingRight: 12,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0E1A33',
  },
  statusDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 99,
  },
  onlinePill: {
    backgroundColor: '#10B981',
  },
  offlinePill: {
    backgroundColor: '#64748B',
  },
  statusPillText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 24,
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  rupeeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricVal: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0E1A33',
    marginTop: 6,
  },
  metricLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
  },
  offlineBanner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  waitingBanner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  pulseRadar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  pulseDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10B981',
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0E1A33',
    marginTop: 12,
  },
  bannerDesc: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(8, 16, 34, 0.6)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  incomingCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#0E1A33',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 10,
  },
  incomingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  incomingAlertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 99,
  },
  incomingAlertBadgeText: {
    color: '#D97706',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  incomingPayout: {
    fontSize: 24,
    fontWeight: '900',
    color: '#10B981',
  },
  incomingTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 12,
    color: '#0E1A33',
  },
  orderNum: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  routeBox: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  routeLine: {
    alignItems: 'center',
    marginRight: 12,
    paddingVertical: 6,
  },
  routeDotGreen: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
  },
  routeDotRed: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
  },
  routeDash: {
    flex: 1,
    width: 2,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    marginVertical: 4,
  },
  routeDetails: {
    flex: 1,
  },
  routeLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  routeVal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0E1A33',
    marginTop: 2,
  },
  routeSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 24,
  },
  actionBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  rejectBtn: {
    backgroundColor: '#FEF2F2',
  },
  rejectBtnText: {
    color: '#EF4444',
    fontSize: 15,
    fontWeight: '700',
  },
  acceptBtn: {
    backgroundColor: '#10B981',
  },
  acceptBtnText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
  },
});
