import { supabase } from '../utils/supabaseClient.js';

const mapAuthError = (error, fallbackMessage) => {
  if (!error) {
    return fallbackMessage;
  }
  return error.message || fallbackMessage;
};

const normalizeAuthResponse = (data) => ({
  user: data?.user || null,
  session: data?.session || null
});

export const authService = {
  async signIn({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(mapAuthError(error, 'Unable to sign in right now.'));
    }
    return normalizeAuthResponse(data);
  },

  async signUp({ email, password }) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      throw new Error(mapAuthError(error, 'Unable to create your account right now.'));
    }
    return normalizeAuthResponse(data);
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(mapAuthError(error, 'Unable to sign out right now.'));
    }
  }
};
