import React, { useState, useEffect } from 'react';
import { supabase } from './lib/supabaseClient.ts';
import Login from './screens/Login.tsx';
import Dashboard from './screens/Dashboard.tsx';
import DeliveryProgress from './screens/DeliveryProgress.tsx';
import Earnings from './screens/Earnings.tsx';
import { LogOut, ShieldCheck, User as UserIcon, Bike, TrendingUp, Compass } from 'lucide-react';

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

export default function App() {
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [agent, setAgent] = useState<AgentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'delivery' | 'earnings'>('dashboard');
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);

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
  }, []);

  const fetchAgentProfile = async (userId: string) => {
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
  };

  const fetchActiveOrder = async (agentId: string) => {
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
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center', alignItems: 'center', backgroundColor: '#F4F7FB' }}>
        <div style={{ border: '4px solid #E2E8F0', borderTop: '4px solid #0E1A33', borderRadius: '50%', width: 40, height: 40, animation: 'spin 1s linear infinite' }} />
        <p style={{ marginTop: 16, color: '#64748B', fontWeight: 600 }}>Loading Portal...</p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // If not logged in, render Login screen
  if (!sessionUser || !agent) {
    return (
      <div className="app-container">
        <Login onAuthSuccess={(user) => fetchAgentProfile(user.id)} />
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* HEADER */}
      <header className="header">
        <div className="header-row">
          <div>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: 1 }}>RabitBee Delivery</span>
            <h1 className="header-title">{agent.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
              <ShieldCheck size={14} color="#10B981" />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#10B981', letterSpacing: 0.5 }}>VERIFIED AGENT • {agent.vehicle_type} ({agent.vehicle_number})</span>
            </div>
          </div>
          <button 
            onClick={handleLogout} 
            style={{ background: 'rgba(255,255,255,0.1)', border: 'none', width: 36, height: 36, borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', cursor: 'pointer' }}
            title="Log Out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* CORE SCREENS */}
      <main className="screen">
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
      </main>

      {/* BOTTOM TAB BAR */}
      <nav className="bottom-tabs">
        <button 
          className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <div className="tab-icon-wrapper">
            <Bike size={20} />
          </div>
          <span>Dashboard</span>
        </button>
        
        <button 
          className={`tab-btn ${activeTab === 'delivery' ? 'active' : ''} ${!activeOrderId ? 'disabled' : ''}`}
          onClick={() => activeOrderId && setActiveTab('delivery')}
          style={{ opacity: activeOrderId ? 1 : 0.4 }}
          disabled={!activeOrderId}
        >
          <div className="tab-icon-wrapper">
            <Compass size={20} />
          </div>
          <span>Active Order</span>
        </button>

        <button 
          className={`tab-btn ${activeTab === 'earnings' ? 'active' : ''}`}
          onClick={() => setActiveTab('earnings')}
        >
          <div className="tab-icon-wrapper">
            <TrendingUp size={20} />
          </div>
          <span>Earnings</span>
        </button>
      </nav>
    </div>
  );
}
