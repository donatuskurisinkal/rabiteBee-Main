
import { supabase } from '../../supabaseClient';
import { useAuthStore } from '../stores/useAuthStore';

export const logout = async () => {
  const { setSession, setUser, setInitialized } = useAuthStore.getState();

  try {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error('Logout error:', error.message);
      return { success: false, error };
    }

    // Clear Zustand store values
    setSession(null);
    setUser(null);
    setInitialized(false);

    return { success: true };
  } catch (err) {
    console.error('Unexpected logout error:', err);
    return { success: false, error: err };
  }
};
