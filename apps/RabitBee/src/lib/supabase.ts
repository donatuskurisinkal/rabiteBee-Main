// // src/lib/supabase.ts
// import { createClient } from '@supabase/supabase-js';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import 'react-native-url-polyfill/auto';

// export const supabase = createClient(
//   process.env.EXPO_SUPABASE_URL!,
//   process.env.EXPO_SUPABASE_ANON_KEY!,
//   {
//     auth: {
//       storage: {
//         async getItem(key) {
//           return AsyncStorage.getItem(key);
//         },
//         async setItem(key, value) {
//           return AsyncStorage.setItem(key, value);
//         },
//         async removeItem(key) {
//           return AsyncStorage.removeItem(key);
//         },
//       },
//       autoRefreshToken: true,
//       persistSession: true,
//       detectSessionInUrl: false,
//     },
//   }
// );
