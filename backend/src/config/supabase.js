import { createClient } from '@supabase/supabase-js';
import logger from './logger.js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  logger.error('missing supabase environment variables');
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
