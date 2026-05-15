import {
  createNote,
  getNotesByUserId,
  getNoteById,
  updateNote,
  deleteNote
} from '../services/notesService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { emitToUser } from '../config/socket.js';

export const createNoteController = asyncHandler(async (req, res) => {
  const { title, content } = req.body;
  const userId = req.user.userId;

  const result = await createNote(req.supabase, userId, title, content);

  // Emit real-time event to all connected tabs/devices for this user
  if (req.user.authUserId) {
    emitToUser(req.user.authUserId, 'note:created', result.note);
  }

  return res.status(201).json({
    success: true,
    message: 'note created successfully',
    data: result.note
  });
});

export const listNotesController = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { sortBy = 'created_at', sortOrder = 'desc', limit = 50, offset = 0 } = req.query;

  const result = await getNotesByUserId(req.supabase, userId, {
    sortBy,
    sortOrder,
    limit: Math.min(parseInt(limit, 10), 100), // max 100 per request
    offset: Math.max(0, parseInt(offset, 10))
  });

  return res.status(200).json({
    success: true,
    message: 'notes fetched successfully',
    data: result.notes,
    pagination: result.pagination
  });
});

export const getNoteController = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  const result = await getNoteById(req.supabase, id, userId);

  return res.status(200).json({
    success: true,
    message: 'note fetched successfully',
    data: result.note
  });
});

export const updateNoteController = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, content, pinned, archived } = req.body;
  const userId = req.user.userId;

  const result = await updateNote(req.supabase, id, userId, title, content, pinned, archived);

  // Emit real-time event
  if (req.user.authUserId) {
    emitToUser(req.user.authUserId, 'note:updated', result.note);
  }

  return res.status(200).json({
    success: true,
    message: 'note updated successfully',
    data: result.note
  });
});

export const deleteNoteController = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  const result = await deleteNote(req.supabase, id, userId);

  // Emit real-time event
  if (req.user.authUserId) {
    emitToUser(req.user.authUserId, 'note:deleted', { id });
  }

  return res.status(200).json({
    success: true,
    message: result.message
  });
});

