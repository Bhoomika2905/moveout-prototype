import { Listing } from '../models/Listing.js';
import { FACTOR, NOUN, ROUGH, CONDS } from './constants.js';

// Explainable pricing rule from the proposal: median and middle half of comparable
// active or sold listings; widen to any condition when sparse; preset range when there is no data.
function pct(values, p) {
  const s = [...values].sort((a, b) => a - b);
  const i = (s.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}
const rnd = (v) => (v >= 20 ? Math.round(v / 5) * 5 : Math.round(v));

export async function suggestPrice(cat, cond, excludeId) {
  if (!cat || !CONDS.includes(cond)) return null;
  const filter = { cat, deleted: false, price: { $gt: 0 } };
  if (excludeId) filter._id = { $ne: excludeId };
  const comps = await Listing.find(filter, { price: 1, cond: 1, status: 1 }).lean();
  const noun = NOUN[cat] || 'items';

  const same = comps.filter((c) => c.cond === cond).map((c) => c.price);
  if (same.length >= 3) {
    const sold = comps.filter((c) => c.cond === cond && c.status === 'Sold').length;
    return {
      level: 'normal', n: same.length,
      low: rnd(pct(same, 0.25)), mid: rnd(pct(same, 0.5)), high: rnd(pct(same, 0.75)),
      basis: `based on ${same.length} similar ${noun} in ${cond} condition`,
      why: `MoveOut found ${same.length} ${noun} in ${cond} condition listed on campus${sold ? `, ${sold} of them already sold` : ''}. The range is the middle half of their prices and the marker is the median.`,
    };
  }
  const any = comps.map((c) => (c.price / FACTOR[c.cond]) * FACTOR[cond]);
  if (any.length >= 3) {
    return {
      level: 'sparse', n: any.length,
      low: rnd(pct(any, 0.25)), mid: rnd(pct(any, 0.5)), high: rnd(pct(any, 0.75)),
      basis: `based on ${any.length} ${noun} in any condition`,
      why: `There are fewer than 3 ${noun} in ${cond} condition, so MoveOut used all ${any.length} ${noun} on campus and adjusted each price to ${cond} condition (${Math.round(FACTOR[cond] * 100)}% of new).`,
    };
  }
  const r = ROUGH[cat] || ROUGH.Other;
  const k = FACTOR[cond] / 0.7;
  return {
    level: 'low', n: any.length,
    low: rnd(r[0] * k), mid: rnd(((r[0] + r[1]) / 2) * k), high: rnd(r[1] * k),
    basis: 'rough category estimate',
    why: `MoveOut has only ${any.length} ${noun} so far, so this is a preset range for the category adjusted for condition. Check prices elsewhere before deciding.`,
  };
}
