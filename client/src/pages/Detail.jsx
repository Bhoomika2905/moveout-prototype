import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { COND_NOTE, money, fmtDate, ago, initials } from '../constants.js';
import { Icon, StatusPill, Thumb, useUI } from '../ui.jsx';

export default function Detail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast, report } = useUI();
  const nav = useNavigate();
  const back = useLocation().state?.back || '/browse'; // the Browse search this item was opened from
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    setData(null);
    setError('');
    api(`/listings/${id}`, { signal: ctrl.signal }).then(setData).catch((e) => {
      if (e.name !== 'AbortError') setError(e.message);
    });
    return () => ctrl.abort();
  }, [id, user]);

  if (error) return <div className="empty"><h3>{error}</h3><Link className="btn" to="/browse">Back to Browse</Link></div>;
  if (!data) return <p className="muted" style={{ padding: 24 }}>Loading…</p>;
  const l = data.listing;

  const save = async () => {
    if (!user) return nav(`/login?next=/item/${id}`);
    try {
      const { saved } = await api(`/listings/${id}/save`, { method: 'POST' });
      setData({ ...data, listing: { ...l, saved } });
    } catch (e) { toast(e.message); }
  };
  const send = async () => {
    if (!msg.trim()) { toast('Write a message first.'); return; }
    setSending(true);
    try {
      const { conversationId } = await api('/conversations', { method: 'POST', body: { listingId: l.id, text: msg } });
      toast(`Message sent to ${l.seller.name}.`);
      nav(`/messages/${conversationId}`);
    } catch (e) { toast(e.message); } finally { setSending(false); }
  };
  const doReport = async () => {
    if (!user) return nav(`/login?next=/item/${id}`);
    const r = await report({ title: 'Report this listing' });
    if (!r) return;
    try {
      await api('/reports', { method: 'POST', body: { kind: 'listing', targetId: l.id, reason: r.reason, detail: r.detail } });
      toast('Thanks. Your report was sent to the MoveOut team.');
    } catch (e) { toast(e.message); }
  };

  const offer = Math.max(5, Math.round((l.price * 0.8) / 5) * 5);
  let action;
  if (l.mine) {
    action = (
      <div className="panel row">
        <span className="pill mine">Your listing</span>
        <span className="muted small" style={{ flex: 1 }}>Buyers message you from this page.</span>
        <Link className="btn ghost sm" to={`/sell/${l.id}`}>Edit</Link>
        <Link className="btn ghost sm" to="/mine">Manage</Link>
      </div>
    );
  } else if (data.conversationId) {
    action = (
      <div className="panel"><div className="row" style={{ justifyContent: 'space-between' }}>
        <span>You already messaged {l.seller.name}.</span>
        <Link className="btn" to={`/messages/${data.conversationId}`}>Open chat</Link>
      </div></div>
    );
  } else if (l.expired) {
    action = <div className="banner info"><Icon.alert /><span>The seller's move-out date has passed. New inquiries are closed.</span></div>;
  } else if (l.status === 'Sold' || l.deleted) {
    action = <div className="banner bad"><Icon.alert /><span>This item is no longer available.</span></div>;
  } else if (!user) {
    action = (
      <div className="panel row" style={{ justifyContent: 'space-between' }}>
        <span>Log in with your .edu email to message {l.seller.name}.</span>
        <Link className="btn" to={`/login?next=/item/${l.id}`}>Log in to message</Link>
      </div>
    );
  } else {
    action = (
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3>Message {l.seller.name}</h3>
        <div className="quick">
          {['Is this still available?', 'Can I pick it up this week?', l.price > 0 ? `Would you take $${offer}?` : null].filter(Boolean).map((q) => (
            <button key={q} className="chip" onClick={() => setMsg(q)}>{q}</button>
          ))}
        </div>
        <label className="small muted" htmlFor="dmsg">Your message</label>
        <textarea id="dmsg" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Write a message…" maxLength={2000} />
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="small muted" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon.shield /> Meet in a public campus spot. Never share verification codes.</span>
          <button className="btn" onClick={send} disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Link className="back" to={back}><Icon.back /> Back to results</Link>
      <div className="detail">
        <div className="gallery"><Thumb listing={l} alt={l.title} /></div>
        <div className="dinfo">
          {l.hidden && <div className="banner warn"><Icon.alert /><span><b>Hidden after reports.</b> Only you and admins can open this listing. Messaging is paused until it is reviewed.</span></div>}
          {l.expired && <div className="banner info"><Icon.alert /><span><b>Expired.</b> The seller's move-out date has passed, so this listing is hidden from Browse.</span></div>}
          {l.status === 'Pending' && <div className="banner warn"><Icon.alert /><span><b>Pending pickup.</b> Someone is ahead of you for this item. You can still message the seller in case it falls through.</span></div>}
          <div className="row"><StatusPill status={l.status} /><span className="muted small">{l.cat} · listed {ago(l.createdAt)}</span></div>
          <h1>{l.title}</h1>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <span className="dprice price">{money(l.price)}</span>
            {!l.mine && <button className="btn ghost sm" aria-pressed={l.saved} onClick={save}>{l.saved ? 'Saved' : 'Save'}</button>}
          </div>
          <p style={{ whiteSpace: 'pre-line' }}>{l.desc || 'No description.'}</p>
          <dl className="facts">
            <dt>Condition</dt><dd>{l.cond} <span className="muted" style={{ fontWeight: 400 }}>· {COND_NOTE[l.cond]}</span></dd>
            <dt>Pickup area</dt><dd>{l.area} · {l.dist} mi from the Main Quad</dd>
            <dt>Seller moves out</dt><dd>{fmtDate(l.moveout)}</dd>
          </dl>
          <div className="seller">
            <span className="av">{initials(l.seller.name)}</span>
            <div style={{ flex: 1 }}><b>{l.mine ? 'You' : l.seller.name}</b><br />
              <span className="muted small">{l.seller.isSample ? 'Sample seller (seed data)' : 'Student with a .edu email'}</span></div>
          </div>
          {action}
          {!l.mine && <button className="btn text sm" style={{ alignSelf: 'flex-start' }} onClick={doReport}>Report this listing</button>}
        </div>
      </div>
    </>
  );
}
