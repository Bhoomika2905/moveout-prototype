import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, stagger, useAnimate, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { AREAS, CATS, CONDS } from '../constants.js';
import { ARTS, Icon, Thumb } from '../ui.jsx';
import { ListingCard } from './Browse.jsx';
import { Suggestion } from './Sell.jsx';
import '../landing.css';

// The public front page at "/". The app itself starts at /browse.
// Every automatic animation finishes within 5 seconds, and none run when the visitor prefers reduced motion.

const icon = (body, sw = 2) => () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{body}</svg>
);
const I = {
  user: icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>),
  cash: icon(<><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.8" /></>),
  pin: icon(<><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>),
  flag: icon(<path d="M5 21V4h12l-2.5 4.5L17 13H5" />),
  arrow: icon(<path d="M5 12h14M13 6l6 6-6 6" />, 2.2),
  plus: icon(<path d="M12 5v14M5 12h14" />, 2.6),
  check: icon(<path d="M5 12l5 5 9-10" />, 3),
};
const SPARK = 'M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z';
const SPOTS = Object.entries(AREAS).sort((a, b) => a[1] - b[1]);
const SHOW_CATS = ['All', 'Desks', 'Seating', 'Appliances', 'Electronics', 'Textbooks'];
const art = (name, x, y, s, cls = 'lp-art') => <g className={cls} transform={`translate(${x} ${y}) scale(${s})`}>{ARTS[name]}</g>;

export default function Landing() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="lp">
        <a className="skip" href="#app">Skip to main content</a>
        <Top />
        <main id="app" className="lp-main" tabIndex={-1}>
          <Hero />
          <Spots />
          <How />
          <Listed />
          <Pricing />
          <Replies />
          <Safety />
          <Faq />
          <Closing />
        </main>
        <Foot />
      </div>
    </MotionConfig>
  );
}

function Top() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open]);
  return (
    <header className="lp-top lp-green" ref={ref}>
      <div className="wrap">
        <Link className="lp-logo" to="/" aria-label="MoveOut home"><span className="mark"><Icon.box /></span>MoveOut</Link>
        <button type="button" className="lp-menu-btn" aria-expanded={open} aria-controls="lp-menu" onClick={() => setOpen((o) => !o)}>
          {open ? <Icon.close /> : <Icon.menu />}Menu
        </button>
        <div className={`lp-menu ${open ? 'open' : ''}`} id="lp-menu">
          <nav aria-label="Sections" onClick={(e) => { if (e.target.closest('a')) setOpen(false); }}>
            <a href="#how">How it works</a><a href="#listed">Listings</a><a href="#pricing">Pricing</a><a href="#safety">Safety</a><a href="#faq">FAQ</a>
          </nav>
          <div className="lp-acts">
            {user && <Link className="lp-btn" to="/browse">Open MoveOut</Link>}
            {user === null && <><Link className="lp-link" to="/login">Log in</Link><Link className="lp-btn" to="/signup">Sign up</Link></>}
          </div>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const search = (e) => {
    e.preventDefault();
    const v = q.trim();
    nav(v ? `/browse?q=${encodeURIComponent(v)}` : '/browse');
  };
  return (
    <section className="lp-hero lp-green" aria-labelledby="lp-h1">
      <div className="wrap lp-hero-grid">
        <div className="lp-hero-copy">
          <h1 id="lp-h1">Sell your dorm stuff before move-out day.</h1>
          <p className="lp-lead">MoveOut is the marketplace for UIUC students. One photo becomes a listing, students nearby message you, and you hand things over at a campus spot you choose.</p>
          <form className="lp-search" role="search" onSubmit={search}>
            <Icon.search />
            <label className="sr-only" htmlFor="lp-q">Search listings</label>
            <input id="lp-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search desks, mini-fridges, textbooks…" autoComplete="off" />
            <button type="submit" className="lp-btn">Search</button>
          </form>
        </div>
        <div className="lp-hero-side">
          <div className="lp-row"><Link className="lp-btn" to="/browse">Browse listings <I.arrow /></Link><Link className="lp-btn ghost" to="/sell">Sell an item</Link></div>
          <ul className="lp-facts">
            <li><I.user />For students with a .edu email</li>
            <li><I.cash />No fees. Buyers pay in person at pickup.</li>
            <li><I.pin />{SPOTS.length} pickup spots on and near campus</li>
          </ul>
        </div>
        <Scene />
      </div>
    </section>
  );
}

// One item's trip: packed box, the phone where AI fills in the listing, the published card and a buyer's message.
function Scene() {
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate();
  useEffect(() => {
    if (reduce) return undefined;
    const run = animate([
      ['.lp-arc-1', { opacity: [0, 1] }, { duration: 0.35, at: 0.8 }],
      ['.lp-lamp', { y: [0, -14, 0] }, { duration: 0.45, at: 0.8 }],
      ['.lp-flash', { opacity: [0, 0.7, 0] }, { duration: 0.3, at: 1.25 }],
      ['.lp-load', { opacity: [0, 1] }, { duration: 0.1, at: 1.3 }],
      ['.lp-load i', { scaleX: [0, 1] }, { duration: 0.55, at: 1.4, ease: 'easeInOut' }],
      ['.lp-load', { opacity: 0 }, { duration: 0.15, at: 1.95 }],
      ['.lp-type', { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, { duration: 0.28, at: 1.95, delay: stagger(0.16) }],
      ['.lp-mini i', { scaleX: [0, 1] }, { duration: 0.3, at: 2.6 }],
      ['.lp-use', { scale: [1, 0.94, 1] }, { duration: 0.22, at: 2.9 }],
      ['.lp-arc-2', { opacity: [0, 1] }, { duration: 0.3, at: 3.1 }],
      ['.lp-pub', { opacity: [0, 1], y: [16, 0], scale: [0.95, 1] }, { type: 'spring', stiffness: 300, damping: 22, at: 3.35 }],
      ['.lp-bub', { opacity: [0, 1], y: [8, 0] }, { duration: 0.25, at: 3.95 }],
      ['.lp-seen', { opacity: [0, 1] }, { duration: 0.25, at: 4.45 }],
    ]);
    return () => run.stop();
  }, [reduce, animate]);
  const rise = (delay) => (reduce ? {} : { initial: { opacity: 0, y: 40 }, animate: { opacity: 1, y: 0 }, transition: { type: 'spring', stiffness: 110, damping: 18, delay } });
  return (
    <div ref={scope} className={`lp-scene ${reduce ? '' : 'lp-play'}`} role="img"
      aria-label="Listing a desk lamp on MoveOut: AI suggests the title, category, condition and a price range from one photo, the listing goes live, and a buyer asks to pick it up.">
      <motion.div className="lp-st-box" {...rise(0.25)}>
        <svg className="lp-arc lp-arc-1" viewBox="0 0 120 110"><path d="M8 104 C 26 44, 64 16, 112 18" /></svg>
        <svg viewBox="0 0 240 212" className="art lp-box">
          <ellipse className="lp-shd" cx="122" cy="198" rx="108" ry="10" />
          <path className="lp-bx-flap2" d="M78 78 L214 78 L224 40 L90 40 Z" />
          <path className="lp-bx-in" d="M34 98 L78 78 L214 78 L170 98 Z" />
          {art('monitor', 40, 22, 0.88, 'lp-itm')}
          {art('books', 96, 40, 0.62, 'lp-itm')}
          <g className="lp-lamp">{art('lamp', 128, 6, 0.8, 'lp-itm')}</g>
          <path className="lp-bx-front" d="M34 98 L170 98 L170 188 L34 188 Z" />
          <path className="lp-bx-side" d="M170 98 L214 78 L214 168 L170 188 Z" />
          <path className="lp-bx-flap" d="M34 98 L78 78 L54 52 L8 72 Z" />
          <path className="lp-bx-flap" d="M170 98 L214 78 L236 106 L192 126 Z" />
          <path className="lp-bx-edge" d="M34 98 L170 98 L214 78" />
          <rect className="lp-bx-tape" x="90" y="98" width="22" height="90" />
          <rect className="lp-bx-label" x="122" y="132" width="38" height="28" rx="2" />
          <rect className="lp-bx-pen" x="127" y="139" width="24" height="3" rx="1.5" />
          <rect className="lp-bx-pen" x="127" y="147" width="16" height="3" rx="1.5" />
        </svg>
      </motion.div>
      <motion.div className="lp-phone" {...rise(0.1)}>
        <div className="lp-ph-bar"><span>9:41</span><svg viewBox="0 0 46 12"><g fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5" width="3" height="7" rx="1" /><rect x="10" y="2" width="3" height="10" rx="1" /><rect x="24" y="1" width="20" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" /><rect x="26.5" y="3.5" width="12" height="5" rx="1.5" /></g></svg></div>
        <div className="lp-ph-head"><span className="mark"><Icon.box /></span><b>Sell an item</b><span>Review</span></div>
        <div className="lp-ph-photo"><Thumb listing={{ art: 'lamp', tone: 2 }} /><i className="lp-flash" /></div>
        <div className="aipanel">
          <b><Icon.spark /> AI suggestions</b>
          <div className="bar lp-load"><i /></div>
          <dl className="aisugg">
            <dt>Title</dt><dd><span className="lp-type">LED desk lamp</span></dd>
            <dt>Category</dt><dd><span className="lp-type">Lighting</span></dd>
            <dt>Condition</dt><dd><span className="lp-type">Like new</span></dd>
          </dl>
          <div className="lp-ph-price"><span>Suggested price</span><b className="price">$8 – $15</b></div>
          <div className="lp-mini"><i /><span /></div>
          <span className="btn ai sm lp-use">Use these suggestions</span>
        </div>
      </motion.div>
      <motion.div className="lp-st-card" {...rise(0.4)}>
        <svg className="lp-arc lp-arc-2" viewBox="0 0 110 80"><path d="M4 66 C 28 6, 72 4, 104 34" /></svg>
        <div className="card lp-pub">
          <div style={{ position: 'relative' }}>
            <Thumb listing={{ art: 'lamp', tone: 2 }} />
            <div className="tl"><span className="pill available"><Icon.check /> Published</span></div>
          </div>
          <div className="body"><span className="price">$10</span><span className="title">LED desk lamp</span><span className="meta">Like new · 0.2 mi · Illini Union</span></div>
        </div>
        <p className="lp-bub">Hi! Can I pick it up Friday at the Union?</p>
        <span className="lp-seen">Seen</span>
      </motion.div>
    </div>
  );
}

// Pickup spots on packing tape. It drifts as the page scrolls, so it only moves when the visitor does.
function Spots() {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useTransform(scrollYProgress, [0, 1], ['0%', '-22%']);
  const list = SPOTS.map(([name, d]) => <li key={name}><I.pin />{name}<span>{d} mi</span></li>);
  return (
    <div className={`lp-tape ${reduce ? 'still' : ''}`} ref={ref}>
      <motion.div className="lp-tape-track" style={reduce ? undefined : { x }}>
        <ul aria-label="Pickup spots, with distance from the Main Quad">{list}</ul>
        {!reduce && <ul aria-hidden="true">{list}</ul>}
      </motion.div>
    </div>
  );
}

const STEPS = [
  {
    title: 'Take one photo', tone: 1,
    text: 'Add a photo and drag it so the item sits nicely in the frame. Big photos are shrunk in your browser before they upload.',
    pic: <svg viewBox="0 0 200 125" className="art">{art('desk', 52, 10, 0.96)}<path className="lp-s-ink" d="M40 30 V16 H56 M144 16 H160 V30 M160 96 V110 H144 M56 110 H40 V96" /><circle className="lp-f-brand" cx="180" cy="63" r="11" /><circle className="lp-f-card" cx="180" cy="63" r="5" /></svg>,
  },
  {
    title: 'Let AI fill in the details', tone: 3,
    text: 'Press Fill in with AI to get a suggested title, description, category and condition. Nothing changes until you choose Use these suggestions, and every field stays editable.',
    pic: <svg viewBox="0 0 200 125"><rect className="lp-f-card" x="34" y="16" width="132" height="94" rx="12" /><path className="lp-f-ai" d={SPARK} transform="translate(46 26) scale(.667)" /><rect className="lp-f-aibg" x="68" y="29" width="58" height="10" rx="5" /><rect className="lp-f-line" x="46" y="52" width="104" height="9" rx="4.5" /><rect className="lp-f-line" x="46" y="67" width="74" height="9" rx="4.5" /><rect className="lp-f-ai" x="46" y="86" width="66" height="14" rx="7" /><rect className="lp-f-line" x="118" y="86" width="34" height="14" rx="7" /></svg>,
  },
  {
    title: 'Hand it off on campus', tone: 2,
    text: 'Buyers message you in the app. Meet at a spot like the Illini Union, mark the item sold, and the listing hides itself after your move-out date.',
    pic: <svg viewBox="0 0 200 125" className="art"><path className="lp-s-path" d="M-10 104 C 50 70, 90 118, 140 84 S 200 60, 214 66" /><path className="lp-s-dash" d="M-10 104 C 50 70, 90 118, 140 84 S 200 60, 214 66" />{art('lamp', 44, 56, 0.4)}<g className="lp-pin" transform="translate(112 10) scale(2.667)"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></g><circle className="lp-f-brand" cx="144" cy="80" r="5" /></svg>,
  },
];

function How() {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 55%'] });
  return (
    <section id="how" className="lp-sec" aria-labelledby="lp-how">
      <div className="wrap">
        <div className="lp-split"><h2 id="lp-how">From packed box to picked up</h2><p className="lp-lead">Listing takes one photo and a quick check. Pickup happens at a public campus spot you choose, before you leave town.</p></div>
        <div className="lp-rail"><motion.i style={reduce ? undefined : { scaleX: scrollYProgress }} /></div>
        <ol className="lp-steps" ref={ref}>
          {STEPS.map((s) => (
            <li key={s.title}>
              <motion.div className={`lp-pic tone${s.tone}`} aria-hidden="true" initial={reduce ? false : { y: 16, rotate: -2 }} whileInView={{ y: 0, rotate: 0 }}
                viewport={{ once: true, amount: 0.6 }} transition={{ type: 'spring', stiffness: 180, damping: 14 }}>{s.pic}</motion.div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// The newest real listings, straight from the Browse API.
function Listed() {
  const [all, setAll] = useState(null);
  const [failed, setFailed] = useState(false);
  const [cat, setCat] = useState('All');
  useEffect(() => {
    const ctrl = new AbortController();
    api('/listings?pending=false&sort=new', { signal: ctrl.signal })
      .then((r) => setAll(r.listings))
      .catch((e) => { if (e.name !== 'AbortError') setFailed(true); });
    return () => ctrl.abort();
  }, []);
  const inCat = (all || []).filter((l) => cat === 'All' || l.cat === cat);
  const shown = inCat.slice(0, 8);
  let status = 'Loading listings…';
  if (failed) status = "Listings couldn't load right now.";
  else if (all) status = cat === 'All' ? `The ${shown.length} newest of ${all.length} items` : `${inCat.length} ${inCat.length === 1 ? 'item' : 'items'} in ${cat}${inCat.length > shown.length ? `, newest ${shown.length} shown` : ''}`;
  return (
    <section id="listed" className="lp-sec lp-alt" aria-labelledby="lp-listed">
      <div className="wrap">
        <div className="lp-split">
          <div>
            <h2 id="lp-listed">Just listed near campus</h2>
            <p className="lp-lead">{all ? `${all.length} items are ready for pickup right now. ` : ''}Every listing shows its pickup spot and how far it is from the Main Quad.</p>
          </div>
          <div className="lp-end"><Link className="lp-btn" to="/browse">See all listings <I.arrow /></Link></div>
        </div>
        <div className="lp-chips" role="group" aria-label="Show a category">
          {SHOW_CATS.map((c) => <button key={c} type="button" className="lp-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        <p className="lp-count" aria-live="polite">{status}</p>
        {failed ? (
          <p><Link to="/browse">Open Browse</Link> to see everything that's listed.</p>
        ) : (
          <div className="grid lp-grid">
            {!all && Array.from({ length: 4 }, (_, i) => <div key={i} className="lp-skel" aria-hidden="true" />)}
            <AnimatePresence mode="popLayout">
              {shown.map((l, i) => (
                <motion.div key={l.id} layout initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 32, delay: i * 0.03 }}>
                  <ListingCard l={l} />
                </motion.div>
              ))}
            </AnimatePresence>
            {all && !shown.length && <div className="empty" style={{ gridColumn: '1/-1' }}><h3>Nothing in {cat} right now</h3><Link className="btn ghost sm" to="/browse">See all listings</Link></div>}
          </div>
        )}
      </div>
    </section>
  );
}

// The same price check the Sell page uses, on real campus listings.
function Pricing() {
  const [cat, setCat] = useState('Desks');
  const [cond, setCond] = useState('Good');
  const [price, setPrice] = useState('');
  return (
    <section id="pricing" className="lp-sec" aria-labelledby="lp-pricing">
      <div className="wrap lp-duo">
        <div>
          <h2 id="lp-pricing">Know what it's worth</h2>
          <p className="lp-lead">MoveOut compares similar items on campus, including ones that already sold, and suggests the middle half of their prices. Try it with something you own.</p>
          <ul className="lp-ticks">
            <li><I.check />The range comes from real MoveOut listings, so it moves as students post.</li>
            <li><I.check />With fewer than 3 matches in the same condition, it uses any condition and says so.</li>
            <li><I.check />You always set the final price. Set it to 0 to give something away.</li>
          </ul>
        </div>
        <div className="lp-panel">
          <div className="two">
            <div className="field"><label htmlFor="lp-cat">Category</label>
              <select id="lp-cat" value={cat} onChange={(e) => setCat(e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div className="field"><label htmlFor="lp-cond">Condition</label>
              <select id="lp-cond" value={cond} onChange={(e) => setCond(e.target.value)}>{CONDS.map((c) => <option key={c}>{c}</option>)}</select></div>
          </div>
          <div className="field"><label htmlFor="lp-price">Your price <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></label>
            <div className="money"><span aria-hidden="true">$</span><input id="lp-price" className="input" inputMode="numeric" autoComplete="off" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, '').slice(0, 4))} /></div>
          </div>
          <div aria-live="polite"><Suggestion cat={cat} cond={cond} price={price} onUse={setPrice} /></div>
          <Link className="lp-btn" to="/sell">List it on MoveOut <I.arrow /></Link>
        </div>
      </div>
    </section>
  );
}

const REPLY = "Yes, it's still available. Thursday evening works for me. Want to meet at ISR around 6?";

// What the Messages page shows a seller: the AI draft waits for them, then goes out when they send it.
function Replies() {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [stage, setStage] = useState(reduce ? 2 : 0); // 0 buyer's message, 1 drafting, 2 draft, 3 sent, 4 seen
  useEffect(() => {
    if (reduce || !inView) return undefined;
    const steps = [[1, 300], [2, 1100], [3, 2900], [4, 3700]].map(([s, ms]) => setTimeout(() => setStage(s), ms));
    return () => steps.forEach(clearTimeout);
  }, [inView, reduce]);
  const pop = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, scale: 0.96 }, transition: { type: 'spring', stiffness: 320, damping: 26 } };
  return (
    <section className="lp-sec lp-alt" aria-labelledby="lp-replies">
      <div className="wrap lp-duo lp-flip">
        <div className="lp-chat" ref={ref} aria-hidden="true">
          <div className="lp-chat-head"><span className="av">MT</span><div><b>Marcus T.</b><small>Rolling desk chair, mesh back · $35</small></div></div>
          <div className="msgs">
            <div className="msg"><div className="bub">Hi! Is the chair still available? Could I pick it up Thursday evening?</div><span className="st">Today, 4:12 PM</span></div>
            <AnimatePresence mode="popLayout">
              {stage === 1 && <motion.div key="drafting" className="draft" {...pop}><div className="dh"><span><Icon.spark /> AI is drafting a reply…</span></div><div className="bar"><i style={{ width: '60%' }} /></div></motion.div>}
              {stage === 2 && (
                <motion.div key="draft" className="draft" {...pop}>
                  <div className="dh"><span><Icon.spark /> Reply drafted by AI · not sent</span><span className="muted" style={{ fontWeight: 400 }}>Check it before sending</span></div>
                  <div className="dtext">{REPLY}</div>
                  <div className="row"><span className="btn sm">Send this reply</span><span className="btn ghost sm">Edit first</span><span className="btn text sm">Discard</span></div>
                </motion.div>
              )}
              {stage >= 3 && (
                <motion.div key="sent" className="msg me" {...pop}>
                  <div className="bub">{REPLY}</div><span className="st">Just now · {stage === 4 ? 'Seen' : 'Sent'} · Drafted with AI</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div>
          <h2 id="lp-replies">Replies you approve before they send</h2>
          <p className="lp-lead">When a buyer writes, AI drafts an answer from your listing. It is marked as a draft and never sends on its own: send it, edit it first, or discard it.</p>
          <ul className="lp-ticks">
            <li><I.check />An unread badge shows when a buyer is waiting on you.</li>
            <li><I.check />Seen tells you the buyer has read your reply.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function Safety() {
  return (
    <section id="safety" className="lp-sec lp-safe" aria-labelledby="lp-safety">
      <div className="wrap lp-duo">
        <div>
          <h2 id="lp-safety">Safety built into every chat</h2>
          <p className="lp-lead">Students meeting students, with checks that run in the app instead of tips nobody reads.</p>
          <ul className="lp-slist">
            <li><span className="lp-ic"><I.user /></span><div><h3>Students only</h3><p>Posting, saving and messaging need an account with a .edu email.</p></div></li>
            <li><span className="lp-ic"><Icon.alert /></span><div><h3>Scam warnings</h3><p>Messages that mention payment apps, codes or outside links get a warning.</p></div></li>
            <li><span className="lp-ic"><I.flag /></span><div><h3>Report and block</h3><p>Report a listing, a person or a message. Block someone and they can't message you.</p></div></li>
            <li><span className="lp-ic"><Icon.shield /></span><div><h3>Reviewed by admins</h3><p>A listing reported 3 times is hidden until an admin checks it.</p></div></li>
          </ul>
        </div>
        <div className="lp-chat" aria-hidden="true">
          <div className="lp-chat-head"><span className="av">JK</span><div><b>Jordan K.</b><small>24" Dell monitor with HDMI cable · $70</small></div></div>
          <div className="msgs">
            <div className="msg">
              <div className="banner warn small"><Icon.alert /><span>This message mentions payment apps, codes or outside links, which are common in scams. Pay in person and never share codes.</span></div>
              <div className="bub">I can pay with Zelle right now, just send me the 6-digit code you get.</div><span className="st">Today, 9:03 AM</span>
            </div>
            <div className="msg me"><div className="bub">I only take payment in person at pickup. We can meet at Siebel.</div><span className="st">Today, 9:05 AM · Seen</span></div>
          </div>
          <p className="lp-tip"><Icon.shield /> Meet in a public campus spot. Never share verification codes.</p>
        </div>
      </div>
    </section>
  );
}

const FAQ = [
  ['Does MoveOut cost anything?', 'No. There are no fees and no payments inside the app. Buyers pay sellers in person at pickup.'],
  ['Who can use it?', 'Anyone can browse. To post, save items or message, sign up with an email address that ends in .edu.'],
  ['What does the AI do with my photo?', 'The photo goes to Google Gemini only when you press Fill in with AI. It suggests a title, description, category and condition. Your form stays as it is until you choose Use these suggestions, and every field stays editable.'],
  ['What happens after I move out?', 'Each listing hides itself from Browse after the move-out date you set. Edit the move-out date to list it again.'],
  ['Can I give something away?', 'Yes. Set the price to 0 and buyers see Free.'],
];

function Faq() {
  return (
    <section id="faq" className="lp-sec" aria-labelledby="lp-faq">
      <div className="wrap lp-duo lp-faq">
        <div><h2 id="lp-faq">Questions students ask</h2><p className="lp-lead">Still unsure? Open the app and look around. Browsing doesn't need an account.</p></div>
        <div>
          {FAQ.map(([q, a], i) => (
            <details key={q} open={i === 0}><summary>{q}<span className="lp-plus" aria-hidden="true"><I.plus /></span></summary><p>{a}</p></details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Closing() {
  const reduce = useReducedMotion();
  const item = { hide: { opacity: 0, y: 24, scale: 0.9 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 220, damping: 18 } } };
  return (
    <section className="lp-sec lp-green" aria-labelledby="lp-close">
      <div className="wrap lp-split lp-center">
        <div>
          <h2 id="lp-close">Moving out soon? Start with one photo.</h2>
          <p className="lp-lead">List the desk, the mini-fridge and the textbooks tonight, and hand them off before your last day on campus.</p>
          <div className="lp-row"><Link className="lp-btn" to="/sell">Sell an item <I.arrow /></Link><Link className="lp-btn ghost" to="/browse">Browse listings</Link></div>
        </div>
        <motion.div className="lp-parade" aria-hidden="true" initial={reduce ? false : 'hide'} whileInView="show" viewport={{ once: true, amount: 0.4 }} variants={{ show: { transition: { staggerChildren: 0.08 } } }}>
          {[['desk', 1], ['fridge', 2], ['books', 3], ['chair', 4], ['bike', 2], ['lamp', 1]].map(([a, tone]) => (
            <motion.div key={a} variants={item}><Thumb listing={{ art: a, tone }} /></motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function Foot() {
  return (
    <footer className="lp-foot lp-green">
      <div className="wrap">
        <div className="lp-foot-brand">
          <Link className="lp-logo" to="/" aria-label="MoveOut home"><span className="mark"><Icon.box /></span>MoveOut</Link>
          <p>The move-out marketplace for UIUC students.</p>
        </div>
        <nav aria-label="Footer"><Link to="/browse">Browse listings</Link><Link to="/sell">Sell an item</Link><Link to="/login">Log in</Link><Link to="/signup">Sign up</Link></nav>
        <p className="lp-legal">MoveOut is an independent student marketplace, not affiliated with the University of Illinois. © {new Date().getFullYear()} MoveOut.</p>
      </div>
    </footer>
  );
}
