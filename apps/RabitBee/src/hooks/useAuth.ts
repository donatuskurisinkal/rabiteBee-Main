import { useEffect, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useAuthStore } from '../stores/useAuthStore';
import { supabase } from '../../supabaseClient';

interface UseAuthReturn {
  session: Session | null;
  user: User | null;
  initialized: boolean;
  loading: boolean;
  refreshSession: () => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const {
    session,
    user,
    initialized,
    setSession,
    setUser,
    setInitialized,
    loading,
    setLoading,
  } = useAuthStore();

  const refreshSession = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.auth.getSession();

    if (data?.session) {
      setSession(data.session);
      setUser(data.session.user);
    } else {
      setSession(null);
      setUser(null);
    }

    setLoading(false);
  }, [setLoading, setSession, setUser]);

  // 🔐 Safe one-time initialization on mount only
  useEffect(() => {
    (async () => {
      await refreshSession();
      setInitialized(true);
    })();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
    // 🚫 Don't include any dependencies here — run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    session,
    user,
    initialized,
    loading,
    refreshSession,
  };
}
