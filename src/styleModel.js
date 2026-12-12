/* Per-style recommendation engine for the Iris chat.
   No typed data here: inputs come from demoData.js, tables from data.js.

   Rule per style-color (RULES.rosThreshold splits stores into slow-selling and fast-selling):
   - on-hand WOS above the weeks left to the markdown  -> store-to-store (stock already outlasts the date, allocation cannot fix it)
   - on-hand WOS below the weeks left                  -> Markdown-aware plan (allocation will keep triggering: lower Min on slow-selling stores,
                                                          raise the WOS target on fast-selling stores)
   Add-ons on top of the primary lever: store expansion (style has new-store allocations), date extension (DATE_EXTENSION rule). */
import { PLANS, J, eco, u2, u3, NOEXT, WITHEXT, SPEC_NO, SPEC_EXT, SPEC_S2S, SPEC_MAX } from './data.js';
import { PORTFOLIO, STYLES, SWATCH, DATE_EXTENSION, DATE_EXTENSION_PLANS, TRANSFER, PURPOSE, MDO_INPUTS, RSN, CAPACITY, STORE_SLOT, daysFrom, dayLabel, weeksLeft, leverOf } from './demoData.js';

/* what a later markdown date is worth for one style-color */
export const dateExtensionFor = (p) => {
  const j = J[p.id], e = eco(p), nd = p.rev.split(' · ')[0], days = daysFrom(nd) - daysFrom(p.md);
  const rate = (p.to - p.from) / DATE_EXTENSION.horizonDays, extraST = rate * days;
  const extra = Math.round(((p.units + j.dc) * extraST) / 100);
  return { id: p.id, name: p.n1, color: p.n2, md: p.md, nd, days, rate, extraST, extra, dc: j.dc, risk: Math.round(p.units * (1 - p.to / 100)), e0: e[0], e1: e[1], val: (extra * (e[0] - e[1])) / 1000, st: p.to };
};

const dxRate = (p) => (p.to - p.from) / DATE_EXTENSION.horizonDays;

/* why Iris flags a style-color for a date extension: each check, its value, and whether it passes. None of them look at transfers. */
export function dateExtCriteria(p) {
  const j = J[p.id], T = DATE_EXTENSION.targetST, risk = Math.round(p.units * (1 - p.to / 100));
  return [
    { k: 'conf', label: 'Forecast confidence is High', value: p.conf, ok: p.conf === DATE_EXTENSION.minConfidence },
    { k: 'trend', label: 'Sell-through is still climbing', value: `+${dxRate(p).toFixed(2)} pts a day`, ok: dxRate(p) > 0 },
    { k: 'gap', label: `Below the ${T}% sell-through target at the markdown date`, value: `${p.to}% · ${(T - p.to).toFixed(1)} pts short`, ok: p.to < T },
    { k: 'risk', label: 'Stock is still unsold at the markdown date', value: `${risk} units`, ok: risk > 0 },
    { k: 'stock', label: 'Stock is left to keep selling', value: `${j.dc} units held at the DC`, ok: j.dc > 0 },
    { k: 'strategy', label: 'A later date is preferred to a deeper discount', value: 'current markdown strategy', ok: p.dec === DATE_EXTENSION.decision },
  ];
}

/* what the markdown optimizer decides in MarkSmart: feasible or not, how many whole weeks, the sell-through reached, margin, liquidation and constraints */
export function mdoEvaluate(id) {
  const p = PLANS.find((x) => x.id === id), dx = dateExtensionFor(p), rate = dxRate(p), T = DATE_EXTENSION.targetST, step = DATE_EXTENSION.stepDays, inp = MDO_INPUTS[id] || {};
  const gap = Math.max(0, T - p.to), needDays = gap > 0 ? Math.ceil(gap / rate) : 0, wantDays = Math.max(1, Math.ceil(needDays / step)) * step;
  const days = Math.min(wantDays, inp.capDays || Infinity), capped = days < wantDays;
  const uplift = rate * days, stExt = Math.min(100, p.to + uplift), reaches = stExt >= T;
  const nd = dayLabel(daysFrom(p.md) + days);
  const cap = CAPACITY.find((c) => c.planId === id), feasible = uplift >= DATE_EXTENSION.minUpliftPts && days > 0;
  const checks = [
    { name: 'Sell-through justifies it', ok: feasible, note: `Adds ${uplift.toFixed(1)} pts, above the ${DATE_EXTENSION.minUpliftPts} pt minimum` },
    { name: 'Minimum full-price window', ok: true, note: RSN[id][1] },
    { name: 'Season-end calendar', ok: !capped, note: capped ? inp.capWhy : `The new date leaves enough clearance time before season end` },
    { name: 'Store capacity', ok: true, note: cap ? `Store ${cap.store} would overflow by ${cap.units} units when DC stock is released. ${cap.units} units redirect to Store ${cap.redirectTo}.` : `${dx.dc} DC units released across the stores that carry it fit within store capacity` },
    { name: 'Promo calendar', ok: !inp.flag, note: inp.flag || 'No clash with a promo event' },
    { name: 'Margin floor', ok: true, note: `Full-price margin $${dx.e0.toFixed(1)} a unit against $${dx.e1.toFixed(1)} at markdown` },
  ];
  const why = `Sell-through is projected at ${p.to}% on ${p.md}, ${gap.toFixed(1)} pts short of the ${T}% target, and is climbing ${rate.toFixed(2)} pts a day. Reaching the target needs about ${needDays} days. Dates move in whole weeks, so the fit is ${wantDays / step} week${wantDays / step > 1 ? 's' : ''}.${capped ? ` ${inp.capWhy} The markdown optimizer therefore proposes ${days / step} week and expects ${stExt.toFixed(1)}%, ${(T - stExt).toFixed(1)} pts under target but ${uplift.toFixed(1)} pts better than not extending.` : ` The markdown optimizer proposes ${days / step} week${days / step > 1 ? 's' : ''} (to ${nd}) and expects ${stExt.toFixed(1)}%, ${reaches ? 'above' : 'below'} the target.`}`;
  return { id, name: p.n1, color: p.n2, swatch: SWATCH[p.n2], rate, md: p.md, nd, days, weeks: days / step, stNow: p.to, stExt, target: T, gap, needDays, uplift, reaches, capped, feasible, flag: inp.flag || null, risk0: dx.risk, risk1: Math.max(0, dx.risk - dx.extra), units: dx.extra, margin: dx.val, checks, why, revDays: dx.days };
}

/* could demand-based allocation fix this style-color? Allocation only sends DC stock, and minimum stock and weeks-of-supply settings only steer new stock: they cannot pull stock out of slow stores. */
export function allocCheck(r) {
  const gains = (r.p.gains || []).map((g) => parseInt(String(g[2]).replace(/[^0-9]/g, ''), 10) || 0);
  const needUnits = gains.reduce((a, x) => a + x, 0), needy = gains.length, dc = r.dc, cover = Math.min(dc, needUnits), coverPct = needUnits ? Math.round((cover / needUnits) * 100) : 0;
  const s1 = J[r.id].s1, excessUnits = s1 > 0 && r.wos > r.wl ? Math.round(s1 * (1 - r.wl / r.wos)) : 0;
  const mode = r.lever === 'cons' ? 'allocate' : dc === 0 ? 'no-dc' : 'secondary';
  const sold = `The ${needy} needy stores want ${needUnits} units`;
  const text = {
    allocate: `Stock runs out before the markdown date, so replenishment keeps arriving and minimum stock and weeks-of-supply settings decide where it goes. ${sold}; the DC holds ${dc}.`,
    'no-dc': `Allocation can only send stock from the DC, and the DC holds none of this style-color. ${sold}, but the only stock that can reach them is stock already in other stores. That is what the transfers move.`,
    secondary: `The DC holds ${dc} units, enough for ${coverPct}% of the ${needUnits} units the ${needy} needy stores want, so Iris also releases them by demand. Allocation cannot move the roughly ${excessUnits} units of excess already in slow stores, because minimum stock and weeks-of-supply settings only steer new stock. Transfers handle that.`,
  }[mode];
  const pill = { allocate: 'Allocation adjusted', 'no-dc': 'Cannot allocate: no DC stock', secondary: 'Allocation also applied' }[mode];
  return { mode, needy, needUnits, dc, cover, coverPct, excessUnits, text, pill };
}

/* one row per style-color, static: the facts and the value split by lever */
export function buildRows() {
  const rows = PLANS.map((p) => {
    const st = STYLES[p.id], j = J[p.id], e = eco(p), lever = leverOf(p.id);
    const alloc = NOEXT.includes(p.id) ? SPEC_NO[p.id] : WITHEXT.includes(p.id) ? SPEC_EXT[p.id][1] : 0;
    const s2sV = SPEC_S2S[p.id] || 0, ext = WITHEXT.includes(p.id) ? SPEC_EXT[p.id][0] - SPEC_EXT[p.id][1] : 0;
    const dx = DATE_EXTENSION_PLANS.includes(p) ? dateExtensionFor(p) : null, mdVal = dx ? dx.val : 0;
    /* four independent levers. A style-color gets every lever it qualifies for: a primary core lever, a secondary one where it also pays, and add-ons. */
    const aaQual = alloc > 0 && (lever === 'cons' || (j.dc > 0 && (p.gains || []).length > 0));
    const val = { aa: aaQual ? Math.max(0, alloc - mdVal) : 0, s2s: s2sV, ext, md: mdVal };
    const core = lever === 'cons' ? 'aa' : 's2s', roles = {};
    ['aa', 's2s'].forEach((k) => { if (val[k] > 0) roles[k] = k === core ? 'primary' : 'secondary'; });
    ['ext', 'md'].forEach((k) => { if (val[k] > 0) roles[k] = 'additional'; });
    const gap = e[0] - e[1], tUnits0 = j.t.reduce((a, x) => a + x[2], 0);
    const freed = st.min ? (st.min[0] - st.min[1]) * st.ros.low.stores : 0, aaMd = Math.min(val.aa, (freed * gap) / 1000), tMd = Math.min(val.s2s, (tUnits0 * (e[0] - TRANSFER.costPerUnit - e[1])) / 1000);
    const bd = { m0: e[0], m1: e[1], gap, aa: { markdown: aaMd, sales: val.aa - aaMd, freed, minFrom: st.min ? st.min[0] : 0, minTo: st.min ? st.min[1] : 0, lowN: st.ros.low.stores, highN: st.ros.high.stores, wosFrom: st.wosTarget ? st.wosTarget[0] : 0, wosTo: st.wosTarget ? st.wosTarget[1] : 0 }, s2s: { markdown: tMd, sales: val.s2s - tMd, units: tUnits0, gain: e[0] - TRANSFER.costPerUnit - e[1] }, ext: { sales: val.ext, stores: j.s2.length }, md: { markdown: val.md, units: dx ? dx.extra : 0 } };
    const planIds = { aa: lever === 'cons' ? st.planId : st.aaPlanId, s2s: lever === 's2s' ? st.planId : null };
    const excess = st.wos > weeksLeft(p.md);
    /* why each transfer exists, checked in this order: stranded stock (only a transfer can clear it), excess that would be marked down, otherwise a shortfall the DC cannot serve */
    const moves = j.t.map(([from, to, units]) => {
      const fromRos = (p.cuts.find((c) => c[0] === from) || [0, '0.4'])[1], toRos = (p.gains.find((c) => c[0] === to) || [0, '2.1'])[1];
      const purpose = j.dc === 0 && parseFloat(fromRos) < TRANSFER.strandedRos ? 'stranded' : excess ? 'markdown' : 'demand';
      return { from, to, units, fromRos, toRos, purpose, nm: e[0] - TRANSFER.costPerUnit, src: e[1], transit: e[2] };
    });
    const mix = {}; moves.forEach((m) => { mix[m.purpose] = (mix[m.purpose] || 0) + 1; });
    const tUnits = j.t.reduce((a, x) => a + x[2], 0);
    const options = {
      dc: { cost: TRANSFER.dcCostPerUnit, margin: e[0] - TRANSFER.dcCostPerUnit, left: j.dc },
      transfer: { cost: TRANSFER.costPerUnit, margin: e[0] - TRANSFER.costPerUnit, gain: e[0] - TRANSFER.costPerUnit - e[1], src: e[1] },
    };
    return {
      id: p.id, p, name: p.n1, color: p.n2, swatch: SWATCH[p.n2], sku: st.sku, planId: st.planId, category: st.category, type: st.type,
      ros: st.ros, wos: st.wos, wl: weeksLeft(p.md), lever, from: p.from, to: p.to, md: p.md, conf: p.conf,
      ext, mdVal, dx, dxCriteria: dx ? dateExtCriteria(p) : null, val, roles, planIds, bd,
      units: { cons: j.s1, aa: lever === 'cons' ? j.s1 : j.dc, s2s: u3(p), ext: u2(p) }, carry: st.ros.low.stores + st.ros.high.stores, newStores: j.s2.length,
      keys: { cons: Array.from({ length: st.ros.low.stores + st.ros.high.stores }, (_, i) => i + 1), s2s: [...new Set(j.t.flatMap(([f, t]) => [STORE_SLOT(f), STORE_SLOT(t)]))], ext: j.s2.map(([id]) => 'x' + id) },
      stores: lever === 'cons' ? st.ros.low.stores + st.ros.high.stores : new Set(j.t.flatMap(([f, t]) => [STORE_SLOT(f), STORE_SLOT(t)])).size,
      moves, mix, options, tUnits, tCost: (tUnits * TRANSFER.costPerUnit) / 1000, dc: j.dc, min: st.min || null, wosTarget: st.wosTarget || null,
    };
  });
  rows.forEach((r) => { r.alloc = allocCheck(r); });
  return rows;
}

/* what a set of levers does to the selected style-colors. acts: aa, s2s, ext, md, mdo. picked: Set of ids or null for all. */
const k$ = (x) => '$' + (Math.abs(x) < 1 && x !== 0 ? x.toFixed(2) : x.toFixed(1)) + 'K';

/* a business-language account of where each lever's benefit comes from, for one style-color */
export function benefitLines(v) {
  const r = v.r, b = r.bd, out = [];
  if (v.lv.aa) {
    out.push({ k: 'aa', parts: [
      { label: 'Markdown avoided', amount: b.aa.markdown, text: `Minimum stock at the ${b.aa.lowN} slow-selling stores drops from ${b.aa.minFrom} to ${b.aa.minTo}, so about ${b.aa.freed} units are no longer sent where they would sit unsold. They go to stores that sell them at full price, recovering $${b.gap.toFixed(1)} a unit ($${b.m0.toFixed(1)} full-price margin less $${b.m1.toFixed(1)} markdown margin).` },
      { label: 'Extra sales', amount: b.aa.sales, text: `The weeks-of-supply target at the ${b.aa.highN} fast-selling stores rises from ${b.aa.wosFrom} to ${b.aa.wosTo} weeks${r.roles.aa === 'secondary' ? `, and ${r.dc} DC units are released to them by demand` : ''}. They stop running out, so sales that were being lost now happen, each earning the $${b.m0.toFixed(1)} full-price margin.` },
    ] });
  }
  if (v.lv.s2s) {
    out.push({ k: 's2s', parts: [
      { label: 'Markdown avoided', amount: b.s2s.markdown, text: `${b.s2s.units} units move from slow to fast stores. Each sells at full price instead of being marked down: $${b.m0.toFixed(1)} margin, less the $${TRANSFER.costPerUnit.toFixed(2)} transfer cost, less the $${b.m1.toFixed(1)} markdown margin, is $${b.s2s.gain.toFixed(1)} a unit.` },
      { label: 'Extra sales', amount: b.s2s.sales, text: 'The fast stores that were short of stock also sell more at full price once the stock arrives.' },
    ] });
  }
  if (v.lv.ext) out.push({ k: 'ext', parts: [{ label: 'Extra sales', amount: b.ext.sales, text: `${b.ext.stores} eligible store${b.ext.stores > 1 ? 's' : ''} that sell similar items start carrying this style-color. Their extra full-price sales earn the $${b.m0.toFixed(1)} margin a unit. Forecast confidence is medium: if the new stores sell 30% below forecast, this falls by about 30%.` }] });
  if (v.lv.md) out.push({ k: 'md', parts: [{ label: 'Markdown avoided', amount: b.md.markdown, text: `Sell-through is climbing ${r.dx.rate.toFixed(2)} pts a day. If the markdown starts later, about ${b.md.units} more units sell at full price instead of being discounted, each recovering $${b.gap.toFixed(1)} ($${b.m0.toFixed(1)} less $${b.m1.toFixed(1)}). This is an estimate based on the extension length in the current markdown strategy. MarkSmart's optimizer sets the real length, and the markdown owner must approve it.` }] });
  return out.map((x) => ({ ...x, total: x.parts.reduce((a, p) => a + p.amount, 0) })).map((x) => ({ ...x, fmt: k$(x.total) }));
}

export function evaluateRows(rows, acts, picked) {
  const A = new Set(acts);
  if (A.has('mdo')) A.add('md');
  const views = rows.map((r) => {
    const lv = { aa: A.has('aa') && r.val.aa > 0, s2s: A.has('s2s') && r.val.s2s > 0, ext: A.has('ext') && r.val.ext > 0, md: A.has('md') && r.val.md > 0 };
    const parts = { aa: lv.aa ? r.val.aa : 0, s2s: lv.s2s ? r.val.s2s : 0, ext: lv.ext ? r.val.ext : 0, md: lv.md ? r.val.md : 0 };
    parts.base = parts.aa + parts.s2s;
    const net = parts.base + parts.ext + parts.md, baseOn = lv.aa || lv.s2s, mdoOn = !baseOn && lv.md;
    const applies = net > 0, on = applies && (!picked || picked.has(r.id)), share = r.p.net ? net / r.p.net : 0;
    const ks = new Set();
    if (lv.aa) r.keys.cons.forEach((k) => ks.add(k));
    if (lv.s2s) r.keys.s2s.forEach((k) => ks.add(k));
    if (lv.ext) r.keys.ext.forEach((k) => ks.add(k));
    const bdv = r.bd, markdown = (lv.aa ? bdv.aa.markdown : 0) + (lv.s2s ? bdv.s2s.markdown : 0) + (lv.md ? bdv.md.markdown : 0), sales = (lv.aa ? bdv.aa.sales : 0) + (lv.s2s ? bdv.s2s.sales : 0) + (lv.ext ? bdv.ext.sales : 0);
    return { id: r.id, r, lv, baseOn, mdoOn, applies, on, parts, markdown, sales, mdo: 0, net, share, to: r.from + (r.to - r.from) * share, extraUnits: lv.md ? r.dx.extra : 0, ks, stores: Math.min(ks.size, PORTFOLIO.stores) };
  });
  const on = views.filter((v) => v.on), sum = (f) => on.reduce((a, v) => a + f(v), 0);
  const net = sum((v) => v.net), cnt = (k) => on.filter((v) => v.lv[k]).length;
  const all = new Set(); on.forEach((v) => v.ks.forEach((k) => all.add(k)));
  return {
    views, net, st: PORTFOLIO.baseST + (PORTFOLIO.fullLiftPts * net) / SPEC_MAX,
    benefit: { markdown: sum((v) => v.markdown), sales: sum((v) => v.sales), by: { aa: { markdown: sum((v) => (v.lv.aa ? v.r.bd.aa.markdown : 0)), sales: sum((v) => (v.lv.aa ? v.r.bd.aa.sales : 0)) }, s2s: { markdown: sum((v) => (v.lv.s2s ? v.r.bd.s2s.markdown : 0)), sales: sum((v) => (v.lv.s2s ? v.r.bd.s2s.sales : 0)) }, ext: { markdown: 0, sales: sum((v) => (v.lv.ext ? v.r.bd.ext.sales : 0)) }, md: { markdown: sum((v) => (v.lv.md ? v.r.bd.md.markdown : 0)), sales: 0 } } },
    byLever: {
      aa: { styles: cnt('aa'), val: sum((v) => v.parts.aa) },
      s2s: { styles: cnt('s2s'), val: sum((v) => v.parts.s2s) },
      ext: { styles: cnt('ext'), val: sum((v) => v.parts.ext) },
      md: { styles: cnt('md'), val: sum((v) => v.parts.md) },
      mdo: { styles: 0, val: 0 },
    },
    units: sum((v) => (v.lv.aa ? v.r.units.aa : 0) + (v.lv.s2s ? v.r.units.s2s : 0) + (v.lv.ext ? v.r.units.ext : 0)),
    s2sUnits: sum((v) => (v.lv.s2s ? v.r.units.s2s : 0)),
    stores: Math.min(all.size, PORTFOLIO.stores),
    transfers: sum((v) => (v.lv.s2s ? v.r.moves.length : 0)),
    newStores: sum((v) => (v.lv.ext ? v.r.newStores : 0)),
    extraUnits: sum((v) => v.extraUnits),
    avoided: sum((v) => (v.baseOn || v.lv.ext ? Math.round((v.r.p.units * (v.to - v.r.from)) / 100) : v.extraUnits)),
    styles: { on: on.length, applicable: views.filter((v) => v.applies).length, total: rows.length },
  };
}

/* end-of-life exposure: units still unsold when each style-color's markdown starts, before and after a set of levers, grouped by markdown date.
   Per style-color "avoided" uses the same formula as the Excess avoided figure, so the two always agree. */
export function exposureOf(res) {
  const rows = res.views.map((v) => {
    const r = v.r, before = Math.round(r.p.units * (1 - r.from / 100));
    const avoided = v.on ? (v.baseOn || v.lv.ext ? Math.round((r.p.units * (v.to - r.from)) / 100) : v.extraUnits) : 0;
    return { id: r.id, name: r.name, color: r.color, swatch: r.swatch, md: r.md, days: daysFrom(r.md), before, after: before - avoided, avoided, on: v.on, dc: r.dc };
  });
  const map = {};
  rows.forEach((x) => { (map[x.md] ||= { md: x.md, days: x.days, rows: [] }).rows.push(x); });
  const groups = Object.values(map).sort((a, b) => a.days - b.days).map((g) => ({ ...g, before: g.rows.reduce((a, x) => a + x.before, 0), after: g.rows.reduce((a, x) => a + x.after, 0), rows: g.rows.sort((a, b) => b.before - a.before) }));
  const sum = (f) => rows.reduce((a, x) => a + f(x), 0);
  return { rows, groups, before: sum((x) => x.before), after: sum((x) => x.after), avoided: sum((x) => x.avoided), dc: sum((x) => x.dc), max: Math.max(...rows.map((x) => x.before), 1) };
}
