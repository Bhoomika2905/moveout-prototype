import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { money, timeLabel } from '../constants.js';
import { Icon, LoadError, StatusPill, Thumb, useUI } from '../ui.jsx';

const POLL_MS = 4000;

export default function Inbox() {
  const { id: activeId } = useParams();
  const nav = useNavigate();
  const [convs, setConvs] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('selling');
  const [aiEnabled, setAiEnabled] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api('/conversations');
      setConvs(r.conversations);
      setError('');
      window.dispatchEvent(new Event('moveout:inbox')); // refresh the unread badge in the header
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    loadList();
    const t = setInterval(loadList, POLL_MS * 2);
    return () => clearInterval(t);
  }, [loadList]);
  useEffect(() => { api('/ai/status').then((r) => setAiEnabled(r.enabled)).catch(() => {}); }, []);
  // Open the tab that holds the active chat.
  useEffect(() => {
    const c = convs?.find((x) => x.id === activeId);
    if (c) setTab(c.role);
    else if (convs && !activeId && !convs.some((x) => x.role === 'selling') && convs.some((x) => x.role === 'buying')) setTab('buying');
  }, [activeId, convs]);

  const list = convs?.filter((c) => c.role === tab) || [];
  const count = (r) => convs?.filter((c) => c.role === r && c.unread).length || 0;

  return (
    <div className={`msgpage ${activeId ? 'has-active' : ''}`}>
      <h1 style={{ marginBottom: 12 }}>Messages</h1>
      <div className={`inbox ${activeId ? 'has-active' : ''}`}>
        <div className="ilist">
          <div className="tabs" role="tablist">
            {[['selling', 'Selling'], ['buying', 'Buying']].map(([k, t]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}{count(k) > 0 && <> <span className="badge-n">{count(k)}</span></>}</button>
            ))}
          </div>
          {error && <LoadError message={error} onRetry={loadList} loading={loading} />}
          {convs === null && !error && <div className="cplace"><p className="muted">Loading…</p></div>}
          {list.map((c) => {
            const waiting = c.role === 'selling' && c.waitingHours >= 24;
            return (
              <button key={c.id} className={`trow ${waiting ? 'waiting' : ''}`} aria-current={activeId === c.id ? 'true' : undefined} onClick={() => nav(`/messages/${c.id}`)}>
                <Thumb listing={c.listing} />
                <span className="tx">
                  <span className="who"><span>{c.with.name}</span><span className="muted small" style={{ fontWeight: 400 }}>{timeLabel(c.lastMessageAt).split(',')[0]}</span></span>
                  <span className="small">{c.listing?.title}</span>
                  <span className="snip">{c.lastFromMe ? 'You: ' : ''}{c.lastText}</span>
                  <span className="tags">
                    {c.unread && <span className="pill ai">New</span>}
                    {waiting && <span className="pill wait">Waiting {c.waitingHours} h</span>}
                    {c.listing && c.listing.status !== 'Available' && <StatusPill status={c.listing.status} />}
                  </span>
                </span>
              </button>
            );
          })}
          {convs && !list.length && !error && (
            <div className="cplace"><div><h3>No conversations yet</h3>
              <p className="small" style={{ marginTop: 4 }}>{tab === 'buying' ? 'Message a seller from any listing to start one.' : 'Buyer messages about your listings show up here.'}</p></div></div>
          )}
        </div>
        <div className="chat">
          {activeId ? <Thread key={activeId} id={activeId} aiEnabled={aiEnabled} onChange={loadList} />
            : <div className="cplace"><div><h3>Pick a conversation</h3><p className="small" style={{ marginTop: 4 }}>Chats where a buyer has waited more than 24 hours are marked in orange.</p></div></div>}
        </div>
      </div>
    </div>
  );
}

function Thread({ id, aiEnabled, onChange }) {
  const { user, refresh } = useAuth();
  const { toast, report, confirm } = useUI();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [fromDraft, setFromDraft] = useState(false);
  const [draft, setDraft] = useState({ state: 'none' }); // none | loading | ready | failed
  const [sending, setSending] = useState(false);
  const msgsRef = useRef(null);
  const lastMessageId = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api(`/conversations/${id}`);
      setData(r);
      setError('');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => {
    load().then(onChange);
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load, onChange]);
  useEffect(() => {
    const newestId = data?.messages.at(-1)?.id;
    if (newestId && newestId !== lastMessageId.current && msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight;
    lastMessageId.current = newestId;
  }, [data]);

  const c = data?.conversation;
  const l = c?.listing;
  const selling = c?.role === 'selling';
  const lastMsg = data?.messages[data.messages.length - 1];
  const buyerWaiting = selling && lastMsg && !lastMsg.fromMe;

  const getDraft = useCallback(async () => {
    setDraft({ state: 'loading' });
    try {
      const r = await api('/ai/draft-reply', { method: 'POST', body: { conversationId: id } });
      setDraft({ state: 'ready', text: r.draft });
    } catch (e) {
      setDraft({ state: 'failed', message: e.message });
    }
  }, [id]);
  // Draft a reply automatically when the buyer's message is the latest one.
  const drafted = useRef(null);
  useEffect(() => {
    if (aiEnabled && buyerWaiting && drafted.current !== lastMsg.id && !l?.deleted && !l?.hidden && !c?.blocked) {
      drafted.current = lastMsg.id;
      getDraft();
    }
  }, [aiEnabled, buyerWaiting, lastMsg, user, l, c?.blocked, getDraft]);

  if (error && !data) return <div className="cplace"><div><LoadError message={error} onRetry={load} loading={loading} /><Link to="/messages">Back to messages</Link></div></div>;
  if (!data) return <div className="cplace"><p className="muted">Loading…</p></div>;

  const send = async (body, aiDrafted) => {
    if (!body.trim()) { toast('Write a message first.'); return; }
    setSending(true);
    try {
      await api(`/conversations/${id}/messages`, { method: 'POST', body: { text: body, aiDrafted } });
      setText('');
      setFromDraft(false);
      setDraft({ state: 'none' });
      await load();
      onChange();
    } catch (e) { toast(e.message); } finally { setSending(false); }
  };
  const setStatus = async (status) => {
    if (status === 'Sold' && !(await confirm({ title: `Mark “${l.title}” as sold?`, body: 'It will be removed from Browse, and buyers in open chats will see a Sold badge.', label: 'Mark as sold' }))) return;
    try {
      await api(`/listings/${l.id}`, { method: 'PATCH', body: { status } });
      toast(`Marked as ${status.toLowerCase()}.`);
      load(); onChange();
    } catch (e) { toast(e.message); }
  };
  const doReport = async () => {
    const r = await report({ title: `Report or block ${c.with.name}`, canBlock: true });
    if (!r) return;
    try {
      await api('/reports', { method: 'POST', body: { kind: 'user', targetId: c.with.id, reason: r.reason, detail: r.detail } });
      if (r.block) { await api(`/users/${c.with.id}/block`, { method: 'POST' }); await refresh(); }
      toast(r.block ? `Report sent and ${c.with.name} is blocked.` : 'Report sent to the MoveOut team.');
      load();
    } catch (e) { toast(e.message); }
  };
  const unblock = async () => {
    await api(`/users/${c.with.id}/block`, { method: 'DELETE' }).catch(() => {});
    await refresh();
    load();
  };

  const seenAt = data.otherReadAt && new Date(data.otherReadAt);
  let compose;
  if (c.blocked) {
    compose = <div className="compose"><div className="banner info"><Icon.alert /><span style={{ flex: 1 }}>You blocked {c.with.name}. They can't message you. The chat stays here for your records.</span><button className="btn ghost sm" onClick={unblock}>Unblock</button></div></div>;
  } else if (!l || l.deleted) {
    compose = <div className="compose"><div className="banner bad"><Icon.alert /><span>This item was removed by the seller. The chat stays here for your records.</span></div></div>;
  } else if (l.hidden) {
    compose = <div className="compose"><div className="banner warn"><Icon.alert /><span>This listing is hidden while reports are reviewed. Messaging is paused; your chat history stays readable.</span></div></div>;
  } else {
    compose = (
      <div className="compose">
        {selling && draft.state === 'ready' && (
          <div className="draft" aria-live="polite">
            <div className="dh"><span><Icon.spark /> Reply drafted by AI · not sent</span><span className="muted" style={{ fontWeight: 400 }}>Check it before sending</span></div>
            <div className="dtext">{draft.text}</div>
            <div className="row">
              <button className="btn sm" disabled={sending} onClick={() => send(draft.text, true)}>Send this reply</button>
              <button className="btn ghost sm" onClick={() => { setText(draft.text); setFromDraft(true); setDraft({ state: 'none' }); }}>Edit first</button>
              <button className="btn text sm" onClick={getDraft}>Try another draft</button>
              <button className="btn text sm" onClick={() => setDraft({ state: 'none' })}>Discard</button>
            </div>
          </div>
        )}
        {selling && draft.state === 'loading' && <div className="draft" aria-live="polite"><div className="dh"><span><Icon.spark /> AI is drafting a reply…</span></div><div className="bar"><i style={{ width: '60%' }} /></div></div>}
        {selling && draft.state === 'failed' && <div className="banner bad" role="alert"><Icon.alert /><span><b>No draft this time.</b> {draft.message} You can write your own reply below.</span></div>}
        <div className="cbar">
          <textarea aria-label="Message" value={text} maxLength={2000} placeholder={fromDraft ? 'Edit the draft, then send' : 'Write a message…'}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text, fromDraft); } }} />
          <button className="btn" disabled={sending} onClick={() => send(text, fromDraft)}>Send</button>
        </div>
        {selling && aiEnabled && draft.state !== 'ready' && draft.state !== 'loading' && (
          <button className="btn text sm" style={{ alignSelf: 'flex-start' }} onClick={getDraft}><Icon.spark /> Draft a reply with AI</button>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="chead">
        <button className="back only-narrow" style={{ margin: 0 }} onClick={() => nav('/messages')} aria-label="Back to conversations"><Icon.back /></button>
        <Thumb listing={l} />
        <div className="tx"><b>{c.with.name}</b> <span className="muted small">· {c.with.isSample ? 'sample user' : 'student'}</span><br />
          {l && <Link to={`/item/${l.id}`} className="small">{l.title} · {money(l.price)}</Link>}</div>
        {selling && l && !l.deleted
          ? <div className="statusseg" role="group" aria-label="Item status">{['Available', 'Pending', 'Sold'].map((s) => <button key={s} aria-pressed={l.status === s} onClick={() => setStatus(s)}>{s}</button>)}</div>
          : l && <StatusPill status={l.status} />}
        <button className="btn text sm" onClick={doReport}>Report or block</button>
      </div>
      <div className="msgs" ref={msgsRef}>
        {error && <LoadError message={error} onRetry={load} loading={loading} />}
        {data.hasOlderMessages && <p className="sysnote">Showing the latest 500 messages.</p>}
        <div className="sysnote" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon.shield /> Meet in a public campus spot. Never pay outside the agreed price or share codes.</div>
        {!selling && l?.status === 'Pending' && <div className="banner warn" style={{ alignSelf: 'stretch' }}><Icon.alert /><span>This item is pending. Another buyer is ahead of you.</span></div>}
        {!selling && l?.status === 'Sold' && <div className="banner bad" style={{ alignSelf: 'stretch' }}><Icon.alert /><span>This item has been sold.</span></div>}
        {!selling && lastMsg?.fromMe && Date.now() - new Date(lastMsg.createdAt) > 48 * 3600e3 && (
          <div className="banner info" style={{ alignSelf: 'stretch' }}><Icon.alert /><span>Seller hasn't replied yet. <Link to={`/browse?q=${encodeURIComponent(l?.cat || '')}`}>See similar listings</Link></span></div>
        )}
        {data.messages.map((m, i) => {
          const last = i === data.messages.length - 1;
          return (
            <div key={m.id} className={`msg ${m.fromMe ? 'me' : ''}`}>
              {m.suspicious && <div className="banner warn small"><Icon.alert /><span>This message mentions payment apps, codes or outside links, which are common in scams. Pay in person and never share codes.</span></div>}
              <div className="bub">{m.text}</div>
              <span className="st">{timeLabel(m.createdAt)}{m.fromMe && last ? ` · ${seenAt && seenAt >= new Date(m.createdAt) ? 'Seen' : 'Sent'}` : ''}{m.aiDrafted && m.fromMe ? ' · Drafted with AI' : ''}</span>
            </div>
          );
        })}
      </div>
      {compose}
    </>
  );
}
