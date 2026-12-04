import { Suspense, lazy, useEffect, useRef, useState } from 'react';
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
import Admin from './pages/Admin.jsx';
import { Login, Signup } from './pages/Auth.jsx';

// Loaded on its own so the app pages don't download the landing page's animation library.
const Landing = lazy(() => import('./pages/Landing.jsx'));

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
  const urlQ = loc.pathname === '/browse' ? params.get('q') || '' : '';
  // Follow the URL (back button, clearing the search chip), but never undo what is being typed:
  // "desk " and "desk" are the same search.
  useEffect(() => { if (loc.pathname === '/browse') setQ((cur) => (cur.trim() === urlQ ? cur : urlQ)); }, [urlQ, loc.pathname]);

  const search = (text, now) => {
    const value = text.trim();
    if (loc.pathname === '/browse' && value === urlQ) return;
    if (loc.pathname !== '/browse' && !value && !now) return; // emptying the box elsewhere shouldn't jump to Browse
    const next = new URLSearchParams(loc.pathname === '/browse' ? params : undefined);
    if (value) next.set('q', value); else next.delete('q');
    // While typing on Browse, replace the history entry so Back doesn't step through every letter.
    nav(`/browse?${next}`, { replace: loc.pathname === '/browse' && !now });
  };
  // Search as you type: results update a moment after the last keystroke. Enter searches at once.
  useEffect(() => {
    const t = setTimeout(() => search(q), 250);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = (e) => { e.preventDefault(); search(q, true); };

  // Phones: the links and account sit behind a menu button so the bar stays one row plus search.
  const [menu, setMenu] = useState(false);
  const headerRef = useRef(null);
  useEffect(() => { setMenu(false); }, [loc.pathname]);
  useEffect(() => {
    if (!menu) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMenu(false); };
    const onClick = (e) => { if (!headerRef.current?.contains(e.target)) setMenu(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onClick); };
  }, [menu]);
  // Pages such as Messages size themselves to the space under the header.
  useEffect(() => {
    const el = headerRef.current;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <header className="top" ref={headerRef}>
      <div className="wrap">
        <Link className="logo" to="/" aria-label="MoveOut home"><span className="mark"><Icon.box /></span>MoveOut</Link>
        <Link className="btn sm sell-quick" to="/sell">Sell</Link>
        <button type="button" className="menu-btn" aria-expanded={menu} aria-controls="site-menu" onClick={() => setMenu((m) => !m)}>
          {menu ? <Icon.close /> : <Icon.menu />}<span className="sr-only">Menu</span>
          {!menu && unread > 0 && <span className="dot" aria-label={`${unread} unread message${unread === 1 ? "" : "s"}`} />}
        </button>
        <form className="search" role="search" onSubmit={submit}>
          <Icon.search />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search desks, mini-fridges, textbooks…" aria-label="Search listings" autoComplete="off" />
        </form>
        <div className={`menu ${menu ? 'open' : ''}`} id="site-menu">
        <nav className="main" aria-label="Main">
          <NavLink to="/browse">Browse</NavLink>
          {user && <NavLink to="/messages">Messages{unread > 0 && <span className="badge-n" aria-label={`${unread} unread`}>{unread}</span>}</NavLink>}
          {user && <NavLink to="/mine">My listings</NavLink>}
          {user?.isAdmin && <NavLink to="/admin">Admin</NavLink>}
          <NavLink to="/sell" className="sell">Sell an item</NavLink>
        </nav>
        {user ? (
          <div className="me">
            <span className="av" aria-hidden="true">{initials(user.name)}</span>
            <span className="who"><b>{user.name}</b><br /><span className="muted">{user.email}</span></span>
            <button className="btn text sm" onClick={async () => { await logout(); nav('/'); }}>Log out</button>
          </div>
        ) : (
          <div className="me">
            <Link className="btn ghost sm" to="/login">Log in</Link>
            <Link className="btn sm" to="/signup">Sign up</Link>
          </div>
        )}
        </div>
      </div>
    </header>
  );
}

// The admin page: the server also refuses its API to everyone not in ADMIN_EMAILS.
function RequireAdmin({ children }) {
  const { user } = useAuth();
  if (user === undefined) return <p className="muted" style={{ padding: 24 }}>Loading…</p>;
  if (!user?.isAdmin) return <div className="empty"><h3>Page not found</h3><Link className="btn" to="/browse">Back to Browse</Link></div>;
  return children;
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
  // The landing page has its own header and footer. Old Browse links (/?q=desk) now open /browse.
  if (loc.pathname === '/') return new URLSearchParams(loc.search).has('q') ? <Navigate to={`/browse${loc.search}`} replace /> : <Suspense fallback={null}><Landing /></Suspense>;
  return (
    <>
      <a className="skip" href="#app">Skip to main content</a>
      <Header />
      <main className="wrap" id="app" tabIndex={-1}>
        <Routes>
          <Route path="/browse" element={<Browse />} />
          <Route path="/item/:id" element={<Detail />} />
          <Route path="/sell" element={<RequireUser><Sell /></RequireUser>} />
          <Route path="/sell/:id" element={<RequireUser><Sell /></RequireUser>} />
          <Route path="/messages" element={<RequireUser><Inbox /></RequireUser>} />
          <Route path="/messages/:id" element={<RequireUser><Inbox /></RequireUser>} />
          <Route path="/mine" element={<RequireUser><Mine /></RequireUser>} />
          <Route path="/admin" element={<RequireUser><RequireAdmin><Admin /></RequireAdmin></RequireUser>} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="*" element={<div className="empty"><h3>Page not found</h3><Link className="btn" to="/browse">Back to Browse</Link></div>} />
        </Routes>
      </main>
      <footer className="foot"><div className="wrap"><p>MoveOut · CS 409 by Team Stackers. Only students with a .edu email can post and message. Meet in a public campus spot for pickups, and never pay outside the agreed price or share codes.</p></div></footer>
    </>
  );
}
