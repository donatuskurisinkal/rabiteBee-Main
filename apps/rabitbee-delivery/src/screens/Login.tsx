import React, { useState } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  ActivityIndicator, 
  KeyboardAvoidingView, 
  Platform 
} from 'react-native';
import { supabase } from '../lib/supabaseClient';
import { Bike, Shield, Phone, Mail, ArrowRight, CheckCircle2 } from 'lucide-react-native';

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

  const handleEmailLogin = async () => {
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

  const handleSendOtp = async () => {
    if (!phone) return;

    setLoading(true);
    setErrorMsg('');

    try {
      const cleanDigits = phone.replace(/\D/g, '').slice(-10);
      if (cleanDigits.length < 10) {
        throw new Error('Please enter a valid 10-digit phone number.');
      }
      const formattedPhone = `+91${cleanDigits}`;
      
      // Check if phone number belongs to a registered delivery agent (flexible match)
      const { data: agents, error: agentError } = await supabase
        .from('delivery_agents')
        .select('id, user_id, phone_number')
        .or(`phone_number.eq.${cleanDigits},phone_number.eq.${formattedPhone},phone_number.ilike.%${cleanDigits}%`)
        .limit(1);

      if (agentError) {
        console.error('Error fetching delivery agent:', agentError);
      }

      const agent = agents && agents.length > 0 ? agents[0] : null;

      if (!agent) {
        throw new Error('This phone number is not registered as a Delivery Agent.');
      }

      setMatchedAgent(agent);

      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
        options: { shouldCreateUser: true }
      });

      if (error) throw error;
      setOtpSent(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) return;

    setLoading(true);
    setErrorMsg('');

    try {
      const cleanDigits = phone.replace(/\D/g, '').slice(-10);
      const formattedPhone = `+91${cleanDigits}`;

      const { data, error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: otp,
        type: 'sms',
      });

      if (error) throw error;

      if (data?.user) {
        if (matchedAgent && matchedAgent.user_id !== data.user.id) {
          try {
            await supabase
              .from('delivery_agents')
              .update({ user_id: data.user.id })
              .eq('id', matchedAgent.id);
          } catch (updateErr) {
            console.error('Failed to link user_id to delivery agent:', updateErr);
          }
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
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardContainer}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.logoContainer}>
          <View style={styles.iconCircle}>
            <Bike size={36} color="#0E1A33" />
          </View>
          <Text style={styles.logoText}>
            rabit<Text style={{ color: '#F4C542' }}>Bee</Text>
          </Text>
          <Text style={styles.tagline}>Delivery Agent Portal</Text>
        </View>

        <View style={styles.loginCard}>
          {/* TAB HEADERS */}
          <View style={styles.tabHeaders}>
            <TouchableOpacity 
              style={[styles.tabHeader, method === 'email' && styles.tabHeaderActive]}
              onPress={() => { setMethod('email'); setErrorMsg(''); }}
            >
              <Mail size={16} color={method === 'email' ? '#0E1A33' : '#64748B'} />
              <Text style={[styles.tabHeaderText, method === 'email' && styles.tabHeaderTextActive]}>Email</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.tabHeader, method === 'otp' && styles.tabHeaderActive]}
              onPress={() => { setMethod('otp'); setErrorMsg(''); }}
            >
              <Phone size={16} color={method === 'otp' ? '#0E1A33' : '#64748B'} />
              <Text style={[styles.tabHeaderText, method === 'otp' && styles.tabHeaderTextActive]}>Phone OTP</Text>
            </TouchableOpacity>
          </View>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {method === 'email' ? (
            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput 
                  style={styles.input}
                  placeholder="agent@rabitebee.com"
                  placeholderTextColor="#94A3B8"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput 
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor="#94A3B8"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                />
              </View>

              <TouchableOpacity 
                style={styles.loginBtn} 
                onPress={handleEmailLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Text style={styles.loginBtnText}>Sign In</Text>
                    <ArrowRight size={18} color="white" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.form}>
              {!otpSent ? (
                <View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Registered Phone Number</Text>
                    <View style={styles.phoneInputRow}>
                      <View style={styles.countryCode}>
                        <Text style={styles.countryCodeText}>+91</Text>
                      </View>
                      <TextInput 
                        style={[styles.input, styles.phoneInput]}
                        placeholder="9999999999"
                        placeholderTextColor="#94A3B8"
                        keyboardType="phone-pad"
                        maxLength={10}
                        value={phone}
                        onChangeText={text => setPhone(text.replace(/\D/g, ''))}
                      />
                    </View>
                  </View>

                  <TouchableOpacity 
                    style={styles.loginBtn} 
                    onPress={handleSendOtp}
                    disabled={loading || phone.length < 10}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <>
                        <Text style={styles.loginBtnText}>Send Verification OTP</Text>
                        <ArrowRight size={18} color="white" />
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <View>
                  <View style={styles.inputGroup}>
                    <View style={styles.otpHeaderRow}>
                      <Text style={styles.label}>Enter 6-Digit OTP</Text>
                      <TouchableOpacity onPress={() => setOtpSent(false)}>
                        <Text style={styles.changeNumberText}>Change Number</Text>
                      </TouchableOpacity>
                    </View>
                    <TextInput 
                      style={[styles.input, styles.otpInput]}
                      placeholder="123456"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      maxLength={6}
                      value={otp}
                      onChangeText={text => setOtp(text.replace(/\D/g, ''))}
                    />
                  </View>

                  <TouchableOpacity 
                    style={styles.loginBtn} 
                    onPress={handleVerifyOtp}
                    disabled={loading || otp.length < 6}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <>
                        <Text style={styles.loginBtnText}>Verify and Sign In</Text>
                        <CheckCircle2 size={18} color="white" />
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>

        {/* QUICK LOGIN HELPER FOR DEVELOPMENT */}
        <View style={styles.quickLoginSection}>
          <View style={styles.quickLoginHeader}>
            <Shield size={14} color="#64748B" />
            <Text style={styles.quickLoginTitle}>Local Dev Access</Text>
          </View>
          <Text style={styles.quickLoginDesc}>
            Make sure your user exists in the auth table and matches the delivery_agents rows.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F4C542',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#F4C542',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 5,
    marginBottom: 16,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0E1A33',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 4,
  },
  loginCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#0E1A33',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 32,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabHeaders: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  tabHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  tabHeaderActive: {
    backgroundColor: 'white',
    shadowColor: '#0E1A33',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  tabHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
    marginLeft: 6,
  },
  tabHeaderTextActive: {
    color: '#0E1A33',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 13,
    color: '#DC2626',
    fontWeight: '600',
    textAlign: 'center',
  },
  form: {
    gap: 16,
  },
  inputGroup: {
    gap: 6,
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  input: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    fontSize: 15,
    color: '#0E1A33',
    backgroundColor: 'white',
  },
  phoneInputRow: {
    flexDirection: 'row',
    width: '100%',
  },
  countryCode: {
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRightWidth: 0,
    paddingHorizontal: 16,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  countryCodeText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 15,
  },
  phoneInput: {
    flex: 1,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  otpHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  changeNumberText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  otpInput: {
    textAlign: 'center',
    letterSpacing: 8,
    fontSize: 20,
  },
  loginBtn: {
    width: '100%',
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#0E1A33',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  loginBtnText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 15,
  },
  quickLoginSection: {
    marginTop: 24,
    alignItems: 'center',
  },
  quickLoginHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
  },
  quickLoginTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: '#64748B',
  },
  quickLoginDesc: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
  },
});
