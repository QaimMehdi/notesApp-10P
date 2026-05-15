import { Server } from 'socket.io';
import { supabase } from './supabase.js';
import logger from './logger.js';

let io = null;

/**
 * Initialize Socket.IO server and attach it to the HTTP server.
 * Sets up authentication middleware and connection/disconnection handlers.
 */
export const initializeSocketIO = (httpServer) => {
  // eslint-disable-next-line sonarjs/cors
  io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    },
    pingTimeout: 60000,
    pingInterval: 25000
  });

  // Authentication middleware — validates JWT on every connection attempt
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        logger.warn('socket connection rejected: no token provided');
        return next(new Error('authentication required'));
      }

      // Validate the token with Supabase
      const { data, error } = await supabase.auth.getUser(token);

      if (error || !data?.user) {
        logger.warn('socket connection rejected: invalid token');
        return next(new Error('invalid or expired token'));
      }

      // Attach user info to the socket for later use
      socket.userId = data.user.id;
      socket.userEmail = data.user.email;

      logger.info(`socket authenticated: ${data.user.email}`);
      return next();
    } catch (err) {
      logger.error('socket auth middleware error:', err.message);
      return next(new Error('authentication failed'));
    }
  });

  // Handle new connections
  io.on('connection', (socket) => {
    const userRoom = `user:${socket.userId}`;

    // Join the user's private room
    socket.join(userRoom);
    logger.info(`socket connected: ${socket.userEmail} joined room ${userRoom}`);

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info(`socket disconnected: ${socket.userEmail} (${reason})`);
    });

    // Handle errors on the socket
    socket.on('error', (err) => {
      logger.error(`socket error for ${socket.userEmail}:`, err.message);
    });
  });

  logger.info('socket.io server initialized');
  return io;
};

/**
 * Get the Socket.IO server instance.
 * Returns null if not yet initialized.
 */
export const getIO = () => io;

/**
 * Emit an event to a specific user's room.
 * All tabs/devices logged in as that user will receive it.
 *
 * @param {string} userId - The Supabase auth user ID
 * @param {string} event - The event name (e.g., 'note:created')
 * @param {object} data - The payload to send
 */
export const emitToUser = (userId, event, data) => {
  if (!io) {
    logger.warn('socket.io not initialized, cannot emit event');
    return;
  }

  const userRoom = `user:${userId}`;
  io.to(userRoom).emit(event, data);
  logger.info(`socket event emitted: ${event} to room ${userRoom}`);
};
