import apiClient from '../utils/apiClient.js';

export const healthCheck = async () => {
  try {
    const response = await apiClient.get('/health');
    return response.data;
  } catch (error) {
    console.error('health check failed:', error);
    throw error;
  }
};
