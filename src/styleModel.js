/* Per-style recommendation engine for the Iris chat.
   No typed data here: inputs come from demoData.js, tables from data.js.

   Rule per style-color (RULES.rosThreshold splits stores into Low-ROS and High-ROS):
   - on-hand WOS above the weeks left to the markdown  -> store-to-store (stock already outlasts the date, allocation cannot fix it)
   - on-hand WOS below the weeks left                  -> MD-aware plan (allocation will keep triggering: lower Min on Low-ROS stores,
                                                          raise the WOS target on High-ROS stores)
   Add-ons on top of the primary lever: store extension (style has new-store allocations), date extension (DATE_EXTENSION rule). */
import { PLANS, J, eco, u2, u3, NOEXT, WITHEXT, SPEC_NO, SPEC_EXT, SPEC_S2S, SPEC_MAX } from './data.js';
import { PORTFOLIO, STYLES, SWATCH, DATE_EXTENSION, DATE_EXTENSION_PLANS, weeksLeft, leverOf } from './demoData.js';

/* what a later markdown date is worth for one style-color */
export const dateExtensionFor = (p) => {
  const j = J[p.id], e = eco(p), nd = p.rev.split(' · ')[0], days = parseInt(nd, 10) - parseInt(p.md, 10);
  const rate = (p.to - p.from) / DATE_EXTENSION.horizonDays, extraST = rate * days;
  const extra = Math.round(((p.units + j.dc) * extraST) / 100);
  return { id: p.id, name: p.n1, color: p.n2, md: p.md, nd, days, rate, extraST, extra, dc: j.dc, risk: Math.round(p.units * (1 - p.to / 100)), e0: e[0], e1: e[1], val: (extra * (e[0] - e[1])) / 1000, st: p.to };
};

/* one row per style-color, static: the facts and the value split by lever */
export function buildRows() {
  return PLANS.map((p) => {
    const st = STYLES[p.id], j = J[p.id], e = eco(p), lever = leverOf(p.id);
    const alloc = NOEXT.includes(p.id) ? SPEC_NO[p.id] : WITHEXT.includes(p.id) ? SPEC_EXT[p.id][1] : 0;
    const s2sV = SPEC_S2S[p.id] || 0, ext = WITHEXT.includes(p.id) ? SPEC_EXT[p.id][0] - SPEC_EXT[p.id][1] : 0;
    const dx = DATE_EXTENSION_PLANS.includes(p) ? dateExtensionFor(p) : null, mdVal = dx ? dx.val : 0;
    const moves = j.t.map(([from, to, units], i) => ({ from, to, units, fromRos: (p.cuts.find((c) => c[0] === from) || [0, '0.4'])[1], toRos: (p.gains.find((c) => c[0] === to) || [0, '2.1'])[1], nm: e[0] - i * 0.4, src: e[1], transit: e[2] }));
    return {
      id: p.id, p, name: p.n1, color: p.n2, swatch: SWATCH[p.n2], sku: st.sku, planId: st.planId, category: st.category, type: st.type,
      ros: st.ros, wos: st.wos, wl: weeksLeft(p.md), lever, from: p.from, to: p.to, md: p.md, conf: p.conf,
      base: (lever === 'cons' ? alloc : alloc + s2sV) - mdVal, ext, mdVal, dx,
      units: { cons: j.s1, s2s: u3(p), ext: u2(p) }, stores: st.ros.low.stores + st.ros.high.stores, newStores: j.s2.length,
      moves, dc: j.dc, min: st.min || null, wosTarget: st.wosTarget || null,
    };
  });
}

/* what a set of levers does to the selected style-colors. acts: aa, s2s, ext, md, mdo. picked: Set of ids or null for all. */
export function evaluateRows(rows, acts, picked) {
  const A = new Set(acts), HALF = DATE_EXTENSION.standaloneFactor;
  const views = rows.map((r) => {
    const baseOn = A.has(r.lever === 'cons' ? 'aa' : 's2s');
    const parts = { base: baseOn ? r.base : 0, ext: baseOn && A.has('ext') ? r.ext : 0, md: baseOn && A.has('md') ? r.mdVal : 0 };
    const mdoOn = !baseOn && A.has('mdo') && r.mdVal > 0, mdo = mdoOn ? r.mdVal * HALF : 0;
    const net = parts.base + parts.ext + parts.md + mdo;
    const applies = baseOn || mdoOn, on = applies && (!picked || picked.has(r.id)), share = r.p.net ? net / r.p.net : 0;
    const extraUnits = parts.md > 0 ? r.dx.extra : mdoOn ? Math.round(r.dx.extra * HALF) : 0;
    return { id: r.id, r, baseOn, mdoOn, applies, on, parts, mdo, net, share, to: r.from + (r.to - r.from) * share, extraUnits };
  });
  const on = views.filter((v) => v.on), sum = (f) => on.reduce((a, v) => a + f(v), 0);
  const net = sum((v) => v.net);
  const cons = (v) => v.baseOn && v.r.lever === 'cons', s2s = (v) => v.baseOn && v.r.lever === 's2s';
  return {
    views, net, st: PORTFOLIO.baseST + (PORTFOLIO.fullLiftPts * net) / SPEC_MAX,
    byLever: {
      aa: { styles: on.filter(cons).length, val: sum((v) => (cons(v) ? v.parts.base : 0)) },
      s2s: { styles: on.filter(s2s).length, val: sum((v) => (s2s(v) ? v.parts.base : 0)) },
      ext: { styles: on.filter((v) => v.parts.ext > 0).length, val: sum((v) => v.parts.ext) },
      md: { styles: on.filter((v) => v.parts.md > 0).length, val: sum((v) => v.parts.md) },
      mdo: { styles: on.filter((v) => v.mdoOn).length, val: sum((v) => v.mdo) },
    },
    units: sum((v) => (cons(v) ? v.r.units.cons : s2s(v) ? v.r.units.s2s : 0) + (v.parts.ext ? v.r.units.ext : 0)),
    s2sUnits: sum((v) => (s2s(v) ? v.r.units.s2s : 0)),
    stores: sum((v) => (v.baseOn ? v.r.stores : 0) + (v.parts.ext ? v.r.newStores : 0)),
    transfers: sum((v) => (s2s(v) ? v.r.moves.length : 0)),
    newStores: sum((v) => (v.parts.ext ? v.r.newStores : 0)),
    extraUnits: sum((v) => v.extraUnits),
    avoided: sum((v) => (v.baseOn ? Math.round((v.r.p.units * (v.to - v.r.from)) / 100) : v.extraUnits)),
    styles: { on: on.length, applicable: views.filter((v) => v.applies).length, total: rows.length },
  };
}
