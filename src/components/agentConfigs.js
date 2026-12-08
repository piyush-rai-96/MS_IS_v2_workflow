/* Content + numbers for the unified agent chat. Everything is derived from the same sample data the rest of the prototype uses,
   so the figures in the chat match the Home alert (+$38.4K, 54% to 61%) and the guided flow.
   Reconciliation: 12 style-colors in play = 9 allocation plans + 2 transfer-only style-colors + 1 left on standard allocation.
   Sell-through for any scenario = 54% + 7 pts x (scenario net / full net), the same rule the guided flow uses.
   Recommendation rule: the highest-net scenario, unless a lower-risk scenario keeps at least 85% of its net, then that one. */
import { applyCart, cartSummary, fresh, PLANS, SPEC_MAX, NOEXT, WITHEXT, S2SIDS, J, byId, eco, extLift, planNet, s2sNetOf, s2sRows } from '../data.js';
import { irisQA, msQA } from './agentQA.js';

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
  const alt = sc.filter((s) => s.id !== top.id && s.risk[1] < top.risk[1] && s.m.net >= 0.85 * top.m.net).sort((a, b) => b.m.net - a.m.net)[0];
  return { rec: alt || top, top, alt };
}

/* ------------------------------------------------------------------ Iris: Protect Full-Price Selling */
const ev = (code) => { const n = fresh(); applyCart(n, 'combo:' + code); return cartSummary(n); };
export const irisCombo = (ids) => (ids.includes('aa') ? (ids.includes('ext') ? 'AB' : 'Ab') : '') + (ids.includes('s2s') ? 'C' : '');

export function irisCfg() {
  const full = ev('ABC'), aaBase = ev('Ab'), aaExt = ev('AB'), tr = ev('C');
  const A = {
    aa: { id: 'aa', title: 'MD-aware allocation plans', short: 'MD-aware plans', sys: 'InventorySmart', val: aaBase.net,
      desc: `${aaBase.plans} plans re-sized for the markdown date`, result: `${aaBase.plans} plans · ${fmtN(aaBase.units)} units`,
      rows: [['Style-colors', String(aaBase.plans)], ['Units re-allocated', fmtN(aaBase.units)], ['Method', 'Lower mins at low-ROS stores, prioritize high-ROS stores, hold stock at the DC']],
      exec: ['Creating MD-aware allocation plans', 'Updating store minimums and DC holds', 'Recomputing demand at the markdown date'] },
    ext: { id: 'ext', title: 'Store extension', short: 'Store extension', sys: 'InventorySmart', val: aaExt.net - aaBase.net, requires: 'aa',
      desc: `Extends the plans to ${aaExt.stores} new stores for 5 style-colors`, result: `${aaExt.stores} stores · 5 style-colors`,
      rows: [['New stores', String(aaExt.stores)], ['Style-colors', '5'], ['Forecast confidence', 'Medium: least sales history']],
      exec: [`Adding ${aaExt.stores} stores to the plans`, 'Sending first allocations to the new stores'] },
    s2s: { id: 's2s', title: 'Store-to-store transfers', short: 'Transfers', sys: 'InventorySmart', val: tr.net,
      desc: `${tr.transfers} transfers moving ${fmtN(tr.units)} units to full-price stores`, result: `${tr.transfers} orders · ${fmtN(tr.units)} units`,
      rows: [['Transfers', String(tr.transfers)], ['Units moved', fmtN(tr.units)], ['Profit gate', 'Runs only if margin after transfer cost beats the source markdown margin']],
      exec: [`Creating ${tr.transfers} transfer orders`, 'Updating store stock positions'] },
  };
  paint(A);
  /* excess watch: style-colors that can still end up in excess at their markdown date, where a later date gives stock more time to sell */
  const exPlans = PLANS.filter((p) => p.conf === 'High' && p.dec === 'delay');
  const exItems = exPlans.map((p) => {
    const j = J[p.id], e = eco(p), nd = p.rev.split(' · ')[0], days = parseInt(nd, 10) - parseInt(p.md, 10);
    const extraST = ((p.to - p.from) / 13) * days, extra = Math.round(((p.units + j.dc) * extraST) / 100);
    return { id: p.id, name: p.n1, color: p.n2, md: p.md, nd, days, extraST, rate: (p.to - p.from) / 13, stNew: p.to + extraST, unit: e[0] - e[1], e0: e[0], e1: e[1], risk: Math.round(p.units * (1 - p.to / 100)), dc: j.dc, extra, val: (extra * (e[0] - e[1])) / 1000, st: p.to };
  });
  const xt = { n: exItems.length, risk: exItems.reduce((a, r) => a + r.risk, 0), dc: exItems.reduce((a, r) => a + r.dc, 0), extra: exItems.reduce((a, r) => a + r.extra, 0), val: exItems.reduce((a, r) => a + r.val, 0) };
  const e0 = exItems[0].e0, e1 = exItems[0].e1;
  const dateGrid = (f) => ({ head: ['Style-color', 'Markdown date', 'Sell-through at markdown', 'Extra units', 'Margin'],
    rows: exItems.map((r) => [r.name, `${r.md} → ${r.nd} (+${r.days} days)`, `${r.st.toFixed(1)}% → ${(r.st + r.extraST * f).toFixed(1)}%`, `+${Math.round(r.extra * f)}`, SK(r.val * f)]) });
  const dateWhy = (rel) => [`Forecast confidence is High on all ${xt.n}.`, `Sell-through is still climbing into the date: ${exItems.map((r) => r.rate.toFixed(2)).join(', ')} pts a day.`, rel ? `${fmtN(xt.dc)} units held at the DC are released to stores once the date moves.` : 'No DC stock is released without the MD-aware plans, so only about half of the lift is realised.', `Each extra unit sells at full price: $${e0.toFixed(1)} margin instead of $${e1.toFixed(1)} at markdown, +$${(e0 - e1).toFixed(1)} a unit.`];
  A.md = { id: 'md', title: 'Markdown date extension', short: 'Date extension', sys: 'MarkSmart', val: xt.val, requires: ['aa', 's2s'], pending: true, color: COLORS[3],
    desc: `Push ${xt.n} markdown dates later where stock can still sell`, result: `${xt.n} requests · pending approval`,
    detail: { tiles: [{ l: 'Style-colors', v: String(xt.n) }, { l: 'Unsold at markdown', v: fmtN(xt.risk), sub: 'units, after the plans' }, { l: 'Extra full-price units', v: `+${fmtN(xt.extra)}`, sub: `${fmtN(xt.dc)} released from the DC` }, { l: 'Margin', v: SK(xt.val), sub: `+$${(e0 - e1).toFixed(1)} per unit` }],
      why: dateWhy(true), grid: dateGrid(1), note: 'Goes to MarkSmart as a request. Nothing changes until the pricing owner approves.' },
    exec: [`Preparing ${xt.n} date requests`, 'Checking season-end and calendar limits', 'Sending to MarkSmart for approval'] };
  /* the date extension is part of the MD-aware plans' benefit, so carve it out of that action: the parts then add up to the total */
  A.aa.val = aaBase.net - xt.val;
  /* on its own the date extension releases no DC stock and moves no stock between stores, so about half the lift is realised */
  const HALF = 0.5;
  A.mdo = { id: 'mdo', title: 'Markdown date extension', short: 'Date extension', sys: 'MarkSmart', val: xt.val * HALF, pending: true, color: COLORS[3],
    desc: `Push ${xt.n} markdown dates later, without changing allocation`, result: `${xt.n} requests · pending approval`,
    detail: { tiles: [{ l: 'Style-colors', v: String(xt.n) }, { l: 'Unsold at markdown', v: fmtN(xt.risk), sub: 'units, no plan applied' }, { l: 'Extra full-price units', v: `+${fmtN(Math.round(xt.extra * HALF))}`, sub: 'no DC release' }, { l: 'Margin', v: SK(xt.val * HALF), sub: `+$${(e0 - e1).toFixed(1)} per unit` }],
      why: dateWhy(false), grid: dateGrid(HALF), note: 'Goes to MarkSmart as a request. Nothing changes until the pricing owner approves.' },
    exec: A.md.exec };
  /* detail panels: what each action does, how big it is, how sure we are */
  const mean = (l) => l.reduce((a, x) => a + x, 0) / (l.length || 1);
  const aaPlans = [...NOEXT, ...WITHEXT].map(byId);
  const trs = s2sRows().flatMap((p) => J[p.id].t.map((x, i) => ({ nm: eco(p)[0] - i * 0.4, src: eco(p)[1], cost: eco(p)[3] })));
  const top3 = (l) => [...l].sort((a, b) => b[1] - a[1]).slice(0, 3);
  A.aa.detail = { tiles: [{ l: 'Style-colors', v: String(aaBase.plans) }, { l: 'Units re-allocated', v: fmtN(aaBase.units) }, { l: 'Avg sell-through lift', v: `+${mean(aaPlans.map((p) => p.to - p.from)).toFixed(1)} pts` }],
    flow: ['Lower mins at low-ROS stores', 'Prioritize high-ROS stores', 'Hold stock at the DC'],
    top: { label: 'Biggest contributors', items: top3(aaPlans.map((p) => [p.n1, planNet(p, 'without') - ((exItems.find((r) => r.id === p.id) || {}).val || 0)])) } };
  A.ext.detail = { tiles: [{ l: 'New stores', v: String(aaExt.stores) }, { l: 'Style-colors', v: '5' }, { l: 'Net benefit', v: SK(A.ext.val) }],
    meter: { label: 'Forecast confidence', level: 2, text: 'Medium', note: 'New stores have no sales history, so demand is estimated from similar stores.', sens: `If they sell 30% below forecast, the benefit falls by about ${K1(A.ext.val * 0.3)}.` },
    top: { label: 'Biggest contributors', items: top3(WITHEXT.map(byId).map((p) => [p.n1, extLift(p)])) } };
  A.s2s.detail = { tiles: [{ l: 'Transfers', v: String(tr.transfers) }, { l: 'Units moved', v: fmtN(tr.units) }, { l: 'Style-colors', v: String(S2SIDS.length) }],
    gate: { label: 'Profit gate, per unit', a: ['Margin after transfer cost', mean(trs.map((x) => x.nm))], b: ['Source markdown margin', mean(trs.map((x) => x.src))], note: `A transfer runs only if the first beats the second. All ${tr.transfers} pass.` },
    top: { label: 'Biggest contributors', items: top3(S2SIDS.map(byId).map((p) => [p.n1, s2sNetOf(p)])) } };
  const gains = aaPlans.reduce((a, p) => a + p.gains.length, 0), cuts = aaPlans.reduce((a, p) => a + p.cuts.length, 0), dcAll = aaPlans.reduce((a, p) => a + J[p.id].dc, 0);
  A.aa.detail.why = [`${gains} high-ROS stores gain stock and ${cuts} low-ROS stores are trimmed across the ${aaBase.plans} plans.`, `${fmtN(dcAll)} units are held at the DC and released as stores reach their target.`, `Average sell-through lift is +${mean(aaPlans.map((p) => p.to - p.from)).toFixed(1)} pts per style-color.`];
  A.ext.detail.why = [`${aaExt.stores} stores match the rate of sale of 5 style-colors that they do not carry yet.`, 'Forecast confidence is Medium: these stores have no sales history.', `It is ${Math.round((A.ext.val / full.net) * 100)}% of the benefit, so the plan still holds without it.`];
  A.s2s.detail.why = ['Each transfer moves stock from a store that marks down first to one that sells at full price.', `Transit averages ${mean(s2sRows().map((p) => eco(p)[2])).toFixed(0)} days, inside the runway before the first markdown.`, `Margin after transfer cost beats the source markdown margin by $${(mean(trs.map((x) => x.nm)) - mean(trs.map((x) => x.src))).toFixed(1)} a unit.`];
  const defs = [
    { id: 1, name: 'Complete Action Plan', tag: 'All actions', tone: 'blu', desc: 'Execute all recommended actions.', acts: ['aa', 'ext', 's2s', 'md'], risk: ['Medium', 2], best: 'you want the most full-price margin before the first markdown.' },
    { id: 2, name: 'Excluding Store Extension', tag: 'Lower risk', tone: 'grn', desc: 'All actions except the store extension.', acts: ['aa', 's2s', 'md'], risk: ['Low', 1], best: 'you want most of the benefit without betting on new stores.' },
    { id: 3, name: 'MD-Aware Plan Only', tag: 'Focused', tone: 'pur', desc: 'Only the MD-aware allocation plan.', acts: ['aa'], risk: ['Low', 1], best: 'you want one change in InventorySmart and no transfers.' },
    { id: 4, name: 'S2S Transfer Only', tag: 'Quick win', tone: 'amb', desc: 'Only the store-to-store transfers.', acts: ['s2s'], risk: ['Minimal', 0], best: 'you want a small, fast move and no change to allocation plans.' },
    { id: 5, name: 'Date Extension Only', tag: 'Pricing only', tone: 'pur', desc: 'Only push the markdown dates later. No stock moves.', acts: ['mdo'], risk: ['Low', 1], best: 'stock cannot move but sell-through is still climbing toward the date.' },
  ];
  const il = [...PLANS].sort((a, b) => (b.to - b.from) - (a.to - a.from)).slice(0, 5);
  const ilo = Math.floor(Math.min(...il.map((p) => p.from)) - 1), ihi = Math.ceil(Math.max(...il.map((p) => p.to)) + 1);
  /* net benefit for any selection: the date extension is a slice of the MD-aware plans, so switching it off removes exactly its slice.
     Its standalone version adds its own (smaller) value. Sell-through follows the same 54% + 7 pts x (net / full net) rule. */
  const evx = (ids) => {
    const m = ev(irisCombo(ids)), off = ids.includes('aa') && !ids.includes('md'), net = m.net - (off ? A.md.val : 0) + (ids.includes('mdo') ? A.mdo.val : 0);
    const only = ids.includes('mdo') && !ids.includes('aa') && !ids.includes('s2s');
    return { ...m, net, st: 54 + (7 * net) / SPEC_MAX, unique: only ? xt.n : m.unique, extraUnits: ids.includes('mdo') ? Math.round(xt.extra * HALF) : ids.includes('md') ? xt.extra : 0 };
  };
  const maxNet = full.net;
  const scenarios = defs.map((d) => {
    const m = evx(d.acts);
    const lost = full.net - m.net;
    const pros = {
      1: [`Highest net benefit: ${SK(m.net)}`, `Sell-through reaches ${pct(m.st)}`],
      2: [`Keeps ${Math.round((m.net / full.net) * 100)}% of the full benefit`, 'Stays in stores that already carry the styles'],
      3: ['One change, easy to review', 'No transfer cost or logistics'],
      4: ['Fastest to execute', 'Every transfer passes the profit gate'],
      5: ['No change to allocation or stock', 'The pricing owner can still decline'],
    }[d.id];
    const cons = {
      1: ['New stores have the least sales history', '2 plans need capacity redirects'],
      2: [`Gives up ${SK(lost)} from new stores`, 'Transfers add logistics work'],
      3: [`Leaves ${SK(lost)} on the table`, 'Transfer candidates stay under markdown'],
      4: [`Captures ${SK(m.net)} of ${SK(full.net)}`, 'Allocation plans stay as they are'],
      5: [`Captures ${SK(m.net)} of ${SK(full.net)}`, 'DC stock stays held, so about half the lift is lost'],
    }[d.id];
    const kpis = [
      { k: 'net', label: 'Net benefit', text: SK(m.net), v: m.net, best: 'max' },
      { k: 'st', label: 'Sell-through', text: `54% → ${pct(m.st)}`, v: m.st, best: 'max' },
      { k: 'risk', label: 'Forecast risk', text: d.risk[0], v: d.risk[1], best: 'min' },
      { k: 'sc', label: 'Style-colors', text: String(m.unique), v: m.unique },
      { k: 'units', label: 'Units moved', text: fmtN(m.units), v: m.units, more: true },
      { k: 'stores', label: 'New stores', text: String(m.stores), v: m.stores, more: true },
      { k: 'tr', label: 'Transfers', text: String(m.transfers), v: m.transfers, more: true },
    ];
    return { ...d, m, pros, cons, kpis, share: m.net / maxNet };
  });
  const { rec, top } = pickRec(scenarios);
  scenarios.forEach((s) => { s.rec = s.id === rec.id; });
  const keep = Math.round((rec.m.net / top.m.net) * 100);
  rec.why = rec.id === top.id
    ? `Highest net benefit (${SK(rec.m.net)}) and highest sell-through (${pct(rec.m.st)}).`
    : `Keeps ${keep}% of the benefit (${SK(rec.m.net)}) and skips the new stores, where sales history is thinnest.`;
  return {
    kind: 'iris', brand: 'Ask Iris', crumb: 'Protect Full-Price Selling', ctx: '12 style-colors · first markdown 14 Dec',
    query: '<b>Protect full-price selling before the markdowns land.</b>12 style-colors go on markdown from 14 Dec and sell-through is 54%. Show me what is at risk, what I can do about it, and the scenarios to compare.',
    phases: [
      { title: 'Assessing business risk', steps: ['Projecting 12 style-colors to their markdown dates', 'Reading stock across 16 stores and 2 DCs', 'Sizing the margin exposed to discounts'], found: `${K1(full.net)} at risk · first markdown 14 Dec` },
      { title: 'Finding opportunities', steps: ['Re-sizing allocation for the markdown date', 'Testing new stores and store-to-store transfers', 'Netting out transfer cost'], found: `${SK(full.net)} net · sell-through up 7 pts` },
      { title: 'Building recommended actions', steps: ['Checking store capacity', 'Running the profit gate on every transfer', 'Checking MarkSmart strategy rules'], found: '4 actions ready · 2 capacity overflows redirected' },
      { title: 'Modelling scenarios', steps: ['Combining the actions into 4 scenarios', 'Re-running sell-through on the same stock'], found: '4 scenarios compared' },
    ],
    lead: `<b>12 style-colors</b> go on markdown from <b>14 Dec</b> at <b>54%</b> sell-through. Four actions can lift that to <b>${pct(full.st)}</b> and protect <b>${SK(full.net)}</b>.`,
    strip: [
      { l: 'Net margin at risk', c: { v: full.net, from: 0, f: kfmt }, sub: 'if stock stays put' },
      { l: 'Sell-through', c: { v: full.st, from: 54, f: (v) => `54% → ${v.toFixed(1)}%` }, sub: 'reachable before markdown' },
      { l: 'First markdown', t: '14 Dec', sub: '13 days out' },
      { l: 'Actions ready', t: '4', sub: '4 scenarios' },
    ],
    cards: [
      { tone: 'red', title: 'Business risk', timeline: [...timeline(PLANS), ['Jan', 1]], tlLabel: 'Style-colors going on markdown', bullets: [
        '<b>Fast-selling stores run short</b> while slower stores hold the stock.',
        '<b>1 style-color</b> has no stock to move and stays on its plan.'],
        insight: '3 of 12 style-colors go on markdown first, on 14 Dec.' },
      { tone: 'grn', title: 'Key opportunities', sub: 'Sell-through lift by style-color', lifts: { items: il.map((p) => [p.n1, p.from, p.to]), lo: ilo, hi: ihi },
        insight: `Largest lift: ${il[0].n1}, +${(il[0].to - il[0].from).toFixed(1)} pts.` },
      { tone: 'amb', wide: true, title: 'Excess watch', sub: 'Where stock can still sell, push the markdown date',
        excess: { tiles: [{ l: 'Style-colors at risk', v: String(xt.n), sub: 'high forecast confidence' }, { l: 'Unsold at markdown', v: fmtN(xt.risk), sub: 'units, after the allocation plans' }, { l: 'Held at the DC', v: fmtN(xt.dc), sub: 'units, released if the date moves' }], items: exItems,
          rule: 'Qualifies when forecast confidence is High, the style-color is still selling up toward its markdown, and stock is held at the DC.' },
        insight: `A later date puts about ${fmtN(xt.extra)} more units on sale at full price, worth ${SK(xt.val)}. It is counted in the ${SK(full.net)} and needs MarkSmart approval.` },
      { tone: 'blu', wide: true, title: 'Recommended actions', sub: 'Net benefit by action', actions: ['aa', 'ext', 's2s', 'md'].map((id) => ({ title: A[id].title, desc: A[id].desc, val: A[id].val, share: A[id].val / full.net, color: A[id].color, note: id === 'md' ? 'Needs MarkSmart approval' : id === 'ext' ? 'Medium forecast confidence' : '' })),
        insight: `MD-aware plans carry ${Math.round((A.aa.val / full.net) * 100)}% of the benefit. Store extension and the date extension are add-ons.` },
    ],
    next: 'Select one scenario to proceed, or two or more to compare.',
    actions: A, combo: irisCombo, scenarios, rec, maxNet,
    cmp: [
      { l: 'Net benefit', t: 'stack', k: 'net', dir: 'max', sub: (s) => `${fmtN(s.m.units)} units · ${s.m.stores} new stores · ${s.m.transfers} transfers${s.acts.includes('md') ? ` · ${xt.n} date extensions` : ''}` },
      { l: 'Sell-through', t: 'range', k: 'st', dir: 'max' },
      { l: 'Forecast risk', t: 'dot', k: 'risk', dir: 'min' },
    ],
    takeaway: (list) => {
      const o = [...list].sort((a, b) => b.m.net - a.m.net), a = o[0], b = o[1];
      if (list.find((x) => x.id === rec.id) && list.length > 1) return { head: `Scenario ${rec.id} is the better pick.`, sub: rec.why };
      return { head: `Scenario ${a.id} leads by ${SK(a.m.net - b.m.net)}.`, sub: `It adds ${(a.m.st - b.m.st).toFixed(1)} pts of sell-through${a.risk[1] > b.risk[1] ? `, at ${a.risk[0].toLowerCase()} forecast risk instead of ${b.risk[0].toLowerCase()}` : ''}.` };
    },
    watch: (ids) => (ids.includes('aa') ? [{ title: 'Alpine Fleece Vest', over: '12 units over capacity', from: 'Store 0213', to: 'Store 0098' }, { title: 'Atlas Quilted Jacket', over: '18 units over capacity', from: 'Store 0087', to: 'Store 0114' }] : []),
    metricsFor: (ids) => evx(ids),
    kpis: (ids) => {
      const m = evx(ids);
      return [
        { l: 'Net benefit', v: m.net, f: skfmt, sub: `${Math.round((m.net / full.net) * 100)}% of ${K1(full.net)} available`, tone: 'good' },
        { l: 'Sell-through', v: m.st, f: (v) => `54% → ${v.toFixed(1)}%`, sub: `+${(m.st - 54).toFixed(1)} pts` },
        { l: 'Style-colors', v: m.unique, f: (v) => String(Math.round(v)), sub: 'of 12 in play' },
        { l: 'Units moved', v: m.units, f: fmtN, sub: `${m.stores} new stores · ${m.transfers} transfers` },
      ];
    },
    summary: (ids) => {
      const m = evx(ids), pend = (ids.includes('md') ? A.md.val : 0) + (ids.includes('mdo') ? A.mdo.val : 0), dateOnly = !ids.some((id) => id === 'aa' || id === 's2s');
      return { total: full.net, tiles: [['Net benefit', SK(m.net), 'good', { v: m.net, from: 0, f: skfmt }, pend ? `${m.net - pend < 0.005 ? 'Nothing committed' : `${K1(m.net - pend)} committed`} · ${K1(pend)} pending approval` : `${Math.round((m.net / full.net) * 100)}% of ${K1(full.net)} available`], ['Sell-through', `54% → ${pct(m.st)}`, '', { v: m.st, from: 54, f: (v) => `54% → ${v.toFixed(1)}%` }, `+${(m.st - 54).toFixed(1)} pts`], ['Style-colors', String(m.unique), '', { v: m.unique, from: 0, f: (v) => String(Math.round(v)) }, 'of 12 in play'],
        dateOnly ? ['Extra full-price units', `+${fmtN(m.extraUnits)}`, '', { v: m.extraUnits, from: 0, f: (v) => `+${fmtN(v)}` }, 'if the owner approves'] : ['Units moved', fmtN(m.units), '', { v: m.units, from: 0, f: fmtN }, `${m.stores} new stores · ${m.transfers} transfers`]],
        out: ids.map((id) => ({ title: A[id].title, text: A[id].result, val: A[id].val, color: A[id].color, pending: !!A[id].pending })),
        timeline: dateOnly ? [['Requests sent', 'done'], ['MarkSmart review', 'next'], ['Owner approval', 'next'], ['Strategy v4', 'next']] : [['Stock committed', 'done'], ['Sell-through recomputed', 'done'], ['MarkSmart alerted', 'next'], ['Owner approval', 'next'], ['Strategy v4', 'next']] };
    },
    qa: irisQA({ A, full, tr, aaExt, scenarios, rec, top, timeline: [...timeline(PLANS), ['Jan', 1]], gate: A.s2s.detail.gate, exItems, xt }),
    intro: { compare: (l) => `<b>${l.map((s) => 'Scenario ' + s.id).join(' vs ')}</b>`, confirm: (s) => `<b>Scenario ${s.id}</b> · ${s.name}`, exec: 'Running in InventorySmart.', recompute: '<b>Stock is committed.</b> Recomputing sell-through on the final positions.', done: (ids) => (ids.some((id) => id === 'aa' || id === 's2s') ? '<b>Done.</b> Sell-through is recomputed.' : `<b>Done.</b> ${xt.n} date extension requests are with MarkSmart.`), back: 'Select another scenario above.' },
    recompute: true,
    needsRecompute: (ids) => ids.some((id) => id === 'aa' || id === 's2s'),
    start: (ids, A2) => {
      const asked = ids.includes('md') ? { kind: 'md', ids: exItems.map((r) => r.id), val: A.md.val, per: Object.fromEntries(exItems.map((r) => [r.id, { val: r.val, lift: r.extraST }])) }
        : ids.includes('mdo') ? { kind: 'mdo', ids: exItems.map((r) => r.id), val: A.mdo.val, per: Object.fromEntries(exItems.map((r) => [r.id, { val: r.val * HALF, lift: r.extraST * HALF }])) } : null;
      if (ids.some((id) => id === 'aa' || id === 's2s')) A2.agentCommit(irisCombo(ids), ids.includes('aa') && !ids.includes('md') ? (7 * A.md.val) / SPEC_MAX : 0, asked);
      else if (asked) A2.agentMdReq(asked);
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

export function msCfg(D, S) {
  const ap = D.approvedPlans();
  const req = S && S.mdReq ? S.mdReq : null, reqOnly = !!req && !(S.ids && S.ids.length);
  const base = 54;
  const first = ap.map((p) => p.md).sort((x, y) => parseInt(x, 10) - parseInt(y, 10))[0];
  const chg = ap.filter((p) => p.dec !== 'keep');
  const net = (l) => l.reduce((a, p) => a + p.net, 0);
  const avg = (l) => (l.length ? l.reduce((a, p) => a + (p.to - p.from), 0) / l.length : 0);
  const gain = (l) => l.reduce((a, p) => a + (p.to - p.from), 0) / ap.length;
  /* the alert's number is what InventorySmart recomputed; scenarios scale it by how much of the recommended lift they apply */
  const iw = reqOnly ? base + (7 * req.val) / SPEC_MAX : S && S.final ? S.final.st : base + D.stAgg().lift;
  const stOf = (l) => base + (iw - base) * (gain(l) / (gain(chg) || 1));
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
  const cands = [{ key: 'all', name: 'Apply All Recommendations', tag: 'All actions', tone: 'blu', desc: 'Apply every proposal as recommended.', acts: ids, best: 'every style-color should follow its recommendation.' }];
  if (typeMode) {
    if (A.delay) cands.push({ key: 'delay', name: 'Delay Markdowns Only', tag: 'Margin first', tone: 'grn', desc: 'Move markdown dates later. Discounts stay as planned.', acts: ['delay'], best: 'you want more full-price weeks without touching depth.' });
    if (A.depth) cands.push({ key: 'depth', name: 'Reduce Depth Only', tag: 'Focused', tone: 'pur', desc: 'Cut discount depth. Dates stay as planned.', acts: ['depth'], best: 'the markdown dates must stay on the calendar.' });
    if (A.depth && (A.delay || A.cancel)) cands.push({ key: 'nodepth', name: 'Delay and Cancel, No Depth Cuts', tag: 'Lower excess risk', tone: 'amb', desc: 'No depth cuts, so no leftover excess to re-check.', acts: ids.filter((x) => x !== 'depth'), best: 'you want to avoid leftover excess from shallower discounts.' });
  }
  if (ids.length > 2 && !typeMode) cands.push({ key: 'top2', name: 'Top Two Wins', tag: 'Focused', tone: 'pur', desc: 'Only the two changes with the most margin.', acts: byVal.slice(0, 2), best: 'you want most of the margin from fewer approvals.' });
  if (ids.length > 1) cands.push({ key: 'top', name: 'Biggest Win Only', tag: 'Quick win', tone: 'amb', desc: `Only the largest single change: ${A[byVal[0]].label}.`, acts: [byVal[0]], best: 'you want the largest gain from one change.' });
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
    lead: reqOnly ? `Iris sent <b>${ap.length} markdown date extension requests</b>. Applying all of them lifts sell-through to <b>${pct(iw)}</b> and protects <b>${SK(maxNet)}</b>.` : `<b>${ap.length} style-colors</b> finalized in InventorySmart lifted average sell-through to <b>${pct(iw)}</b>.${req ? ` <b>${req.ids.length}</b> of the proposals are date extension requests from Iris.` : ''} Applying every recommendation protects <b>${SK(maxNet)}</b>.`,
    strip: [
      { l: 'Style-colors in alert', c: { v: ap.length, from: 0, f: (v) => String(Math.round(v)) }, sub: reqOnly ? 'date requests from Iris' : 'finalized in InventorySmart' },
      { l: 'Avg sell-through', c: { v: iw, from: base, f: (v) => `${pct(base)} → ${v.toFixed(1)}%` }, sub: 'on updated stock positions' },
      { l: 'First markdown', t: first, sub: 'strategies on v3 until approved' },
      { l: 'Actions ready', t: String(ids.length), sub: nS },
    ],
    cards: [
      { tone: 'red', title: 'Markdown exposure', timeline: tl, tlLabel: 'Markdowns on the calendar',
        bullets: [...(req ? [`<b>${req.ids.length} date extension requests</b> from Iris ${reqOnly ? 'make up this alert' : 'are included in the delay proposals'}.`] : []), ...(risky ? [`<b>${risky} proposal${risky > 1 ? 's' : ''} shrink the discount</b> and can leave excess to re-check.`] : []), '<b>Nothing is published</b> until the markdown owner approves.'],
        insight: `${tl[0][1]} of ${ap.length} markdowns land first, on ${tl[0][0]}.` },
      { tone: 'grn', title: 'Key opportunities', sub: 'Sell-through lift by style-color', lifts: { items: lifts.map((p) => [p.n1, p.from, p.to]), lo, hi },
        insight: `Largest lift: ${lifts[0].n1}, +${(lifts[0].to - lifts[0].from).toFixed(1)} pts.` },
      { tone: 'blu', wide: true, title: 'Recommended actions', sub: 'Margin protected by action', actions: Object.values(A).map((a) => ({ title: a.title, desc: a.desc, val: a.val, share: a.val / maxNet, color: a.color })),
        insight: ids.length > 1 ? `${A[byVal[0]].short} is ${topShare}% of the margin.` : 'Passes every strategy rule.' },
    ],
    next: nSc > 1 ? 'Select one scenario to proceed, or two or more to compare.' : 'Select the scenario to proceed.',
    actions: A, combo: (a) => a.join('+'), scenarios, rec, maxNet,
    cmp: [
      { l: 'Margin protected', t: 'stack', k: 'net', dir: 'max', sub: (s) => `${s.m.n} style-colors changed` },
      { l: 'Sell-through', t: 'range', k: 'st', dir: 'max' },
      { l: 'Excess to re-check', t: 'count', k: 'ex', dir: 'min', unit: 'style-colors' },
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
