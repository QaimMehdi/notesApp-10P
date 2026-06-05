import logger from '../config/logger.js';

const NOTE_FIELDS = 'id, user_id, title, content, pinned, archived, created_at, updated_at';
const ERROR_NOTE_NOT_FOUND = 'note not found';

// Create a new note
export const createNote = async (client, userId, title, content) => {
  try {
    if (!title || !title.trim()) {
      const error = new Error('note title is required');
      error.statusCode = 400;
      throw error;
    }

    const { data: newNote, error } = await client
      .from('notes')
      .insert([{
        user_id: userId,
        title: title.trim(),
        content: content ? content.trim() : ''
      }])
      .select(NOTE_FIELDS)
      .single();

    if (error) {
      logger.error('error creating note:', error.message);
      const err = new Error('failed to create note');
      err.statusCode = 500;
      throw err;
    }

    logger.info(`note created successfully: ${newNote.id} by user ${userId}`);

    return {
      success: true,
      note: newNote
    };
  } catch (err) {
    logger.error('create note error:', err.message);
    throw err;
  }
};

// Get all notes for a user
export const getNotesByUserId = async (client, userId, options = {}) => {
  try {
    const { sortBy = 'created_at', sortOrder = 'desc', limit = 50, offset = 0 } = options;

    let query = client
      .from('notes')
      .select(NOTE_FIELDS, { count: 'exact' })
      .eq('user_id', userId);

    // Apply sorting
    if (sortBy === 'title') {
      query = query.order('title', { ascending: sortOrder === 'asc' });
    } else {
      query = query.order(sortBy, { ascending: sortOrder === 'asc' });
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1);

    const { data: notes, error, count } = await query;

    if (error) {
      logger.error('supabase error fetching notes:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
        fullError: error
      });
      const err = new Error('failed to fetch notes');
      err.statusCode = 500;
      throw err;
    }

    logger.info(`fetched ${notes.length} notes for user ${userId}`);

    return {
      success: true,
      notes,
      pagination: {
        total: count,
        offset,
        limit,
        returned: notes.length
      }
    };
  } catch (err) {
    logger.error('get notes error:', err.message);
    throw err;
  }
};

// Get a single note by ID (with ownership check)
export const getNoteById = async (client, noteId, userId) => {
  try {
    const { data: note, error } = await client
      .from('notes')
      .select(NOTE_FIELDS)
      .eq('id', noteId)
      .eq('user_id', userId)
      .single();

    if (error && error.code === 'PGRST116') {
      const err = new Error(ERROR_NOTE_NOT_FOUND);
      err.statusCode = 404;
      throw err;
    }

    if (error) {
      logger.error('error fetching note:', error.message);
      const err = new Error('failed to fetch note');
      err.statusCode = 500;
      throw err;
    }

    if (!note || note.user_id !== userId) {
      const err = new Error('note not found or unauthorized');
      err.statusCode = 403;
      throw err;
    }

    logger.info(`note fetched: ${noteId} by user ${userId}`);

    return {
      success: true,
      note
    };
  } catch (err) {
    logger.error('get note error:', err.message);
    throw err;
  }
};

// Update a note (with ownership check)
export const updateNote = async (client, noteId, userId, title, content, pinned, archived) => {
  try {
    // Verify ownership first
    const { data: existingNote, error: fetchError } = await client
      .from('notes')
      .select('user_id')
      .eq('id', noteId)
      .single();

    if (fetchError && fetchError.code === 'PGRST116') {
      const error = new Error(ERROR_NOTE_NOT_FOUND);
      error.statusCode = 404;
      throw error;
    }

    if (!existingNote || existingNote.user_id !== userId) {
      const error = new Error('unauthorized to update this note');
      error.statusCode = 403;
      throw error;
    }

    // Validate title
    if (title !== undefined && (!title || !title.trim())) {
      const error = new Error('note title cannot be empty');
      error.statusCode = 400;
      throw error;
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title.trim();
    if (content !== undefined) updateData.content = content ? content.trim() : '';
    if (pinned !== undefined) updateData.pinned = pinned;
    if (archived !== undefined) updateData.archived = archived;
    updateData.updated_at = new Date().toISOString();

    const { data: updatedNote, error } = await client
      .from('notes')
      .update(updateData)
      .eq('id', noteId)
      .select('id, user_id, title, content, pinned, archived, created_at, updated_at')
      .single();

    if (error) {
      logger.error('supabase error updating note:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      });
      const err = new Error('failed to update note');
      err.statusCode = 500;
      throw err;
    }

    logger.info(`note updated: ${noteId} by user ${userId}`);

    return {
      success: true,
      note: updatedNote
    };
  } catch (err) {
    logger.error('update note error:', err.message);
    throw err;
  }
};

// Delete a note (with ownership check)
export const deleteNote = async (client, noteId, userId) => {
  try {
    // Verify ownership first
    const { data: existingNote, error: fetchError } = await client
      .from('notes')
      .select('user_id')
      .eq('id', noteId)
      .single();

    if (fetchError && fetchError.code === 'PGRST116') {
      const error = new Error(ERROR_NOTE_NOT_FOUND);
      error.statusCode = 404;
      throw error;
    }

    if (!existingNote || existingNote.user_id !== userId) {
      const error = new Error('unauthorized to delete this note');
      error.statusCode = 403;
      throw error;
    }

    const { error } = await client
      .from('notes')
      .delete()
      .eq('id', noteId);

    if (error) {
      logger.error('error deleting note:', error.message);
      const err = new Error('failed to delete note');
      err.statusCode = 500;
      throw err;
    }

    logger.info(`note deleted: ${noteId} by user ${userId}`);

    return {
      success: true,
      message: 'note deleted successfully'
    };
  } catch (err) {
    logger.error('delete note error:', err.message);
    throw err;
  }
};
