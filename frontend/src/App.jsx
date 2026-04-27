import React, { useMemo, useState, useEffect, useRef } from 'react';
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
  const [filterMode, setFilterMode] = useState('all');
  const [openMenuId, setOpenMenuId] = useState(null);
  const editorRef = useRef(null);

  // Initialize editor content when modal opens with a note
  useEffect(() => {
    if (showNoteModal && editorRef.current && noteFormData.content !== undefined) {
      // Use requestAnimationFrame to ensure DOM is ready
      requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.innerHTML = noteFormData.content || '';
          editorRef.current.focus();
          
          // Position cursor at the end (right side)
          const range = document.createRange();
          const sel = window.getSelection();
          range.selectNodeContents(editorRef.current);
          range.collapse(false); // Collapse to end
          sel.removeAllRanges();
          sel.addRange(range);
        }
      });
    }
  }, [showNoteModal, editingNote?.id]); // Reinit when modal opens or different note is selected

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

    // Filter by section first
    let filtered = notes;
    if (filterMode === 'pinned') {
      filtered = notes.filter(note => note.pinned && !note.archived);
    } else if (filterMode === 'archive') {
      filtered = notes.filter(note => note.archived);
    } else {
      // All notes: show non-archived, with pinned first
      filtered = notes.filter(note => !note.archived);
      filtered.sort((a, b) => {
        if (a.pinned === b.pinned) return 0;
        return a.pinned ? -1 : 1;
      });
    }

    // Then search
    if (!normalizedQuery) {
      return filtered;
    }

    return filtered.filter((note) => {
      const plainContent = note.content ? note.content.replace(/<[^>]+>/g, '').toLowerCase() : '';
      return (
        note.title.toLowerCase().includes(normalizedQuery) ||
        plainContent.includes(normalizedQuery)
      );
    });
  }, [notes, searchQuery, filterMode]);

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

  const handleSaveAndCloseNote = async () => {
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

  const handleNoteFormChange = (e) => {
    const { name, value } = e.target;
    setNoteFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleDeleteNote = async (noteId) => {
    if (!window.confirm('Are you sure you want to delete this note?')) {
      return;
    }

    setNotesError('');
    setOpenMenuId(null);
    try {
      await notesService.deleteNote(noteId);
      setNotes(notes.filter(n => n.id !== noteId));
      setSuccessMessage('Note deleted successfully');
    } catch (error) {
      setNotesError(error.message);
    }
  };

  const handleTogglePin = async (note) => {
    setNotesError('');
    setOpenMenuId(null);
    try {
      const updatedNote = await notesService.updateNote(note.id, note.title, note.content, !note.pinned, note.archived);
      setNotes(notes.map(n => n.id === updatedNote.id ? updatedNote : n));
      setSuccessMessage(updatedNote.pinned ? 'Note pinned' : 'Note unpinned');
    } catch (error) {
      setNotesError(error.message);
    }
  };

  const handleToggleArchive = async (note) => {
    setNotesError('');
    setOpenMenuId(null);
    try {
      const updatedNote = await notesService.updateNote(note.id, note.title, note.content, note.pinned && !note.archived ? note.pinned : false, !note.archived);
      setNotes(notes.map(n => n.id === updatedNote.id ? updatedNote : n));
      setSuccessMessage(updatedNote.archived ? 'Note archived' : 'Note restored');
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
              <button 
                type="button" 
                className={`mode-btn dashboard-nav-btn ${filterMode === 'all' ? 'active' : ''}`}
                onClick={() => setFilterMode('all')}
              >
                All Notes
              </button>
              <button 
                type="button" 
                className={`mode-btn dashboard-nav-btn ${filterMode === 'pinned' ? 'active' : ''}`}
                onClick={() => setFilterMode('pinned')}
              >
                Pinned
              </button>
              <button 
                type="button" 
                className={`mode-btn dashboard-nav-btn ${filterMode === 'archive' ? 'active' : ''}`}
                onClick={() => setFilterMode('archive')}
              >
                Archive
              </button>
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
                  <article
                    key={note.id}
                    className="note-card"
                    onClick={() => {
                      setOpenMenuId(null);
                      handleOpenNoteModal(note);
                    }}
                  >
                    <div className="note-card-head">
                      <span className="note-tag">{note.pinned ? '📌 PINNED' : 'NOTE'}</span>
                      <div className="note-card-head-meta">
                        <span className="note-time">
                          {new Date(note.created_at).toLocaleDateString()}
                        </span>
                        <div className="note-card-menu-container">
                          <button
                            type="button"
                            className="note-card-menu-btn"
                            onClick={(event) => {
                              event.stopPropagation();
                              setOpenMenuId(openMenuId === note.id ? null : note.id);
                            }}
                            title="More options"
                          >
                            ⋮
                          </button>
                          {openMenuId === note.id && (
                            <div className="note-card-dropdown">
                              <button
                                type="button"
                                className="dropdown-item"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  handleToggleArchive(note);
                                }}
                              >
                                {note.archived ? 'Restore' : 'Archive'}
                              </button>
                              <button
                                type="button"
                                className="dropdown-item dropdown-item-delete"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  handleDeleteNote(note.id);
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <h2>{note.title}</h2>
                    <div className="note-card-body" dangerouslySetInnerHTML={{ __html: note.content || '' }} />
                    <div className="note-card-bottom-actions">
                      <button
                        type="button"
                        className="note-card-action-btn"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleOpenNoteModal(note);
                          setOpenMenuId(null);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="note-card-action-btn"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleTogglePin(note);
                        }}
                      >
                        {note.pinned ? 'Unpin' : 'Pin'}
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
          <div
            className="modal-overlay"
            role="dialog"
            aria-modal="true"
            onClick={handleSaveAndCloseNote}
          >
            <div className="modal-card" onClick={(event) => event.stopPropagation()}>
              <div className="modal-header-row">
                <input
                  type="text"
                  name="title"
                  value={noteFormData.title}
                  onChange={handleNoteFormChange}
                  placeholder="Title"
                  className="modal-title-input"
                  required
                />
                <button type="button" className="modal-pin-btn" aria-label="Pin note" title="Pin note">
                  📌
                </button>
              </div>

              {notesError && (
                <div className="modal-error">
                  {notesError}
                </div>
              )}

              <form className="modal-form">
                <div
                  ref={editorRef}
                  className="rich-text-editor simple-editor"
                  contentEditable
                  suppressContentEditableWarning
                  onInput={(event) => {
                    const newContent = event.currentTarget.innerHTML;
                    setNoteFormData(prev => ({ ...prev, content: newContent }));
                  }}
                />

                <div className="modal-footer-row">
                  <div className="modal-icon-strip" aria-hidden="true">
                    <button type="button" className="modal-icon-btn">A</button>
                    <button type="button" className="modal-icon-btn">◔</button>
                    <button type="button" className="modal-icon-btn">🔔</button>
                    <button type="button" className="modal-icon-btn">👤+</button>
                    <button type="button" className="modal-icon-btn">🖼</button>
                    <button type="button" className="modal-icon-btn">📥</button>
                    <button type="button" className="modal-icon-btn">⋮</button>
                    <button type="button" className="modal-icon-btn">↶</button>
                    <button type="button" className="modal-icon-btn">↷</button>
                  </div>

                  <div className="modal-footer-right">
                    <span className="modal-edited-time">
                      {editingNote
                        ? `Edited at ${new Date(editingNote.updated_at || editingNote.created_at).toLocaleDateString()}`
                        : 'Edited just now'}
                    </span>
                    <button type="button" className="modal-close-text-btn" onClick={handleSaveAndCloseNote}>
                      Close
                    </button>
                  </div>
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
