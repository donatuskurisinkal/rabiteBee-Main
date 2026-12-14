import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-url-polyfill/auto';

const supabaseUrl = 'https://elcbugfsnqitkkgvhapa.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVsY2J1Z2ZzbnFpdGtrZ3ZoYXBhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDE4ODA0NzQsImV4cCI6MjA1NzQ1NjQ3NH0.hKg6fszTkCPCuFLM6lpBo8pvO-ozgEbbIncnmbN8VPA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
