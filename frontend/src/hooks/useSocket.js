import { useEffect, useCallback } from 'react';
import { connectSocket, disconnectSocket, onSocketEvent } from '../services/socketService.js';

export const useSocket = (user, setNotes, setNotesError, fetchNotes) => {
  const socketConnected = false; // Initial state

  const handleSocketUpdate = useCallback((updatedNote) => {
    setNotes(prev => prev.map(n => n.id === updatedNote.id ? updatedNote : n));
  }, [setNotes]);

  const handleSocketDelete = useCallback((noteId) => {
    setNotes(prev => prev.filter(n => n.id !== noteId));
  }, [setNotes]);

  const handleSocketCreate = useCallback((newNote) => {
    setNotes(prev => {
      if (prev.find(n => n.id === newNote.id)) return prev;
      return [newNote, ...prev];
    });
  }, [setNotes]);

  const handleSocketImported = useCallback(() => {
    fetchNotes();
  }, [fetchNotes]);

  useEffect(() => {
    if (user?.id) {
      connectSocket(user.id);
      
      const offUpdate = onSocketEvent('note:updated', handleSocketUpdate);
      const offDelete = onSocketEvent('note:deleted', handleSocketDelete);
      const offCreate = onSocketEvent('note:created', handleSocketCreate);
      const offImported = onSocketEvent('notes:imported', handleSocketImported);

      return () => {
        offUpdate();
        offDelete();
        offCreate();
        offImported();
        disconnectSocket();
      };
    }
    return undefined;
  }, [user?.id, handleSocketUpdate, handleSocketDelete, handleSocketCreate, handleSocketImported]);

  return { socketConnected };
};
