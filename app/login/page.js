'use client';
// app/login/page.js - login screen
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      const next = params.get('next');
      router.push(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
      router.refresh();
    } else {
      setError(data.error || 'Login failed');
    }
  }

  return (
    <form className="login-card" onSubmit={submit}>
      <div className="login-card-heading">
        <span className="login-welcome">TEAM WORKSPACE</span>
        <h1>Welcome back</h1>
        <p className="login-sub">Sign in to access your feedback workspace.</p>
      </div>

      {error && <div className="login-error" role="alert">{error}</div>}

      <label htmlFor="u">Username</label>
      <input id="u" autoComplete="username" value={username}
             onChange={(e) => setUsername(e.target.value)} placeholder="Enter your username" />

      <label htmlFor="p">Password</label>
      <div className="pw">
        <input id="p" type={show ? 'text' : 'password'} autoComplete="current-password" value={password}
               onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" />
        <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>
          {show ? 'Hide' : 'Show'}
        </button>
      </div>

      <button className="login-btn" type="submit" disabled={busy || !username || !password}>
        <span>{busy ? 'Signing in...' : 'Sign in'}</span>
        <span className="login-btn-arrow" aria-hidden="true">→</span>
      </button>
      <div className="login-secure"><span aria-hidden="true">✓</span> Secure sign-in for your support team</div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="login-page">
      <aside className="login-side">
        <div className="login-brand">
          <div className="login-logo">U</div>
          <span><strong>UniCash</strong><small>Customer feedback</small></span>
        </div>

        <div className="login-hero-copy">
          <div className="login-eyebrow"><span /> CUSTOMER FEEDBACK PORTAL</div>
          <h2>Every conversation can move us forward.</h2>
          <p>Bring customer calls, service issues, and ideas together in one clear place.</p>
          <div className="login-benefits">
            <span><i>✓</i> Capture customer voices</span>
            <span><i>✓</i> Find what needs attention</span>
            <span><i>✓</i> Share insights with your team</span>
          </div>
        </div>

        <div className="login-visual" aria-hidden="true">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="visual-core"><span>U</span><i /></div>
          <div className="visual-caption"><span className="caption-dot" /> LISTEN <b>·</b> UNDERSTAND <b>·</b> IMPROVE</div>
        </div>

        <div className="login-side-foot">
          <span>Atlas Computer Technology</span>
          <span>UniCash Support</span>
        </div>
      </aside>
      <div className="login-main">
        <Suspense fallback={null}><LoginForm /></Suspense>
      </div>
    </div>
  );
}
