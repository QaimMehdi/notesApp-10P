import logger from '../config/logger.js';

const NOTE_FIELDS = 'id, user_id, title, content, pinned, archived, created_at, updated_at';

/**
 * Export all notes for a user as a JSON-formatted array.
 * Strips internal IDs so the export is portable.
 */
export const exportNotes = async (client, userId) => {
  try {
    const { data: notes, error } = await client
      .from('notes')
      .select(NOTE_FIELDS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      logger.error('error exporting notes:', error.message);
      const err = new Error('failed to export notes');
      err.statusCode = 500;
      throw err;
    }

    // Strip internal fields for portability
    const exportableNotes = notes.map((note) => ({
      title: note.title,
      content: note.content || '',
      pinned: note.pinned || false,
      archived: note.archived || false,
      created_at: note.created_at,
      updated_at: note.updated_at
    }));

    logger.info(`exported ${exportableNotes.length} notes for user ${userId}`);

    return {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      notesCount: exportableNotes.length,
      notes: exportableNotes
    };
  } catch (err) {
    logger.error('export notes error:', err.message);
    throw err;
  }
};

/**
 * Import notes from a parsed JSON payload.
 * Validates structure, sanitizes data, deduplicates against existing notes,
 * and bulk-inserts only genuinely new notes.
 */
export const importNotes = async (client, userId, importData) => {
  try {
    // Validate top-level structure
    if (!importData || !Array.isArray(importData.notes)) {
      const error = new Error('invalid import format: expected { notes: [...] }');
      error.statusCode = 400;
      throw error;
    }

    const { notes } = importData;

    if (notes.length === 0) {
      return { imported: 0, skipped: 0, duplicates: 0 };
    }

    // Cap at 500 notes per import to prevent abuse
    const MAX_IMPORT = 500;
    if (notes.length > MAX_IMPORT) {
      const error = new Error(`import limit exceeded: max ${MAX_IMPORT} notes per import`);
      error.statusCode = 400;
      throw error;
    }

    // Fetch existing notes for this user to detect duplicates
    const { data: existingNotes, error: fetchError } = await client
      .from('notes')
      .select('title, content')
      .eq('user_id', userId);

    if (fetchError) {
      logger.error('error fetching existing notes for dedup:', fetchError.message);
      const err = new Error('failed to check for existing notes');
      err.statusCode = 500;
      throw err;
    }

    // Build a Set of fingerprints for fast lookup.
    // We normalize whitespace to avoid missing duplicates due to trailing spaces/newlines.
    const normalize = (str) => (str || '').replace(/\s+/g, ' ').trim();

    const existingFingerprints = new Set(
      (existingNotes || []).map((n) => `${normalize(n.title)}|||${normalize(n.content)}`)
    );

    const validNotes = [];
    let skipped = 0;
    let duplicates = 0;

    for (const note of notes) {
      // Each note must have at least a title
      if (!note.title || typeof note.title !== 'string' || !note.title.trim()) {
        skipped++;
        continue;
      }

      const normalizedTitle = normalize(note.title).substring(0, 500);
      const normalizedContent = typeof note.content === 'string' ? normalize(note.content).substring(0, 50000) : '';

      // Check if this note already exists (same title + content)
      const fingerprint = `${normalizedTitle}|||${normalizedContent}`;
      if (existingFingerprints.has(fingerprint)) {
        duplicates++;
        continue;
      }

      // Add to the fingerprint set so we don't import the same note twice within one batch
      existingFingerprints.add(fingerprint);

      validNotes.push({
        user_id: userId,
        title: normalizedTitle,
        content: normalizedContent,
        pinned: Boolean(note.pinned),
        archived: Boolean(note.archived)
      });
    }

    if (validNotes.length === 0) {
      logger.info(`import skipped: 0 new notes (${duplicates} duplicates, ${skipped} invalid)`);
      return { imported: 0, skipped, duplicates };
    }

    const { data: insertedNotes, error } = await client
      .from('notes')
      .insert(validNotes)
      .select('id, user_id, title, content, pinned, archived, created_at, updated_at');

    if (error) {
      logger.error('error importing notes:', error.message);
      const err = new Error('failed to import notes');
      err.statusCode = 500;
      throw err;
    }

    logger.info(`imported ${insertedNotes.length} notes for user ${userId} (${duplicates} duplicates, ${skipped} invalid)`);

    return {
      imported: insertedNotes.length,
      skipped,
      duplicates,
      notes: insertedNotes
    };
  } catch (err) {
    logger.error('import notes error:', err.message);
    throw err;
  }
};
