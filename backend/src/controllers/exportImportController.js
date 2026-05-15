import { exportNotes, importNotes } from '../services/exportImportService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { emitToUser } from '../config/socket.js';

// Export all notes as JSON
export const exportNotesController = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  const exportData = await exportNotes(req.supabase, userId);

  // Set headers for file download
  const filename = `notes_export_${new Date().toISOString().split('T')[0]}.json`;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  return res.status(200).json(exportData);
});

// Import notes from JSON
export const importNotesController = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const importData = req.body;

  const result = await importNotes(req.supabase, userId, importData);

  // Emit real-time event so all tabs refresh their notes list
  if (result.imported > 0 && req.user.authUserId) {
    emitToUser(req.user.authUserId, 'notes:imported', {
      imported: result.imported,
      skipped: result.skipped,
      duplicates: result.duplicates
    });
  }

  // Build a descriptive message
  const parts = [`${result.imported} notes imported`];
  if (result.duplicates > 0) parts.push(`${result.duplicates} duplicates skipped`);
  if (result.skipped > 0) parts.push(`${result.skipped} invalid skipped`);

  return res.status(200).json({
    success: true,
    message: parts.join(', '),
    data: {
      imported: result.imported,
      skipped: result.skipped,
      duplicates: result.duplicates
    }
  });
});
