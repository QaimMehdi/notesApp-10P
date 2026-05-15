import React, { useMemo, useState, useEffect, useRef } from 'react';
import './App.css';
import { authService } from './services/authService.js';
import { notesService } from './services/notesService.js';
import { RELOAD_QUOTES } from './data/reloadQuotes.js';
import { useAuth } from './hooks/useAuth.js';
import { useNotes } from './hooks/useNotes.js';
import { useSocket } from './hooks/useSocket.js';

const ROUTE_LOGIN = '#/login';
const ROUTE_DASHBOARD = '#/dashboard';

/**
 * App Component - Entry point of the application.
 */
function App() {
  const [route, setRoute] = useState(window.location.hash || '#/login');
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({ email: '', password: '', fullName: '' });
  const [errorMessage, setErrorMessage] = useState('');
  
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [noteFormData, setNoteFormData] = useState({ title: '', content: '' });
  const [openMenuId, setOpenMenuId] = useState(null);
  const editorRef = useRef(null);
  const importFileInputRef = useRef(null);
  const savedSelectionRef = useRef(null);
  const linkPopoverRef = useRef(null);
  const linkControlRef = useRef(null);
  const [showLinkPopover, setShowLinkPopover] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkPopoverPosition, setLinkPopoverPosition] = useState({ top: 96, left: 24 });
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // --- Helpers ---
  const navigate = (nextRoute) => {
    window.location.hash = nextRoute;
    setRoute(nextRoute);
  };

  // --- Custom Hooks ---
  const { user, setUser, authLoading, signOut } = useAuth(navigate, ROUTE_LOGIN, ROUTE_DASHBOARD);
  const {
    notes, setNotes, searchQuery, setSearchQuery, isLoadingNotes, notesError, setNotesError,
    filterMode, setFilterMode, fetchNotes, filteredNotes
  } = useNotes(route, ROUTE_DASHBOARD);
  const { socketConnected } = useSocket(user, setNotes, setNotesError, fetchNotes);

  const reloadQuote = useMemo(
    // eslint-disable-next-line sonarjs/pseudo-random
    () => RELOAD_QUOTES[Math.floor(Math.random() * RELOAD_QUOTES.length)],
    []
  );

  // --- Lifecycle Effects ---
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
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (showNoteModal && editorRef.current) {
      requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.innerHTML = noteFormData.content || '';
          editorRef.current.focus();
          const range = document.createRange();
          const sel = window.getSelection();
          range.selectNodeContents(editorRef.current);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
        }
      });
    }
  }, [showNoteModal, editingNote?.id]);

  useEffect(() => {
    if (!showLinkPopover) return undefined;
    const handleOutsideClick = (event) => {
      if (linkControlRef.current && !linkControlRef.current.contains(event.target)) {
        setShowLinkPopover(false); setLinkUrl(''); editorRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showLinkPopover]);

  const modeContent = useMemo(() => ({
    login: { title: 'Sign In', subtitle: 'Access your account with speed and clarity.', action: 'Enter' },
    signup: { title: 'Create Account', subtitle: 'Register now and start managing your notes.', action: 'Join' }
  }), []);

  // --- Auth Handlers ---
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    try {
      if (mode === 'login') {
        const result = await authService.signIn(formData);
        setUser(result.user);
        navigate(ROUTE_DASHBOARD);
      } else {
        const result = await authService.signUp(formData);
        if (result.requiresVerification) {
          setMode('login');
          setFormData({ email: formData.email, password: '', fullName: '' });
        } else {
          setUser(result.user);
          navigate(ROUTE_DASHBOARD);
        }
      }
    } catch (error) { setErrorMessage(error.message); }
  };

  const handleSignOut = async () => {
    if (await signOut()) {
      navigate(ROUTE_LOGIN);
      setMode('login');
      setNotes([]);
    }
  };

  // --- Note Management Handlers ---
  const handleExportNotes = async () => {
    setIsExporting(true); setNotesError('');
    try { await notesService.exportNotes(); } catch (error) { setNotesError(error.message); }
    finally { setIsExporting(false); }
  };

  const handleImportNotes = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsImporting(true); setNotesError('');
    try {
      const fileContent = await file.text();
      await notesService.importNotes(fileContent);
      await fetchNotes();
    } catch (error) { setNotesError(error.message); }
    finally { setIsImporting(false); }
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

  const handleSaveAndCloseNote = async () => {
    if (!noteFormData.title.trim()) { setNotesError('Title required'); return; }
    try {
      if (editingNote) {
        const updated = await notesService.updateNote(editingNote.id, noteFormData.title, noteFormData.content);
        setNotes(notes.map(n => n.id === updated.id ? updated : n));
      } else {
        const created = await notesService.createNote(noteFormData.title, noteFormData.content);
        setNotes([created, ...notes]);
      }
      setShowNoteModal(false); setEditingNote(null);
    } catch (error) { setNotesError(error.message); }
  };

  const handleTogglePin = async (n) => {
    try {
      const up = await notesService.updateNote(n.id, n.title, n.content, !n.pinned, n.archived);
      setNotes(notes.map(item => item.id === up.id ? up : item));
    } catch (err) { setNotesError(err.message); }
  };

  const handleToggleArchive = async (n) => {
    try {
      const up = await notesService.updateNote(n.id, n.title, n.content, n.pinned && !n.archived ? n.pinned : false, !n.archived);
      setNotes(notes.map(item => item.id === up.id ? up : item));
    } catch (err) { setNotesError(err.message); }
  };

  const handleConfirmDelete = async (id) => {
    if (!window.confirm('Delete this note?')) return;
    try {
      await notesService.deleteNote(id);
      setNotes(notes.filter(it => it.id !== id));
    } catch (err) { setNotesError(err.message); }
  };

  // --- Editor Helpers ---
  const applyFormat = (cmd, val = null) => { document.execCommand(cmd, false, val); editorRef.current?.focus(); };
  
  const handleLink = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
      const rect = savedSelectionRef.current.getBoundingClientRect();
      const left = Math.max(12, Math.min(rect.left + rect.width / 2 - 150, window.innerWidth - 312));
      setLinkPopoverPosition({ top: rect.top - 72, left });
      setShowLinkPopover(true); setLinkUrl('');
    }
  };

  const handleApplyLink = () => {
    let url = linkUrl.trim();
    if (!url || !editorRef.current) return;
    if (!/^(https?:|mailto:|tel:|#)/i.test(url)) url = `https://${url}`;
    
    editorRef.current.focus();
    const sel = window.getSelection();
    sel.removeAllRanges();
    if (savedSelectionRef.current) sel.addRange(savedSelectionRef.current);
    if (sel.toString().trim()) { document.execCommand('createLink', false, url); }
    else { document.execCommand('insertHTML', false, `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`); }
    setShowLinkPopover(false); setLinkUrl('');
  };

  // --- Sub-Renderers ---
  const renderDashboardGrid = () => {
    if (isLoadingNotes) return <div className="grid-notice">Loading...</div>;
    if (notesError) return <div className="grid-notice error">{notesError}</div>;
    if (filteredNotes.length === 0) return <div className="grid-notice">Empty.</div>;
    return filteredNotes.map(note => (
      <article key={note.id} className="note-card" onClick={() => { setOpenMenuId(null); handleOpenNoteModal(note); }}>
        <div className="note-card-head">
          <span className="note-tag">{note.pinned ? '📌 PINNED' : 'NOTE'}</span>
          <div className="note-card-head-meta">
            <span className="note-time">{new Date(note.created_at).toLocaleDateString()}</span>
            <div className="note-card-menu-container">
              <button type="button" className="note-card-menu-btn" onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === note.id ? null : note.id); }}>⋮</button>
              {openMenuId === note.id && (
                <div className="note-card-dropdown">
                  <button type="button" className="dropdown-item" onClick={(e) => { e.stopPropagation(); handleToggleArchive(note); }}>{note.archived ? 'Restore' : 'Archive'}</button>
                  <button type="button" className="dropdown-item dropdown-item-delete" onClick={(e) => { e.stopPropagation(); handleConfirmDelete(note.id); }}>Delete</button>
                </div>
              )}
            </div>
          </div>
        </div>
        <h2>{note.title}</h2>
        <div className="note-card-body" dangerouslySetInnerHTML={{ __html: note.content || '' }} />
        <div className="note-card-bottom-actions">
          <button type="button" className="note-card-action-btn" onClick={(e) => { e.stopPropagation(); handleOpenNoteModal(note); }}>Edit</button>
          <button type="button" className="note-card-action-btn" onClick={(e) => { e.stopPropagation(); handleTogglePin(note); }}>{note.pinned ? 'Unpin' : 'Pin'}</button>
        </div>
      </article>
    ));
  };

  if (authLoading) return <div className="quote-loading-screen"><div className="quote-loading-card"><blockquote>{reloadQuote}</blockquote></div></div>;

  if (route === ROUTE_DASHBOARD && user) {
    const syncStatusClass = socketConnected ? 'status-live' : 'status-offline';
    return (
      <div className="dashboard-page">
        <section className="dashboard-shell">
          <aside className="dashboard-sidebar">
            <h1>Dashboard</h1>
            <nav className="dashboard-nav">
              <button type="button" className={`mode-btn ${filterMode === 'all' ? 'active' : ''}`} onClick={() => setFilterMode('all')}>All</button>
              <button type="button" className={`mode-btn ${filterMode === 'pinned' ? 'active' : ''}`} onClick={() => setFilterMode('pinned')}>Pinned</button>
              <button type="button" className={`mode-btn ${filterMode === 'archive' ? 'active' : ''}`} onClick={() => setFilterMode('archive')}>Archive</button>
            </nav>
            <button type="button" className="submit-btn" onClick={() => handleOpenNoteModal()}>+ New Note</button>
            <div className="dashboard-export-import">
              <input ref={importFileInputRef} type="file" className="hidden-file-input" onChange={handleImportNotes} />
              <button type="button" className="mode-btn" onClick={handleExportNotes} disabled={isExporting}>Export</button>
              <button type="button" className="mode-btn" onClick={() => importFileInputRef.current?.click()} disabled={isImporting}>Import</button>
            </div>
            <div className="dashboard-stats">
              <article><p>Total</p><strong>{notes.length}</strong></article>
              <article><p>Live</p><strong className={syncStatusClass}>{socketConnected ? '●' : '○'}</strong></article>
            </div>
          </aside>
          <main className="dashboard-main">
            <header className="dashboard-topbar">
              <input type="text" className="dashboard-search" placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              <button type="button" className="mode-btn" onClick={handleSignOut}>Logout</button>
            </header>
            <section className="dashboard-grid">{renderDashboardGrid()}</section>
          </main>
        </section>
        {showNoteModal && (
          <div className="modal-overlay" onClick={handleSaveAndCloseNote}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <input type="text" value={noteFormData.title} onChange={(e) => setNoteFormData(p => ({ ...p, title: e.target.value }))} className="modal-title-input" />
              <div ref={editorRef} className="rich-text-editor simple-editor" contentEditable suppressContentEditableWarning onInput={(e) => { 
                setNoteFormData(p => ({ ...p, content: e.currentTarget.innerHTML }));
              }} />
              <div className="modal-footer-row">
                <div className="modal-icon-strip">
                  <button type="button" className="modal-icon-btn" onClick={() => applyFormat('bold')}>B</button>
                  <button type="button" className="modal-icon-btn" onClick={() => applyFormat('italic')}>I</button>
                  <button type="button" className="modal-icon-btn" onClick={handleLink}>🔗</button>
                </div>
                {showLinkPopover && (
                  <div ref={linkPopoverRef} className="link-popover" style={{ top: `${linkPopoverPosition.top}px`, left: `${linkPopoverPosition.left}px` }}>
                    <input type="text" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} autoFocus />
                    <button type="button" onClick={handleApplyLink}>Apply</button>
                  </div>
                )}
                <button type="button" onClick={handleSaveAndCloseNote}>Close</button>
              </div>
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
          <h1>{modeContent[mode].title}</h1>
          <div className="auth-mode-switch">
            <button type="button" className={`mode-btn ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>Login</button>
            <button type="button" className={`mode-btn ${mode === 'signup' ? 'active' : ''}`} onClick={() => setMode('signup')}>Sign Up</button>
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'signup' && <input name="fullName" type="text" placeholder="Full Name" onChange={handleInputChange} required />}
            <input name="email" type="email" placeholder="Email" onChange={handleInputChange} required />
            <input name="password" type="password" placeholder="Password" onChange={handleInputChange} minLength={6} required />
            <button type="submit" className="submit-btn">{modeContent[mode].action}</button>
          </form>
          {errorMessage && <p className="feedback error">{errorMessage}</p>}
        </div>
      </section>
    </div>
  );
}

export default App;
