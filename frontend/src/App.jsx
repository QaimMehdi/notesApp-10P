import React, { useMemo, useState } from 'react';
import './App.css';
import { authService } from './services/authService.js';

function App() {
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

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
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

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
