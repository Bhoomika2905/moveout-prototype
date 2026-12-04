import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, qs } from '../api.js';
import { useAuth } from '../auth.jsx';
import { AREAS, CATS, CONDS, COND_NOTE, addDays, todayISO, fmtDate } from '../constants.js';
import { Icon, framingStyle, useUI } from '../ui.jsx';
import { ListingCard } from './Browse.jsx';

const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const MAX_DIM = 1280;
const emptyForm = () => ({ title: '', desc: '', cat: '', cond: '', price: '', area: '', moveout: addDays(14) });

// Shrinks a photo in the browser before upload: faster uploads and a smaller image for the AI.
function shrinkPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return reject(new Error('That file type is not supported. Choose a JPG, PNG, WebP or GIF photo.'));
    if (file.size > MAX_PHOTO_BYTES) return reject(new Error(`That photo is ${(file.size / 1048576).toFixed(1)} MB. Choose one under 15 MB.`));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, MAX_DIM / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d');
      g.fillStyle = '#f4f6f5';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("We couldn't process that photo. Try a different file."))), 'image/jpeg', 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("We couldn't read that photo. Try a different file.")); };
    img.src = url;
  });
}

function Stepper({ step }) {
  const idx = { photo: 0, review: 1, done: 2 }[step];
  return (
    <div className="stepper" aria-label="Progress">
      {[['Add a photo', ''], ['Review', ' details & price'], ['Published', '']].map(([t, more], i) => (
        <span key={t} style={{ display: 'contents' }}>
          {i > 0 && <span className="sep" />}
          <span className={idx > i ? 'done' : (idx === i || (idx === 0.5 && i === 0)) ? 'on' : ''}><i>{idx > i ? <Icon.check /> : i + 1}</i>{t}{more && <span className="long">{more}</span>}</span>
        </span>
      ))}
    </div>
  );
}

export function Suggestion({ cat, cond, price, excludeId, onUse }) {
  const [sg, setSg] = useState(null);
  useEffect(() => {
    if (!cat || !cond) { setSg(null); return undefined; }
    const ctrl = new AbortController();
    api(`/listings/price-suggestion?${qs({ cat, cond, exclude: excludeId })}`, { signal: ctrl.signal })
      .then((r) => setSg(r.suggestion)).catch(() => {});
    return () => ctrl.abort();
  }, [cat, cond, excludeId]);
  if (!cat || !cond) return <div className="banner info"><Icon.spark /><span>Choose a category and condition to see a suggested price.</span></div>;
  if (!sg) return null;
  const max = Math.max(sg.high * 1.6, (+price || 0) * 1.1, 10);
  const P = (v) => Math.min(100, (v / max) * 100);
  return (
    <div className="suggest">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="flabel" style={{ color: 'var(--ai)' }}>Suggested price</span>
        {sg.level === 'low' ? <span className="pill wait">Low confidence</span> : sg.level === 'sparse' ? <span className="pill edited">Limited data</span> : null}
      </div>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span className="big price">${sg.low} – ${sg.high}</span>
        <button type="button" className="btn ai sm" onClick={() => onUse(String(sg.mid))}>Use ${sg.mid}</button>
      </div>
      <span className="small muted">{sg.basis}</span>
      <div className="scale" aria-hidden="true">
        <div className="track" />
        <div className="band" style={{ left: `${P(sg.low)}%`, width: `${P(sg.high) - P(sg.low)}%` }} />
        <div className="med" style={{ left: `${P(sg.mid)}%` }} />
        {+price > 0 && <div className="you" style={{ left: `${P(+price)}%` }} title="Your price" />}
        <span className="lbl" style={{ left: `${P(sg.low)}%` }}>${sg.low}</span>
        <span className="lbl" style={{ left: `${P(sg.high)}%` }}>${sg.high}</span>
      </div>
      <details className="why"><summary>How we got this</summary><p>{sg.why}</p></details>
      <PriceWarn price={price} sg={sg} />
    </div>
  );
}

function PriceWarn({ price, sg }) {
  const p = +price;
  if (price === '0') return <span className="hint">Listed as Free. Buyers see "Free" instead of a price.</span>;
  if (p && p < sg.low * 0.6) return <span className="hint" style={{ color: 'var(--warn)' }}>${p} is well below similar items (${sg.low}–${sg.high}). You can still publish at this price.</span>;
  if (p && p > sg.high * 1.5) return <span className="hint" style={{ color: 'var(--warn)' }}>${p} is well above similar items (${sg.low}–${sg.high}), so it may sell slowly. You can still publish at this price.</span>;
  return null;
}

export const DEFAULT_FRAMING = { x: 50, y: 50, zoom: 1, fit: false };
const isDefaultFraming = (p) => !p || (!p.fit && p.x === 50 && p.y === 50 && p.zoom === 1);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Lets the seller choose which part of the photo shows in the 4:3 frame used on cards and the item
// page: drag the photo (or use the arrow keys), zoom in, or show the whole photo.
function PhotoFramer({ src, pos, onChange }) {
  const frame = useRef(null);
  const img = useRef(null);
  const drag = useRef(null);
  const p = pos || DEFAULT_FRAMING;

  // Turns a move of (dx, dy) screen pixels into a new focus point, so the photo follows the pointer.
  const moveBy = (start, dx, dy) => {
    const box = frame.current.getBoundingClientRect();
    const nw = img.current.naturalWidth || box.width;
    const nh = img.current.naturalHeight || box.height;
    const cover = Math.max(box.width / nw, box.height / nh);
    const spanX = box.width - nw * cover * start.zoom; // negative when the photo is wider than the frame
    const spanY = box.height - nh * cover * start.zoom;
    const x = Math.abs(spanX) < 1 ? start.x : clamp(start.x + (dx / spanX) * 100, 0, 100);
    const y = Math.abs(spanY) < 1 ? start.y : clamp(start.y + (dy / spanY) * 100, 0, 100);
    return { ...start, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  };

  const onPointerDown = (e) => {
    if (p.fit || e.button !== 0) return;
    e.preventDefault();
    frame.current.setPointerCapture(e.pointerId);
    drag.current = { sx: e.clientX, sy: e.clientY, start: p };
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const d = drag.current;
    onChange(moveBy(d.start, e.clientX - d.sx, e.clientY - d.sy));
  };
  const endDrag = () => { drag.current = null; };
  const onKeyDown = (e) => {
    const step = e.shiftKey ? 40 : 10;
    const keys = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (p.fit || !keys[e.key]) return;
    e.preventDefault();
    onChange(moveBy(p, ...keys[e.key]));
  };

  return (
    <div className="framer">
      <div ref={frame} className={`thumb tone2 framer-box ${p.fit ? 'fit' : ''}`}
        tabIndex={p.fit ? -1 : 0} role="group"
        aria-label="Photo position. Drag the photo or use the arrow keys to move it."
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}
        onKeyDown={onKeyDown}>
        <img ref={img} src={src} alt="Your item photo" draggable="false" style={framingStyle(p)} />
        {!p.fit && <span className="framer-hint"><Icon.move /> Drag to move</span>}
      </div>
      <div className="framer-tools">
        <label className="framer-zoom">
          <span className="small">Zoom</span>
          <input type="range" min="1" max="3" step="0.05" value={p.zoom} disabled={p.fit}
            onChange={(e) => onChange({ ...p, zoom: Number(e.target.value) })} aria-label="Zoom" />
        </label>
        <label className="small framer-fit">
          <input type="checkbox" checked={p.fit} onChange={(e) => onChange({ ...p, fit: e.target.checked })} /> Show the whole photo
        </label>
        <button type="button" className="btn text sm" disabled={isDefaultFraming(p)} onClick={() => onChange(DEFAULT_FRAMING)}>Reset</button>
      </div>
      <p className="muted small" style={{ margin: 0 }}>
        {p.fit ? 'The whole photo shows, with plain space around it if it does not fill the frame.'
          : 'Drag the photo up, down, left or right so your item is in the frame. Buyers see it framed this way.'}
      </p>
    </div>
  );
}

// Shown above the form. With a photo, offers "Fill in with AI"; then shows the AI's suggestions
// side by side for the seller to accept (into the editable form) or dismiss.
function AIPanel({ enabled, photo, suggestion, error, used, onAsk, onAccept, onDismiss }) {
  if (!photo) {
    return <div className="aipanel muted small"><Icon.spark /> Add a photo to get AI help filling in this form.</div>;
  }
  if (suggestion.state === 'loading') {
    return (
      <div className="aipanel" aria-live="polite">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b><Icon.spark /> AI is looking at your photo…</b>
          <button type="button" className="btn text sm" onClick={onDismiss}>Cancel</button>
        </div>
        <div className="bar indeterminate"><i /></div>
        <span className="small muted">Usually takes 5 to 15 seconds.</span>
      </div>
    );
  }
  if (suggestion.state === 'ready') {
    const s = suggestion.fields;
    return (
      <div className="aipanel" aria-live="polite">
        <b><Icon.spark /> AI suggestions</b>
        <dl className="aisugg">
          <dt>Title</dt><dd>{s.title}</dd>
          <dt>Description</dt><dd>{s.desc}</dd>
          <dt>Category</dt><dd>{s.cat}</dd>
          <dt>Condition</dt><dd>{s.cond}{s.condReason && <span className="muted"> · {s.condReason}</span>}</dd>
        </dl>
        <span className="small muted">AI can get details wrong. If you use these, you can still edit every field before publishing.</span>
        <div className="row">
          <button type="button" className="btn ai sm" onClick={onAccept}>Use these suggestions</button>
          <button type="button" className="btn ghost sm" onClick={onAsk}>Try again</button>
          <button type="button" className="btn text sm" onClick={onDismiss}>No thanks</button>
        </div>
      </div>
    );
  }
  return (
    <div className="aipanel">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span><b><Icon.spark /> {used ? 'Want new suggestions?' : 'Let AI fill in the form'}</b><br />
          <span className="small muted">AI suggests a title, description, category and condition from your photo. You decide whether to use them.</span></span>
        <button type="button" className="btn ai" onClick={onAsk} disabled={!enabled}><Icon.spark /> Fill in with AI</button>
      </div>
      {!enabled && <span className="small muted">AI isn't switched on for this server yet (it needs a Gemini API key in server/.env). Fill in the form by hand for now.</span>}
      {error && <div className="banner bad" role="alert"><Icon.alert /><span>{error}</span></div>}
    </div>
  );
}

export default function Sell() {
  const { id: editId } = useParams();
  const { user } = useAuth();
  const { toast } = useUI();
  const nav = useNavigate();
  const [step, setStep] = useState(editId ? 'loading' : 'photo');
  const [f, setF] = useState(emptyForm);
  const [photo, setPhoto] = useState(null); // { url, preview }
  const [framing, setFraming] = useState(DEFAULT_FRAMING);
  const [editing, setEditing] = useState(null); // listing being edited
  const [ai, setAi] = useState({}); // field -> true (from AI) / false (edited by you)
  const [aiNote, setAiNote] = useState('');
  const [aiError, setAiError] = useState('');
  const [aiEnabled, setAiEnabled] = useState(false);
  const [suggestion, setSuggestion] = useState({ state: 'idle' }); // idle | loading | ready
  const [photoErr, setPhotoErr] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [published, setPublished] = useState(null);
  const aiCtrl = useRef(null);
  const fileInput = useRef(null);
  const [over, setOver] = useState(false);

  useEffect(() => { api('/ai/status').then((r) => setAiEnabled(r.enabled)).catch(() => {}); }, []);
  useEffect(() => {
    if (!editId) { setStep('photo'); setF(emptyForm()); setPhoto(null); setEditing(null); setAi({}); setAiError(''); return; }
    api(`/listings/${editId}`).then(({ listing: l }) => {
      if (!l.mine) { toast('Only the seller can edit this listing.'); nav(`/item/${editId}`); return; }
      setEditing(l);
      setF({ title: l.title, desc: l.desc, cat: l.cat, cond: l.cond, price: String(l.price), area: l.area, moveout: l.moveout < todayISO() ? addDays(7) : l.moveout });
      setPhoto(l.imageUrl ? { url: l.imageUrl, preview: l.imageUrl } : null);
      setFraming(l.imagePos || DEFAULT_FRAMING);
      setStep('review');
    }).catch((e) => { toast(e.message); nav('/mine'); });
  }, [editId, nav, toast]);
  useEffect(() => () => aiCtrl.current?.abort(), []);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  const set = (k, v) => {
    setF((x) => ({ ...x, [k]: v }));
    if (ai[k]) setAi((a) => ({ ...a, [k]: false }));
    if (errors[k]) setErrors((e) => { const n = { ...e }; delete n[k]; return n; });
  };

  // The AI button: Gemini reads the photo and suggests the main fields. Nothing changes in the
  // form until the seller presses "Use these suggestions", and every field stays editable after.
  const askAI = async () => {
    if (!photo) return;
    aiCtrl.current?.abort();
    aiCtrl.current = new AbortController();
    setAiError('');
    setSuggestion({ state: 'loading' });
    try {
      const { fields } = await api('/ai/listing-from-photo', { method: 'POST', body: { imageUrl: photo.url }, signal: aiCtrl.current.signal });
      setSuggestion({ state: 'ready', fields });
    } catch (e) {
      if (e.name === 'AbortError') return;
      setSuggestion({ state: 'idle' });
      setAiError(e.message);
    }
  };
  const acceptSuggestion = () => {
    const sf = suggestion.fields;
    setF((x) => ({ ...x, title: sf.title, desc: sf.desc, cat: sf.cat, cond: sf.cond }));
    setAi({ title: true, desc: true, cat: true, cond: true });
    setAiNote(sf.condReason);
    setErrors((e) => { const n = { ...e }; ['title', 'cat', 'cond'].forEach((k) => delete n[k]); return n; });
    setSuggestion({ state: 'idle' });
    toast('Suggestions added to the form. Edit anything that needs changing.');
  };
  const cancelAI = () => { aiCtrl.current?.abort(); setSuggestion({ state: 'idle' }); };

  const onFile = async (file) => {
    if (!file) return;
    setPhotoErr('');
    let blob;
    try { blob = await shrinkPhoto(file); } catch (e) { setPhotoErr(e.message); toast(e.message); return; }
    const form = new FormData();
    form.append('photo', blob, 'photo.jpg');
    setBusy(true);
    try {
      const { url } = await api('/uploads', { method: 'POST', form });
      setPhoto({ url, preview: url });
      setFraming(DEFAULT_FRAMING);
      setSuggestion({ state: 'idle' });
      setAiError('');
      if (step === 'review') { toast('Photo updated. Your details were not changed.'); return; }
      setStep('review');
    } catch (e) {
      setPhotoErr(e.message);
      toast(e.message);
    } finally { setBusy(false); }
  };

  const publish = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.title.trim()) errs.title = 'Add a title so buyers know what this is.';
    if (!f.cat) errs.cat = 'Choose a category.';
    if (!f.cond) errs.cond = 'Choose a condition.';
    if (f.price === '' || Number.isNaN(+f.price)) errs.price = 'Enter a price. Use 0 for a free item.';
    if (!f.area) errs.area = 'Choose where buyers pick up.';
    if (!f.moveout) errs.moveout = 'Add your move-out date.';
    else if (f.moveout < todayISO()) errs.moveout = 'This date has already passed. Pick today or later.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast(`Fix ${Object.keys(errs).length} field${Object.keys(errs).length > 1 ? 's' : ''} before ${editing ? 'saving' : 'publishing'}.`);
      setTimeout(() => document.querySelector('.field.invalid input, .field.invalid select, .field.invalid textarea')?.focus(), 0);
      return;
    }
    setBusy(true);
    const body = { ...f, price: Number(f.price), imageUrl: photo?.url || null, imagePos: photo && !isDefaultFraming(framing) ? framing : null, aiFilled: Object.keys(ai).length > 0 };
    try {
      const { listing } = editing
        ? await api(`/listings/${editing.id}`, { method: 'PATCH', body })
        : await api('/listings', { method: 'POST', body });
      setPublished(listing);
      setStep('done');
      toast(editing ? 'Changes saved.' : 'Listing published.');
    } catch (err) {
      setErrors(err.fields || {});
      toast(err.message);
    } finally { setBusy(false); }
  };

  const restart = () => {
    if (editId) { nav('/sell'); return; }
    cancelAI(); setStep('photo'); setF(emptyForm()); setPhoto(null); setAi({}); setAiError(''); setErrors({}); setPublished(null);
  };

  const chip = (k) => (k in ai ? (ai[k]
    ? <span className="pill ai"><Icon.spark /> Filled by AI</span>
    : <span className="pill edited">Edited by you</span>) : null);
  const err = (k) => errors[k] && <span className="err" id={`err-${k}`}>{errors[k]}</span>;
  // Ties a field to its error message, so screen readers announce "invalid" and read the message.
  const invalid = (k) => (errors[k] ? { 'aria-invalid': 'true', 'aria-describedby': `err-${k}` } : {});
  const preview = photo ? <PhotoFramer src={photo.preview} pos={framing} onChange={setFraming} /> : <div className="thumb tone2"><span className="muted small">No photo added</span></div>;

  if (step === 'loading') return <p className="muted" style={{ padding: 24 }}>Loading…</p>;

  if (step === 'photo') {
    return (
      <>
        <Stepper step={step} />
        <div style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div><h1>Sell an item</h1><p className="muted" style={{ marginTop: 6 }}>Add one photo, then fill in the details{aiEnabled ? ' yourself or with AI help' : ''}. Nothing is posted until you press Publish.</p></div>
          {aiEnabled && <div className="banner ai"><Icon.spark /><span>After you add a photo, press <b>Fill in with AI</b> and AI suggests the title, description, category and condition. You choose whether to use them.</span></div>}
          <label className={`drop ${over ? 'over' : ''}`} htmlFor="file"
            onDragEnter={(e) => { e.preventDefault(); setOver(true); }} onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={(e) => { e.preventDefault(); setOver(false); }}
            onDrop={(e) => { e.preventDefault(); setOver(false); onFile(e.dataTransfer.files[0]); }}>
            <span className="ic"><Icon.upload /></span>
            <b>{busy ? 'Uploading…' : 'Drop a photo here or choose a file'}</b>
            <span className="muted small">JPG, PNG, WebP or GIF up to 15 MB. Large photos are shrunk before upload.</span>
            <input type="file" id="file" ref={fileInput} className="sr-only" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={(e) => onFile(e.target.files[0])} />
          </label>
          <p className="photoerr" role="alert">{photoErr}</p>
          <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
            <span className="muted small">No photo handy?</span>
            <button className="btn ghost sm" onClick={() => setStep('review')}>Fill in the details by hand</button>
          </div>
        </div>
      </>
    );
  }

  if (step === 'done' && published) {
    return (
      <>
        <Stepper step={step} />
        <div className="success">
          <span className="tick"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"><path d="M5 12l5 5 9-10" /></svg></span>
          <h1>{editing ? 'Listing updated' : 'Your listing is published'}</h1>
          <p className="muted">Students can find it in Browse now. It hides itself after your move-out date, {fmtDate(published.moveout)}.</p>
          <ListingCard l={published} />
          <div className="row" style={{ justifyContent: 'center' }}>
            <Link className="btn" to={`/item/${published.id}`}>View listing</Link>
            <button className="btn ghost" onClick={restart}>List another item</button>
            <Link className="btn text" to="/mine">My listings</Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Stepper step="review" />
      <div className="sellgrid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {preview}
          <div className="row">
            <label className="btn ghost sm" htmlFor="file2">{photo ? 'Replace photo' : 'Add a photo'}</label>
            <input type="file" id="file2" className="sr-only" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => onFile(e.target.files[0])} />
            {photo && <button type="button" className="btn text sm" onClick={() => { cancelAI(); setPhoto(null); setFraming(DEFAULT_FRAMING); }}>Remove photo</button>}
          </div>
          <p className="photoerr" role="alert">{photoErr}</p>
          {!editing && <button className="btn text sm" onClick={restart} style={{ alignSelf: 'flex-start' }}>Start over</button>}
        </div>
        <form className="listing" onSubmit={publish} noValidate aria-labelledby="formtitle">
          <div><h1 id="formtitle">{editing ? 'Edit your listing' : 'Check your listing'}</h1></div>
          {editing && <div className="banner info"><Icon.alert /><span>You're editing a published listing. Changes apply when you press Save changes.</span></div>}
          {!editing && <AIPanel enabled={aiEnabled} photo={photo} suggestion={suggestion} error={aiError} used={Object.keys(ai).length > 0}
            onAsk={askAI} onAccept={acceptSuggestion} onDismiss={cancelAI} />}
          {editing ? null
            : Object.keys(ai).length ? <div className="banner ai"><Icon.spark /><span><b>Written by AI from your photo.</b> AI can get details wrong, so check every field and change anything that's off. Nothing is posted until you press Publish.{aiNote && <> <span className="muted">Condition: {aiNote}</span></>}</span></div>
                : <div className="banner info"><Icon.alert /><span>Fill in the details below. Nothing is posted until you press Publish.</span></div>}
          <div className={`field ${errors.title ? 'invalid' : ''}`}>
            <label htmlFor="f-title">Title {chip('title')}</label>
            <input className="input" id="f-title" value={f.title} maxLength={70} placeholder="e.g. Wooden study desk with drawer" onChange={(e) => set('title', e.target.value)} {...invalid('title')} />{err('title')}
          </div>
          <div className="field">
            <label htmlFor="f-desc">Description {chip('desc')}</label>
            <textarea id="f-desc" rows={4} maxLength={2000} value={f.desc} placeholder="Size, flaws, what's included" onChange={(e) => set('desc', e.target.value)} />
          </div>
          <div className="two">
            <div className={`field ${errors.cat ? 'invalid' : ''}`}>
              <label htmlFor="f-cat">Category {chip('cat')}</label>
              <select id="f-cat" value={f.cat} onChange={(e) => set('cat', e.target.value)} {...invalid('cat')}><option value="">Choose a category</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>{err('cat')}
            </div>
            <div className={`field ${errors.area ? 'invalid' : ''}`}>
              <label htmlFor="f-area">Pickup area</label>
              <select id="f-area" value={f.area} onChange={(e) => set('area', e.target.value)} {...invalid('area')}><option value="">Where buyers pick up</option>{Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)}</select>{err('area')}
            </div>
          </div>
          <div className={`field ${errors.cond ? 'invalid' : ''}`}>
            <span className="lab" id="lab-cond">Condition {chip('cond')}</span>
            <div className="seg" role="radiogroup" aria-labelledby="lab-cond" {...invalid('cond')}>
              {CONDS.map((c) => <label key={c}><input type="radio" name="cond" value={c} checked={f.cond === c} onChange={() => set('cond', c)} />{c}</label>)}
            </div>
            <span className="hint">{f.cond ? COND_NOTE[f.cond] : 'Pick the closest match.'}</span>{err('cond')}
          </div>
          <div className={`field ${errors.price ? 'invalid' : ''}`}>
            <label htmlFor="f-price">Your price</label>
            <Suggestion cat={f.cat} cond={f.cond} price={f.price} excludeId={editing?.id} onUse={(v) => set('price', v)} />
            <div className="money" style={{ maxWidth: 180 }}><span>$</span>
              <input className="input" id="f-price" inputMode="numeric" value={f.price} placeholder="0" onChange={(e) => set('price', e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} {...invalid('price')} />
            </div>
            <span className="hint">You set the final price. Enter 0 to list it free.</span>{err('price')}
          </div>
          <div className={`field ${errors.moveout ? 'invalid' : ''}`} style={{ maxWidth: 260 }}>
            <label htmlFor="f-moveout">Your move-out date</label>
            <input className="input" type="date" id="f-moveout" min={todayISO()} value={f.moveout} onChange={(e) => set('moveout', e.target.value)} {...invalid('moveout')} />
            <span className="hint">After this date the listing hides itself from Browse.</span>{err('moveout')}
          </div>
          <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
            <button type="submit" className="btn" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Publish listing'}</button>
            <button type="button" className="btn text" onClick={editing ? () => nav('/mine') : restart}>{editing ? 'Cancel editing' : 'Discard draft'}</button>
          </div>
        </form>
      </div>
    </>
  );
}
