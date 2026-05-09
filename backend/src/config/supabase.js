import { createClient } from '@supabase/supabase-js';
import logger from './logger.js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  logger.error('missing supabase environment variables (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)');
  process.exit(1);
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const readJwtPayload = (jwtToken) => {
  const tokenParts = jwtToken.split('.');
  if (tokenParts.length < 2) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(tokenParts[1], 'base64url').toString('utf8'));
    return payload;
  } catch {
    return null;
  }
};

export const getServiceRoleSupabase = () => {
  if (!supabase) {
    logger.error('Supabase client not initialized');
    throw new Error('Supabase client not initialized');
  }
  return supabase;
};

// test connection
export const testConnection = async () => {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    logger.info('supabase connection successful');
    return true;
  } catch (err) {
    logger.error('failed to connect to supabase:', err.message);
    return false;
  }
};
