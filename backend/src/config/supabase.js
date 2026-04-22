import { createClient } from '@supabase/supabase-js';
import logger from './logger.js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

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

if (!supabaseUrl || !supabaseKey) {
  logger.error('missing supabase environment variables (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)');
  process.exit(1);
}

const keyPayload = readJwtPayload(supabaseKey);
if (!keyPayload || keyPayload.role !== 'service_role') {
  logger.error('SUPABASE_SERVICE_ROLE_KEY is invalid or not a service role key');
  process.exit(1);
}

export const supabase = createClient(supabaseUrl, supabaseKey);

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
