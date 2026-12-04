import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../api.js';
import { CATS, REPORT_REASONS, money, ago, fmtDate } from '../constants.js';
import { Icon, StatusPill, Thumb, useUI } from '../ui.jsx';

// Admin page: the report queue and every listing on MoveOut. Only accounts listed in ADMIN_EMAILS
// (server/.env) can open it; the server checks this on every request.

const REASONS = [...REPORT_REASONS.filter((r) => r !== 'Other'), 'Spam or duplicate', 'Other'];

// Remove a listing, with the reason the seller will see. Restore undoes it.
function RemoveForm({ suggested, onRemove, onCancel, busy }) {
  const [reason, setReason] = useState(REASONS.includes(suggested) ? suggested : REASONS[0]);
  const [note, setNote] = useState('');
  return (
    <form className="adm-remove" onSubmit={(e) => { e.preventDefault(); onRemove(note.trim() ? `${reason}: ${note.trim()}` : reason); }}>
      <label className="small" htmlFor="rm-reason"><b>Reason the seller will see</b></label>
      <div className="row">
        <select id="rm-reason" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
        <input type="text" placeholder="Optional note, e.g. weapons aren't allowed" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} aria-label="Optional note" />
      </div>
      <div className="row">
        <button className="btn danger sm" disabled={busy}>{busy ? 'Removing…' : 'Remove listing'}</button>
        <button type="button" className="btn text sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function ReportList({ reports }) {
  return (
    <ul className="adm-reports">
      {reports.map((r) => (
        <li key={r.id}>
          <span className="pill sold">{r.reason}</span>
          <span className="small">{r.detail ? `“${r.detail}”` : <span className="muted">No note</span>}</span>
          <span className="small muted">{r.reporter ? `${r.reporter.name} (${r.reporter.email})` : 'Deleted account'} · {ago(r.createdAt)}{r.status !== 'open' && ` · ${r.status}`}</span>
        </li>
      ))}
    </ul>
  );
}

function ListingSummary({ l }) {
  return (
    <div className="adm-listing">
      <Thumb listing={l} />
      <div style={{ minWidth: 0 }}>
        <div className="row" style={{ gap: 6 }}>
          <b>{l.title}</b><StatusPill status={l.status} />
          {l.hidden && !l.deleted && <span className="pill pending">Hidden from Browse</span>}
        </div>
        <div className="small muted">{money(l.price)} · {l.cat} · {l.cond} · {l.area}</div>
        <div className="small muted">Seller: {l.seller.name}{l.seller.email ? ` (${l.seller.email})` : ' (sample seller)'} · listed {ago(l.createdAt)}</div>
        {l.desc && <p className="small adm-desc">{l.desc}</p>}
        {l.removedByAdmin && <p className="small"><b>Removed:</b> {l.adminReason}</p>}
      </div>
    </div>
  );
}

function ReportQueue({ onChanged }) {
  const { toast } = useUI();
  const [items, setItems] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api('/admin/reports').then((r) => setItems(r.items)).catch((e) => toast(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn, msg) => {
    setBusy(true);
    try { await fn(); toast(msg); setRemoving(null); await load(); onChanged(); } catch (e) { toast(e.message); } finally { setBusy(false); }
  };
  const remove = (id, reason) => act(() => api(`/admin/listings/${id}/remove`, { method: 'POST', body: { reason } }), 'Listing removed. The seller sees the reason on My listings.');
  const dismiss = (kind, targetId) => act(() => api('/admin/reports/dismiss', { method: 'POST', body: { kind, targetId } }),
    kind === 'listing' ? 'Reports dismissed. The listing shows in Browse again.' : 'Reports dismissed.');

  if (!items) return <p className="muted">Loading reports…</p>;
  if (!items.length) {
    return <div className="empty"><h3>No open reports</h3><p className="muted">When students report a listing, user or message, it shows up here.</p></div>;
  }
  return (
    <div className="adm-queue">
      {items.map((it) => (
        <article className="adm-card" key={`${it.kind}:${it.targetId}`}>
          <header className="row">
            <span className="pill edited">{it.kind === 'listing' ? 'Listing' : it.kind === 'user' ? 'User' : 'Message'}</span>
            <b>{it.reports.length} open report{it.reports.length === 1 ? '' : 's'}</b>
          </header>
          {it.kind === 'listing' && (it.listing ? <ListingSummary l={it.listing} /> : <p className="muted small">This listing no longer exists.</p>)}
          {it.kind === 'user' && (it.user ? <p>{it.user.name} <span className="muted">({it.user.email})</span></p> : <p className="muted small">This account no longer exists.</p>)}
          {it.kind === 'message' && (it.message
            ? <blockquote className="adm-msg">“{it.message.text}”<span className="small muted"> from {it.message.sender?.name} ({it.message.sender?.email})</span></blockquote>
            : <p className="muted small">This message no longer exists.</p>)}
          <ReportList reports={it.reports} />
          {removing === it.targetId
            ? <RemoveForm suggested={it.reports[0]?.reason} busy={busy} onRemove={(reason) => remove(it.targetId, reason)} onCancel={() => setRemoving(null)} />
            : (
              <div className="row">
                {it.kind === 'listing' && it.listing && !it.listing.deleted && <button className="btn danger sm" onClick={() => setRemoving(it.targetId)}>Remove listing…</button>}
                <button className="btn ghost sm" disabled={busy} onClick={() => dismiss(it.kind, it.targetId)}>{it.kind === 'listing' ? 'Dismiss: keep it up' : 'Dismiss'}</button>
                {it.kind === 'listing' && it.listing && <Link className="btn text sm" to={`/item/${it.targetId}`}>Open listing</Link>}
              </div>
            )}
        </article>
      ))}
    </div>
  );
}

const SHOW = [['all', 'All listings'], ['live', 'Live'], ['reported', 'Reported'], ['hidden', 'Hidden after reports'], ['removed', 'Removed by admin'], ['sold', 'Sold']];

function AllListings({ onChanged }) {
  const { toast } = useUI();
  const [q, setQ] = useState('');
  const [show, setShow] = useState('all');
  const [cat, setCat] = useState('All');
  const [listings, setListings] = useState(null);
  const [open, setOpen] = useState(null); // { id, reports }
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback((signal) => api(`/admin/listings?${qs({ q, show, cat })}`, { signal })
    .then((r) => setListings(r.listings)).catch((e) => { if (e.name !== 'AbortError') toast(e.message); }), [q, show, cat, toast]);
  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => load(ctrl.signal), 200);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [load]);

  const replace = (l) => setListings((ls) => ls.map((x) => (x.id === l.id ? l : x)));
  const act = async (fn, msg) => {
    setBusy(true);
    try { const { listing } = await fn(); replace(listing); toast(msg); setRemoving(null); onChanged(); } catch (e) { toast(e.message); } finally { setBusy(false); }
  };
  const toggleReports = async (l) => {
    if (open?.id === l.id) { setOpen(null); return; }
    try { const { reports } = await api(`/admin/listings/${l.id}/reports`); setOpen({ id: l.id, reports }); } catch (e) { toast(e.message); }
  };

  return (
    <>
      <div className="adm-tools">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, description, seller name or email" aria-label="Search all listings" />
        <select value={show} onChange={(e) => setShow(e.target.value)} aria-label="Show">{SHOW.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="All">All categories</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <p className="small muted" style={{ margin: '0 0 10px' }}>{listings ? `${listings.length} listing${listings.length === 1 ? '' : 's'}` : 'Loading…'}</p>
      <div className="adm-table">
        {listings?.map((l) => (
          <div className={`adm-row ${l.deleted ? 'is-removed' : ''}`} key={l.id}>
            <ListingSummary l={l} />
            <div className="adm-side">
              <span className={`small ${l.reportCount ? '' : 'muted'}`}>{l.reportCount ? <b style={{ color: 'var(--bad)' }}>{l.reportCount} report{l.reportCount === 1 ? '' : 's'}</b> : 'No reports'}</span>
              <span className="small muted">Moves out {fmtDate(l.moveout)}</span>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <Link className="btn text sm" to={`/item/${l.id}`}>Open</Link>
                <button className="btn text sm" onClick={() => toggleReports(l)}>{open?.id === l.id ? 'Hide reports' : 'Reports'}</button>
                {l.removedByAdmin
                  ? <button className="btn ghost sm" disabled={busy} onClick={() => act(() => api(`/admin/listings/${l.id}/restore`, { method: 'POST' }), 'Listing restored and its reports cleared.')}>Restore</button>
                  : !l.deleted && <button className="btn ghost sm" onClick={() => setRemoving(l.id)}>Remove…</button>}
                {l.deleted && !l.removedByAdmin && <span className="small muted">Deleted by seller</span>}
              </div>
            </div>
            {removing === l.id && (
              <div className="adm-full"><RemoveForm busy={busy} onCancel={() => setRemoving(null)}
                onRemove={(reason) => act(() => api(`/admin/listings/${l.id}/remove`, { method: 'POST', body: { reason } }), 'Listing removed. The seller sees the reason on My listings.')} /></div>
            )}
            {open?.id === l.id && (
              <div className="adm-full">{open.reports.length ? <ReportList reports={open.reports} /> : <p className="small muted">Nobody has reported this listing.</p>}</div>
            )}
          </div>
        ))}
        {listings && !listings.length && <div className="empty"><h3>No listings match</h3><p className="muted">Try another search or filter.</p></div>}
      </div>
    </>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('reports');
  const [sum, setSum] = useState(null);
  const loadSum = useCallback(() => api('/admin/summary').then(setSum).catch(() => {}), []);
  useEffect(() => { loadSum(); }, [loadSum]);

  return (
    <div className="admin">
      <div className="res-head">
        <div>
          <h1>Admin</h1>
          <p className="muted">Review reports and manage every listing. Listings with {sum?.hideThreshold ?? 3} or more reports are hidden from Browse until you act.</p>
        </div>
      </div>
      {sum && (
        <div className="adm-stats">
          <div><b>{sum.openReports}</b><span>open reports</span></div>
          <div><b>{sum.hidden}</b><span>hidden after reports</span></div>
          <div><b>{sum.removed}</b><span>removed by admins</span></div>
          <div><b>{sum.total}</b><span>listings in total</span></div>
        </div>
      )}
      <div className="tabs adm-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'reports'} onClick={() => setTab('reports')}>Reports{sum?.openReports > 0 && <span className="badge-n">{sum.openReports}</span>}</button>
        <button role="tab" aria-selected={tab === 'all'} onClick={() => setTab('all')}>All listings</button>
      </div>
      {tab === 'reports' ? <ReportQueue onChanged={loadSum} /> : <AllListings onChanged={loadSum} />}
      <p className="small muted" style={{ marginTop: 20 }}><Icon.shield /> Removing a listing hides it everywhere and tells the seller why. Restore brings it back and clears its reports.</p>
    </div>
  );
}
