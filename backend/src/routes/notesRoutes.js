import express from 'express';
import {
  createNoteController,
  listNotesController,
  getNoteController,
  updateNoteController,
  deleteNoteController
} from '../controllers/notesController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// All note routes require authentication
router.use(authenticate);

// POST /api/notes - Create a new note
router.post('/', createNoteController);

// GET /api/notes - List all notes for the authenticated user
router.get('/', listNotesController);

// GET /api/notes/:id - Get a specific note by ID
router.get('/:id', getNoteController);

// PUT /api/notes/:id - Update a note
router.put('/:id', updateNoteController);

// DELETE /api/notes/:id - Delete a note
router.delete('/:id', deleteNoteController);

export default router;
