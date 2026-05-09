import React, { useMemo, useState, useEffect, useRef } from 'react';
import './App.css';
import { authService } from './services/authService.js';
import { notesService } from './services/notesService.js';
import { RELOAD_QUOTES } from './data/reloadQuotes.js';

const ROUTE_LOGIN = '#/login';
const ROUTE_DASHBOARD = '#/dashboard';

// eslint-disable-next-line sonarjs/cognitive-complexity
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
  const [, setAuthError] = useState('');
  const [filterMode, setFilterMode] = useState('all');
  const [openMenuId, setOpenMenuId] = useState(null);
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const savedSelectionRef = useRef(null);
  const linkPopoverRef = useRef(null);
  const linkControlRef = useRef(null);
  const [editHistory, setEditHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [textCaseMode, setTextCaseMode] = useState('normal'); // 'normal', 'uppercase', 'lowercase', 'capitalize'
  const [showLinkPopover, setShowLinkPopover] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkPopoverPosition, setLinkPopoverPosition] = useState({ top: 96, left: 24 });

  const reloadQuote = useMemo(
    // eslint-disable-next-line sonarjs/pseudo-random
    () => RELOAD_QUOTES[Math.floor(Math.random() * RELOAD_QUOTES.length)],
    []
  );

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
      const nextRoute = window.location.hash || ROUTE_LOGIN;
      if (nextRoute !== ROUTE_LOGIN && nextRoute !== ROUTE_DASHBOARD) {
        window.location.hash = ROUTE_LOGIN;
        setRoute(ROUTE_LOGIN);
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
        navigate(ROUTE_LOGIN);
        return;
      }

      setAuthError('');
      setAuthLoading(true);

      try {
        const profile = await authService.getProfile();
        setUser(profile);
        navigate(ROUTE_DASHBOARD);
      } catch (error) {
        localStorage.removeItem('authToken');
        setUser(null);
        setMode('login');
        setAuthError(error.message);
        navigate(ROUTE_LOGIN);
      } finally {
        setAuthLoading(false);
      }
    };

    validateToken();
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (route === ROUTE_DASHBOARD && !user) {
        navigate(ROUTE_LOGIN);
      }
      if (route === ROUTE_LOGIN && user) {
        navigate(ROUTE_DASHBOARD);
      }
    }
  }, [route, user, authLoading]);

  useEffect(() => {
    if (!showLinkPopover) {
      return undefined;
    }

    const handleOutsideClick = (event) => {
      if (linkControlRef.current && !linkControlRef.current.contains(event.target)) {
        handleCloseLinkPopover();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showLinkPopover]);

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
      // eslint-disable-next-line sonarjs/slow-regex
      const plainContent = note.content ? note.content.replace(/<[^>]+>/g, '').toLowerCase() : '';
      return (
        note.title.toLowerCase().includes(normalizedQuery) ||
        plainContent.includes(normalizedQuery)
      );
    });
  }, [notes, searchQuery, filterMode]);

  // Fetch notes when entering dashboard
  useEffect(() => {
    if (route === ROUTE_DASHBOARD) {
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
        setUser(result.user);
        navigate(ROUTE_DASHBOARD);
      } else {
        result = await authService.signUp({
          email: formData.email,
          password: formData.password,
          fullName: formData.fullName
        });
        if (result.requiresVerification) {
          setSuccessMessage('Check your email to confirm your account, then sign in.');
          setMode('login');
          setFormData({ email: formData.email, password: '', fullName: '' });
        } else {
          setSuccessMessage('Account created successfully.');
          setUser(result.user);
          navigate(ROUTE_DASHBOARD);
        }
      }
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
      navigate(ROUTE_LOGIN);
      setMode('login');
      setFormData({ email: '', password: '', fullName: '' });
      setNotes([]);
      setNoteFormData({ title: '', content: '' });
      setEditingNote(null);
      setShowNoteModal(false);
    }
  };

  // Add to edit history
  const addToHistory = (content) => {
    setEditHistory(prev => [...prev.slice(0, historyIndex + 1), content]);
    setHistoryIndex(prev => prev + 1);
  };

  const saveCurrentSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !editorRef.current) {
      savedSelectionRef.current = null;
      return;
    }

    const range = selection.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedSelectionRef.current = range.cloneRange();
    } else {
      savedSelectionRef.current = null;
    }
  };

  const restoreSavedSelection = () => {
    if (!editorRef.current) {
      return;
    }

    editorRef.current.focus();
    const selection = window.getSelection();
    selection.removeAllRanges();

    if (savedSelectionRef.current) {
      selection.addRange(savedSelectionRef.current);
      return;
    }

    const range = document.createRange();
    range.selectNodeContents(editorRef.current);
    range.collapse(false);
    selection.addRange(range);
  };

  const normalizeUrl = (value) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return '';
    }
    if (/^(https?:|mailto:|tel:|#)/i.test(trimmed)) {
      return trimmed;
    }
    return `https://${trimmed}`;
  };

  const getSelectionRect = () => {
    if (!savedSelectionRef.current) {
      return null;
    }

    const range = savedSelectionRef.current;
    const rect = range.getBoundingClientRect();
    if (rect && (rect.width > 0 || rect.height > 0)) {
      return rect;
    }

    const clientRects = range.getClientRects();
    if (clientRects && clientRects.length > 0) {
      return clientRects[0];
    }

    return null;
  };

  const positionLinkPopoverAboveSelection = () => {
    const popoverWidth = 300;
    const margin = 12;
    const rect = getSelectionRect();

    let left = 24;
    let top = 96;

    if (rect) {
      left = rect.left + Math.max(rect.width / 2, 8) - popoverWidth / 2;
      top = rect.top - 72;
    } else if (editorRef.current) {
      const editorRect = editorRef.current.getBoundingClientRect();
      left = editorRect.left + 16;
      top = editorRect.top + 16;
    }

    left = Math.max(margin, Math.min(left, window.innerWidth - popoverWidth - margin));
    top = Math.max(margin, top);

    setLinkPopoverPosition({ top, left });
  };

  const syncEditorContent = () => {
    if (!editorRef.current) {
      return;
    }
    const html = editorRef.current.innerHTML;
    setNoteFormData((prev) => ({ ...prev, content: html }));
    addToHistory(html);
  };

  // Undo handler
  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      const previousContent = editHistory[newIndex];
      setNoteFormData(prev => ({ ...prev, content: previousContent }));
      if (editorRef.current) {
        editorRef.current.innerHTML = previousContent;
      }
    }
  };

  // Redo handler
  const handleRedo = () => {
    if (historyIndex < editHistory.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      const nextContent = editHistory[newIndex];
      setNoteFormData(prev => ({ ...prev, content: nextContent }));
      if (editorRef.current) {
        editorRef.current.innerHTML = nextContent;
      }
    }
  };

  // Formatting functions
  const applyFormat = (command, value = null) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const handleHeading1 = () => applyFormat('formatBlock', '<h1>');
  const handleHeading2 = () => applyFormat('formatBlock', '<h2>');
  const handleBold = () => applyFormat('bold');
  const handleItalic = () => applyFormat('italic');
  const handleUnderline = () => applyFormat('underline');
  const handleStrikethrough = () => applyFormat('strikethrough');
  
  // Cycle through text case transformations
  const handleTextCaseToggle = () => {
    const selection = window.getSelection();
    if (selection.toString().length === 0) {
      alert('Please select text to transform');
      return;
    }

    const selectedText = selection.toString();
    let transformedText = '';
    let nextMode;

    switch (textCaseMode) {
      case 'uppercase':
        transformedText = selectedText.toLowerCase();
        nextMode = 'lowercase';
        break;
      case 'lowercase':
        transformedText = selectedText.charAt(0).toUpperCase() + selectedText.slice(1).toLowerCase();
        nextMode = 'capitalize';
        break;
      case 'capitalize':
        transformedText = selectedText;
        nextMode = 'normal';
        break;
      case 'normal':
      default:
        transformedText = selectedText.toUpperCase();
        nextMode = 'uppercase';
        break;
    }

    // Apply the transformation
    const range = selection.getRangeAt(0);
    range.deleteContents();
    range.insertNode(document.createTextNode(transformedText));
    selection.removeAllRanges();
    
    setTextCaseMode(nextMode);
    editorRef.current?.focus();
  };

  const handleLink = () => {
    saveCurrentSelection();
    positionLinkPopoverAboveSelection();
    setShowLinkPopover(true);
    setLinkUrl('');
  };

  const handleApplyLink = () => {
    const url = normalizeUrl(linkUrl);
    if (!url) {
      return;
    }

    restoreSavedSelection();

    const selection = window.getSelection();
    if (selection && selection.toString().trim()) {
      document.execCommand('createLink', false, url);
    } else {
      document.execCommand(
        'insertHTML',
        false,
        `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`
      );
    }

    setShowLinkPopover(false);
    setLinkUrl('');
    syncEditorContent();
  };

  const handleCloseLinkPopover = () => {
    setShowLinkPopover(false);
    setLinkUrl('');
    editorRef.current?.focus();
  };

  const handleAddImage = () => {
    saveCurrentSelection();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleUploadFile = (event) => {
    const file = event.target.files?.[0];
    if (!file || !editorRef.current) {
      return;
    }

    restoreSavedSelection();

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        document.execCommand('insertImage', false, reader.result);
        syncEditorContent();
      };
      reader.readAsDataURL(file);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    document.execCommand(
      'insertHTML',
      false,
      `<a href="${objectUrl}" download="${file.name}" target="_blank" rel="noopener noreferrer">${file.name}</a>`
    );
    syncEditorContent();
  };

  const handleOpenNoteModal = (note = null) => {
    if (note) {
      setEditingNote(note);
      setNoteFormData({ title: note.title, content: note.content });
      setEditHistory([note.content]);
      setHistoryIndex(0);
    } else {
      setEditingNote(null);
      setNoteFormData({ title: '', content: '' });
      setEditHistory(['']);
      setHistoryIndex(0);
    }
    setShowNoteModal(true);
  };

  const handleCloseNoteModal = () => {
    setShowNoteModal(false);
    setEditingNote(null);
    setNoteFormData({ title: '', content: '' });
    setShowLinkPopover(false);
    setLinkUrl('');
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

  const handleNoteContentLinkClick = (event) => {
    const linkElement = event.target.closest('a');
    if (!linkElement?.href) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    window.open(linkElement.href, '_blank', 'noopener,noreferrer');
  };

  if (authLoading) {
    return (
      <div className="quote-loading-screen">
        <div className="quote-loading-card">
          <p className="quote-loading-tag">Daily Vibe</p>
          <blockquote className="quote-loading-text">&quot;{reloadQuote}&quot;</blockquote>
        </div>
      </div>
    );
  }

  if (route === ROUTE_DASHBOARD && user) {
    return (
      <div className="dashboard-page">
        <section className="dashboard-shell">
          <aside className="dashboard-sidebar">
            <p className="auth-kicker">Notes Workspace</p>
            <h1>Dashboard</h1>
            <p className="dashboard-user-meta" style={{ color: '#9f9f9f', margin: '0.75rem 0 1rem', fontSize: '0.92rem', letterSpacing: '0.06em' }}>
              Signed in as {user.email || user.fullName || 'User'}
            </p>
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
              {(() => {
                if (isLoadingNotes) {
                  return (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: '#b8b8b8' }}>
                      Loading notes...
                    </div>
                  );
                }
                if (notesError) {
                  return (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: '#ff6b6b' }}>
                      {notesError}
                    </div>
                  );
                }
                if (filteredNotes.length === 0) {
                  return (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: '#b8b8b8' }}>
                      No notes yet. Create your first note to get started.
                    </div>
                  );
                }
                return filteredNotes.map((note) => (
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
                    <div
                      className="note-card-body"
                      onClick={handleNoteContentLinkClick}
                      dangerouslySetInnerHTML={{ __html: note.content || '' }}
                    />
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
                ));
              })()}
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
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf,.doc,.docx,.txt,.rtf,.xlsx,.xls,.ppt,.pptx"
                  className="hidden-file-input"
                  onChange={handleUploadFile}
                />
                <div
                  ref={editorRef}
                  className="rich-text-editor simple-editor"
                  contentEditable
                  suppressContentEditableWarning
                  onClick={(event) => {
                    const linkElement = event.target.closest('a');
                    if (linkElement?.href) {
                      event.preventDefault();
                      window.open(linkElement.href, '_blank', 'noopener,noreferrer');
                      return;
                    }

                    if (showLinkPopover) {
                      handleCloseLinkPopover();
                    }
                  }}
                  onInput={(event) => {
                    const newContent = event.currentTarget.innerHTML;
                    setNoteFormData(prev => ({ ...prev, content: newContent }));
                    addToHistory(newContent);
                  }}
                />

                <div className="modal-footer-row">
                  <div className="modal-icon-strip" aria-hidden="false">
                    <div className="modal-toolbar-row">
                      <button type="button" className="modal-icon-btn" onClick={handleHeading1} title="Heading 1">H1</button>
                      <button type="button" className="modal-icon-btn" onClick={handleHeading2} title="Heading 2">H2</button>
                      <button type="button" className="modal-icon-btn" onClick={handleTextCaseToggle} title="Toggle text case (UPPERCASE → lowercase → Capitalize)">Aa</button>
                      <button type="button" className="modal-icon-btn" onClick={handleBold} title="Bold"><strong>B</strong></button>
                      <button type="button" className="modal-icon-btn" onClick={handleItalic} title="Italic"><em>I</em></button>
                      <button type="button" className="modal-icon-btn" onClick={handleUnderline} title="Underline"><u>U</u></button>
                      <button type="button" className="modal-icon-btn" onClick={handleStrikethrough} title="Strikethrough"><s>S</s></button>
                    </div>

                    <div className="modal-toolbar-row">
                      <div className="modal-link-control" ref={linkControlRef}>
                        <button
                          type="button"
                          className="modal-icon-btn"
                          onMouseDown={(event) => {
                            event.preventDefault();
                            saveCurrentSelection();
                          }}
                          onClick={handleLink}
                          title="Add link"
                        >
                          🔗
                        </button>
                        {showLinkPopover && (
                          <div
                            ref={linkPopoverRef}
                            className="link-popover"
                            style={{ top: `${linkPopoverPosition.top}px`, left: `${linkPopoverPosition.left}px` }}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <span className="link-popover-icon">🔗</span>
                            <input
                              type="text"
                              value={linkUrl}
                              onChange={(event) => setLinkUrl(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                  event.preventDefault();
                                  handleApplyLink();
                                }
                                if (event.key === 'Escape') {
                                  event.preventDefault();
                                  handleCloseLinkPopover();
                                }
                              }}
                              placeholder="Type or paste a link"
                              className="link-popover-input"
                              autoFocus
                            />
                            <button
                              type="button"
                              className="link-popover-apply"
                              onClick={handleApplyLink}
                              disabled={!linkUrl.trim()}
                            >
                              Apply
                            </button>
                          </div>
                        )}
                      </div>
                      <button type="button" className="modal-icon-btn" onClick={handleAddImage} title="Add image">🖼</button>
                      <button type="button" className="modal-icon-btn" onClick={handleUndo} title="Undo" disabled={historyIndex <= 0}>↶</button>
                      <button type="button" className="modal-icon-btn" onClick={handleRedo} title="Redo" disabled={historyIndex >= editHistory.length - 1}>↷</button>
                    </div>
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
