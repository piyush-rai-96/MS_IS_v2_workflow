/* Content + numbers for the unified agent chat. Everything is derived from the same sample data the rest of the prototype uses,
   so the figures in the chat match the Home alert (+$38.4K, 54% to 61%) and the guided flow.
   Reconciliation: 12 style-colors in play = 9 allocation plans + 2 transfer-only style-colors + 1 left on standard allocation.
   Sell-through for any scenario = 54% + 7 pts x (scenario net / full net), the same rule the guided flow uses. */
import { applyCart, cartSummary, fresh, PLANS } from '../data.js';

export const K1 = (v) => '$' + v.toFixed(1) + 'K';
export const SK = (v) => '+$' + v.toFixed(1) + 'K';
const pct = (v) => v.toFixed(1) + '%';
const fmtN = (n) => Math.round(n).toLocaleString('en-US');
const timeline = (list) => { const m = {}; list.forEach((p) => { m[p.md] = (m[p.md] || 0) + 1; }); return Object.entries(m); };
const kfmt = (v) => '$' + v.toFixed(1) + 'K';
const skfmt = (v) => '+$' + v.toFixed(1) + 'K';

/* ------------------------------------------------------------------ Iris: Protect Full-Price Selling */
const ev = (code) => { const n = fresh(); applyCart(n, 'combo:' + code); return cartSummary(n); };
export const irisCombo = (ids) => (ids.includes('aa') ? (ids.includes('ext') ? 'AB' : 'Ab') : '') + (ids.includes('s2s') ? 'C' : '');

export function irisCfg() {
  const full = ev('ABC'), aaBase = ev('Ab'), aaExt = ev('AB'), tr = ev('C');
  const A = {
    aa: { id: 'aa', title: 'MD-aware allocation plans', sys: 'InventorySmart', val: aaBase.net,
      desc: `${aaBase.plans} plans re-sized for the markdown date, inside the stores that already carry them`,
      rows: [['Style-colors', String(aaBase.plans)], ['Units re-allocated', fmtN(aaBase.units)], ['Method', 'Lower mins at low-ROS stores, prioritize high-ROS stores, hold stock at the DC']],
      exec: ['Creating MD-aware allocation plans', 'Updating store minimums and DC holds', 'Recomputing demand at the markdown date'] },
    ext: { id: 'ext', title: 'Store eligibility increase', sys: 'InventorySmart', val: aaExt.net - aaBase.net, requires: 'aa',
      desc: `${aaExt.stores} new stores made eligible for 5 style-colors`,
      rows: [['New stores', String(aaExt.stores)], ['Style-colors', '5'], ['Forecast confidence', 'Medium: new stores have the least sales history']],
      exec: [`Making ${aaExt.stores} stores eligible`, 'Sending first allocations to the new stores'] },
    s2s: { id: 's2s', title: 'Store-to-store transfers', sys: 'InventorySmart', val: tr.net,
      desc: `${tr.transfers} transfers move ${fmtN(tr.units)} units to stores that sell at full price`,
      rows: [['Transfers', String(tr.transfers)], ['Units moved', fmtN(tr.units)], ['Profit gate', 'Each transfer runs only if its margin after transfer cost beats the source store markdown margin']],
      exec: [`Creating ${tr.transfers} transfer orders`, 'Updating store stock positions'] },
  };
  const defs = [
    { id: 1, name: 'Complete Action Plan', tag: 'All actions', tone: 'blu', desc: 'Execute all recommended actions.', acts: ['aa', 'ext', 's2s'], risk: ['Medium', 2], rec: true,
      best: 'you want the most full-price margin before the first markdown.' },
    { id: 2, name: 'Excluding Store Eligibility Increase', tag: 'Lower risk', tone: 'grn', desc: 'All actions except the store eligibility increase.', acts: ['aa', 's2s'], risk: ['Low', 1],
      best: 'you want most of the benefit without betting on new stores.' },
    { id: 3, name: 'MD-Aware Plan Only', tag: 'Focused', tone: 'pur', desc: 'Only the MD-aware allocation plan.', acts: ['aa'], risk: ['Low', 1],
      best: 'you want one change in InventorySmart and no transfers.' },
    { id: 4, name: 'S2S Transfer Only', tag: 'Quick win', tone: 'amb', desc: 'Only the store-to-store transfers.', acts: ['s2s'], risk: ['Minimal', 0],
      best: 'you want a small, fast move and no change to allocation plans.' },
  ];
  const maxNet = full.net;
  const scenarios = defs.map((d) => {
    const m = d.acts.length === 3 ? full : ev(irisCombo(d.acts));
    const lost = full.net - m.net;
    const pros = {
      1: [`Largest net benefit: ${SK(m.net)}`, `Sell-through reaches ${pct(m.st)} before the first markdown`, 'Each action supports the others'],
      2: [`Keeps ${Math.round((m.net / full.net) * 100)}% of the full benefit`, 'Stock stays in stores that already carry the style', 'Avoids the thinnest sales history'],
      3: ['One change, easy to review and reverse', 'No transfer cost or logistics', 'Runs entirely in InventorySmart'],
      4: ['Fastest to execute', 'No change to allocation plans', 'Every transfer passes the profit gate'],
    }[d.id];
    const cons = {
      1: ['New stores have the least sales history (medium confidence)', '2 plans need capacity redirects'],
      2: [`Gives up ${SK(lost)} from new stores`, 'Transfers add some logistics work'],
      3: [`Leaves ${SK(lost)} on the table`, 'Transfer candidates stay at their source stores under markdown'],
      4: [`Captures ${SK(m.net)} of ${SK(full.net)}`, 'Allocation plans stay as they are'],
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
  const top = [...scenarios].sort((a, b) => b.m.net - a.m.net)[0];
  return {
    kind: 'iris', brand: 'Ask Iris', crumb: 'Protect Full-Price Selling', ctx: '12 style-colors · first markdown 14 Dec',
    query: 'How do I protect full-price selling before the markdowns start?',
    phases: [
      { title: 'Assessing business risk', steps: ['Projecting 12 style-colors to their markdown dates', 'Reading stock across 16 stores and 2 DCs', 'Sizing the margin exposed to discounts'], found: `${K1(full.net)} at risk · first markdown 14 Dec` },
      { title: 'Finding opportunities', steps: ['Re-sizing allocation for the markdown date', 'Testing new stores and store-to-store transfers', 'Netting out transfer cost'], found: `${SK(full.net)} net · sell-through up 7 pts` },
      { title: 'Building recommended actions', steps: ['Checking store capacity', 'Running the profit gate on every transfer', 'Checking MarkSmart strategy rules'], found: '3 actions ready · 2 capacity overflows redirected' },
      { title: 'Modelling scenarios', steps: ['Combining the actions into 4 scenarios', 'Re-running sell-through on the same stock'], found: '4 scenarios compared' },
    ],
    lead: `Sell-through is <b>54%</b> and <b>12 style-colors</b> go on markdown over the next 6 weeks, starting <b>14 Dec</b>. Three actions can protect <b>${SK(full.net)}</b> of net margin before then. Scenario 1 runs all three.`,
    strip: [
      { l: 'Net margin at risk', c: { v: full.net, from: 0, f: kfmt }, sub: 'if stock stays where it is' },
      { l: 'Sell-through', c: { v: full.st, from: 54, f: (v) => `54% → ${v.toFixed(1)}%` }, sub: 'reachable before markdown' },
      { l: 'First markdown', t: '14 Dec', sub: '13 days out' },
      { l: 'Actions ready', t: '3', sub: 'combined into 4 scenarios' },
    ],
    cards: [
      { tone: 'red', title: 'Business risk', timeline: [...timeline(PLANS), ['Jan', 1]], tlLabel: 'Style-colors going on markdown', bullets: [
        'Sell-through is <b>54%</b>. Every point short of <b>61%</b> becomes units sold at a discount.',
        'Fast-selling stores are running short while slower stores hold the stock.',
        '<b>1 style-color</b> has no stock to move and stays on its current plan.'] },
      { tone: 'grn', title: 'Key opportunities', rows: [
        ['Full-price selling', `54% → ${pct(full.st)}`, 'sell-through if all actions run'],
        ['Margin protection', SK(full.net), 'net, after transfer cost'],
        ['Stock positioning', `${fmtN(full.units)} units`, `${aaExt.stores} new stores · ${tr.transfers} transfers`]] },
      { tone: 'blu', title: 'Recommended actions', list: ['aa', 'ext', 's2s'].map((id) => ({ title: A[id].title, desc: A[id].desc, val: A[id].val, share: A[id].val / full.net })) },
    ],
    next: 'The four scenarios below combine these actions. Select one to proceed, or tick two or more to compare. Nothing runs until you confirm.',
    actions: A, combo: irisCombo, scenarios, top, maxNet,
    diffs: (list) => {
      const s = [...list].sort((a, b) => b.m.net - a.m.net), a = s[0], out = [];
      s.slice(1).forEach((b) => out.push(`<b>Scenario ${a.id}</b> delivers <b>${SK(a.m.net - b.m.net)}</b> more than <b>Scenario ${b.id}</b> and ends <b>${(a.m.st - b.m.st).toFixed(1)} pts</b> higher on sell-through.`));
      const safe = [...list].sort((x, y) => x.risk[1] - y.risk[1])[0];
      if (safe.id !== a.id) out.push(`<b>Scenario ${safe.id}</b> carries the lowest forecast risk (${safe.risk[0].toLowerCase()}).`);
      return out;
    },
    watch: (ids) => (ids.includes('aa') ? ['Alpine Fleece Vest overflows Store 0213 by 12 units. The overflow goes to Store 0098.', 'Atlas Quilted Jacket overflows Store 0087 by 18 units. The overflow goes to Store 0114.'] : []),
    metricsFor: (ids) => ev(irisCombo(ids)),
    summary: (ids) => {
      const m = ev(irisCombo(ids));
      return { tiles: [['Net benefit', SK(m.net), 'good', { v: m.net, from: 0, f: skfmt }], ['Sell-through', `54% → ${pct(m.st)}`, '', { v: m.st, from: 54, f: (v) => `54% → ${v.toFixed(1)}%` }], ['Style-colors', String(m.unique)], ['Units moved', fmtN(m.units), '', { v: m.units, from: 0, f: (v) => fmtN(v) }]],
        out: ids.map((id) => ({ title: A[id].title, text: A[id].desc, val: A[id].val })),
        next: ['InventorySmart recomputes sell-through on the final stock positions.', 'MarkSmart gets an alert for each style-color with its recommendation.', 'Anything MarkSmart changes comes back as a revised strategy version.'] };
    },
    chips: ['Why Scenario 1?', 'How risky are the new stores?', 'Why are Alpine and Atlas flagged?'],
    answer: (q) => {
      const t = q.toLowerCase();
      if (/why.*(suggest|recommend|scenario 1)|recommend|scenario 1/.test(t)) return `Scenario 1 has the highest net benefit (<b>${SK(full.net)}</b>) and the highest sell-through (<b>${pct(full.st)}</b>). Scenario 2 keeps <b>${Math.round((scenarios[1].m.net / full.net) * 100)}%</b> of that with less forecast risk, so it is the better pick if you are cautious about new stores.`;
      if (/exten|eligib|new store|risk/.test(t)) return `The store eligibility increase adds <b>${SK(A.ext.val)}</b> across ${aaExt.stores} new stores. New stores have the least sales history, so forecast confidence is <b>medium</b>. Skip it to stay inside stores that already sell these styles.`;
      if (/alpine|atlas|capacity|flag/.test(t)) return 'Alpine allocates 12 more units than Store 0213 can hold, and Atlas allocates 18 more than Store 0087 can hold. The overflow is redirected to Store 0098 and Store 0114, and both plans still pass the profit gate.';
      if (/transfer|s2s/.test(t)) return `A transfer runs only if its margin after transfer cost beats the source store's markdown margin. ${tr.transfers} pass, worth <b>${SK(tr.net)}</b>.`;
      if (/markdown|marksmart/.test(t)) return 'Once stock positions change, sell-through is recomputed and MarkSmart gets an alert for each style-color. MarkSmart applies its own rules and the pricing owner makes the final call.';
      return 'Ask about any scenario, action or risk, or pick one of the suggestions.';
    },
    intro: { compare: (l) => `<b>${l.map((s) => 'Scenario ' + s.id).join(' and ')}</b> side by side. The best value in each row is highlighted.`, confirm: (s) => `<b>Scenario ${s.id}: ${s.name}.</b> Untick anything you do not want to run, then confirm.`, exec: 'Running in InventorySmart. Each action reports back here when it finishes.', done: '<b>Stock is committed.</b> Summary below.', back: 'Back to the scenarios. Change your selection above.' },
    start: (ids, A2) => A2.agentCommit(irisCombo(ids)),
    finish: () => {},
    doneButtons: [['primary', 'Send the alert to MarkSmart', 'toMS'], ['secondary', 'Back to Iris home', 'back']],
  };
}

/* ------------------------------------------------------------------ MarkSmart: strategy review */
export function msCfg(D, S) {
  const ap = D.approvedPlans();
  const base = 54;
  const chg = ap.filter((p) => p.dec !== 'keep');
  const nm = (p) => `${p.n1} · ${p.n2}`;
  const by = (f) => ap.filter(f);
  const grp = { delay: by((p) => p.dec === 'delay'), depth: by((p) => p.dec === 'depth'), cancel: by((p) => p.dec === 'cancel') };
  const net = (l) => l.reduce((a, p) => a + p.net, 0);
  const avg = (l) => (l.length ? l.reduce((a, p) => a + (p.to - p.from), 0) / l.length : 0);
  const gain = (l) => l.reduce((a, p) => a + (p.to - p.from), 0) / ap.length;
  /* the alert's number is what InventorySmart recomputed; scenarios scale it by how much of the recommended lift they apply */
  const iw = S && S.final ? S.final.st : base + D.stAgg().lift;
  const stOf = (l) => base + (iw - base) * (gain(l) / (gain(chg) || 1));
  const A = {};
  const mk = (id, title, verb, list, why) => { if (list.length) A[id] = { id, title, sys: 'MarkSmart', val: net(list), plans: list.map((p) => p.id),
    desc: `${verb} on ${list.length} style-color${list.length > 1 ? 's' : ''}: ${list.slice(0, 2).map((p) => p.n1).join(', ')}${list.length > 2 ? ` and ${list.length - 2} more` : ''}`,
    rows: list.slice(0, 4).map((p) => [nm(p), `${p.orig} → ${p.rev}`]).concat(list.length > 4 ? [['', `+ ${list.length - 4} more style-colors`]] : []), why,
    exec: [`Preparing ${list.length} request${list.length > 1 ? 's' : ''} for the markdown owner`, 'Checking price floors and the minimum full-price window', 'Writing strategy v4'] }; };
  mk('delay', 'Delay the markdown', 'Move the markdown later', grp.delay, 'More weeks at full price. No discount given up.');
  mk('depth', 'Reduce the markdown depth', 'Cut the discount', grp.depth, 'Smaller discount, but the lift is smaller too.');
  mk('cancel', 'Cancel the markdown', 'Remove the markdown', grp.cancel, 'Restores the standard plan.');
  const sets = { 1: ['delay', 'depth', 'cancel'], 2: ['delay'], 3: ['depth'], 4: ['delay', 'cancel'] };
  const defs = [
    { id: 1, name: 'Apply All Recommendations', tag: 'All actions', tone: 'blu', desc: 'Delay, reduce depth and cancel, as proposed.', rec: true, best: 'you want every style-color to follow its recommendation.' },
    { id: 2, name: 'Delay Markdowns Only', tag: 'Margin first', tone: 'grn', desc: 'Only move markdown dates later. Discounts stay as planned.', best: 'you want more full-price weeks without touching discount depth.' },
    { id: 3, name: 'Reduce Depth Only', tag: 'Focused', tone: 'pur', desc: 'Only cut discount depth. Dates stay as planned.', best: 'you need the markdown dates to stay on the calendar.' },
    { id: 4, name: 'Delay and Cancel, No Depth Cuts', tag: 'Lower excess risk', tone: 'amb', desc: 'Delay and cancel markdowns. No depth cuts, so no leftover excess to re-check.', best: 'you want to avoid leftover excess from shallower discounts.' },
  ].map((d) => ({ ...d, acts: sets[d.id].filter((x) => A[x]) }));
  const maxNet = net(chg);
  const scenarios = defs.map((d) => {
    const ps = d.acts.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id));
    const m = { net: net(ps), st: stOf(ps), n: ps.length, excess: ps.filter((p) => p.dec === 'depth' || p.dec === 'cancel').length };
    const kpis = [
      { k: 'st', label: 'Avg sell-through', text: `${pct(base)} → ${pct(m.st)}`, v: m.st, best: 'max' },
      { k: 'net', label: 'Margin protected', text: SK(m.net), v: m.net, best: 'max' },
      { k: 'n', label: 'Style-colors changed', text: String(m.n), v: m.n },
      { k: 'ex', label: 'Excess to re-check', text: String(m.excess), v: m.excess, best: 'min' },
      { k: 'ow', label: 'Owner approvals', text: String(m.n), v: m.n, more: true },
      { k: 'ver', label: 'Strategy version', text: 'v3 → v4', v: 0, more: true },
    ];
    const pros = {
      1: [`Most margin protected: ${SK(m.net)}`, `Average sell-through reaches ${pct(m.st)}`, 'Every style-color follows its recommendation'],
      2: ['More weeks at full price', 'No discount depth changes', `${m.n} style-colors to approve`],
      3: ['Markdown dates stay on the calendar', 'A smaller discount protects margin per unit', `${m.n} style-colors to approve`],
      4: ['No depth cuts, so no leftover excess from shallower discounts', 'Delays keep the full discount available later', `${SK(m.net)} protected`],
    }[d.id];
    const cons = {
      1: [`${m.excess} style-colors need an excess check after depth cuts`, 'Most owner approvals'],
      2: [`Leaves ${SK(net(chg) - m.net)} of margin on the table`, 'Style-colors with a depth recommendation stay as they are'],
      3: ['Smaller lift than delaying', 'Depth cuts can leave excess that Iris must re-check'],
      4: [`Leaves ${SK(net(chg) - m.net)} of margin on the table`, 'Style-colors that need a depth cut keep the old depth'],
    }[d.id];
    return { ...d, m, pros, cons, kpis, risk: ['', m.excess], share: m.net / maxNet };
  });
  const rows = [];
  if (A.delay) rows.push([`Delay ${grp.delay.length} markdowns`, `+${avg(grp.delay).toFixed(1)} pts`, 'avg sell-through, discount unchanged']);
  if (A.depth) rows.push([`Reduce depth on ${grp.depth.length}`, `+${avg(grp.depth).toFixed(1)} pts`, 'smaller discount on stock that still sells']);
  if (A.cancel) rows.push([`Cancel ${grp.cancel.length === 1 ? grp.cancel[0].n1 : grp.cancel.length + ' markdowns'}`, `+${avg(grp.cancel).toFixed(1)} pts`, 'restores the standard plan']);
  return {
    kind: 'ms', brand: 'MarkSmart', crumb: 'Strategy review', ctx: `${ap.length} style-colors · from InventorySmart`,
    query: 'What should I do with the strategies InventorySmart just updated?',
    phases: [
      { title: 'Reading the alert', steps: ['Reading the finalized style-colors from InventorySmart', 'Matching each to its strategy on v3'], found: `${ap.length} style-colors · sell-through ${pct(base)} → ${pct(iw)}` },
      { title: 'Checking your rules', steps: ['Checking price floors', 'Checking the minimum full-price window', 'Checking the depth floor'], found: 'Every recommendation passes the strategy rules' },
      { title: 'Building recommended actions', steps: ['Comparing delay, depth and cancel for each style-color', 'Pricing each option'], found: `${Object.keys(A).length} actions ready` },
      { title: 'Modelling scenarios', steps: ['Combining the actions into 4 scenarios', 'Re-running sell-through for each'], found: '4 scenarios compared' },
    ],
    lead: `InventorySmart finalized <b>${ap.length} style-colors</b> and raised average sell-through from <b>${pct(base)}</b> to <b>${pct(iw)}</b>. All of them pass your strategy rules. Applying every recommendation protects <b>${SK(net(chg))}</b>. Scenario 1 does that.`,
    strip: [
      { l: 'Style-colors in alert', c: { v: ap.length, from: 0, f: (v) => String(Math.round(v)) }, sub: 'finalized in InventorySmart' },
      { l: 'Avg sell-through', c: { v: iw, from: base, f: (v) => `${pct(base)} → ${v.toFixed(1)}%` }, sub: 'after the updated stock positions' },
      { l: 'First markdown', t: '14 Dec', sub: 'strategies stay on v3 until approved' },
      { l: 'Actions ready', t: String(Object.keys(A).length), sub: 'combined into 4 scenarios' },
    ],
    cards: [
      { tone: 'red', title: 'Markdown exposure', timeline: timeline(ap), tlLabel: 'Markdowns on the calendar', bullets: [
        'Strategies stay on <b>v3</b> and the markdowns stay on the calendar until the owner approves.',
        `<b>${grp.depth.length + grp.cancel.length}</b> proposals shrink the discount, which can leave excess stock to re-check.`,
        'Nothing is published until the markdown owner approves.'] },
      { tone: 'grn', title: 'Key opportunities', rows },
      { tone: 'blu', title: 'Recommended actions', list: Object.values(A).map((a) => ({ title: a.title, desc: a.desc, val: a.val, share: a.val / net(chg) })) },
    ],
    next: 'The four scenarios below combine these actions. Select one to proceed, or tick two or more to compare. Nothing goes to the owner until you confirm.',
    actions: A, combo: (ids) => ids.join('+'), scenarios, top: scenarios[0], maxNet,
    diffs: (list) => {
      const s = [...list].sort((a, b) => b.m.net - a.m.net), a = s[0], out = [];
      s.slice(1).forEach((b) => out.push(`<b>Scenario ${a.id}</b> protects <b>${SK(a.m.net - b.m.net)}</b> more margin than <b>Scenario ${b.id}</b>.`));
      const safe = [...list].sort((x, y) => x.m.excess - y.m.excess)[0];
      out.push(`<b>Scenario ${safe.id}</b> leaves the least excess to re-check (${safe.m.excess}).`);
      return out;
    },
    watch: (ids) => (ids.includes('depth') || ids.includes('cancel') ? ['Depth cuts and cancellations shrink the lift. Iris re-checks leftover excess in the next Auto Allocation run.'] : []),
    metricsFor: (ids) => { const ps = ids.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id)); return { net: net(ps), st: stOf(ps), n: ps.length, plans: ps }; },
    summary: (ids) => {
      const ps = ids.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id)), st = stOf(ps);
      return { tiles: [['Strategies published', String(ps.length), 'good', { v: ps.length, from: 0, f: (v) => String(Math.round(v)) }], ['Avg sell-through', `${pct(base)} → ${pct(st)}`, '', { v: st, from: base, f: (v) => `${pct(base)} → ${v.toFixed(1)}%` }], ['Margin protected', SK(net(ps)), '', { v: net(ps), from: 0, f: skfmt }], ['Strategy version', 'v3 → v4']],
        out: ids.map((id) => ({ title: A[id].title, text: A[id].desc, val: A[id].val })),
        next: ['Old strategies are retired and the new ones are active.', 'Iris reads the new versions in the next Auto Allocation run.', 'Iris re-checks leftover excess where discounts got shallower.'] };
    },
    chips: ['Why Scenario 1?', 'What does MarkSmart check first?', 'Why not reduce depth everywhere?'],
    answer: (q) => {
      const t = q.toLowerCase();
      if (/why.*(suggest|recommend|scenario 1)|recommend|scenario 1/.test(t)) return `Scenario 1 protects the most margin (<b>${SK(scenarios[0].m.net)}</b>) and follows each style-color's own recommendation. Scenario 4 is the pick if you want to avoid leftover excess from shallower discounts.`;
      if (/check|rule/.test(t)) return 'Price floors, the minimum full-price window and the depth floor. Anything that passes goes to the markdown owner, and the result comes back as a revised strategy version.';
      if (/depth|everything|everywhere/.test(t)) return 'Depth cuts give a smaller lift than delays, and they can leave excess stock once the discount is shallower. A depth cut is only recommended where the style-color still sells well at the lower discount.';
      return 'Ask about any scenario or action, or pick one of the suggestions.';
    },
    intro: { compare: (l) => `<b>${l.map((s) => 'Scenario ' + s.id).join(' and ')}</b> side by side. The best value in each row is highlighted.`, confirm: (s) => `<b>Scenario ${s.id}: ${s.name}.</b> Untick anything you do not want to send, then confirm.`, exec: 'Sending your decisions to the markdown owner and publishing the new strategy version.', done: '<b>Strategy v4 is published.</b> Summary below.', back: 'Back to the scenarios. Change your selection above.' },
    start: (ids, A2) => A2.agentMsRun([...new Set(ids.flatMap((x) => A[x].plans))]),
    finish: (A2) => A2.msPublish({ quiet: true }),
    doneButtons: [['primary', 'Return to Iris', 'toIris'], ['secondary', 'Back to MarkSmart', 'back']],
  };
}
