import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:3001';

let socket = null;

/**
 * Connect to the Socket.IO server with the user's auth token.
 * Joins the user's private room on the server side automatically.
 */
export const connectSocket = (token) => {
  if (socket?.connected) {
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000
  });

  socket.on('connect', () => {
    console.log('[Socket.IO] Connected:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket.IO] Disconnected:', reason);
  });

  socket.on('connect_error', (err) => {
    console.warn('[Socket.IO] Connection error:', err.message);
  });

  return socket;
};

/**
 * Disconnect from the Socket.IO server.
 * Called on sign-out or when the app unmounts.
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

/**
 * Get the current socket instance (may be null if not connected).
 */
export const getSocket = () => socket;

/**
 * Subscribe to a Socket.IO event.
 * Returns an unsubscribe function for cleanup.
 */
export const onSocketEvent = (event, callback) => {
  if (!socket) return () => {};

  socket.on(event, callback);

  // Return cleanup function
  return () => {
    if (socket) {
      socket.off(event, callback);
    }
  };
};
