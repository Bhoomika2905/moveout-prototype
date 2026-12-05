import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { REPORT_REASONS } from './constants.js';

/* ---------- icons and illustrations (from the Part B prototype) ---------- */
export const Icon = {
  heart: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5C19 15.6 12 20 12 20z" /></svg>,
  back: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M15 5l-7 7 7 7" /></svg>,
  spark: () => <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z" /><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" /></svg>,
  shield: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" /></svg>,
  alert: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></svg>,
  check: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5"><path d="M5 12l5 5 9-10" /></svg>,
  upload: () => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3M12 4v12M7 9l5-5 5 5" /></svg>,
  search: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>,
  move: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" /></svg>,
  menu: () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  close: () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>,
  box: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="M3 8l9-5 9 5v8l-9 5-9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></svg>,
};

export const ARTS = {
  desk: <><rect x="12" y="38" width="76" height="7" rx="1.5" /><rect x="16" y="45" width="5" height="36" /><rect x="79" y="45" width="5" height="36" /><rect x="52" y="45" width="27" height="15" /><rect x="61" y="51" width="9" height="2.5" className="h" /></>,
  fridge: <><rect x="32" y="14" width="36" height="68" rx="4" /><rect x="32" y="38" width="36" height="2" className="h" /><rect x="61" y="22" width="2.8" height="10" className="h" /><rect x="61" y="45" width="2.8" height="14" className="h" /><rect x="35" y="82" width="5" height="4" /><rect x="60" y="82" width="5" height="4" /></>,
  lamp: <><rect x="34" y="78" width="32" height="6" rx="2" /><rect x="48" y="40" width="4" height="38" /><path d="M32 42 L68 42 L59 16 L41 16 Z" /></>,
  chair: <><rect x="32" y="12" width="36" height="32" rx="6" /><rect x="27" y="48" width="46" height="9" rx="3" /><rect x="48" y="57" width="4" height="17" /><rect x="28" y="74" width="44" height="4" rx="2" /><circle cx="30" cy="83" r="3.6" /><circle cx="70" cy="83" r="3.6" /><circle cx="50" cy="83" r="3.6" /></>,
  books: <><rect x="22" y="30" width="12" height="52" rx="1.5" /><rect x="36" y="20" width="14" height="62" rx="1.5" /><rect x="52" y="36" width="10" height="46" rx="1.5" /><rect x="66" y="27" width="12" height="54" rx="1.5" transform="rotate(9 72 55)" /><rect x="16" y="82" width="68" height="4" /></>,
  microwave: <><rect x="14" y="28" width="72" height="46" rx="4" /><rect x="20" y="34" width="44" height="34" rx="2" className="h" /><circle cx="75" cy="44" r="3.8" className="h" /><circle cx="75" cy="57" r="3.8" className="h" /></>,
  monitor: <><rect x="12" y="20" width="76" height="47" rx="3" /><rect x="16" y="24" width="68" height="39" rx="1" className="h" /><rect x="47" y="67" width="6" height="11" /><rect x="33" y="78" width="34" height="4" rx="2" /></>,
  futon: <><rect x="14" y="36" width="72" height="24" rx="5" /><rect x="8" y="48" width="12" height="22" rx="3" /><rect x="80" y="48" width="12" height="22" rx="3" /><rect x="18" y="58" width="64" height="13" rx="3" /><rect x="20" y="71" width="4" height="9" /><rect x="76" y="71" width="4" height="9" /></>,
  bike: <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><circle cx="27" cy="64" r="15" /><circle cx="73" cy="64" r="15" /><path d="M27 64 L43 40 L65 40 L73 64 M43 40 L52 64 L65 40 M38 32 L49 32 M65 40 L62 29 L71 29" /></g>,
  rug: <><rect x="12" y="28" width="76" height="46" rx="2" /><rect x="20" y="36" width="60" height="30" rx="1" className="h" /><rect x="29" y="44" width="42" height="14" rx="1" /></>,
};

// CSS for a photo framed by the seller (see PhotoFramer on the Sell page). x/y pick the point of the
// photo that stays in view, zoom enlarges around that point, and fit shows the whole photo.
export function framingStyle(pos) {
  if (!pos) return undefined;
  if (pos.fit) return { objectFit: 'contain' };
  const at = `${pos.x}% ${pos.y}%`;
  return { objectPosition: at, transformOrigin: at, transform: pos.zoom > 1 ? `scale(${pos.zoom})` : undefined };
}

export function Thumb({ listing, src, pos, className = '', alt = '' }) {
  const img = src ?? listing?.imageUrl;
  const framing = framingStyle(pos ?? listing?.imagePos);
  if (img) return <div className={`thumb ${className}`}><img src={img} alt={alt} style={framing} /></div>;
  return (
    <div className={`thumb tone${listing?.tone || 1} ${className}`}>
      <svg viewBox="0 0 100 100" className="art" aria-hidden="true"><g fill="currentColor">{ARTS[listing?.art] || ARTS.rug}</g></svg>
    </div>
  );
}

export const StatusPill = ({ status }) => <span className={`pill ${String(status).toLowerCase()}`}>{status}</span>;

export function LoadError({ message, onRetry, loading = false }) {
  return (
    <div className="banner bad load-error" role="alert">
      <Icon.alert /><span>{message}</span>
      <button type="button" className="btn ghost sm" onClick={onRetry} disabled={loading}>{loading ? 'Retrying…' : 'Try again'}</button>
    </div>
  );
}

/* ---------- toasts and dialogs ---------- */
const UICtx = createContext(null);

export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const toast = useCallback((msg, undo, ms = 4500) => {
    const id = Math.random();
    setToasts((t) => [...t, { id, msg, undo }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ms);
  }, []);
  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ type: 'confirm', ...opts, resolve })), []);
  const report = useCallback((opts) => new Promise((resolve) => setDialog({ type: 'report', ...opts, resolve })), []);
  const close = (value) => { dialog?.resolve(value); setDialog(null); };
  return (
    <UICtx.Provider value={{ toast, confirm, report }}>
      {children}
      <div id="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast" role="status" key={t.id}>
            <span>{t.msg}</span>
            {t.undo && <button type="button" onClick={() => { t.undo(); setToasts((x) => x.filter((y) => y.id !== t.id)); }}>Undo</button>}
          </div>
        ))}
      </div>
      {dialog && <Dialog dialog={dialog} close={close} />}
    </UICtx.Provider>
  );
}

export const useUI = () => useContext(UICtx);

function Dialog({ dialog, close }) {
  const box = useRef(null);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [detail, setDetail] = useState('');
  const [block, setBlock] = useState(true);
  useEffect(() => {
    const prev = document.activeElement;
    const first = box.current?.querySelector('input,textarea,button:not([data-close])') || box.current;
    first?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') close(null);
      if (e.key !== 'Tab' || !box.current) return;
      const f = [...box.current.querySelectorAll('button,input,textarea,select,a[href]')].filter((x) => !x.disabled);
      if (!f.length) return;
      const a = f[0];
      const z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div id="modal" onClick={(e) => { if (e.target.id === 'modal') close(null); }}>
      <div className="mbox" role="dialog" aria-modal="true" aria-labelledby="mtitle" tabIndex={-1} ref={box}>
        <h2 id="mtitle">{dialog.title}</h2>
        {dialog.type === 'confirm' && <>
          <p className="muted">{dialog.body}</p>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button className="btn ghost" data-close onClick={() => close(false)}>Cancel</button>
            <button className={`btn ${dialog.danger ? 'danger' : ''}`} onClick={() => close(true)}>{dialog.label}</button>
          </div>
        </>}
        {dialog.type === 'report' && <>
          <p className="muted small">Reports go to the MoveOut team. A listing with 3 or more reports is hidden until it is reviewed.</p>
          <fieldset>
            <legend className="flabel" style={{ marginBottom: 6 }}>Reason</legend>
            {REPORT_REASONS.map((r) => (
              <label className="check" key={r}><input type="radio" name="rr" checked={reason === r} onChange={() => setReason(r)} /> {r}</label>
            ))}
          </fieldset>
          <label className="small muted" htmlFor="rdetail">Details (optional)</label>
          <textarea id="rdetail" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="What happened?" />
          {dialog.canBlock && <label className="check"><input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} /> Also block this person</label>}
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button className="btn ghost" data-close onClick={() => close(null)}>Cancel</button>
            <button className="btn danger" onClick={() => close({ reason, detail, block: dialog.canBlock && block })}>Send report</button>
          </div>
        </>}
      </div>
    </div>
  );
}
