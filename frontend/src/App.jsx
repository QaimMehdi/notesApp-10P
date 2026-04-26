import React, { useMemo, useState, useEffect } from 'react';
import './App.css';
import { authService } from './services/authService.js';
import { notesService } from './services/notesService.js';

function App() {
  const [view, setView] = useState('auth');
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({ email: '', password: '', fullName: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [notes, setNotes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingNotes, setIsLoadingNotes] = useState(false);
  const [notesError, setNotesError] = useState('');
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [noteFormData, setNoteFormData] = useState({ title: '', content: '' });
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  // Check for existing auth token on mount and validate it with backend
  useEffect(() => {
    const validateToken = async () => {
      const token = localStorage.getItem('authToken');
      if (!token) {
        setAuthLoading(false);
        return;
      }

      setAuthError('');
      setAuthLoading(true);

      try {
        const profile = await authService.getProfile();
        setUser(profile);
        setView('dashboard');
      } catch (error) {
        localStorage.removeItem('authToken');
        setUser(null);
        setView('auth');
        setMode('login');
        setAuthError(error.message);
      } finally {
        setAuthLoading(false);
      }
    };

    validateToken();
  }, []);

  const modeContent = useMemo(
    () => ({
      login: {
        title: 'Sign In',
        subtitle: 'Access your account with speed and clarity.',
        action: 'Enter'
      },
      signup: {
        title: 'Create Account',
        subtitle: 'Register now and start managing your notes.',
        action: 'Join'
      }
    }),
    []
  );

  const filteredNotes = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    if (!normalizedQuery) {
      return notes;
    }

    return notes.filter((note) => {
      return (
        note.title.toLowerCase().includes(normalizedQuery) ||
        note.content.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [notes, searchQuery]);

  // Fetch notes when entering dashboard
  useEffect(() => {
    if (view === 'dashboard') {
      const fetchNotes = async () => {
        setIsLoadingNotes(true);
        setNotesError('');
        try {
          const result = await notesService.getNotes();
          setNotes(result.notes || []);
        } catch (error) {
          setNotesError(error.message || 'Failed to load notes');
          setNotes([]);
        } finally {
          setIsLoadingNotes(false);
        }
      };

      fetchNotes();
    }
  }, [view]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsSubmitting(true);

    try {
      let result;

      if (mode === 'login') {
        result = await authService.signIn(formData);
        setSuccessMessage('Signed in successfully.');
      } else {
        result = await authService.signUp({
          email: formData.email,
          password: formData.password,
          fullName: formData.fullName
        });
        setSuccessMessage('Account created successfully.');
      }

      setUser(result.user);
      setView('dashboard');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await authService.signOut();
      setUser(null);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setView('auth');
      setMode('login');
      setFormData({ email: '', password: '', fullName: '' });
      setNotes([]);
      setNoteFormData({ title: '', content: '' });
      setEditingNote(null);
      setShowNoteModal(false);
    }
  };

  const handleOpenNoteModal = (note = null) => {
    if (note) {
      setEditingNote(note);
      setNoteFormData({ title: note.title, content: note.content });
    } else {
      setEditingNote(null);
      setNoteFormData({ title: '', content: '' });
    }
    setShowNoteModal(true);
  };

  const handleCloseNoteModal = () => {
    setShowNoteModal(false);
    setEditingNote(null);
    setNoteFormData({ title: '', content: '' });
  };

  const handleNoteFormChange = (e) => {
    const { name, value } = e.target;
    setNoteFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    setNotesError('');

    if (!noteFormData.title.trim()) {
      setNotesError('Note title is required');
      return;
    }

    try {
      let updatedNote;
      if (editingNote) {
        updatedNote = await notesService.updateNote(editingNote.id, noteFormData.title, noteFormData.content);
        setNotes(notes.map(n => n.id === updatedNote.id ? updatedNote : n));
      } else {
        updatedNote = await notesService.createNote(noteFormData.title, noteFormData.content);
        setNotes([updatedNote, ...notes]);
      }
      handleCloseNoteModal();
      setSuccessMessage(editingNote ? 'Note updated successfully' : 'Note created successfully');
    } catch (error) {
      setNotesError(error.message);
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!window.confirm('Are you sure you want to delete this note?')) {
      return;
    }

    setNotesError('');
    try {
      await notesService.deleteNote(noteId);
      setNotes(notes.filter(n => n.id !== noteId));
      setSuccessMessage('Note deleted successfully');
    } catch (error) {
      setNotesError(error.message);
    }
  };

  if (authLoading) {
    return (
      <div className="loading-screen" style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#f5f0df',
        background: '#040404'
      }}>
        <p style={{ fontSize: '1rem', letterSpacing: '0.08em' }}>Checking authentication...</p>
      </div>
    );
  }

  if (view === 'dashboard') {
    return (
      <div className="dashboard-page">
        <section className="dashboard-shell">
          <aside className="dashboard-sidebar">
            <p className="auth-kicker">Notes Workspace</p>
            <h1>Dashboard</h1>
            {user && (
              <p className="dashboard-user-meta" style={{ color: '#9f9f9f', margin: '0.75rem 0 1rem', fontSize: '0.92rem', letterSpacing: '0.06em' }}>
                Signed in as {user.email || user.fullName || 'User'}
              </p>
            )}
            <p className="dashboard-sidebar-copy">
              Keep your notes clean, searchable, and ready for your next PR update.
            </p>

            <nav className="dashboard-nav" aria-label="Dashboard sections">
              <button type="button" className="mode-btn dashboard-nav-btn active">All Notes</button>
              <button type="button" className="mode-btn dashboard-nav-btn">Pinned</button>
              <button type="button" className="mode-btn dashboard-nav-btn">Archive</button>
            </nav>

            <button 
              type="button" 
              className="submit-btn dashboard-primary-btn"
              onClick={() => handleOpenNoteModal()}
            >
              + New Note
            </button>

            <div className="dashboard-stats">
              <article>
                <p>Total Notes</p>
                <strong>{notes.length}</strong>
              </article>
              <article>
                <p>Visible</p>
                <strong>{filteredNotes.length}</strong>
              </article>
              <article>
                <p>Last Sync</p>
                <strong>Live</strong>
              </article>
            </div>
          </aside>

          <main className="dashboard-main">
            <header className="dashboard-topbar">
              <input
                type="text"
                className="dashboard-search"
                placeholder="Search notes by title, content, or tag"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              <button type="button" className="mode-btn dashboard-logout" onClick={handleSignOut}>
                Logout
              </button>
            </header>

            <section className="dashboard-strip" aria-label="Workspace status">
              <span>My Workspace</span>
              <span>Notes: {notes.length}</span>
              <span>Filtered: {filteredNotes.length}</span>
            </section>

            <section className="dashboard-grid">
              {isLoadingNotes ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: '#b8b8b8' }}>
                  Loading notes...
                </div>
              ) : notesError ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: '#ff6b6b' }}>
                  {notesError}
                </div>
              ) : filteredNotes.length === 0 ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: '#b8b8b8' }}>
                  No notes yet. Create your first note to get started.
                </div>
              ) : (
                filteredNotes.map((note) => (
                  <article key={note.id} className="note-card">
                    <div className="note-card-head">
                      <span className="note-tag">Note</span>
                      <span className="note-time">
                        {new Date(note.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h2>{note.title}</h2>
                    <p>{note.content}</p>
                    <div className="note-card-actions">
                      <button 
                        type="button" 
                        className="mode-btn"
                        onClick={() => handleOpenNoteModal(note)}
                      >
                        Edit
                      </button>
                      <button 
                        type="button" 
                        className="mode-btn"
                        onClick={() => handleDeleteNote(note.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))
              )}
            </section>
          </main>
        </section>

        {/* Note Editor Modal */}
        {showNoteModal && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}>
            <div style={{
              backgroundColor: '#0e0e0e',
              border: '2px solid #323232',
              borderRadius: '6px',
              padding: '2rem',
              width: '90%',
              maxWidth: '600px',
              maxHeight: '80vh',
              overflow: 'auto'
            }}>
              <h2 style={{ marginTop: 0, marginBottom: '1.5rem', color: '#f5f0df' }}>
                {editingNote ? 'Edit Note' : 'Create New Note'}
              </h2>

              {notesError && (
                <div style={{
                  backgroundColor: '#fff5f5',
                  color: '#d32f2f',
                  padding: '1rem',
                  borderRadius: '4px',
                  marginBottom: '1rem',
                  border: '1px solid #d32f2f'
                }}>
                  {notesError}
                </div>
              )}

              <form onSubmit={handleSaveNote}>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: '#cbcbcb', fontWeight: 600 }}>
                    Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={noteFormData.title}
                    onChange={handleNoteFormChange}
                    placeholder="Note title"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      backgroundColor: '#080808',
                      border: '2px solid #4a4a4a',
                      color: '#f5f0df',
                      borderRadius: '4px',
                      fontSize: '1rem',
                      boxSizing: 'border-box'
                    }}
                    required
                  />
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: '#cbcbcb', fontWeight: 600 }}>
                    Content
                  </label>
                  <textarea
                    name="content"
                    value={noteFormData.content}
                    onChange={handleNoteFormChange}
                    placeholder="Note content"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      backgroundColor: '#080808',
                      border: '2px solid #4a4a4a',
                      color: '#f5f0df',
                      borderRadius: '4px',
                      fontSize: '1rem',
                      minHeight: '200px',
                      boxSizing: 'border-box',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button
                    type="submit"
                    className="submit-btn"
                    style={{ flex: 1 }}
                  >
                    {editingNote ? 'Update Note' : 'Create Note'}
                  </button>
                  <button
                    type="button"
                    className="mode-btn"
                    onClick={handleCloseNoteModal}
                    style={{ flex: 1 }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="auth-page">
      <section className="auth-shell">
        <div className="auth-panel">
          <div className="auth-header">
            <p className="auth-kicker">User Authentication</p>
            <h1>{modeContent[mode].title}</h1>
            <p className="auth-subtitle">{modeContent[mode].subtitle}</p>
          </div>

          <div className="auth-mode-switch" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              className={`mode-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setFormData({ email: '', password: '', fullName: '' });
                setErrorMessage('');
              }}
            >
              Login
            </button>
            <button
              type="button"
              className={`mode-btn ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => {
                setMode('signup');
                setFormData({ email: '', password: '', fullName: '' });
                setErrorMessage('');
              }}
            >
              Sign Up
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <>
                <label htmlFor="fullName">Full Name</label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  placeholder="Your full name"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  required={mode === 'signup'}
                />
              </>
            )}

            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleInputChange}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="minimum 6 characters"
              value={formData.password}
              onChange={handleInputChange}
              minLength={6}
              required
            />

            <button type="submit" className="submit-btn" disabled={isSubmitting}>
              {isSubmitting ? 'Processing...' : modeContent[mode].action}
            </button>
          </form>

          {errorMessage && <p className="feedback error">{errorMessage}</p>}
          {successMessage && <p className="feedback success">{successMessage}</p>}
        </div>

        <div className="visual-panel" aria-hidden="true">
          <div className="visual-grid">
            <span className="tile tile-a" />
            <span className="tile tile-b" />
            <span className="tile tile-c" />
            <span className="tile tile-d" />
            <span className="tile tile-e" />
            <span className="tile tile-f" />
            <span className="tile tile-g" />
            <span className="tile tile-h" />
            <span className="tile tile-i" />
            <span className="tile tile-j" />
            <span className="tile tile-k" />
            <span className="tile tile-l" />
          </div>
        </div>
      </section>
    </div>
  );
}

export default App;
