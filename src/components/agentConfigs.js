/* Content and numbers for the unified agent chat. Every input comes from demoData.js (edit data there, not here),
   so the figures in the chat match the Home alert and the guided flow.
   Reconciliation: style-colors in play = allocation plans + transfer-only style-colors + style-colors left on standard allocation.
   Sell-through for any scenario = base + lift x (scenario net / full net), the same rule the guided flow uses.
   Recommendation rule (REC_RULE): the highest-net scenario, unless a lower-risk scenario keeps enough of its net. */
import { applyCart, cartSummary, fresh, PLANS, SPEC_MAX, NOEXT, WITHEXT, S2SIDS, J, byId, eco, extLift, planNet, s2sNetOf, s2sRows } from '../data.js';
import { irisQA, msQA } from './agentQA.js';
import { PORTFOLIO, CAPACITY, DATE_EXTENSION, STORE_EXTENSION, REC_RULE, IRIS_SCENARIOS, MS_SCENARIOS, ACTION_COPY, fill, STYLE_COLORS_TOTAL, FIRST_MARKDOWN, DAYS_TO_FIRST, DATE_EXTENSION_PLANS, STANDARD, RULES, STYLES, SWATCH } from '../demoData.js';
import { buildRows, evaluateRows } from '../styleModel.js';

const BASE = PORTFOLIO.baseST, LIFT = PORTFOLIO.fullLiftPts, TOT = STYLE_COLORS_TOTAL, WK = PORTFOLIO.horizonWeeks;
/* sub-$1K amounts keep two decimals so small parts still add up to their total */
const m1 = (v) => (v !== 0 && Math.abs(v) < 1 ? v.toFixed(2) : v.toFixed(1));
export const K1 = (v) => '$' + m1(v) + 'K';
export const SK = (v) => '+$' + m1(v) + 'K';
const pct = (v) => v.toFixed(1) + '%';
const fmtN = (n) => Math.round(n).toLocaleString('en-US');
const timeline = (list) => { const m = {}; list.forEach((p) => { m[p.md] = (m[p.md] || 0) + 1; }); return Object.entries(m).sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10)); };
const kfmt = (v) => '$' + m1(v) + 'K';
const skfmt = (v) => '+$' + m1(v) + 'K';
const COLORS = ['#3F5BD6', '#8B7BD8', '#2F9E8F', '#E2A03F', '#9AA4B2'];
const paint = (A) => Object.values(A).forEach((a, i) => { a.color = COLORS[i % COLORS.length]; });

/* highest net, unless a lower-risk scenario keeps >= 85% of it */
function pickRec(sc) {
  const top = [...sc].sort((a, b) => b.m.net - a.m.net)[0];
  const alt = sc.filter((s) => s.id !== top.id && s.risk[1] < top.risk[1] && s.m.net >= REC_RULE.keepShare * top.m.net).sort((a, b) => b.m.net - a.m.net)[0];
  return { rec: alt || top, top, alt };
}

/* ------------------------------------------------------------------ Iris: Protect Full-Price Selling */
const ev = (code) => { const n = fresh(); applyCart(n, 'combo:' + code); return cartSummary(n); };
export const irisCombo = (ids) => (ids.includes('aa') ? (ids.includes('ext') ? 'AB' : 'Ab') : '') + (ids.includes('s2s') ? 'C' : '');

export function irisCfg(ids = null) {
  const allRows = buildRows();
  const rows = ids ? allRows.filter((r) => ids.has(r.id)) : allRows;
  const plans = rows.map((r) => r.p), TOTN = ids ? rows.length : TOT;
  const FULLACTS = ['aa', 'ext', 's2s', 'md'];
  const evalActs = (acts, picked) => evaluateRows(rows, acts, picked || null);
  const full = evalActs(FULLACTS), lvl = full.byLever, TOTR = rows.length, fullAll = evaluateRows(allRows, FULLACTS, null);
  const nCons = rows.filter((r) => r.lever === 'cons').length, nS2s = TOTR - nCons;
  const HALF = DATE_EXTENSION.standaloneFactor;
  /* excess watch: style-colors that can still end up in excess at their markdown date, where a later date gives stock more time to sell */
  const exItems = rows.filter((r) => r.dx).map((r) => r.dx);
  const xt = { n: exItems.length, risk: exItems.reduce((a, r) => a + r.risk, 0), dc: exItems.reduce((a, r) => a + r.dc, 0), extra: exItems.reduce((a, r) => a + r.extra, 0), val: exItems.reduce((a, r) => a + r.val, 0) };
  const e0 = (exItems[0] || {}).e0, e1 = (exItems[0] || {}).e1;
  const dateWhy = (rel) => [`Forecast confidence is High on all ${xt.n}.`, `Sell-through is still climbing into the date: ${exItems.map((r) => r.rate.toFixed(2)).join(', ')} pts a day.`, rel ? `${fmtN(xt.dc)} units held at the DC are released to stores once the date moves.` : 'No DC stock is released without the MD-aware plans, so only about half of the lift is realised.', `Each extra unit sells at full price: $${e0.toFixed(1)} margin instead of $${e1.toFixed(1)} at markdown, +$${(e0 - e1).toFixed(1)} a unit.`];
  const A = {
    aa: { id: 'aa', title: ACTION_COPY.aa.title, short: ACTION_COPY.aa.short, sys: ACTION_COPY.aa.sys, val: lvl.aa.val, color: COLORS[0], desc: `Set Min and WOS on ${lvl.aa.styles} styles where stock will keep arriving`, note: '' },
    ext: { id: 'ext', title: ACTION_COPY.ext.title, short: ACTION_COPY.ext.short, sys: ACTION_COPY.ext.sys, val: lvl.ext.val, color: COLORS[1], desc: `Extends the plans to ${full.newStores} new stores for ${lvl.ext.styles} styles`, note: `${STORE_EXTENSION.confidenceText} forecast confidence` },
    s2s: { id: 's2s', title: ACTION_COPY.s2s.title, short: ACTION_COPY.s2s.short, sys: ACTION_COPY.s2s.sys, val: lvl.s2s.val, color: COLORS[2], desc: `${full.transfers} transfers moving ${fmtN(full.s2sUnits)} units on ${lvl.s2s.styles} styles that already have more stock than time`, note: '' },
    md: { id: 'md', title: ACTION_COPY.md.title, short: ACTION_COPY.md.short, sys: ACTION_COPY.md.sys, val: lvl.md.val, color: COLORS[3], pending: true, desc: `Push ${xt.n} markdown dates later where stock can still sell`, note: 'Needs MarkSmart approval' },
    mdo: { id: 'mdo', title: ACTION_COPY.md.title, short: ACTION_COPY.md.short, sys: ACTION_COPY.md.sys, val: xt.val * HALF, color: COLORS[3], pending: true, desc: `Push ${xt.n} markdown dates later, without changing allocation`, note: 'Needs MarkSmart approval' },
  };
  /* the same facts feed the follow-up answers and the profit-gate numbers */
  const mean = (l) => l.reduce((a, x) => a + x, 0) / (l.length || 1);
  const trs = rows.filter((r) => r.lever === 's2s').flatMap((r) => r.moves);
  const gate = { a: ['Margin after transfer cost', mean(trs.map((x) => x.nm))], b: ['Source markdown margin', mean(trs.map((x) => x.src))] };
  const il = [...plans].sort((a, b) => (b.to - b.from) - (a.to - a.from)).slice(0, 5);
  const ilo = Math.floor(Math.min(...il.map((p) => p.from)) - 1), ihi = Math.ceil(Math.max(...il.map((p) => p.to)) + 1);
  const defs = IRIS_SCENARIOS;
  const maxNet = full.net;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const changesOf = (m) => {
    const on = m.views.filter((v) => v.on), sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
    const cons = on.filter((v) => v.baseOn && v.r.lever === 'cons'), s2s = on.filter((v) => v.baseOn && v.r.lever === 's2s');
    const ext = on.filter((v) => v.parts.ext > 0), md = on.filter((v) => v.parts.md > 0 || v.mdoOn);
    const out = [];
    if (cons.length) out.push({ id: 'aa', head: `Set Min and WOS on ${plural(cons.length, 'style-color')}`, sub: `Lower Min at ${sum(cons, (v) => v.r.ros.low.stores)} Low-ROS stores, raise WOS at ${sum(cons, (v) => v.r.ros.high.stores)} High-ROS stores`, val: m.byLever.aa.val, detail: cons.map((v) => [v.r.name, `Min ${v.r.min[0]} → ${v.r.min[1]} · WOS ${v.r.wosTarget[0]} → ${v.r.wosTarget[1]} wks`]) });
    if (s2s.length) out.push({ id: 's2s', head: `Move ${fmtN(m.s2sUnits)} units in ${plural(m.transfers, 'transfer')}`, sub: `${plural(s2s.length, 'style-color')} that already have more stock than time, from Low-ROS to High-ROS stores`, val: m.byLever.s2s.val, detail: s2s.map((v) => [v.r.name, `${v.r.units.s2s} units · ${plural(v.r.moves.length, 'transfer')}`]) });
    if (ext.length) out.push({ id: 'ext', head: `Extend to ${plural(m.newStores, 'new store')}`, sub: `${plural(ext.length, 'style-color')} added to stores that do not carry them yet`, val: m.byLever.ext.val, detail: ext.map((v) => [v.r.name, `+${plural(v.r.newStores, 'store')}`]) });
    if (md.length) out.push({ id: m.byLever.md.styles ? 'md' : 'mdo', head: `Push ${plural(md.length, 'markdown date')} later`, sub: 'Needs MarkSmart approval from the pricing owner', val: m.byLever.md.val + m.byLever.mdo.val, detail: md.map((v) => [v.r.name, `${v.r.md} → ${v.r.dx.nd}`]) });
    return out;
  };
  const scenarios = defs.map((d) => {
    const m = { ...evalActs(d.acts) };
    m.unique = m.styles.on;
    const lost = full.net - m.net;
    const pros = {
      1: [`Highest net benefit: ${SK(m.net)}`, `Sell-through reaches ${pct(m.st)}`],
      2: [`Keeps ${Math.round((m.net / full.net) * 100)}% of the full benefit`, 'Stays in stores that already carry the styles'],
      3: ['Sets Min and WOS only, easy to review', 'No stock moves between stores'],
      4: ['Fastest to execute', 'Every transfer passes the profit gate'],
      5: ['No change to allocation or stock', 'The pricing owner can still decline'],
    }[d.id];
    const cons = {
      1: ['New stores have the least sales history', `${CAPACITY.length} plans need capacity redirects`],
      2: [`Gives up ${SK(lost)} from new stores`, 'Transfers add logistics work'],
      3: [`Leaves ${SK(lost)} on the table`, `${nS2s} styles that already have excess stay unresolved`],
      4: [`Captures ${SK(m.net)} of ${SK(full.net)}`, 'Min and WOS stay put, so allocation keeps adding stock to slow stores'],
      5: [`Captures ${SK(m.net)} of ${SK(full.net)}`, 'DC stock stays held, so about half the lift is lost'],
    }[d.id];
    const kpis = [
      { k: 'net', label: 'Net benefit', text: SK(m.net), v: m.net, best: 'max' },
      { k: 'st', label: 'Sell-through', text: `${BASE}% → ${pct(m.st)}`, v: m.st, best: 'max' },
      { k: 'risk', label: 'Forecast risk', text: d.risk[0], v: d.risk[1], best: 'min' },
      { k: 'sc', label: 'Style-colors', text: `${m.styles.on} of ${TOTR}`, v: m.styles.on },
      { k: 'units', label: 'Units moved', text: fmtN(m.units), v: m.units, more: true },
      { k: 'stores', label: 'Stores impacted', text: String(m.stores), v: m.stores, more: true },
      { k: 'new', label: 'New stores', text: String(m.newStores), v: m.newStores, more: true },
      { k: 'tr', label: 'Transfers', text: String(m.transfers), v: m.transfers, more: true },
    ];
    return { ...d, m, pros, cons, kpis, changes: changesOf(m), share: m.net / maxNet, none: m.styles.applicable === 0 };
  });
  const { rec, top } = pickRec(scenarios);
  scenarios.forEach((s) => { s.rec = s.id === rec.id; });
  const keep = Math.round((rec.m.net / top.m.net) * 100);
  rec.why = rec.id === top.id
    ? `Highest net benefit (${SK(rec.m.net)}) and highest sell-through (${pct(rec.m.st)}).`
    : `Keeps ${keep}% of the benefit (${SK(rec.m.net)}) and skips the new stores, where sales history is thinnest.`;
  /* what runs, for one approved selection */
  const actionsFor = (res) => {
    const b = res.byLever, out = [];
    if (b.aa.styles) out.push({ id: 'aa', title: A.aa.title, short: A.aa.short, sys: A.aa.sys, val: b.aa.val, color: A.aa.color, result: `${plural(b.aa.styles, 'style-color')} · Min and WOS set`, exec: ACTION_COPY.aa.exec.map((x) => fill(x, { n: b.aa.styles })) });
    if (b.s2s.styles) out.push({ id: 's2s', title: A.s2s.title, short: A.s2s.short, sys: A.s2s.sys, val: b.s2s.val, color: A.s2s.color, result: `${plural(res.transfers, 'order')} · ${fmtN(res.s2sUnits)} units`, exec: ACTION_COPY.s2s.exec.map((x) => fill(x, { transfers: res.transfers })) });
    if (b.ext.styles) out.push({ id: 'ext', title: A.ext.title, short: A.ext.short, sys: A.ext.sys, val: b.ext.val, color: A.ext.color, result: `${plural(res.newStores, 'store')} · ${plural(b.ext.styles, 'style-color')}`, exec: ACTION_COPY.ext.exec.map((x) => fill(x, { stores: res.newStores })) });
    [['md', b.md], ['mdo', b.mdo]].forEach(([id, l]) => { if (l.styles) out.push({ id, title: A.md.title, short: A.md.short, sys: A.md.sys, val: l.val, color: A.md.color, pending: true, result: `${plural(l.styles, 'request')} · pending approval`, exec: ACTION_COPY.md.exec.map((x) => fill(x, { n: l.styles })) }); });
    return out;
  };
  const depthRev = (p) => { const [d, x] = p.orig.split(' · '); return `${d} · ${Math.max(0, parseInt(x, 10) - 10)}%`; };
  const r1 = (x) => Math.round(x * 10) / 10;
  const timelineAll = ids ? timeline(plans) : [...timeline(plans), ['Jan', STANDARD.length]];
  return {
    kind: 'iris', brand: 'Ask Iris', crumb: 'Protect Full-Price Selling', ctx: `${TOT} style-colors · first markdown ${FIRST_MARKDOWN}`,
    query: `<b>Protect full-price selling before the markdowns land.</b>${TOT} style-colors go on markdown from ${FIRST_MARKDOWN} and sell-through is ${BASE}%. Show me what is at risk, what I can do about it, and the scenarios to compare.`,
    phases: [
      { title: 'Assessing business risk', steps: [`Projecting ${TOT} style-colors to their markdown dates`, `Reading stock across ${PORTFOLIO.stores} stores and ${PORTFOLIO.dcs} DCs`, 'Sizing the margin exposed to discounts'], found: `${K1(full.net)} at risk · first markdown ${FIRST_MARKDOWN}` },
      { title: 'Finding opportunities', steps: ['Splitting stores into Low-ROS and High-ROS', 'Testing new stores and store-to-store transfers', 'Netting out transfer cost'], found: `${SK(full.net)} net · sell-through up ${LIFT} pts` },
      { title: 'Building recommended actions', steps: ['Comparing weeks of supply with weeks left to markdown', 'Setting Min and WOS where allocation will trigger', 'Running the profit gate on every transfer', 'Checking MarkSmart strategy rules'], found: `${TOTR} styles assigned · ${CAPACITY.length} capacity overflows redirected` },
      { title: 'Modelling scenarios', steps: [`Combining the actions into ${defs.length} scenarios`, 'Re-running sell-through on the same stock'], found: `${defs.length} scenarios compared` },
    ],
    lead: `I reviewed <b>${TOT} style-colors</b> going on markdown from <b>${FIRST_MARKDOWN}</b> across <b>${PORTFOLIO.stores} stores</b> and <b>${PORTFOLIO.dcs} DCs</b>: weeks of supply against weeks left, and rate of sale by store. Fast-selling stores are running short while slow stores hold the stock, which puts <b>${K1(full.net)}</b> of margin at risk. Each style-color gets one primary fix, and I modelled <b>${defs.length} scenarios</b>. I suggest <b>Scenario ${rec.id}</b>: ${rec.why} Choose the style-colors to evaluate, compare the scenarios, then approve.`,
    strip: [
      { l: 'Net margin at risk', c: { v: full.net, from: 0, f: kfmt }, sub: 'if stock stays put' },
      { l: 'Sell-through', c: { v: full.st, from: BASE, f: (v) => `${BASE}% → ${v.toFixed(1)}%` }, sub: 'reachable before markdown' },
      { l: 'First markdown', t: FIRST_MARKDOWN, sub: `${DAYS_TO_FIRST} days out` },
      { l: 'Styles to fix', t: String(TOTR), sub: `${nCons} MD-aware · ${nS2s} store-to-store` },
    ],
    cards: [
      { tone: 'blu', wide: true, title: 'Recommended actions', story: `Each style-color gets one primary lever: <b>${nCons}</b> get an MD-aware plan that sets Min and WOS, and <b>${nS2s}</b> get store-to-store transfers. Store extension and a later markdown date are add-ons, applied only where a style qualifies.`, sub: 'Net benefit by action, full plan', actions: ['aa', 's2s', 'ext', 'md'].map((id) => ({ title: A[id].title, desc: A[id].desc, val: A[id].val, share: A[id].val / full.net, color: A[id].color, note: A[id].note })),
        insight: `MD-aware plans carry ${Math.round((A.aa.val / full.net) * 100)}% of the benefit, store-to-store ${Math.round((A.s2s.val / full.net) * 100)}%. Store extension and the date extension are add-ons.` },
    ],
    next: 'All style-colors are selected. Narrow the selection below and every scenario, table and total updates. Then pick a scenario and approve.',
    sel: { n: rows.length, total: allRows.length, stats: [['Full-plan benefit', SK(full.net), 'g'], ['Sell-through', `${BASE}% → ${full.st.toFixed(1)}%`]] },
    rows, actions: A, scenarios, rec, maxNet, evaluate: evalActs, actionsFor, dateWhy, xt,
    cmp: [
      { l: 'Net benefit', t: 'stack', k: 'net', dir: 'max', sub: (s) => `${fmtN(s.m.units)} units · ${s.m.stores} stores impacted${s.acts.includes('md') ? ` · ${xt.n} date extensions` : ''}` },
      { l: 'Sell-through', t: 'range', k: 'st', dir: 'max' },
      { l: 'Forecast risk', t: 'dot', k: 'risk', dir: 'min' },
      { l: 'Style-colors acted on', k: 'sc' },
      { l: 'Units moved', k: 'units' },
      { l: 'Stores impacted', k: 'stores' },
    ],
    takeaway: (list) => {
      const o = [...list].sort((a, b) => b.m.net - a.m.net), a = o[0], b = o[1];
      if (list.find((x) => x.id === rec.id) && list.length > 1) return { head: `Scenario ${rec.id} is the better pick.`, sub: rec.why };
      return { head: `Scenario ${a.id} leads by ${SK(a.m.net - b.m.net)}.`, sub: `It adds ${(a.m.st - b.m.st).toFixed(1)} pts of sell-through${a.risk[1] > b.risk[1] ? `, at ${a.risk[0].toLowerCase()} forecast risk instead of ${b.risk[0].toLowerCase()}` : ''}.` };
    },
    summary: (res) => {
      const m = res, pend = res.byLever.md.val + res.byLever.mdo.val, dateOnly = !res.byLever.aa.styles && !res.byLever.s2s.styles;
      const out = actionsFor(res);
      return { total: full.net, tiles: [['Net benefit', SK(m.net), 'good', { v: m.net, from: 0, f: skfmt }, pend ? `${m.net - pend < 0.005 ? 'Nothing committed' : `${K1(m.net - pend)} committed`} · ${K1(pend)} pending approval` : `${Math.round((m.net / full.net) * 100)}% of ${K1(full.net)} available`], ['Sell-through', `${BASE}% → ${pct(m.st)}`, '', { v: m.st, from: BASE, f: (v) => `${BASE}% → ${v.toFixed(1)}%` }, `+${(m.st - BASE).toFixed(1)} pts`], ['Style-colors', String(m.styles.on), '', { v: m.styles.on, from: 0, f: (v) => String(Math.round(v)) }, `of ${TOT} in play`],
        dateOnly ? ['Extra full-price units', `+${fmtN(m.extraUnits)}`, '', { v: m.extraUnits, from: 0, f: (v) => `+${fmtN(v)}` }, 'if the owner approves'] : ['Units moved', fmtN(m.units), '', { v: m.units, from: 0, f: fmtN }, `${m.stores} stores impacted · ${m.transfers} transfers`]],
        out: out.map((o) => ({ title: o.title, text: o.result, val: o.val, color: o.color, pending: !!o.pending })),
        timeline: dateOnly ? [['Requests sent', 'done'], ['MarkSmart review', 'next'], ['Owner approval', 'next'], ['Strategy v4', 'next']] : [['Stock committed', 'done'], ['Sell-through recomputed', 'done'], ['MarkSmart alerted', 'next'], ['Owner approval', 'next'], ['Strategy v4', 'next']] };
    },
    qa: irisQA({ A, full: { net: full.net }, tr: { transfers: full.transfers, units: full.s2sUnits, net: A.s2s.val }, aaExt: { stores: full.newStores }, scenarios, rec, top, timeline: timelineAll, gate: gate, exItems, xt, base: BASE, down: STORE_EXTENSION.downsideShare, capacity: CAPACITY.map((c) => ({ title: byId(c.planId).n1, units: c.units, store: c.store, to: c.redirectTo })), rowsInfo: { rows: allRows, nCons: allRows.filter((r) => r.lever === 'cons').length, nS2s: allRows.filter((r) => r.lever === 's2s').length, rosThreshold: RULES.rosThreshold } }),
    intro: { compare: (l) => `<b>${l.map((s) => 'Scenario ' + s.id).join(' vs ')}</b>`, exec: 'Running in InventorySmart.', recompute: '<b>Stock is committed.</b> Recomputing sell-through on the final positions.', done: (res) => (res.byLever.aa.styles || res.byLever.s2s.styles ? '<b>Done.</b> Sell-through is recomputed.' : `<b>Done.</b> ${xt.n} date extension requests are with MarkSmart.`), back: 'Select another scenario above.' },
    recompute: true,
    needsRecompute: (res) => !!(res.byLever.aa.styles || res.byLever.s2s.styles),
    start: (res, A2) => {
      const on = res.views.filter((v) => v.on && v.baseOn), noExt = [], withExt = [], s2sIds = [], eff = {};
      on.forEach((v) => {
        const r = v.r, p = r.p;
        if (r.lever === 'cons') (v.parts.ext > 0 ? withExt : noExt).push(r.id); else s2sIds.push(r.id);
        const mdOn = v.parts.md > 0, switched = p.dec === 'delay' && !mdOn;
        eff[r.id] = { net: Math.round(v.net * 100) / 100, to: r1(v.to), dec: switched ? 'depth' : p.dec, rev: switched ? depthRev(p) : p.rev, rec: switched ? 'Reduce depth' : p.rec, gain: r1(v.to - r.from), inAA: r.lever === 'cons', s2s: r.lever === 's2s', mode: v.parts.ext > 0 ? 'with' : 'without' };
      });
      const mdViews = res.views.filter((v) => v.on && (v.parts.md > 0 || v.mdoOn));
      const req = mdViews.length ? { kind: res.byLever.mdo.styles ? 'mdo' : 'md', ids: mdViews.map((v) => v.id), val: mdViews.reduce((a, v) => a + v.parts.md + v.mdo, 0), per: Object.fromEntries(mdViews.map((v) => [v.id, { val: v.parts.md + v.mdo, lift: v.r.dx.extraST * (v.mdoOn ? HALF : 1) }])) } : null;
      if (on.length) {
        const b = res.byLever, items = [];
        if (b.aa.styles) items.push({ name: 'MD-aware plans', detail: `${plural(b.aa.styles, 'style-color')} · Min and WOS set`, val: b.aa.val });
        if (b.ext.styles) items.push({ name: 'Store extension', detail: `${plural(res.newStores, 'new store')}`, val: b.ext.val });
        if (b.s2s.styles) items.push({ name: 'Store transfers', detail: `${plural(res.transfers, 'transfer')} · ${fmtN(res.s2sUnits)} units`, val: b.s2s.val });
        if (b.md.styles + b.mdo.styles) items.push({ name: 'Date extension requests', detail: `${plural(b.md.styles + b.mdo.styles, 'style-color')} · sent to MarkSmart for approval`, val: b.md.val + b.mdo.val });
        const HN = { aa: 'MD-aware plans', s2s: 'Store transfers', ext: 'Store extension' };
        const held = ['aa', 's2s', 'ext'].map((l) => { const dv = fullAll.byLever[l].val - b[l].val, ds = fullAll.byLever[l].styles - b[l].styles; return dv > 0.005 && ds > 0 ? { name: HN[l], detail: `${ds} style-color${ds === 1 ? '' : 's'}`, val: dv } : null; }).filter(Boolean);
        const parts = [b.aa.styles ? plural(b.aa.styles, 'MD-aware plan') : '', b.ext.styles ? 'the store extension' : '', b.s2s.styles ? 'the store transfers' : ''].filter(Boolean);
        A2.agentCommit({ label: { text: parts.join(' + '), net: res.net }, held, cart: { noExt, withExt, s2s: s2sIds }, ids: on.map((v) => v.r.id), eff, st: res.st, net: res.net, req, items, batch: { aa: { n: b.aa.styles, units: res.units - res.s2sUnits }, s2s: { n: res.transfers, units: res.s2sUnits } } });
      }
      else if (req) A2.agentMdReq(req);
    },
    finish: () => {},
    doneButtons: [['primary', 'Send the alert to MarkSmart', 'toMS'], ['secondary', 'Back to Iris home', 'back']],
  };
}

/* ------------------------------------------------------------------ MarkSmart: strategy review */
/* what actually changes for a style-color: days of delay, points of discount, or removal */
const shift = (p) => {
  if (p.dec === 'cancel') return 'Markdown removed';
  const [d0, x0] = p.orig.split(' · '), [d1, x1] = p.rev.split(' · ');
  const days = parseInt(d1, 10) - parseInt(d0, 10), pts = parseInt(x1, 10) - parseInt(x0, 10);
  return [days ? `+${days} days` : '', pts ? `${pts < 0 ? '−' : '+'}${Math.abs(pts)} pts discount` : ''].filter(Boolean).join(' · ') || 'No change';
};

export function msCfg(D, S, only = null) {
  const apAll = D.approvedPlans();
  const ap = only ? apAll.filter((p) => p.dec === 'keep' || only.has(p.id)) : apAll;
  const chgAll = apAll.filter((p) => p.dec !== 'keep');
  const req = S && S.mdReq ? S.mdReq : null, reqOnly = !!req && !(S.ids && S.ids.length);
  const base = BASE;
  const first = ap.map((p) => p.md).sort((x, y) => parseInt(x, 10) - parseInt(y, 10))[0];
  const chg = ap.filter((p) => p.dec !== 'keep');
  const net = (l) => l.reduce((a, p) => a + p.net, 0);
  const avg = (l) => (l.length ? l.reduce((a, p) => a + (p.to - p.from), 0) / l.length : 0);
  const gain = (l) => l.reduce((a, p) => a + (p.to - p.from), 0) / apAll.length;
  /* the alert's number is what InventorySmart recomputed; scenarios scale it by how much of the recommended lift they apply */
  const iw = reqOnly ? base + (LIFT * req.val) / SPEC_MAX : S && S.final ? S.final.st : base + D.stAgg().lift;
  const stOf = (l) => base + (iw - base) * (gain(l) / (gain(chgAll) || 1));
  const grp = { delay: ap.filter((p) => p.dec === 'delay'), depth: ap.filter((p) => p.dec === 'depth'), cancel: ap.filter((p) => p.dec === 'cancel') };
  const types = Object.keys(grp).filter((t) => grp[t].length);
  /* three or more kinds of change: one action per kind. Fewer: one action per style-color, so there is always a real choice */
  const typeMode = types.length >= 3 || chg.length > 4;
  const VERB = { delay: 'Delay the markdown', depth: 'Reduce the markdown depth', cancel: 'Cancel the markdown' };
  const SHORT = { delay: 'Delay', depth: 'Reduce depth', cancel: 'Cancel' };
  const plural = (n) => `${n} style-color${n > 1 ? 's' : ''}`;
  const A = {};
  const add = (id, o, list) => { A[id] = { id, sys: 'MarkSmart', val: net(list), lift: avg(list), plans: list.map((p) => p.id), ...o,
    result: `${plural(list.length)} · ${SK(net(list))}`,
    rows: list.slice(0, 4).map((p) => [`${p.n1} · ${p.n2}`, `${p.orig} → ${p.rev}`]).concat(list.length > 4 ? [['', `+ ${list.length - 4} more style-colors`]] : []) }; };
  if (typeMode) {
    const lab = { delay: `Delay ${grp.delay.length} markdowns`, depth: `Reduce depth on ${grp.depth.length}`, cancel: grp.cancel.length === 1 ? `Cancel ${(grp.cancel[0] || {}).n1}` : `Cancel ${grp.cancel.length} markdowns` };
    types.forEach((t) => add(t, { title: VERB[t], short: SHORT[t], label: lab[t], desc: `${t === 'delay' ? 'Move the markdown later' : t === 'depth' ? 'Cut the discount' : 'Remove the markdown'} on ${plural(grp[t].length)}${t === 'delay' && req ? ', requested by Iris' : ''}`,
      exec: [`Preparing ${grp[t].length} request${grp[t].length > 1 ? 's' : ''} for the markdown owner`, 'Checking price floors and the minimum full-price window', 'Writing strategy v4'] }, grp[t]));
  } else {
    chg.forEach((p) => add(p.id, { title: `${SHORT[p.dec]}: ${p.n1}`, short: p.n1.split(' ')[0], label: `${SHORT[p.dec]}: ${p.n1}`, desc: `${p.n2} · ${p.orig} → ${p.rev}`,
      exec: [`Preparing the request for ${p.n1}`, 'Checking price floors and the minimum full-price window', 'Writing strategy v4'] }, [p]));
  }
  paint(A);
  Object.values(A).forEach((a) => {
    const ps = a.plans.map((id) => ap.find((p) => p.id === id));
    const hi = ps.filter((p) => p.conf === 'High').length, dl = ps.map((p) => parseInt((p.rev.split(' · ')[1] || '0'), 10) - parseInt(p.orig.split(' · ')[1], 10)).filter((x) => !Number.isNaN(x));
    const type = ps[0].dec, whyMs = type === 'delay'
      ? [`${hi} of ${ps.length} have High forecast confidence.`, `Average sell-through lift is +${a.lift.toFixed(1)} pts, still rising into the date.`, 'The discount stays as planned, so no margin is given up per unit.']
      : type === 'depth'
        ? [`${hi} High and ${ps.length - hi} Medium confidence.`, `The discount is cut by ${Math.abs(Math.round(dl.reduce((x, y) => x + y, 0) / (dl.length || 1)))} pts on average, and the style-colors still sell at the lower discount.`, 'A shallower discount keeps more margin per unit but can leave excess, which Iris re-checks.']
        : ['Sell-through reaches the target before the original markdown date.', 'Removing the markdown restores the standard plan and its full-price margin.', 'The remaining stock is re-checked in the next Auto Allocation run.'];
    a.detail = { tiles: [{ l: 'Style-colors', v: String(ps.length) }, { l: 'Margin protected', v: SK(a.val) }, { l: 'Avg sell-through lift', v: `+${a.lift.toFixed(1)} pts` }], why: whyMs,
      changes: { label: 'Strategy change', items: ps.slice(0, 4).map((p) => [`${p.n1}`, p.orig, p.rev, shift(p)]), more: Math.max(0, ps.length - 4) } };
  });
  const ids = Object.keys(A);
  const byVal = [...ids].sort((a, b) => A[b].val - A[a].val);
  const cands = [{ key: 'all', ...MS_SCENARIOS.all, acts: ids }];
  if (typeMode) {
    if (A.delay) cands.push({ key: 'delay', ...MS_SCENARIOS.delay, acts: ['delay'] });
    if (A.depth) cands.push({ key: 'depth', ...MS_SCENARIOS.depth, acts: ['depth'] });
    if (A.depth && (A.delay || A.cancel)) cands.push({ key: 'nodepth', ...MS_SCENARIOS.nodepth, acts: ids.filter((x) => x !== 'depth') });
  }
  if (ids.length > 2 && !typeMode) cands.push({ key: 'top2', ...MS_SCENARIOS.top2, acts: byVal.slice(0, 2) });
  if (ids.length > 1) cands.push({ key: 'top', ...MS_SCENARIOS.top, desc: MS_SCENARIOS.top.desc.replace('{label}', A[byVal[0]].label), acts: [byVal[0]] });
  const defs = cands.filter((d, k, arr) => d.acts.length && arr.findIndex((x) => [...x.acts].sort().join() === [...d.acts].sort().join()) === k).slice(0, 4);
  const maxNet = net(chg);
  const scenarios = defs.map((d) => {
    const ps = d.acts.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id));
    const m = { net: net(ps), st: stOf(ps), n: ps.length, excess: ps.filter((p) => p.dec === 'depth' || p.dec === 'cancel').length };
    const rest = maxNet - m.net, left = ids.length - d.acts.length;
    const kpis = [
      { k: 'st', label: 'Sell-through', text: `${pct(base)} → ${pct(m.st)}`, v: m.st, best: 'max' },
      { k: 'net', label: 'Margin protected', text: SK(m.net), v: m.net, best: 'max' },
      { k: 'n', label: 'Style-colors changed', text: String(m.n), v: m.n },
      { k: 'ex', label: 'Excess to re-check', text: String(m.excess), v: m.excess, best: 'min' },
      { k: 'lift', label: 'Avg lift per style-color', text: `+${(ps.length ? ps.reduce((a, p) => a + (p.to - p.from), 0) / ps.length : 0).toFixed(1)} pts`, v: ps.length ? ps.reduce((a, p) => a + (p.to - p.from), 0) / ps.length : 0, best: 'max' },
      { k: 'dates', label: 'Markdown dates moved', text: String(ps.filter((p) => p.dec === 'delay').length), v: ps.filter((p) => p.dec === 'delay').length, more: true },
      { k: 'depthc', label: 'Discount depth reduced', text: String(ps.filter((p) => p.dec === 'depth').length), v: ps.filter((p) => p.dec === 'depth').length, more: true },
      { k: 'canc', label: 'Markdowns cancelled', text: String(ps.filter((p) => p.dec === 'cancel').length), v: ps.filter((p) => p.dec === 'cancel').length, more: true },
      { k: 'appr', label: 'Owner approvals', text: String(d.acts.length), v: d.acts.length, more: true },
      { k: 'ver', label: 'Strategy version', text: 'v3 → v4', v: 0, more: true },
    ];
    const pc = {
      all: [[`Most margin protected: ${SK(m.net)}`, `Sell-through reaches ${pct(m.st)}`], [m.excess ? `${m.excess} style-colors need an excess check` : 'No leftover excess to re-check', m.n > 1 ? 'Most owner approvals' : 'One owner approval']],
      delay: [['More weeks at full price', 'No discount depth changes'], [`Leaves ${SK(rest)} on the table`, 'Depth recommendations stay unapplied']],
      depth: [['Markdown dates stay put', 'A smaller discount protects margin per unit'], [`Leaves ${SK(rest)} on the table`, 'Can leave excess for Iris to re-check']],
      nodepth: [['No leftover excess from shallower discounts', 'Delays keep the full discount available later'], [`Leaves ${SK(rest)} on the table`, 'Style-colors needing a depth cut keep the old depth']],
      top: [[`Biggest single gain: ${SK(m.net)}`, 'One change to approve'], [`Leaves ${SK(rest)} on the table`, `${left} other change${left > 1 ? 's' : ''} stay unapplied`]],
      top2: [[`${Math.round((m.net / maxNet) * 100)}% of the margin from two changes`, 'Fewer approvals'], [`Leaves ${SK(rest)} on the table`, `${left} other change${left > 1 ? 's' : ''} stay unapplied`]],
    }[d.key];
    return { ...d, m, pros: pc[0], cons: pc[1], kpis, risk: ['', m.excess], share: m.net / maxNet };
  });
  scenarios.forEach((sc, k) => { sc.id = k + 1; });
  const nSc = scenarios.length;
  const { rec, top } = pickRec(scenarios);
  scenarios.forEach((s) => { s.rec = s.id === rec.id; });
  rec.why = rec.id === top.id
    ? `Protects the most margin (${SK(rec.m.net)})${rec.m.excess ? `. ${rec.m.excess} style-colors need an excess check afterwards.` : '.'}`
    : `Keeps ${Math.round((rec.m.net / top.m.net) * 100)}% of the margin (${SK(rec.m.net)}) with less excess to re-check.`;
  /* sell-through lift by style-color, for the opportunities card */
  const lifts = [...chg].sort((a, b) => (b.to - b.from) - (a.to - a.from)).slice(0, 5);
  const lo = Math.floor(Math.min(...lifts.map((p) => p.from)) - 1), hi = Math.ceil(Math.max(...lifts.map((p) => p.to)) + 1);
  const tl = timeline(ap), topShare = Math.round((byVal[0] ? A[byVal[0]].val / maxNet : 0) * 100);
  const risky = grp.depth.length + grp.cancel.length;
  const nS = `${nSc} scenario${nSc === 1 ? '' : 's'}`;
  return {
    kind: 'ms', brand: 'MarkSmart', crumb: 'Strategy review', ctx: `${ap.length} style-colors · ${reqOnly ? 'date requests from Iris' : req ? `from InventorySmart · ${req.ids.length} date requests` : 'from InventorySmart'}`,
    query: reqOnly ? `<b>Review the markdown date requests from Iris.</b>${ap.length} style-colors can still sell at full price if their markdown dates move. Show me the exposure, the requests and the options before anything goes to the owner.` : `<b>Review the strategies InventorySmart just updated.</b>${ap.length} style-colors were finalized and sell-through is now ${pct(iw)}.${req ? ` ${req.ids.length} of them carry markdown date requests from Iris.` : ''} Show me the exposure, the proposals and the options before anything goes to the owner.`,
    phases: [
      { title: 'Reading the alert', steps: ['Reading the finalized style-colors from InventorySmart', 'Matching each to its strategy on v3'], found: `${ap.length} style-colors · sell-through ${pct(base)} → ${pct(iw)}${req ? ` · ${req.ids.length} date requests from Iris` : ''}` },
      { title: 'Checking your rules', steps: ['Checking price floors', 'Checking the minimum full-price window', 'Checking the depth floor'], found: 'Every recommendation passes your rules' },
      { title: 'Building recommended actions', steps: ['Comparing delay, depth and cancel for each style-color', 'Pricing each option'], found: `${ids.length} action${ids.length === 1 ? '' : 's'} ready` },
      { title: 'Modelling scenarios', steps: [`Combining the actions into ${nS}`, 'Re-running sell-through for each'], found: `${nS} compared` },
    ],
    lead: reqOnly ? `Iris sent <b>${ap.length} markdown date extension requests</b>. Applying all of them lifts sell-through to <b>${pct(iw)}</b> and protects <b>${SK(maxNet)}</b>.` : `<b>${ap.length} style-colors</b> finalized in InventorySmart lifted average sell-through to <b>${pct(iw)}</b>.${req ? ` <b>${req.ids.length}</b> of the proposals are date extension requests from Iris.` : ''} Applying every recommendation protects <b>${SK(maxNet)}</b>.${ap.filter((p) => p.dec === 'keep').length ? ` ${ap.filter((p) => p.dec === 'keep').map((p) => p.n1).join(', ')} keep${ap.filter((p) => p.dec === 'keep').length === 1 ? 's' : ''} strategy v3, so ${ap.filter((p) => p.dec === 'keep').length === 1 ? 'its' : 'their'} ${SK(net(ap.filter((p) => p.dec === 'keep')))} stays with the allocation plan.` : ''}`,
    strip: [
      { l: 'Style-colors in alert', c: { v: ap.length, from: 0, f: (v) => String(Math.round(v)) }, sub: reqOnly ? 'date requests from Iris' : 'finalized in InventorySmart' },
      { l: 'Avg sell-through', c: { v: iw, from: base, f: (v) => `${pct(base)} → ${v.toFixed(1)}%` }, sub: 'on updated stock positions' },
      { l: 'First markdown', t: first, sub: 'strategies on v3 until approved' },
      { l: 'Actions ready', t: String(ids.length), sub: nS },
    ],
    cards: [
      { tone: 'blu', wide: true, title: 'Recommended actions', sub: 'Margin protected by action', actions: Object.values(A).map((a) => ({ title: a.title, desc: a.desc, val: a.val, share: a.val / maxNet, color: a.color })),
        insight: ids.length > 1 ? `${A[byVal[0]].short} is ${topShare}% of the margin.` : 'Passes every strategy rule.' },
    ],
    next: nSc > 1 ? 'Select one scenario to proceed, or two or more to compare.' : 'Select the scenario to proceed.',
    actions: A, combo: (a) => a.join('+'), scenarios, rec, maxNet,
    fx: { rows: chgAll.map((p) => ({ id: p.id, name: p.n1, color: p.n2, sku: STYLES[p.id].sku, planId: STYLES[p.id].planId, swatch: SWATCH[p.n2], tag: [SHORT[p.dec], { delay: 'aa', depth: 's2s', cancel: 'cn' }[p.dec]], val: p.net })) },
    sel: { n: chg.length, total: chgAll.length, stats: [['Margin available', SK(maxNet), 'g'], ['Sell-through', `${pct(base)} → ${pct(stOf(chg))}`]] },
    cmp: [
      { l: 'Margin protected', t: 'stack', k: 'net', dir: 'max', sub: (s) => `${s.m.n} style-colors changed` },
      { l: 'Sell-through', t: 'range', k: 'st', dir: 'max' },
      { l: 'Excess to re-check', t: 'count', k: 'ex', dir: 'min', unit: 'style-colors' },
      { l: 'Avg lift per style-color', k: 'lift', dir: 'max' },
      { l: 'Markdown dates moved', k: 'dates' },
      { l: 'Discount depth reduced', k: 'depthc' },
      { l: 'Owner approvals', k: 'appr' },
    ],
    takeaway: (list) => {
      const o = [...list].sort((a, b) => b.m.net - a.m.net), a = o[0], b = o[1];
      if (list.find((x) => x.id === rec.id) && list.length > 1) return { head: `Scenario ${rec.id} is the better pick.`, sub: rec.why };
      return { head: `Scenario ${a.id} protects ${SK(a.m.net - b.m.net)} more.`, sub: a.m.excess > b.m.excess ? `It leaves ${a.m.excess - b.m.excess} more style-colors to re-check for excess.` : 'It leaves no extra excess to re-check.' };
    },
    watch: (sel) => { const ex = sel.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id)).filter((p) => p.dec === 'depth' || p.dec === 'cancel'); return ex.length ? [{ title: 'Excess re-check', text: 'Shallower discounts can leave stock behind. Iris re-checks these style-colors in the next Auto Allocation run.', chips: ex.map((p) => p.n1) }] : []; },
    metricsFor: (sel) => { const ps = sel.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id)); return { net: net(ps), st: stOf(ps), n: ps.length, plans: ps }; },
    kpis: (sel) => {
      const ps = sel.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id)), ex = ps.filter((p) => p.dec === 'depth' || p.dec === 'cancel').length;
      return [
        { l: 'Margin protected', v: net(ps), f: skfmt, sub: `${Math.round((net(ps) / maxNet) * 100)}% of ${SK(maxNet)} available`, tone: 'good' },
        { l: 'Sell-through', v: stOf(ps), f: (v) => `${pct(base)} → ${v.toFixed(1)}%`, sub: `+${(stOf(ps) - base).toFixed(1)} pts` },
        { l: 'Style-colors changed', v: ps.length, f: (v) => String(Math.round(v)), sub: `of ${ap.length} in the alert` },
        { l: 'Excess to re-check', v: ex, f: (v) => String(Math.round(v)), sub: ex ? 'checked by Iris afterwards' : 'none' },
      ];
    },
    summary: (sel) => {
      const ps = sel.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id)), st = stOf(ps), ex = ps.filter((p) => p.dec === 'depth' || p.dec === 'cancel').length;
      return { total: maxNet, tiles: [['Strategies published', String(ps.length), 'good', { v: ps.length, from: 0, f: (v) => String(Math.round(v)) }, `of ${ap.length} in the alert · v3 → v4`], ['Avg sell-through', `${pct(base)} → ${pct(st)}`, '', { v: st, from: base, f: (v) => `${pct(base)} → ${v.toFixed(1)}%` }, `+${(st - base).toFixed(1)} pts`], ['Margin protected', SK(net(ps)), '', { v: net(ps), from: 0, f: skfmt }, `${Math.round((net(ps) / maxNet) * 100)}% of ${SK(maxNet)} available`], ['Excess to re-check', String(ex), '', { v: ex, from: 0, f: (v) => String(Math.round(v)) }, ex ? 'checked by Iris afterwards' : 'none']],
        out: sel.map((id) => ({ title: A[id].title, text: A[id].result, val: A[id].val, color: A[id].color })),
        timeline: [['Sent to owner', 'done'], ['Owner approved', 'done'], ['v4 published', 'done'], ['Iris reads v4', 'next'], ['Excess re-check', 'next']] };
    },
    qa: msQA({ A, ap, grp, scenarios, rec, top, typeMode }),
    intro: { compare: (l) => `<b>${l.map((s) => 'Scenario ' + s.id).join(' vs ')}</b>`, confirm: (s) => `<b>Scenario ${s.id}</b> · ${s.name}`, exec: 'Sending to the markdown owner and publishing v4.', done: '<b>Done.</b> Strategy v4 is published.', back: 'Select another scenario above.' },
    start: (sel, A2) => A2.agentMsRun([...new Set(sel.flatMap((x) => A[x].plans))]),
    finish: (A2) => A2.msPublish({ quiet: true }),
    doneButtons: [['primary', 'Return to Iris', 'toIris'], ['secondary', 'Back to MarkSmart', 'back']],
  };
}
