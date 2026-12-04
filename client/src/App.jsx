import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { api } from './api.js';
import { Icon, useUI } from './ui.jsx';
import { initials } from './constants.js';
import Browse from './pages/Browse.jsx';
import Detail from './pages/Detail.jsx';
import Sell from './pages/Sell.jsx';
import Inbox from './pages/Inbox.jsx';
import Mine from './pages/Mine.jsx';
import { Login, Signup, Verify } from './pages/Auth.jsx';

function useUnreadCount(user) {
  const [count, setCount] = useState(0);
  const loc = useLocation();
  useEffect(() => {
    if (!user) { setCount(0); return undefined; }
    let alive = true;
    const load = () => api('/conversations/unread-count').then((r) => alive && setCount(r.count)).catch(() => {});
    load();
    const t = setInterval(load, 15000);
    window.addEventListener('moveout:inbox', load);
    return () => { alive = false; clearInterval(t); window.removeEventListener('moveout:inbox', load); };
  }, [user, loc.pathname]);
  return count;
}

function Header() {
  const { user, logout } = useAuth();
  const unread = useUnreadCount(user);
  const nav = useNavigate();
  const [params] = useSearchParams();
  const loc = useLocation();
  const [q, setQ] = useState(params.get('q') || '');
  useEffect(() => { if (loc.pathname === '/') setQ(params.get('q') || ''); }, [params, loc.pathname]);
  const submit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(loc.pathname === '/' ? params : undefined);
    if (q.trim()) next.set('q', q.trim()); else next.delete('q');
    nav(`/?${next}`);
  };
  return (
    <header className="top">
      <div className="wrap">
        <Link className="logo" to="/" aria-label="MoveOut home"><span className="mark"><Icon.box /></span>MoveOut</Link>
        <form className="search" role="search" onSubmit={submit}>
          <Icon.search />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search desks, mini-fridges, textbooks…" aria-label="Search listings" autoComplete="off" />
        </form>
        <nav className="main" aria-label="Main">
          <NavLink to="/" end>Browse</NavLink>
          {user && <NavLink to="/messages">Messages{unread > 0 && <span className="badge-n" aria-label={`${unread} unread`}>{unread}</span>}</NavLink>}
          {user && <NavLink to="/mine">My listings</NavLink>}
          <NavLink to="/sell" className="sell">Sell an item</NavLink>
        </nav>
        {user ? (
          <div className="me">
            <span className="av" aria-hidden="true">{initials(user.name)}</span>
            <span className="who"><b>{user.name}</b><br /><span className="muted">{user.verified ? 'Verified @illinois.edu' : 'Email not confirmed'}</span></span>
            <button className="btn text sm" onClick={async () => { await logout(); nav('/'); }}>Log out</button>
          </div>
        ) : (
          <div className="me">
            <Link className="btn ghost sm" to="/login">Log in</Link>
            <Link className="btn sm" to="/signup">Sign up</Link>
          </div>
        )}
      </div>
    </header>
  );
}

function VerifyBanner() {
  const { user } = useAuth();
  const { toast } = useUI();
  const [devLink, setDevLink] = useState(null);
  if (!user || user.verified) return null;
  const resend = async () => {
    try {
      const r = await api('/auth/resend', { method: 'POST' });
      setDevLink(r.devVerifyUrl || null);
      toast(`We sent a new verification link to ${user.email}.`);
    } catch (e) { toast(e.message); }
  };
  return (
    <div className="wrap" style={{ marginTop: 14 }}>
      <div className="banner warn" role="status">
        <Icon.alert />
        <span style={{ flex: 1 }}><b>Confirm your email to post and message.</b> We sent a link to {user.email}. You can browse in the meantime.
          {devLink && <> Development link: <a href={devLink}>verify now</a>.</>}</span>
        <button className="btn ghost sm" onClick={resend}>Resend link</button>
      </div>
    </div>
  );
}

// Pages that need an account send signed-out visitors to log in, then back.
function RequireUser({ children }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (user === undefined) return <p className="muted" style={{ padding: 24 }}>Loading…</p>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return children;
}

export default function App() {
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <>
      <a className="skip" href="#app">Skip to main content</a>
      <Header />
      <VerifyBanner />
      <main className="wrap" id="app" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Browse />} />
          <Route path="/item/:id" element={<Detail />} />
          <Route path="/sell" element={<RequireUser><Sell /></RequireUser>} />
          <Route path="/sell/:id" element={<RequireUser><Sell /></RequireUser>} />
          <Route path="/messages" element={<RequireUser><Inbox /></RequireUser>} />
          <Route path="/messages/:id" element={<RequireUser><Inbox /></RequireUser>} />
          <Route path="/mine" element={<RequireUser><Mine /></RequireUser>} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="*" element={<div className="empty"><h3>Page not found</h3><Link className="btn" to="/">Back to Browse</Link></div>} />
        </Routes>
      </main>
      <footer className="foot"><div className="wrap"><p>MoveOut · CS 409 by Team Stackers. Only verified @illinois.edu students can post and message. Meet in a public campus spot for pickups, and never pay outside the agreed price or share verification codes.</p></div></footer>
    </>
  );
}
