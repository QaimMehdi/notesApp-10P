import { createClient } from '@supabase/supabase-js';
import logger from './logger.js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  logger.error('missing supabase environment variables (SUPABASE_URL and SUPABASE_ANON_KEY)');
  process.exit(1);
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});


export const createUserSupabaseClient = (accessToken) => {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  });
};

// test connection
export const testConnection = async () => {
  try {
    const { error } = await supabase.auth.getSession();
    if (error) throw error;
    logger.info('supabase connection successful');
    return true;
  } catch (err) {
    logger.error('failed to connect to supabase:', err.message);
    return false;
  }
};
