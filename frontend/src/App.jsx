import React, { useMemo, useState, useEffect } from 'react';
import './App.css';
import { authService } from './services/authService.js';
import { notesService } from './services/notesService.js';

function App() {
  const [route, setRoute] = useState(window.location.hash || '#/login');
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

  const navigate = (nextRoute) => {
    window.location.hash = nextRoute;
    setRoute(nextRoute);
  };

  useEffect(() => {
    const handleHashChange = () => {
      const nextRoute = window.location.hash || '#/login';
      if (nextRoute !== '#/login' && nextRoute !== '#/dashboard') {
        window.location.hash = '#/login';
        setRoute('#/login');
        return;
      }
      setRoute(nextRoute);
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange();

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    const validateToken = async () => {
      const token = localStorage.getItem('authToken');
      if (!token) {
        setAuthLoading(false);
        navigate('#/login');
        return;
      }

      setAuthError('');
      setAuthLoading(true);

      try {
        const profile = await authService.getProfile();
        setUser(profile);
        navigate('#/dashboard');
      } catch (error) {
        localStorage.removeItem('authToken');
        setUser(null);
        setMode('login');
        setAuthError(error.message);
        navigate('#/login');
      } finally {
        setAuthLoading(false);
      }
    };

    validateToken();
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (route === '#/dashboard' && !user) {
        navigate('#/login');
      }
      if (route === '#/login' && user) {
        navigate('#/dashboard');
      }
    }
  }, [route, user, authLoading]);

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
      const plainContent = note.content ? note.content.replace(/<[^>]+>/g, '').toLowerCase() : '';
      return (
        note.title.toLowerCase().includes(normalizedQuery) ||
        plainContent.includes(normalizedQuery)
      );
    });
  }, [notes, searchQuery]);

  // Fetch notes when entering dashboard
  useEffect(() => {
    if (route === '#/dashboard') {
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
  }, [route]);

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
      navigate('#/dashboard');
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
      navigate('#/login');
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

  if (route === '#/dashboard' && user) {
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
                    <div className="note-card-body" dangerouslySetInnerHTML={{ __html: note.content || '' }} />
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
          <div className="modal-overlay" role="dialog" aria-modal="true">
            <div className="modal-card">
              <button type="button" className="modal-close" onClick={handleCloseNoteModal} aria-label="Close modal">
                ×
              </button>
              <h2 className="modal-title">
                {editingNote ? 'Edit Note' : 'Create New Note'}
              </h2>

              {notesError && (
                <div className="modal-error">
                  {notesError}
                </div>
              )}

              <form onSubmit={handleSaveNote}>
                <div className="modal-field">
                  <label>Title *</label>
                  <input
                    type="text"
                    name="title"
                    value={noteFormData.title}
                    onChange={handleNoteFormChange}
                    placeholder="Note title"
                    className="modal-input"
                    required
                  />
                </div>

                <div className="modal-field">
                  <label>Content</label>
                  <div className="modal-toolbar">
                    <button type="button" className="toolbar-btn" onClick={() => document.execCommand('bold', false, null)}>
                      B
                    </button>
                    <button type="button" className="toolbar-btn" onClick={() => document.execCommand('italic', false, null)}>
                      I
                    </button>
                    <button type="button" className="toolbar-btn" onClick={() => document.execCommand('underline', false, null)}>
                      U
                    </button>
                    <button type="button" className="toolbar-btn" onClick={() => document.execCommand('insertUnorderedList', false, null)}>
                      • List
                    </button>
                    <button type="button" className="toolbar-btn" onClick={() => document.execCommand('insertOrderedList', false, null)}>
                      1. List
                    </button>
                  </div>
                  <div
                    className="rich-text-editor"
                    contentEditable
                    suppressContentEditableWarning
                    onInput={(event) => setNoteFormData(prev => ({ ...prev, content: event.currentTarget.innerHTML }))}
                    dangerouslySetInnerHTML={{ __html: noteFormData.content || '' }}
                  />
                </div>

                <div className="modal-actions">
                  <button type="submit" className="modal-primary-btn">
                    {editingNote ? 'Update Note' : 'Create Note'}
                  </button>
                  <button type="button" className="modal-secondary-btn" onClick={handleCloseNoteModal}>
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
