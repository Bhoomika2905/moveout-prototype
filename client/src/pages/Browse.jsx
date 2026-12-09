import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api, qs } from '../api.js';
import { useAuth } from '../auth.jsx';
import { CATS, CONDS, money, fmtDate } from '../constants.js';
import { Icon, StatusPill, Thumb, useUI } from '../ui.jsx';

const DEFAULT = { cat: 'All', max: 150, conds: [], dist: 'any', pending: true, saved: false, sort: 'new' };
const KEY = 'moveout.filters';

export function ListingCard({ l, onSave }) {
  const nav = useNavigate();
  const { pathname, search } = useLocation();
  // Opened from Browse, the item page's "Back to results" returns to this same search.
  const open = () => nav(`/item/${l.id}`, { state: pathname === '/browse' ? { back: `/browse${search}` } : undefined });
  // Screen readers hear the status too, not just the title and price.
  const label = [l.title, money(l.price), l.status !== 'Available' && l.status, l.mine && 'your listing'].filter(Boolean).join(', ');
  return (
    <article className={`card ${l.status === 'Sold' ? 'is-sold' : ''}`} tabIndex={0} aria-label={label} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}>
      <div style={{ position: 'relative' }}>
        <Thumb listing={l} />
        <div className="tl">
          {l.status !== 'Available' && <StatusPill status={l.status} />}
          {l.mine && <span className="pill mine">Your listing</span>}
        </div>
        {!l.mine && onSave && (
          <button className="heart" aria-pressed={l.saved} aria-label={l.saved ? 'Remove from saved' : 'Save'} onClick={(e) => { e.stopPropagation(); onSave(l); }}><Icon.heart /></button>
        )}
      </div>
      <div className="body">
        <span className="price">{money(l.price)}</span>
        <span className="title">{l.title}</span>
        <span className="meta">{l.cond} · {l.dist} mi · {l.area}</span>
        <span className="meta">{l.status === 'Sold' ? 'Sold. Unsave it to clear it from this list.' : `Seller moves out ${fmtDate(l.moveout)}`}</span>
      </div>
    </article>
  );
}

export function useSaveToggle(setListings) {
  const { user } = useAuth();
  const { toast } = useUI();
  const nav = useNavigate();
  return async (l) => {
    if (!user) { nav('/login?next=/browse'); return; }
    try {
      const { saved } = await api(`/listings/${l.id}/save`, { method: 'POST' });
      setListings((ls) => ls.map((x) => (x.id === l.id ? { ...x, saved } : x)));
      toast(saved ? 'Saved. Find it with "Saved items only".' : 'Removed from saved.');
    } catch (e) { toast(e.message); }
  };
}

export default function Browse() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [f, setF] = useState(() => {
    try { return { ...DEFAULT, ...JSON.parse(sessionStorage.getItem(KEY) || '{}') }; } catch { return DEFAULT; }
  });
  const [listings, setListings] = useState(null);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const toggleSave = useSaveToggle(setListings);
  const [soldNotice, setSoldNotice] = useState([]);
  // Derive the visible cards from the current filter, so unsaving removes one immediately
  // even when the filter changes while the save request is in flight.
  const visibleListings = f.saved && user ? listings?.filter((l) => l.saved) : listings;

  // Tell the viewer when something they saved has sold since they last looked.
  useEffect(() => {
    if (!user) { setSoldNotice([]); return; }
    api('/listings/saved-sold').then((r) => setSoldNotice(r.listings)).catch(() => {});
  }, [user]);
  const dismissSold = (showSaved) => {
    setSoldNotice([]);
    api('/listings/saved-sold/seen', { method: 'POST' }).catch(() => {});
    if (showSaved) set({ saved: true });
  };

  useEffect(() => { sessionStorage.setItem(KEY, JSON.stringify(f)); }, [f]);
  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      api(`/listings?${qs({
        q, cat: f.cat, max: f.max < 150 ? f.max : undefined, conds: f.conds.join(','), dist: f.dist,
        pending: String(f.pending), saved: String(f.saved && Boolean(user)), sort: f.sort,
      })}`, { signal: ctrl.signal })
        .then((r) => { setListings(r.listings); setError(''); })
        .catch((e) => { if (e.name !== 'AbortError') setError(e.message); });
    }, 150);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, f, user]);

  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const clearQ = () => { params.delete('q'); setParams(params); };
  const clearAll = () => { setF({ ...DEFAULT, sort: f.sort }); clearQ(); };

  const chips = [];
  if (q) chips.push(['q', `“${q}”`, clearQ]);
  if (f.cat !== 'All') chips.push(['cat', f.cat, () => set({ cat: 'All' })]);
  if (f.max < 150) chips.push(['max', `Up to $${f.max}`, () => set({ max: 150 })]);
  f.conds.forEach((c) => chips.push([`c${c}`, c, () => set({ conds: f.conds.filter((x) => x !== c) })]));
  if (f.dist !== 'any') chips.push(['dist', `Within ${f.dist} mi`, () => set({ dist: 'any' })]);
  if (!f.pending) chips.push(['pend', 'Hiding pending', () => set({ pending: true })]);
  if (f.saved) chips.push(['saved', 'Saved only', () => set({ saved: false })]);

  return (
    <div className="browse">
      <aside className={`filters ${showFilters ? 'open' : ''}`} id="filters" aria-label="Filters">
        <div className="fgroup"><span className="flabel">Category</span>
          <div className="chipset">
            {['All', ...CATS.filter((c) => c !== 'Other')].map((c) => (
              <button key={c} className="chip" aria-pressed={f.cat === c} onClick={() => set({ cat: c })}>{c}</button>
            ))}
          </div>
        </div>
        <div className="fgroup"><label className="flabel" htmlFor="fmax">Max price</label>
          <input type="range" id="fmax" min="10" max="150" step="5" value={f.max} onChange={(e) => set({ max: +e.target.value })} />
          <div className="rangeval"><span className="muted">$10</span><b className="num">{f.max >= 150 ? 'Any price' : `Up to $${f.max}`}</b></div>
        </div>
        <div className="fgroup"><span className="flabel">Condition</span>
          {CONDS.map((c) => (
            <label className="check" key={c}><input type="checkbox" checked={f.conds.includes(c)} onChange={(e) => set({ conds: e.target.checked ? [...f.conds, c] : f.conds.filter((x) => x !== c) })} /> {c}</label>
          ))}
        </div>
        <div className="fgroup"><label className="flabel" htmlFor="fdist">Pickup distance from campus</label>
          <select id="fdist" value={f.dist} onChange={(e) => set({ dist: e.target.value })}>
            {[['any', 'Any distance'], ['0.5', 'Within 0.5 mi'], ['1', 'Within 1 mi'], ['2', 'Within 2 mi']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
        <div className="fgroup"><span className="flabel">Show</span>
          <label className="check"><input type="checkbox" checked={f.pending} onChange={(e) => set({ pending: e.target.checked })} /> Include pending items</label>
          {user && <label className="check"><input type="checkbox" checked={f.saved} onChange={(e) => set({ saved: e.target.checked })} /> Saved items only</label>}
        </div>
        <button className="btn ghost sm" onClick={clearAll}>Clear all filters</button>
      </aside>
      <section style={{ minWidth: 0 }}>
        <div className="res-head">
          <div><h1>Near campus</h1><p className="muted">{visibleListings ? `${visibleListings.length} item${visibleListings.length === 1 ? '' : 's'} for pickup near UIUC` : 'Loading…'}</p></div>
          <div className="res-tools">
            <button className="btn ghost sm only-narrow" aria-expanded={showFilters} aria-controls="filters" onClick={() => setShowFilters((x) => !x)}>{chips.length ? `Filters (${chips.length})` : 'Filters'}</button>
            <label className="small muted" htmlFor="sort">Sort</label>
            <select id="sort" value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
              {[['new', 'Newest'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['near', 'Closest to campus']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="active-chips">
          {chips.map(([k, t, rm]) => <button key={k} onClick={rm} aria-label={`Remove filter ${t}`}>{t}</button>)}
        </div>
        {soldNotice.length > 0 && (
          <div className="banner warn soldnote" role="status">
            <Icon.alert />
            <span style={{ flex: 1 }}>
              <b>{soldNotice.length === 1 ? `“${soldNotice[0].title}” sold.` : `${soldNotice.length} items you saved sold.`}</b>{' '}
              {soldNotice.length === 1 ? 'The seller marked an item you saved as sold.' : soldNotice.slice(0, 3).map((l) => `“${l.title}”`).join(', ') + (soldNotice.length > 3 ? ' and more.' : '.')}
            </span>
            <span className="row" style={{ gap: 6 }}>
              {!f.saved && <button className="btn ghost sm" onClick={() => dismissSold(true)}>See saved items</button>}
              <button className="btn text sm" onClick={() => dismissSold(false)}>Dismiss</button>
            </span>
          </div>
        )}
        {error && <div className="banner bad" role="alert"><Icon.alert /><span>{error}</span></div>}
        <div className="grid">
          {visibleListings?.map((l) => <ListingCard key={l.id} l={l} onSave={toggleSave} />)}
          {visibleListings && !visibleListings.length && (
            <div className="empty" style={{ gridColumn: '1/-1' }}>
              <h3>No items match these filters</h3>
              <p className="muted">Try a higher max price, a wider pickup distance, or fewer conditions.</p>
              <button className="btn ghost sm" onClick={clearAll}>Clear all filters</button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
