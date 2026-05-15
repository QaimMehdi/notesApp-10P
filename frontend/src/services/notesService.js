const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

const getAuthToken = () => {
  return localStorage.getItem('authToken') || '';
};

const handleUnauthorized = (response) => {
  if (response.status === 401 || response.status === 403) {
    localStorage.removeItem('authToken');
    window.location.hash = '#/login';
  }
};

const handleApiError = (error) => {
  if (error.response?.data?.message) {
    throw new Error(error.response.data.message);
  }
  if (error.message) {
    throw new Error(error.message);
  }
  throw new Error('An unexpected error occurred');
};

export const notesService = {
  // Create a new note
  async createNote(title, content) {
    try {
      const response = await fetch(`${API_BASE_URL}/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify({ title, content })
      });

      if (!response.ok) {
        handleUnauthorized(response);
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create note');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      handleApiError(error);
    }
  },

  // Get all notes for the user
  async getNotes(options = {}) {
    try {
      const { limit = 50, offset = 0, sortBy = 'created_at', sortOrder = 'desc' } = options;
      const params = new URLSearchParams({
        limit,
        offset,
        sortBy,
        sortOrder
      });

      const response = await fetch(`${API_BASE_URL}/notes?${params.toString()}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`
        }
      });

      if (!response.ok) {
        handleUnauthorized(response);
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch notes');
      }

      const data = await response.json();
      return {
        notes: data.data,
        pagination: data.pagination
      };
    } catch (error) {
      handleApiError(error);
    }
  },

  // Get a single note by ID
  async getNoteById(noteId) {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/${noteId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`
        }
      });

      if (!response.ok) {
        handleUnauthorized(response);
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch note');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      handleApiError(error);
    }
  },

  // Update a note
  async updateNote(noteId, title, content, pinned, archived) {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/${noteId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify({ title, content, pinned, archived })
      });

      if (!response.ok) {
        handleUnauthorized(response);
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update note');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      handleApiError(error);
    }
  },

  // Delete a note
  async deleteNote(noteId) {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/${noteId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`
        }
      });

      if (!response.ok) {
        handleUnauthorized(response);
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete note');
      }

      return true;
    } catch (error) {
      handleApiError(error);
    }
  },

  // Export all notes as a JSON file download
  async exportNotes() {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/export`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`
        }
      });

      if (!response.ok) {
        handleUnauthorized(response);
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to export notes');
      }

      const data = await response.json();

      // Trigger browser file download
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `notes_export_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      return data;
    } catch (error) {
      handleApiError(error);
    }
  },

  // Import notes from a JSON file
  async importNotes(fileContent) {
    try {
      const importData = JSON.parse(fileContent);

      const response = await fetch(`${API_BASE_URL}/notes/import`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify(importData)
      });

      if (!response.ok) {
        handleUnauthorized(response);
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to import notes');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error('Invalid JSON file. Please select a valid notes export file.');
      }
      handleApiError(error);
    }
  }
};

