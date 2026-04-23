import React, { useMemo, useState } from 'react';
import './App.css';
import { authService } from './services/authService.js';

const initialNotes = [
  {
    id: 'n1',
    title: 'Sprint Planning',
    content: 'Finalize API contracts for notes CRUD and estimate frontend dashboard tasks.',
    tag: 'Work',
    updatedAt: '2h ago'
  },
  {
    id: 'n2',
    title: 'Personal Learning',
    content: 'Review React state patterns for editor modal and optimistic updates.',
    tag: 'Study',
    updatedAt: 'Yesterday'
  },
  {
    id: 'n3',
    title: 'Mentor Checklist',
    content: 'Push feature branch, open PR with screenshots, include unit test coverage notes.',
    tag: 'Process',
    updatedAt: '3d ago'
  }
];

function App() {
  const [view, setView] = useState('auth');
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [notes] = useState(initialNotes);
  const [searchQuery, setSearchQuery] = useState('');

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
        note.content.toLowerCase().includes(normalizedQuery) ||
        note.tag.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [notes, searchQuery]);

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
      if (mode === 'login') {
        await authService.signIn(formData);
        setSuccessMessage('Signed in successfully.');
      } else {
        await authService.signUp(formData);
        setSuccessMessage('Account created. Check your email if confirmation is required.');
      }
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
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setView('auth');
      setMode('login');
      setFormData({ email: '', password: '' });
    }
  };

  if (view === 'dashboard') {
    return (
      <div className="dashboard-page">
        <section className="dashboard-shell">
          <aside className="dashboard-sidebar">
            <p className="auth-kicker">Notes Workspace</p>
            <h1>Dashboard</h1>
            <p className="dashboard-sidebar-copy">
              Keep your notes clean, searchable, and ready for your next PR update.
            </p>

            <nav className="dashboard-nav" aria-label="Dashboard sections">
              <button type="button" className="mode-btn dashboard-nav-btn active">All Notes</button>
              <button type="button" className="mode-btn dashboard-nav-btn">Pinned</button>
              <button type="button" className="mode-btn dashboard-nav-btn">Archive</button>
            </nav>

            <button type="button" className="submit-btn dashboard-primary-btn">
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
              {filteredNotes.map((note) => (
                <article key={note.id} className="note-card">
                  <div className="note-card-head">
                    <span className="note-tag">{note.tag}</span>
                    <span className="note-time">{note.updatedAt}</span>
                  </div>
                  <h2>{note.title}</h2>
                  <p>{note.content}</p>
                  <div className="note-card-actions">
                    <button type="button" className="mode-btn">Edit</button>
                    <button type="button" className="mode-btn">Delete</button>
                  </div>
                </article>
              ))}
            </section>
          </main>
        </section>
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
              onClick={() => setMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              className={`mode-btn ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => setMode('signup')}
            >
              Sign Up
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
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
