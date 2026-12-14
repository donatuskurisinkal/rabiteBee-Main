import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Animatable from 'react-native-animatable';
import LinearGradient from 'react-native-linear-gradient';

import { BlurView } from '@react-native-community/blur';

import { Phone, ArrowRight, Lock } from 'lucide-react-native';
import { UseOtpVerification } from '../hooks/useOtpVerification';

const bouncePulse: Animatable.CustomAnimation = {
  0: { transform: [{ scale: 1 }] },
  0.5: { transform: [{ scale: 1.05 }] },
  1: { transform: [{ scale: 1 }] },
};

export default function LoginScreen() {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpValue, setOtpValue] = useState('');
  const otpRefs = useRef<Array<TextInput | null>>([]);
  const logoRef = useRef<Animatable.View>(null);
  const cardRef = useRef<Animatable.View>(null);

  const { isLoading, sendOtp, verifyOtp, otpSent, setOtpSent } =
    UseOtpVerification();

  useEffect(() => {
    logoRef.current?.fadeInDown?.(800);

    cardRef.current?.fadeInUp?.(800);
  }, [step]);

  const handlePhoneSubmit = async () => {
    const fullPhone = `91${phoneNumber}`;
    const result = await sendOtp(fullPhone);
    if (result.success) {
      setStep('otp');
    }
  };

  const handleOtpSubmit = async () => {
    const fullPhone = `91${phoneNumber}`;
    const result = await verifyOtp(fullPhone, otpValue);

    if (result.success) {
      // You can replace this with navigation to dashboard/home
      console.log('Login success!');
    }
  };

  return (
    <LinearGradient
      colors={['#344765', '#1C3051']}
      start={{ x: 0.1, y: 0.2 }}
      end={{ x: 1, y: 1 }}
      style={styles.background}
    >
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.container}
        >
          <Animatable.View ref={logoRef} style={styles.logoBox}>
            <Animatable.Text
              animation={bouncePulse}
              iterationCount="infinite"
              duration={4000}
              easing="ease-in-out"
              style={styles.logoText}
            >
              rabit<Text style={styles.accent}>Bee</Text>
            </Animatable.Text>
            <Text style={styles.slogan}>
              Swift as <Text style={styles.accent}>Rabbit</Text>, Hustle as{' '}
              <Text style={styles.accent}>Bee</Text>
            </Text>
          </Animatable.View>

          <Animatable.View
            ref={cardRef}
            key={step}
            animation="fadeInUp"
            duration={800}
            useNativeDriver
            style={styles.cardWrapper}
          >
            <BlurView
              blurType="light" // instead of tint
              blurAmount={20} // instead of intensity
              reducedTransparencyFallbackColor="white"
              style={{
                width: '100%',
                padding: 16,
                borderRadius: 12,
                backgroundColor: 'transparent', // remove solid bg
                borderWidth: 1,
                borderColor: '#fff3',
              }}
            >
              {step === 'phone' ? (
                <>
                  <Text style={styles.heading}>Welcome</Text>
                  <Text style={styles.subtext}>
                    Enter your phone number to receive a verification code
                  </Text>

                  <View style={styles.inputRow}>
                    <Phone size={18} color="#ccc" style={{ marginRight: 8 }} />
                    <TextInput
                      placeholder="Phone Number"
                      placeholderTextColor="#ccc"
                      style={styles.input}
                      keyboardType="phone-pad"
                      value={phoneNumber}
                      maxLength={10}
                      onChangeText={text =>
                        setPhoneNumber(text.replace(/\D/g, ''))
                      }
                    />
                  </View>

                  <Pressable
                    style={styles.button}
                    onPress={handlePhoneSubmit}
                    disabled={isLoading || phoneNumber.length < 10}
                  >
                    <Text style={styles.buttonText}>
                      {isLoading ? 'Sending OTP...' : 'Get OTP'}{' '}
                      <ArrowRight size={16} />
                    </Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Pressable
                    onPress={() => {
                      setStep('phone');
                      setOtpSent(false);
                    }}
                  >
                    <Text style={styles.backLink}>← Change Number</Text>
                  </Pressable>

                  <Text style={styles.heading}>Verify OTP</Text>
                  <Text style={styles.subtext}>
                    Code sent to +91 {phoneNumber}
                  </Text>

                  <View style={styles.otpContainer}>
                    {[...Array(6)].map((_, i) => (
                      <TextInput
                        key={i}
                        ref={ref => {
                          otpRefs.current[i] = ref;
                        }}
                        style={styles.otpSlot}
                        maxLength={1}
                        keyboardType="numeric"
                        value={otpValue[i] || ''}
                        onChangeText={char => {
                          const newOtp = otpValue.split('');
                          if (char) {
                            newOtp[i] = char;
                            setOtpValue(newOtp.join('').slice(0, 6));
                            if (i < 5) otpRefs.current[i + 1]?.focus();
                          } else {
                            newOtp[i] = '';
                            setOtpValue(newOtp.join(''));
                          }
                        }}
                        onKeyPress={({ nativeEvent }) => {
                          if (nativeEvent.key === 'Backspace') {
                            const newOtp = otpValue.split('');
                            if (otpValue[i]) {
                              newOtp[i] = '';
                              setOtpValue(newOtp.join(''));
                            } else if (i > 0) {
                              newOtp[i - 1] = '';
                              setOtpValue(newOtp.join(''));
                              otpRefs.current[i - 1]?.focus();
                            }
                          }
                        }}
                      />
                    ))}
                  </View>

                  <Pressable
                    style={styles.button}
                    onPress={handleOtpSubmit}
                    disabled={isLoading || otpValue.length < 6}
                  >
                    <Text style={styles.buttonText}>
                      {isLoading ? 'Verifying...' : 'Verify & Login'}{' '}
                      <Lock size={16} />
                    </Text>
                  </Pressable>
                </>
              )}
            </BlurView>
          </Animatable.View>

          <Text style={styles.terms}>
            By continuing, you agree to our{' '}
            <Text style={styles.link}>Terms of Service</Text> and{' '}
            <Text style={styles.link}>Privacy Policy</Text>
          </Text>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  background: {
    flex: 1,
  },
  logoBox: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
  },
  accent: {
    color: '#F74845',
  },
  tagline: {
    fontSize: 14,
    color: 'white',
    opacity: 0.7,
  },
  slogan: {
    fontSize: 14,
    color: 'white',
    opacity: 0.9,
    fontStyle: 'italic',
    marginTop: 6,
  },
  cardWrapper: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
  },
  glassCard: {
    width: '100%',
    padding: 24,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  subtext: {
    fontSize: 14,
    color: '#ccc',
    marginBottom: 20,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    marginBottom: 20,
    height: 50,
  },
  input: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
  },
  button: {
    height: 50,
    backgroundColor: '#F74845',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    flexDirection: 'row',
  },
  backLink: {
    color: '#ccc',
    marginBottom: 12,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  otpSlot: {
    width: 45,
    height: 55,
    textAlign: 'center',
    fontSize: 20,
    color: '#fff',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    borderColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
  },
  terms: {
    textAlign: 'center',
    color: 'white',
    opacity: 0.5,
    fontSize: 12,
    marginTop: 40,
  },
  link: {
    color: '#F74845',
    fontWeight: '600',
  },
});
