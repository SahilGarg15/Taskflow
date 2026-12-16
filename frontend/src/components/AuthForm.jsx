import { useEffect, useState } from 'react';
import { apiRequest } from '../api.js';

export default function AuthForm({ onAuthenticated }) {
  const [mode, setMode] = useState(() => (
    window.location.hash === '#/register' ? 'register' : 'login'
  ));
  const [form, setForm] = useState({ email: '', name: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function navigateToMode(nextMode) {
    const path = nextMode === 'register' ? '#/register' : '#/login';
    window.history.pushState({ taskflowAuth: true }, '', path);
    setMode(nextMode);
    setError('');
  }

  useEffect(() => {
    function syncMode() {
      setMode(window.location.hash === '#/register' ? 'register' : 'login');
      setError('');
    }

    window.addEventListener('popstate', syncMode);
    return () => window.removeEventListener('popstate', syncMode);
  }, []);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    if (mode === 'register' && form.password !== form.confirmPassword) {
      setError('Your password and confirmation do not match.');
      return;
    }
    setBusy(true);
    setError('');

    try {
      if (mode === 'register') {
        await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            email: form.email.trim(),
            name: form.name.trim(),
            password: form.password,
          }),
        });
      }

      const login = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: form.email.trim(), password: form.password }),
      });
      await onAuthenticated(login.accessToken);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const registering = mode === 'register';

  return (
    <main className="auth-page">
      <div className="auth-aside">
        <a className="brand brand-on-dark" href="/">
          <span className="brand-mark">T</span>
          <span>taskflow<span className="brand-light">lite</span></span>
        </a>
        <div className="auth-pitch">
          <p className="eyebrow eyebrow-light">LESS CHAOS. MORE PROGRESS.</p>
          <h1>Make good work<br />flow together.</h1>
          <p>Bring your projects, tasks, and team conversations into one calm workspace.</p>
          <div className="pitch-checks">
            <span><i>✓</i> Plan projects with your team</span>
            <span><i>✓</i> Track work from start to done</span>
            <span><i>✓</i> Keep decisions close to the task</span>
          </div>
        </div>
        <div className="auth-aside-foot">A simple workspace for meaningful work.</div>
      </div>

      <section className="auth-panel">
        <div className="auth-mobile-brand brand">
          <span className="brand-mark">T</span>
          <span>taskflow<span className="brand-light">lite</span></span>
        </div>
        <div className="auth-form-wrap">
          <p className="eyebrow">{registering ? 'GET STARTED' : 'WELCOME BACK'}</p>
          <h2>{registering ? 'Create your account' : 'Sign in to TaskFlow'}</h2>
          <p className="auth-subtitle">
            {registering ? 'Create a workspace and start moving work forward.' : 'Pick up where you left off.'}
          </p>

          <form onSubmit={submit} className="form-stack">
            {registering && (
              <label className="field">
                <span>Your name</span>
                <input
                  autoComplete="name"
                  name="name"
                  value={form.name}
                  onChange={update}
                  placeholder="e.g. Alex Morgan"
                  minLength="2"
                  maxLength="100"
                  required
                />
              </label>
            )}
            <label className="field">
              <span>Email address</span>
              <input
                autoComplete="email"
                name="email"
                type="email"
                value={form.email}
                onChange={update}
                placeholder="you@example.com"
                maxLength="254"
                required
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                autoComplete={registering ? 'new-password' : 'current-password'}
                name="password"
                type="password"
                value={form.password}
                onChange={update}
                placeholder={registering ? 'At least 8 characters' : 'Enter your password'}
                minLength={registering ? '8' : undefined}
                maxLength="72"
                required
              />
              {registering && <small>Use at least 8 characters with a letter and a number.</small>}
            </label>
            {registering && (
              <label className="field">
                <span>Confirm password</span>
                <input
                  autoComplete="new-password"
                  name="confirmPassword"
                  type="password"
                  value={form.confirmPassword}
                  onChange={update}
                  placeholder="Enter your password again"
                  minLength="8"
                  maxLength="72"
                  required
                />
              </label>
            )}
            {error && <div className="notice notice-error" role="alert">{error}</div>}
            <button className="button button-primary button-wide" type="submit" disabled={busy}>
              {busy && <span className="spinner spinner-small" />}
              {busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}
              {!busy && <span aria-hidden="true">→</span>}
            </button>
          </form>
          <p className="auth-switch-prompt">
            {registering ? 'Already have an account?' : 'New to TaskFlow?'}
            {' '}
            <button
              className="text-button"
              type="button"
              onClick={() => navigateToMode(registering ? 'login' : 'register')}
            >{registering ? 'Sign in' : 'Create an account'}</button>
          </p>
          <p className="auth-privacy">Your account is protected with encrypted password hashing.</p>
        </div>
      </section>
    </main>
  );
}
