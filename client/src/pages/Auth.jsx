import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Icon, useUI } from '../ui.jsx';

const safeNext = (n) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/');

function Field({ id, label, error, ...props }) {
  return (
    <div className={`field ${error ? 'invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <input className="input" id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-err` : undefined} {...props} />
      {error && <span className="err" id={`${id}-err`}>{error}</span>}
    </div>
  );
}

export function Login() {
  const { setUser } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { user } = await api('/auth/login', { method: 'POST', body: { email, password } });
      setUser(user);
      nav(safeNext(params.get('next')), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  };
  return (
    <form className="authbox panel" onSubmit={submit} noValidate>
      <h1>Log in</h1>
      <p className="muted">Use the @illinois.edu email you signed up with.</p>
      {error && <div className="banner bad" role="alert"><Icon.alert /><span>{error}</span></div>}
      <Field id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="netid@illinois.edu" required />
      <Field id="password" label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <button className="btn" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      <p className="small muted">New to MoveOut? <Link to={`/signup${params.get('next') ? `?next=${encodeURIComponent(params.get('next'))}` : ''}`}>Create an account</Link></p>
    </form>
  );
}

export function Signup() {
  const { setUser } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setFields({ ...fields, [k]: undefined }); };
  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.name.trim()) errs.name = 'Add your name.';
    if (!/^[^@\s]+@illinois\.edu$/i.test(f.email.trim())) errs.email = 'Use your @illinois.edu email address.';
    if (f.password.length < 8) errs.password = 'Use at least 8 characters.';
    setFields(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setError('');
    try {
      const r = await api('/auth/signup', { method: 'POST', body: f });
      setUser(r.user);
      setSent({ email: r.user.email, devVerifyUrl: r.devVerifyUrl });
    } catch (err) {
      setError(err.message);
      setFields(err.fields);
    } finally { setBusy(false); }
  };
  if (sent) {
    return (
      <div className="authbox panel">
        <h1>Check your inbox</h1>
        <p>We sent a verification link to <b>{sent.email}</b>. Open it to start posting and messaging. The link works for 24 hours.</p>
        {sent.devVerifyUrl && <div className="banner info"><Icon.alert /><span>Development mode: no email server is set up, so here is your link. <a href={sent.devVerifyUrl}>Verify my email</a></span></div>}
        <button className="btn ghost" onClick={() => nav(safeNext(params.get('next')))}>Browse while you wait</button>
      </div>
    );
  }
  return (
    <form className="authbox panel" onSubmit={submit} noValidate>
      <h1>Create your account</h1>
      <p className="muted">MoveOut is for UIUC students. We email a link to your @illinois.edu address to confirm it's yours.</p>
      {error && !Object.keys(fields || {}).length && <div className="banner bad" role="alert"><Icon.alert /><span>{error}</span></div>}
      <Field id="name" label="Name buyers will see" autoComplete="name" value={f.name} onChange={set('name')} error={fields?.name} placeholder="e.g. Priya S." />
      <Field id="email" label="@illinois.edu email" type="email" autoComplete="email" value={f.email} onChange={set('email')} error={fields?.email} placeholder="netid@illinois.edu" />
      <Field id="password" label="Password" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} error={fields?.password} />
      <span className="hint">At least 8 characters.</span>
      <button className="btn" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      <p className="small muted">Already have an account? <Link to="/login">Log in</Link></p>
    </form>
  );
}

export function Verify() {
  const [params] = useSearchParams();
  const { setUser } = useAuth();
  const { toast } = useUI();
  const nav = useNavigate();
  const [state, setState] = useState({ status: 'working' });
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return; // StrictMode runs effects twice in development; tokens are single-use
    ran.current = true;
    api('/auth/verify', { method: 'POST', body: { token: params.get('token') || '' } })
      .then(({ user }) => {
        setUser(user);
        toast('Email confirmed. You can post and message now.');
        nav('/', { replace: true });
      })
      .catch((err) => setState({ status: 'error', message: err.message }));
  }, [params, setUser, toast, nav]);
  return (
    <div className="authbox panel">
      {state.status === 'working'
        ? <><h1>Confirming your email…</h1><div className="bar"><i style={{ width: '60%' }} /></div></>
        : <><h1>That link didn't work</h1><p className="muted">{state.message}</p><Link className="btn" to="/">Go to MoveOut</Link></>}
    </div>
  );
}
