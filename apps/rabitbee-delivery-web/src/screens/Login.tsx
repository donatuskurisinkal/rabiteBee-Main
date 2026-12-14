import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient.ts';
import { Bike, Shield, KeyRound, Phone, Mail, ArrowRight, CheckCircle2 } from 'lucide-react';

interface LoginProps {
  onAuthSuccess: (user: any) => void;
}

export default function Login({ onAuthSuccess }: LoginProps) {
  const [method, setMethod] = useState<'otp' | 'email'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [matchedAgent, setMatchedAgent] = useState<any>(null);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    
    setLoading(true);
    setErrorMsg('');
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw error;
      }
      
      if (data?.user) {
        // Validate if this user is a delivery agent
        const { data: agent, error: agentError } = await supabase
          .from('delivery_agents')
          .select('id')
          .eq('user_id', data.user.id)
          .single();

        if (agentError || !agent) {
          await supabase.auth.signOut();
          throw new Error('This account is not registered as a Delivery Agent.');
        }

        onAuthSuccess(data.user);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone) return;

    setLoading(true);
    setErrorMsg('');

    try {
      const formattedPhone = phone.startsWith('+') ? phone : `+91${phone}`;
      
      // Check if phone number belongs to a delivery boy
      const { data: agent, error: agentError } = await supabase
        .from('delivery_agents')
        .select('id, user_id')
        .eq('phone_number', phone.replace(/\D/g, '').slice(-10))
        .single();

      if (agentError || !agent) {
        throw new Error('This phone number is not registered as a Delivery Agent.');
      }

      setMatchedAgent(agent);

      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
        options: { shouldCreateUser: false }
      });

      if (error) throw error;
      setOtpSent(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) return;

    setLoading(true);
    setErrorMsg('');

    try {
      const formattedPhone = phone.startsWith('+') ? phone : `+91${phone}`;
      const { data, error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: otp,
        type: 'sms',
      });

      if (error) throw error;

      if (data?.user) {
        if (matchedAgent && matchedAgent.user_id !== data.user.id) {
          await supabase
            .from('delivery_agents')
            .update({ user_id: data.user.id })
            .eq('id', matchedAgent.id);
        }
        onAuthSuccess(data.user);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Verification failed. Incorrect OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.loginScreen}>
      <div style={styles.logoContainer}>
        <div style={styles.iconCircle}>
          <Bike size={36} color="#0E1A33" />
        </div>
        <h1 style={styles.logoText}>
          rabit<span style={{ color: '#F4C542' }}>Bee</span>
        </h1>
        <p style={styles.tagline}>Delivery Agent Portal</p>
      </div>

      <div style={styles.loginCard}>
        {/* TAB HEADERS */}
        <div style={styles.tabHeaders}>
          <button 
            style={{ ...styles.tabHeader, ...(method === 'email' ? styles.tabHeaderActive : {}) }}
            onClick={() => { setMethod('email'); setErrorMsg(''); }}
          >
            <Mail size={16} />
            <span>Email Login</span>
          </button>
          <button 
            style={{ ...styles.tabHeader, ...(method === 'otp' ? styles.tabHeaderActive : {}) }}
            onClick={() => { setMethod('otp'); setErrorMsg(''); }}
          >
            <Phone size={16} />
            <span>Phone OTP</span>
          </button>
        </div>

        {errorMsg && (
          <div style={styles.errorBox}>
            <p style={styles.errorText}>{errorMsg}</p>
          </div>
        )}

        {method === 'email' ? (
          <form onSubmit={handleEmailLogin} style={styles.form}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Email Address</label>
              <input 
                type="email"
                placeholder="agent@rabitebee.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={styles.input}
                required
              />
            </div>
            
            <div style={styles.inputGroup}>
              <label style={styles.label}>Password</label>
              <input 
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                style={styles.input}
                required
              />
            </div>

            <button type="submit" disabled={loading} style={styles.loginBtn}>
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight size={18} />
            </button>
          </form>
        ) : (
          <div style={styles.form}>
            {!otpSent ? (
              <form onSubmit={handleSendOtp}>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Registered Phone Number</label>
                  <div style={styles.phoneInputRow}>
                    <span style={styles.countryCode}>+91</span>
                    <input 
                      type="tel"
                      placeholder="9999999999"
                      maxLength={10}
                      value={phone}
                      onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                      style={{ ...styles.input, borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }}
                      required
                    />
                  </div>
                </div>

                <button type="submit" disabled={loading || phone.length < 10} style={styles.loginBtn}>
                  {loading ? 'Sending Code...' : 'Send Verification OTP'}
                  <ArrowRight size={18} />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp}>
                <div style={styles.inputGroup}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label style={styles.label}>Enter 6-Digit OTP</label>
                    <button 
                      type="button" 
                      onClick={() => setOtpSent(false)} 
                      style={{ background: 'none', border: 'none', color: '#64748B', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Change Number
                    </button>
                  </div>
                  <input 
                    type="text"
                    placeholder="123456"
                    maxLength={6}
                    value={otp}
                    onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                    style={{ ...styles.input, textAlign: 'center', letterSpacing: 8, fontSize: 20 }}
                    required
                  />
                </div>

                <button type="submit" disabled={loading || otp.length < 6} style={styles.loginBtn}>
                  {loading ? 'Verifying...' : 'Verify and Sign In'}
                  <CheckCircle2 size={18} />
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* QUICK LOGIN HELPER FOR DEVELOPMENT */}
      <div style={styles.quickLoginSection}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center', color: '#64748B' }}>
          <Shield size={14} />
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>Local Dev Access</span>
        </div>
        <p style={{ fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 4, paddingLeft: 20, paddingRight: 20 }}>
          Make sure your user exists in standard auth table and matches the <code>delivery_agents</code> table rows.
        </p>
      </div>
    </div>
  );
}

const styles = {
  loginScreen: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: 'center',
    padding: '24px',
    backgroundColor: '#F4F7FB',
  },
  logoContainer: {
    alignItems: 'center',
    display: 'flex',
    flexDirection: 'column' as const,
    marginBottom: '32px',
  },
  iconCircle: {
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    backgroundColor: '#F4C542',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    boxShadow: '0 8px 24px rgba(244, 197, 66, 0.3)',
    marginBottom: '16px',
  },
  logoText: {
    fontSize: '28px',
    fontWeight: 900,
    color: '#0E1A33',
    letterSpacing: '-1px',
  },
  tagline: {
    fontSize: '13px',
    color: '#64748B',
    fontWeight: 600,
    marginTop: '4px',
  },
  loginCard: {
    backgroundColor: 'white',
    borderRadius: '24px',
    padding: '24px',
    boxShadow: '0 8px 32px rgba(14, 26, 51, 0.05)',
    border: '1px solid #E2E8F0',
  },
  tabHeaders: {
    display: 'flex',
    backgroundColor: '#F1F5F9',
    borderRadius: '12px',
    padding: '4px',
    marginBottom: '20px',
  },
  tabHeader: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '10px',
    border: 'none',
    background: 'none',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: 700,
    color: '#64748B',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  tabHeaderActive: {
    backgroundColor: 'white',
    color: '#0E1A33',
    boxShadow: '0 2px 8px rgba(14, 26, 51, 0.05)',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    border: '1px solid #FCA5A5',
    padding: '12px',
    borderRadius: '12px',
    marginBottom: '16px',
  },
  errorText: {
    fontSize: '13px',
    color: '#DC2626',
    fontWeight: 600,
    textAlign: 'center' as const,
  },
  form: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '16px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px',
  },
  label: {
    fontSize: '13px',
    fontWeight: 700,
    color: '#334155',
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '12px',
    border: '1px solid #CBD5E1',
    fontSize: '15px',
    color: '#0E1A33',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  phoneInputRow: {
    display: 'flex',
    width: '100%',
  },
  countryCode: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    border: '1px solid #CBD5E1',
    borderRight: 'none',
    padding: '0 16px',
    borderTopLeftRadius: '12px',
    borderBottomLeftRadius: '12px',
    color: '#334155',
    fontWeight: 700,
    fontSize: '15px',
  },
  loginBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: '12px',
    backgroundColor: '#0E1A33',
    color: 'white',
    fontWeight: 700,
    fontSize: '15px',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '8px',
    marginTop: '10px',
  },
  quickLoginSection: {
    marginTop: '24px',
    textAlign: 'center' as const,
  },
};
