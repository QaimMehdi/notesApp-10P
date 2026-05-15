import { useState, useEffect, useCallback, useMemo } from 'react';
import { notesService } from '../services/notesService.js';

export const useNotes = (route, ROUTE_DASHBOARD) => {
  const [notes, setNotes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingNotes, setIsLoadingNotes] = useState(false);
  const [notesError, setNotesError] = useState('');
  const [filterMode, setFilterMode] = useState('all');

  const fetchNotes = useCallback(async () => {
    if (route !== ROUTE_DASHBOARD) return;
    setIsLoadingNotes(true);
    setNotesError('');
    try {
      const data = await notesService.getNotes();
      setNotes(data);
    } catch (error) {
      setNotesError(error.message);
    } finally {
      setIsLoadingNotes(false);
    }
  }, [route, ROUTE_DASHBOARD]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const filteredNotes = useMemo(() => {
    return notes.filter(note => {
      const matchesSearch = note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (note.content && note.content.toLowerCase().includes(searchQuery.toLowerCase()));
      
      if (filterMode === 'pinned') return matchesSearch && note.pinned && !note.archived;
      if (filterMode === 'archive') return matchesSearch && note.archived;
      return matchesSearch && !note.archived;
    });
  }, [notes, searchQuery, filterMode]);

  return {
    notes,
    setNotes,
    searchQuery,
    setSearchQuery,
    isLoadingNotes,
    notesError,
    setNotesError,
    filterMode,
    setFilterMode,
    fetchNotes,
    filteredNotes
  };
};
