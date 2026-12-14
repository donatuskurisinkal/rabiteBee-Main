import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TouchableOpacity, 
  ActivityIndicator, 
  SafeAreaView, 
  StatusBar 
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { supabase } from './src/lib/supabaseClient';
import Login from './src/screens/Login';
import Dashboard, { AgentProfile } from './src/screens/Dashboard';
import DeliveryProgress from './src/screens/DeliveryProgress';
import Earnings from './src/screens/Earnings';
import { LogOut, ShieldCheck, Bike, TrendingUp, Compass } from 'lucide-react-native';

function AppContent() {
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [agent, setAgent] = useState<AgentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'delivery' | 'earnings'>('dashboard');
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);

  const fetchActiveOrder = useCallback(async (agentId: string) => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('id, status')
        .eq('delivery_agent_id', agentId)
        .in('status', ['accepted', 'preparing', 'cooking', 'outfordelivery', 'out_for_delivery'])
        .limit(1);

      if (!error && data && data.length > 0) {
        setActiveOrderId(data[0].id);
        setActiveTab('delivery');
      } else {
        setActiveOrderId(null);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchAgentProfile = useCallback(async (userId: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('delivery_agents')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        console.error('Error fetching agent profile:', error);
      } else if (data) {
        setAgent({
          id: data.id,
          name: data.name || 'Delivery Partner',
          phone_number: data.phone_number || '',
          is_online: !!data.is_online,
          vehicle_type: data.vehicle_type || 'Bicycle',
          vehicle_number: data.vehicle_number || '',
          today_earnings: data.today_earnings || 0,
          rating: data.rating || 5.0,
          tenant_id: data.tenant_id || '',
        });
        
        // Look up if agent already has an active accepted/preparing order
        fetchActiveOrder(data.id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [fetchActiveOrder]);

  // Authentication Listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSessionUser(session?.user ?? null);
      if (session?.user) {
        fetchAgentProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionUser(session?.user ?? null);
      if (session?.user) {
        fetchAgentProfile(session.user.id);
      } else {
        setAgent(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchAgentProfile]);


  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0E1A33" />
        <Text style={styles.loadingText}>Loading Portal...</Text>
      </View>
    );
  }

  // If not logged in, render Login screen
  if (!sessionUser || !agent) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Login onAuthSuccess={(user) => fetchAgentProfile(user.id)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0E1A33" />
      
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerSub}>RABITBEE DELIVERY</Text>
            <Text style={styles.headerTitle}>{agent.name}</Text>
            <View style={styles.badgeRow}>
              <ShieldCheck size={14} color="#10B981" />
              <Text style={styles.badgeText}>
                VERIFIED AGENT • {agent.vehicle_type} ({agent.vehicle_number})
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <LogOut size={16} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* CORE SCREENS */}
      <View style={styles.screenContainer}>
        {activeTab === 'dashboard' && (
          <Dashboard 
            agent={agent} 
            activeOrderId={activeOrderId}
            onOrderAccepted={(orderId) => {
              setActiveOrderId(orderId);
              setActiveTab('delivery');
            }} 
            onStatusChange={(online) => setAgent(prev => prev ? { ...prev, is_online: online } : null)}
          />
        )}
        
        {activeTab === 'delivery' && (
          <DeliveryProgress 
            agent={agent}
            orderId={activeOrderId} 
            onDeliveryComplete={() => {
              setActiveOrderId(null);
              setActiveTab('dashboard');
              // Increment local earnings count for instant gratification
              setAgent(prev => prev ? { ...prev, today_earnings: prev.today_earnings + 60 } : null);
            }}
          />
        )}

        {activeTab === 'earnings' && (
          <Earnings agent={agent} />
        )}
      </View>

      {/* BOTTOM TAB BAR */}
      <View style={styles.bottomTabs}>
        <TouchableOpacity 
          style={[styles.tabBtn, activeTab === 'dashboard' && styles.tabBtnActive]}
          onPress={() => setActiveTab('dashboard')}
        >
          <Bike size={20} color={activeTab === 'dashboard' ? '#0E1A33' : '#64748B'} />
          <Text style={[styles.tabText, activeTab === 'dashboard' && styles.tabTextActive]}>Dashboard</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[
            styles.tabBtn, 
            activeTab === 'delivery' && styles.tabBtnActive,
            !activeOrderId && styles.tabBtnDisabled
          ]}
          onPress={() => activeOrderId && setActiveTab('delivery')}
          disabled={!activeOrderId}
        >
          <Compass size={20} color={activeTab === 'delivery' ? '#0E1A33' : '#64748B'} />
          <Text style={[styles.tabText, activeTab === 'delivery' && styles.tabTextActive]}>Active Order</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tabBtn, activeTab === 'earnings' && styles.tabBtnActive]}
          onPress={() => setActiveTab('earnings')}
        >
          <TrendingUp size={20} color={activeTab === 'earnings' ? '#0E1A33' : '#64748B'} />
          <Text style={[styles.tabText, activeTab === 'earnings' && styles.tabTextActive]}>Earnings</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0E1A33',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F7FB',
  },
  loadingText: {
    marginTop: 16,
    color: '#64748B',
    fontWeight: '600',
  },
  header: {
    backgroundColor: '#0E1A33',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerSub: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: 'white',
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10B981',
    letterSpacing: 0.5,
  },
  logoutBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  screenContainer: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  bottomTabs: {
    flexDirection: 'row',
    height: 64,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingBottom: 4,
  },
  tabBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  tabBtnActive: {
    // optional styling when active
  },
  tabBtnDisabled: {
    opacity: 0.4,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#0E1A33',
    fontWeight: '700',
  },
});
