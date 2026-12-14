import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  ActivityIndicator, 
  Alert, 
  Linking 
} from 'react-native';
import { supabase } from '../lib/supabaseClient';
import { AgentProfile } from './Dashboard';
import { Phone, MessageSquare, AlertCircle, CheckCircle, Navigation } from 'lucide-react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';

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

  const fetchOrderDetails = useCallback(async () => {
    if (!orderId) return;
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
  }, [orderId]);

  useEffect(() => {
    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId, fetchOrderDetails]);


  const updateStatus = async (nextStatus: 'picked_up' | 'out_for_delivery' | 'delivered') => {
    if (!orderId) return;
    setBtnLoading(true);
    
    try {
      const { data: session } = await supabase.auth.getSession();
      const token = session?.session?.access_token;
      
      if (!token) throw new Error('Unauthenticated');

      // Call update-order-delivery-status Edge Function
      const { error } = await supabase.functions.invoke('update-order-delivery-status', {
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
        fetchOrderDetails();
      } else if (nextStatus === 'out_for_delivery') {
        setProgressStep(3);
        fetchOrderDetails();
      } else if (nextStatus === 'delivered') {
        Alert.alert('Delivery Complete!', 'Great job! Your earnings have been updated.');
        onDeliveryComplete();
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to update status. Please try again.');
    } finally {
      setBtnLoading(false);
    }
  };

  const handleCallCustomer = () => {
    if (order?.phone_number) {
      Linking.openURL(`tel:${order.phone_number}`).catch(() => {
        Alert.alert('Call Failed', 'Unable to initiate call on this device.');
      });
    } else {
      Alert.alert('No Number', 'No phone number available for this customer.');
    }
  };

  if (loading || !order) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0E1A33" />
        <Text style={styles.loadingText}>Fetching job details...</Text>
      </View>
    );
  }

  const firstItem = order.order_food_items?.[0];
  const rest = firstItem?.menu_items?.restaurants || {};
  const isCOD = order.payment_mode === 'cash';

  const orderTimeStr = new Date(order.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* HEADER CARD */}
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.orderNum}>Order #{order.orderno || order.id.substring(0, 8).toUpperCase()}</Text>
              <Text style={styles.orderTime}>Placed on {orderTimeStr}</Text>
            </View>
            <View style={[styles.paymentBadge, isCOD ? styles.codBadge : styles.onlineBadge]}>
              <Text style={isCOD ? styles.codBadgeText : styles.onlineBadgeText}>
                {isCOD ? 'COLLECT CASH' : 'PAID ONLINE'}
              </Text>
            </View>
          </View>
        </View>

        {/* GPS ROUTE MAP */}
        <View style={styles.card}>
          <View style={styles.mapHeader}>
            <Navigation size={14} color="#0E1A33" />
            <Text style={styles.mapTitle}>GPS Route Mapping (Mock)</Text>
          </View>
          <View style={styles.mapVisual}>
            <Svg viewBox="0 0 400 160" width="100%" height="100%">
              <Defs>
                <LinearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <Stop offset="0%" stopColor="#10B981" />
                  <Stop offset="100%" stopColor="#EF4444" />
                </LinearGradient>
              </Defs>
              {/* Grid Lines */}
              <Path d="M 0,40 L 400,40 M 0,80 L 400,80 M 0,120 L 400,120 M 100,0 L 100,160 M 200,0 L 200,160 M 300,0 L 300,160" stroke="#F1F5F9" strokeWidth="2" />
              {/* Route Path */}
              <Path d="M 60,60 L 160,60 L 160,110 L 340,110" fill="none" stroke="url(#routeGrad)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
              {/* Restaurant Dot */}
              <Circle cx="60" cy="60" r="10" fill="#10B981" />
              <SvgText x="60" y="45" textAnchor="middle" fontSize="10" fontWeight="800" fill="#10B981">STORE</SvgText>
              {/* Customer Dot */}
              <Circle cx="340" cy="110" r="10" fill="#EF4444" />
              <SvgText x="340" y="95" textAnchor="middle" fontSize="10" fontWeight="800" fill="#EF4444">CUSTOMER</SvgText>
              {/* Moving Agent Dot */}
              <Circle 
                cx={progressStep === 1 ? 100 : progressStep === 2 ? 160 : 260} 
                cy={progressStep === 1 ? 60 : progressStep === 2 ? 85 : 110} 
                r="8" 
                fill="#F4C542" 
                stroke="#0E1A33" 
                strokeWidth="2" 
              />
            </Svg>
          </View>
        </View>

        {/* STEP PROGRESS TRACKER */}
        <View style={styles.card}>
          <View style={styles.stepContainer}>
            {/* Step 1 */}
            <View style={[styles.stepRow, progressStep === 1 ? styles.stepRowActive : styles.stepRowCompleted]}>
              <View style={styles.stepIndicatorContainer}>
                <View style={[styles.stepIndicator, progressStep > 1 && styles.stepIndicatorCompleted]}>
                  {progressStep > 1 ? (
                    <CheckCircle size={14} color="white" />
                  ) : (
                    <Text style={styles.stepNumber}>1</Text>
                  )}
                </View>
                <View style={[styles.stepLine, progressStep > 1 && styles.stepLineCompleted]} />
              </View>
              <View style={styles.stepDetails}>
                <Text style={styles.stepTitle}>Pick Up Order</Text>
                <Text style={styles.stepDesc}>{rest.name || 'Restaurant'} • {rest.address || 'Address'}</Text>
              </View>
            </View>

            {/* Step 2 */}
            <View style={[styles.stepRow, progressStep === 2 ? styles.stepRowActive : progressStep > 2 ? styles.stepRowCompleted : {}]}>
              <View style={styles.stepIndicatorContainer}>
                <View style={[styles.stepIndicator, progressStep > 2 && styles.stepIndicatorCompleted]}>
                  {progressStep > 2 ? (
                    <CheckCircle size={14} color="white" />
                  ) : (
                    <Text style={styles.stepNumber}>2</Text>
                  )}
                </View>
                <View style={[styles.stepLine, progressStep > 2 && styles.stepLineCompleted]} />
              </View>
              <View style={styles.stepDetails}>
                <Text style={styles.stepTitle}>Transit to Destination</Text>
                <Text style={styles.stepDesc}>En route to customer drop-off</Text>
              </View>
            </View>

            {/* Step 3 */}
            <View style={[styles.stepRow, progressStep === 3 ? styles.stepRowActive : {}]}>
              <View style={styles.stepIndicatorContainer}>
                <View style={styles.stepIndicator}>
                  <Text style={styles.stepNumber}>3</Text>
                </View>
              </View>
              <View style={styles.stepDetails}>
                <Text style={styles.stepTitle}>Deliver & Collect</Text>
                <Text style={styles.stepDesc}>{order.user_address || 'Customer drop address'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* CUSTOMER CONTACT CARD */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Delivery Directions</Text>
          <View style={styles.contactRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>C</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.customerName}>Customer Drop Location</Text>
              <Text style={styles.customerPhone}>+91 {order.phone_number || 'OTP Verified'}</Text>
            </View>
            <TouchableOpacity onPress={handleCallCustomer} style={styles.actionIconBtn}>
              <Phone size={16} color="#0E1A33" />
            </TouchableOpacity>
          </View>
          {order.note_for_delivery ? (
            <View style={styles.noteBox}>
              <MessageSquare size={14} color="#B45309" style={{ marginTop: 2 }} />
              <Text style={styles.noteText}>Customer note: "{order.note_for_delivery}"</Text>
            </View>
          ) : null}
        </View>

        {/* ITEMS LIST */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order Items ({order.order_food_items?.length || 0})</Text>
          <View style={styles.itemsList}>
            {order.order_food_items?.map((item: any, idx: number) => (
              <View key={idx} style={styles.itemRow}>
                <Text style={styles.itemQty}>{item.quantity}x</Text>
                <Text style={styles.itemName}>{item.menu_items?.name || 'Food Item'}</Text>
                <Text style={styles.itemPrice}>₹{Number(item.price || 0).toFixed(2)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* COD INSTRUCTION WARNING */}
        {isCOD && progressStep === 3 ? (
          <View style={styles.codWarning}>
            <AlertCircle size={20} color="#B45309" />
            <View style={{ flex: 1 }}>
              <Text style={styles.warningTitle}>Cash Collection Required</Text>
              <Text style={styles.warningDesc}>
                Please collect exactly <Text style={{ fontWeight: '800' }}>₹{Number(order.final_amount || 0).toFixed(2)}</Text> from the customer before completing delivery.
              </Text>
            </View>
          </View>
        ) : null}

        {/* ACTION BUTTON */}
        <View style={styles.btnWrapper}>
          {progressStep === 1 ? (
            <TouchableOpacity 
              onPress={() => updateStatus('picked_up')}
              disabled={btnLoading}
              style={[styles.btn, styles.primaryBtn]}
            >
              {btnLoading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text style={styles.btnText}>Arrived at Store & Picked Up</Text>
              )}
            </TouchableOpacity>
          ) : progressStep === 2 ? (
            <TouchableOpacity 
              onPress={() => updateStatus('out_for_delivery')}
              disabled={btnLoading}
              style={[styles.btn, styles.primaryBtn]}
            >
              {btnLoading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text style={styles.btnText}>Start Transit to Customer</Text>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              onPress={() => updateStatus('delivered')}
              disabled={btnLoading}
              style={[styles.btn, styles.accentBtn]}
            >
              {btnLoading ? (
                <ActivityIndicator size="small" color="#0E1A33" />
              ) : (
                <Text style={[styles.btnText, styles.accentBtnText]}>
                  {isCOD ? 'Cash Collected & Delivered' : 'Confirm Delivered'}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F7FB',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNum: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0E1A33',
  },
  orderTime: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  paymentBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 99,
  },
  codBadge: {
    backgroundColor: '#FEF3C7',
  },
  codBadgeText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  onlineBadge: {
    backgroundColor: '#D1FAE5',
  },
  onlineBadgeText: {
    color: '#065F46',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  mapTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0E1A33',
  },
  mapVisual: {
    width: '100%',
    height: 140,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  stepContainer: {
    gap: 16,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 12,
  },
  stepRowActive: {
    opacity: 1,
  },
  stepRowCompleted: {
    opacity: 0.7,
  },
  stepIndicatorContainer: {
    alignItems: 'center',
  },
  stepIndicator: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#0E1A33',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#CBD5E1',
  },
  stepIndicatorCompleted: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  stepNumber: {
    color: 'white',
    fontWeight: '700',
    fontSize: 12,
  },
  stepLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  stepLineCompleted: {
    backgroundColor: '#10B981',
  },
  stepDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0E1A33',
  },
  stepDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0E1A33',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 15,
  },
  customerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0E1A33',
  },
  customerPhone: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  actionIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  noteBox: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  noteText: {
    fontSize: 12,
    color: '#B45309',
    fontWeight: '500',
    flex: 1,
  },
  itemsList: {
    gap: 10,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemQty: {
    fontWeight: '700',
    color: '#0E1A33',
    width: 30,
  },
  itemName: {
    flex: 1,
    color: '#475569',
    fontWeight: '500',
  },
  itemPrice: {
    fontWeight: '600',
    color: '#0E1A33',
  },
  codWarning: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#B45309',
  },
  warningDesc: {
    fontSize: 12,
    color: '#B45309',
    marginTop: 2,
  },
  btnWrapper: {
    marginTop: 8,
    marginBottom: 20,
  },
  btn: {
    width: '100%',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    backgroundColor: '#0E1A33',
  },
  accentBtn: {
    backgroundColor: '#F4C542',
  },
  accentBtnText: {
    color: '#0E1A33',
    fontWeight: '800',
  },
  btnText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 15,
  },
});
