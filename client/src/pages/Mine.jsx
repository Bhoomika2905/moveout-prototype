import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { money, fmtDate } from '../constants.js';
import { LoadError, StatusPill, Thumb, useUI } from '../ui.jsx';

export default function Mine() {
  const { toast, confirm } = useUI();
  const [listings, setListings] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api('/listings/mine');
      setListings(r.listings);
      setError('');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (l, status) => {
    if (status === 'Sold' && !(await confirm({
      title: `Mark “${l.title}” as sold?`,
      body: `It will be removed from Browse${l.chats ? ` and ${l.chats} chat${l.chats > 1 ? 's' : ''} will show a Sold badge` : ''}.`,
      label: 'Mark as sold',
    }))) return;
    const old = l.status;
    try {
      await api(`/listings/${l.id}`, { method: 'PATCH', body: { status } });
      load();
      toast(`Marked as ${status.toLowerCase()}`, async () => { await api(`/listings/${l.id}`, { method: 'PATCH', body: { status: old } }).catch(() => {}); load(); });
    } catch (e) { toast(e.message); }
  };
  const del = async (l) => {
    if (!(await confirm({
      title: `Delete “${l.title}”?`,
      body: `It disappears from Browse.${l.chats ? ` Buyers in ${l.chats} chat${l.chats > 1 ? 's' : ''} will see that it was removed, and the chat history stays readable.` : ''} This can't be undone.`,
      label: 'Delete listing', danger: true,
    }))) return;
    try {
      await api(`/listings/${l.id}`, { method: 'DELETE' });
      toast('Listing deleted.');
      load();
    } catch (e) { toast(e.message); }
  };

  if (!listings && !error) return <p className="muted" style={{ padding: 24 }}>Loading…</p>;
  return (
    <>
      <div className="res-head">
        <div><h1>My listings</h1><p className="muted">{listings ? `${listings.length} item${listings.length === 1 ? '' : 's'} · each listing hides itself from Browse after your move-out date` : 'Your published items appear here.'}</p></div>
        <Link className="btn" to="/sell">Sell an item</Link>
      </div>
      {error && <LoadError message={error} onRetry={load} loading={loading} />}
      <div className="mlist">
        {listings?.map((l) => (
          <div className="mrow" key={l.id}>
            <Thumb listing={l} />
            <div style={{ minWidth: 0 }}>
              <div className="row"><b>{l.title}</b><StatusPill status={l.status} />{l.expired && <span className="pill expired">Expired</span>}{l.hidden && !l.removedByAdmin && <span className="pill edited">Hidden after reports</span>}</div>
              {l.removedByAdmin && <p className="small adm-note"><b>Removed by MoveOut admins.</b> Reason: {(l.adminReason || 'Reported by other students').replace(/\.?$/, '.')} Buyers can no longer see it.</p>}
              <span className="small muted">{money(l.price)} · {l.chats} chat{l.chats === 1 ? '' : 's'}
                {l.waiting > 0 && <> · <b style={{ color: 'var(--warn)' }}>{l.waiting} waiting for your reply</b></>}
                {' · '}{l.expired ? `expired ${fmtDate(l.moveout)}. Edit the move-out date to relist` : `hides after ${fmtDate(l.moveout)}`}</span>
            </div>
            {l.removedByAdmin ? <div className="row acts" /> : <div className="row acts">
              {l.firstWaitingId && <Link className="btn sm" to={`/messages/${l.firstWaitingId}`}>Reply</Link>}
              <Link className="btn ghost sm" to={`/item/${l.id}`}>View</Link>
              <Link className="btn ghost sm" to={`/sell/${l.id}`}>Edit</Link>
              {l.status === 'Available'
                ? <button className="btn ghost sm" onClick={() => setStatus(l, 'Pending')}>Mark pending</button>
                : <button className="btn ghost sm" onClick={() => setStatus(l, 'Available')}>Mark available</button>}
              {l.status !== 'Sold' && <button className="btn ghost sm" onClick={() => setStatus(l, 'Sold')}>Mark sold</button>}
              <button className="btn text sm" onClick={() => del(l)}>Delete</button>
            </div>}
          </div>
        ))}
        {listings && !listings.length && !error && <div className="empty"><h3>No listings yet</h3><p className="muted">Items you publish show up here.</p><Link className="btn" to="/sell">Sell your first item</Link></div>}
      </div>
    </>
  );
}
