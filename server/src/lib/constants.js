// Shared vocabulary for listings. The React client keeps a copy in client/src/constants.js.
export const CATS = ['Desks', 'Seating', 'Appliances', 'Electronics', 'Textbooks', 'Lighting', 'Decor', 'Bikes', 'Other'];
export const CONDS = ['New', 'Like new', 'Good', 'Fair'];
export const STATUSES = ['Available', 'Pending', 'Sold'];
export const FACTOR = { New: 1, 'Like new': 0.85, Good: 0.7, Fair: 0.5 };
// Pickup areas and their distance in miles from the Main Quad.
export const AREAS = {
  'Ikenberry Commons': 0.4, ISR: 0.3, 'PAR / FAR': 0.8, 'LAR / Busey-Evans': 0.7, 'Illini Union': 0.2,
  'Main Quad': 0.1, 'Green St (Campustown)': 0.5, 'Siebel / Grainger': 0.6, 'Downtown Champaign': 2.4,
};
export const NOUN = {
  Desks: 'desks', Seating: 'chairs and sofas', Appliances: 'appliances', Electronics: 'electronics', Textbooks: 'textbooks',
  Lighting: 'lamps', Decor: 'decor items', Bikes: 'bikes', Other: 'items',
};
export const ART_FOR = {
  Desks: 'desk', Seating: 'chair', Appliances: 'fridge', Electronics: 'monitor', Textbooks: 'books',
  Lighting: 'lamp', Decor: 'rug', Bikes: 'bike', Other: 'rug',
};
// Preset ranges for categories with too few comparables (in "Good" condition).
export const ROUGH = {
  Lighting: [8, 15], Other: [5, 25], Decor: [10, 25], Textbooks: [15, 35], Bikes: [60, 140],
  Electronics: [30, 80], Appliances: [30, 70], Seating: [20, 60], Desks: [25, 60],
};
export const REPORT_REASONS = ['Scam or suspicious', 'Prohibited item', 'Offensive', 'Other'];

export function todayISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Students only: any address at a .edu domain (e.g. netid@illinois.edu).
export const EDU_EMAIL = /^[a-z0-9._%+-]+@([a-z0-9-]+\.)+edu$/i;
