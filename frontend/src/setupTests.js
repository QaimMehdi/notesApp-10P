/* global process */
require('@testing-library/jest-dom');

// Set up environment variables for tests
process.env.VITE_API_BASE_URL = 'http://localhost:3001/api';
process.env.VITE_SUPABASE_URL = 'https://test.supabase.co';
process.env.VITE_SUPABASE_KEY = 'test-key';
