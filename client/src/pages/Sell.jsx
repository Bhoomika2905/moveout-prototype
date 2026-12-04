import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, qs } from '../api.js';
import { useAuth } from '../auth.jsx';
import { AREAS, CATS, CONDS, COND_NOTE, addDays, todayISO, fmtDate } from '../constants.js';
import { Icon, Thumb, useUI } from '../ui.jsx';
import { ListingCard } from './Browse.jsx';

const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const MAX_DIM = 1280;
const AI_STEPS = ['Reading your photo', 'Identifying the item', 'Grading condition', 'Writing title and description'];
const emptyForm = () => ({ title: '', desc: '', cat: '', cond: '', price: '', area: '', moveout: addDays(14) });

// Shrinks a photo in the browser before upload: faster uploads and a smaller image for Claude.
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
  const idx = { photo: 0, analyzing: 0.5, review: 1, done: 2 }[step];
  return (
    <div className="stepper" aria-label="Progress">
      {['Add a photo', 'Review details & price', 'Published'].map((t, i) => (
        <span key={t} style={{ display: 'contents' }}>
          {i > 0 && <span className="sep" />}
          <span className={idx > i ? 'done' : (idx === i || (idx === 0.5 && i === 0)) ? 'on' : ''}><i>{idx > i ? <Icon.check /> : i + 1}</i>{t}</span>
        </span>
      ))}
    </div>
  );
}

function Suggestion({ cat, cond, price, excludeId, onUse }) {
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

export default function Sell() {
  const { id: editId } = useParams();
  const { user } = useAuth();
  const { toast } = useUI();
  const nav = useNavigate();
  const [step, setStep] = useState(editId ? 'loading' : 'photo');
  const [f, setF] = useState(emptyForm);
  const [photo, setPhoto] = useState(null); // { url, preview }
  const [editing, setEditing] = useState(null); // listing being edited
  const [ai, setAi] = useState({}); // field -> true (from Claude) / false (edited by you)
  const [aiNote, setAiNote] = useState('');
  const [aiError, setAiError] = useState('');
  const [aiEnabled, setAiEnabled] = useState(false);
  const [useClaude, setUseClaude] = useState(true);
  const [aiStep, setAiStep] = useState(0);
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

  const runClaude = async (url) => {
    setStep('analyzing');
    setAiError('');
    setAiStep(0);
    const timer = setInterval(() => setAiStep((s) => Math.min(AI_STEPS.length - 1, s + 1)), 1800);
    aiCtrl.current = new AbortController();
    try {
      const { fields } = await api('/ai/listing-from-photo', { method: 'POST', body: { imageUrl: url }, signal: aiCtrl.current.signal });
      setF((x) => ({ ...x, title: fields.title, desc: fields.desc, cat: fields.cat, cond: fields.cond }));
      setAi({ title: true, desc: true, cat: true, cond: true });
      setAiNote(fields.condReason);
      toast('Claude filled in the details. Check them before publishing.');
    } catch (e) {
      if (e.name === 'AbortError') return;
      setAi({});
      setAiError(e.message);
    } finally {
      clearInterval(timer);
      setStep('review');
    }
  };

  const onFile = async (file) => {
    if (!file) return;
    setPhotoErr('');
    if (!user.verified) { setPhotoErr('Confirm your @illinois.edu email before adding a photo.'); return; }
    let blob;
    try { blob = await shrinkPhoto(file); } catch (e) { setPhotoErr(e.message); toast(e.message); return; }
    const form = new FormData();
    form.append('photo', blob, 'photo.jpg');
    setBusy(true);
    try {
      const { url } = await api('/uploads', { method: 'POST', form });
      setPhoto({ url, preview: url });
      if (step === 'review') { toast('Photo updated. Your details were not changed.'); return; }
      if (aiEnabled && useClaude) runClaude(url);
      else setStep('review');
    } catch (e) {
      setPhotoErr(e.message);
      toast(e.message);
    } finally { setBusy(false); }
  };

  const skipAI = () => { aiCtrl.current?.abort(); setAi({}); setAiError(''); setStep('review'); };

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
    const body = { ...f, price: Number(f.price), imageUrl: photo?.url || null, aiFilled: Object.keys(ai).length > 0 };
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
    setStep('photo'); setF(emptyForm()); setPhoto(null); setAi({}); setAiError(''); setErrors({}); setPublished(null);
  };

  const chip = (k) => (k in ai ? (ai[k]
    ? <span className="pill ai"><Icon.spark /> Filled by Claude</span>
    : <span className="pill edited">Edited by you</span>) : null);
  const err = (k) => errors[k] && <span className="err" id={`err-${k}`}>{errors[k]}</span>;
  const preview = photo ? <Thumb src={photo.preview} className="tone2" alt="Your item photo" /> : <div className="thumb tone2"><span className="muted small">No photo added</span></div>;

  if (step === 'loading') return <p className="muted" style={{ padding: 24 }}>Loading…</p>;

  if (step === 'photo') {
    return (
      <>
        <Stepper step={step} />
        <div style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div><h1>Sell an item</h1><p className="muted" style={{ marginTop: 6 }}>Add one photo{aiEnabled ? ' and Claude writes the title, description, category and condition for you to check' : ', then fill in the details'}. Nothing is posted until you press Publish.</p></div>
          {!user.verified && <div className="banner warn"><Icon.alert /><span>Confirm your @illinois.edu email to sell. Check your inbox for the verification link.</span></div>}
          {aiEnabled ? (
            <label className="check aicard" style={{ alignItems: 'flex-start' }}>
              <input type="checkbox" checked={useClaude} onChange={(e) => setUseClaude(e.target.checked)} />
              <span><b>Let Claude fill in the details from my photo.</b><br /><span className="muted small">Your photo is sent to Anthropic's Claude AI to write a draft listing. You can edit every field before publishing.</span></span>
            </label>
          ) : (
            <div className="banner info"><Icon.alert /><span>AI listing help isn't switched on for this server, so you'll fill in the details yourself.</span></div>
          )}
          <label className={`drop ${over ? 'over' : ''}`} htmlFor="file"
            onDragEnter={(e) => { e.preventDefault(); setOver(true); }} onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={(e) => { e.preventDefault(); setOver(false); }}
            onDrop={(e) => { e.preventDefault(); setOver(false); onFile(e.dataTransfer.files[0]); }}>
            <span className="ic"><Icon.upload /></span>
            <b>{busy ? 'Uploading…' : 'Drop a photo here or choose a file'}</b>
            <span className="muted small">JPG, PNG, WebP or GIF up to 15 MB. Large photos are shrunk before upload.</span>
            <input type="file" id="file" ref={fileInput} className="sr-only" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy || !user.verified} onChange={(e) => onFile(e.target.files[0])} />
          </label>
          <p className="photoerr" role="alert">{photoErr}</p>
          <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
            <span className="muted small">No photo handy?</span>
            <button className="btn ghost sm" onClick={() => setStep('review')} disabled={!user.verified}>Fill in the details by hand</button>
          </div>
        </div>
      </>
    );
  }

  if (step === 'analyzing') {
    return (
      <>
        <Stepper step={step} />
        <div className="sellgrid"><div>{preview}</div>
          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-live="polite">
            <div className="row"><span className="pill ai"><Icon.spark /> Claude</span><span className="muted small">Usually takes 5 to 15 seconds</span></div>
            <h2>Writing your listing…</h2>
            <div className="bar"><i style={{ width: `${((aiStep + 1) / AI_STEPS.length) * 100 - 8}%` }} /></div>
            <div className="progress"><ul>
              {AI_STEPS.map((t, i) => (
                <li key={t} className={i < aiStep ? 'did' : i === aiStep ? 'now' : ''}><span className="dot">{i < aiStep && <Icon.check />}</span>{t}</li>
              ))}
            </ul></div>
            <div className="row"><button className="btn ghost sm" onClick={skipAI}>Skip AI and fill in by hand</button></div>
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
            {photo && <button type="button" className="btn text sm" onClick={() => setPhoto(null)}>Remove photo</button>}
            {photo && aiEnabled && <button type="button" className="btn text sm" onClick={() => runClaude(photo.url)}><Icon.spark /> {Object.keys(ai).length ? 'Ask Claude again' : 'Fill in with Claude'}</button>}
          </div>
          <p className="photoerr" role="alert">{photoErr}</p>
          {!editing && <button className="btn text sm" onClick={restart} style={{ alignSelf: 'flex-start' }}>Start over</button>}
        </div>
        <form className="listing" onSubmit={publish} noValidate aria-labelledby="formtitle">
          <div><h1 id="formtitle">{editing ? 'Edit your listing' : 'Check your listing'}</h1></div>
          {editing ? <div className="banner info"><Icon.alert /><span>You're editing a published listing. Changes apply when you press Save changes.</span></div>
            : aiError ? <div className="banner bad" role="alert"><Icon.alert /><span><b>Claude couldn't fill this in.</b> {aiError}</span></div>
              : Object.keys(ai).length ? <div className="banner ai"><Icon.spark /><span><b>Written by Claude from your photo.</b> AI can get details wrong, so check every field and change anything that's off. Nothing is posted until you press Publish.{aiNote && <> <span className="muted">Condition: {aiNote}</span></>}</span></div>
                : <div className="banner info"><Icon.alert /><span>Fill in the details below. Nothing is posted until you press Publish.</span></div>}
          <div className={`field ${errors.title ? 'invalid' : ''}`}>
            <label htmlFor="f-title">Title {chip('title')}</label>
            <input className="input" id="f-title" value={f.title} maxLength={70} placeholder="e.g. Wooden study desk with drawer" onChange={(e) => set('title', e.target.value)} aria-invalid={errors.title ? 'true' : undefined} aria-describedby={errors.title ? 'err-title' : undefined} />{err('title')}
          </div>
          <div className="field">
            <label htmlFor="f-desc">Description {chip('desc')}</label>
            <textarea id="f-desc" rows={4} maxLength={2000} value={f.desc} placeholder="Size, flaws, what's included" onChange={(e) => set('desc', e.target.value)} />
          </div>
          <div className="two">
            <div className={`field ${errors.cat ? 'invalid' : ''}`}>
              <label htmlFor="f-cat">Category {chip('cat')}</label>
              <select id="f-cat" value={f.cat} onChange={(e) => set('cat', e.target.value)}><option value="">Choose a category</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>{err('cat')}
            </div>
            <div className={`field ${errors.area ? 'invalid' : ''}`}>
              <label htmlFor="f-area">Pickup area</label>
              <select id="f-area" value={f.area} onChange={(e) => set('area', e.target.value)}><option value="">Where buyers pick up</option>{Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)}</select>{err('area')}
            </div>
          </div>
          <div className={`field ${errors.cond ? 'invalid' : ''}`}>
            <span className="lab" id="lab-cond">Condition {chip('cond')}</span>
            <div className="seg" role="radiogroup" aria-labelledby="lab-cond">
              {CONDS.map((c) => <label key={c}><input type="radio" name="cond" value={c} checked={f.cond === c} onChange={() => set('cond', c)} />{c}</label>)}
            </div>
            <span className="hint">{f.cond ? COND_NOTE[f.cond] : 'Pick the closest match.'}</span>{err('cond')}
          </div>
          <div className={`field ${errors.price ? 'invalid' : ''}`}>
            <label htmlFor="f-price">Your price</label>
            <Suggestion cat={f.cat} cond={f.cond} price={f.price} excludeId={editing?.id} onUse={(v) => set('price', v)} />
            <div className="money" style={{ maxWidth: 180 }}><span>$</span>
              <input className="input" id="f-price" inputMode="numeric" value={f.price} placeholder="0" onChange={(e) => set('price', e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} aria-invalid={errors.price ? 'true' : undefined} />
            </div>
            <span className="hint">You set the final price. Enter 0 to list it free.</span>{err('price')}
          </div>
          <div className={`field ${errors.moveout ? 'invalid' : ''}`} style={{ maxWidth: 260 }}>
            <label htmlFor="f-moveout">Your move-out date</label>
            <input className="input" type="date" id="f-moveout" min={todayISO()} value={f.moveout} onChange={(e) => set('moveout', e.target.value)} />
            <span className="hint">After this date the listing hides itself from Browse.</span>{err('moveout')}
          </div>
          <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
            <button type="submit" className="btn" disabled={busy || !user.verified}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Publish listing'}</button>
            <button type="button" className="btn text" onClick={editing ? () => nav('/mine') : restart}>{editing ? 'Cancel editing' : 'Discard draft'}</button>
          </div>
        </form>
      </div>
    </>
  );
}
