// Mirrors server/src/lib/constants.js
export const CATS = ['Desks', 'Seating', 'Appliances', 'Electronics', 'Textbooks', 'Lighting', 'Decor', 'Bikes', 'Other'];
export const CONDS = ['New', 'Like new', 'Good', 'Fair'];
export const COND_NOTE = {
  New: 'Never used or still boxed', 'Like new': 'Used briefly, no visible wear',
  Good: 'Light wear, works perfectly', Fair: 'Visible wear or a small flaw, still usable',
};
export const AREAS = {
  'Ikenberry Commons': 0.4, ISR: 0.3, 'PAR / FAR': 0.8, 'LAR / Busey-Evans': 0.7, 'Illini Union': 0.2,
  'Main Quad': 0.1, 'Green St (Campustown)': 0.5, 'Siebel / Grainger': 0.6, 'Downtown Champaign': 2.4,
};
export const REPORT_REASONS = ['Scam or suspicious', 'Prohibited item', 'Offensive', 'Other'];
// Students only: any address at a .edu domain (e.g. netid@illinois.edu). Same rule as the server.
export const EDU_EMAIL = /^[a-z0-9._%+-]+@([a-z0-9-]+\.)+edu$/i;

export function todayISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function addDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return todayISO(d);
}
export const money = (p) => (+p === 0 ? 'Free' : `$${p}`);
export const fmtDate = (v) => (v ? new Date(`${v}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');
export const ago = (iso) => {
  const d = Math.max(0, Math.floor((Date.now() - new Date(iso)) / 864e5));
  return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
};
export const timeLabel = (iso) => {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  const t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return sameDay ? `Today, ${t}` : `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${t}`;
};
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
