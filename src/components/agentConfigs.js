/* Content + numbers for the unified agent chat. Everything is derived from the same sample data the rest of the prototype uses,
   so the figures in the chat match the Home alert (+$38.4K, 54% → 61%) and the guided flow. */
import { applyCart, cartSummary, fresh, PLANS } from '../data.js';

export const K1 = (v) => '$' + v.toFixed(1) + 'K';
export const SK = (v) => '+$' + v.toFixed(1) + 'K';
const pct = (v) => v.toFixed(1) + '%';
const fmtN = (n) => Math.round(n).toLocaleString('en-US');

/* ------------------------------------------------------------------ Iris: Protect Full-Price Selling */
const ev = (code) => { const n = fresh(); applyCart(n, 'combo:' + code); return cartSummary(n); };
export const irisCombo = (ids) => (ids.includes('aa') ? (ids.includes('ext') ? 'AB' : 'Ab') : '') + (ids.includes('s2s') ? 'C' : '');

export function irisCfg() {
  const full = ev('ABC'), aaBase = ev('Ab'), aaExt = ev('AB'), tr = ev('C');
  const A = {
    aa: { id: 'aa', title: 'MD-aware allocation plans', sys: 'InventorySmart', val: aaBase.net,
      desc: `${aaBase.plans} plans re-sized for the markdown date, inside existing stores`,
      rows: [['Style-colors', String(aaBase.plans)], ['Units re-allocated', fmtN(aaBase.units)], ['How', 'Lower mins at low-ROS stores, prioritize high-ROS stores, hold DC stock']],
      exec: ['Creating MD-aware allocation plans', 'Updating store minimums and DC holds', 'Recomputing demand at the markdown date'] },
    ext: { id: 'ext', title: 'Store eligibility increase', sys: 'InventorySmart', val: aaExt.net - aaBase.net, requires: 'aa',
      desc: `${aaExt.stores} new stores made eligible for 5 style-colors`,
      rows: [['New stores', String(aaExt.stores)], ['Style-colors', '5'], ['Confidence', 'Medium · least sales history']],
      exec: [`Making ${aaExt.stores} stores eligible`, 'Sending first allocations to the new stores'] },
    s2s: { id: 's2s', title: 'Store-to-store transfers', sys: 'InventorySmart', val: tr.net,
      desc: `${tr.transfers} transfers move ${fmtN(tr.units)} units to stores that sell at full price`,
      rows: [['Transfers', String(tr.transfers)], ['Units moved', fmtN(tr.units)], ['Gate', 'Net margin after transfer cost beats the source markdown margin']],
      exec: [`Creating ${tr.transfers} transfer orders`, 'Updating store stock positions'] },
  };
  const defs = [
    { id: 1, name: 'Complete Action Plan', tag: 'All actions', tone: 'blu', desc: 'Execute all recommended actions.', acts: ['aa', 'ext', 's2s'], risk: ['Medium', 2], rec: true,
      best: 'you want the most full-price margin before the first markdown.' },
    { id: 2, name: 'Excluding Store Eligibility Increase', tag: 'Lower risk', tone: 'grn', desc: 'All actions except the store eligibility increase.', acts: ['aa', 's2s'], risk: ['Low', 1],
      best: 'you want most of the benefit with less forecast risk.' },
    { id: 3, name: 'MD-Aware Plan Only', tag: 'Focused', tone: 'pur', desc: 'Only the MD-aware allocation plan.', acts: ['aa'], risk: ['Low', 1],
      best: 'you want a single change in InventorySmart, with no transfers.' },
    { id: 4, name: 'S2S Transfer Only', tag: 'Quick win', tone: 'amb', desc: 'Only the store-to-store transfers.', acts: ['s2s'], risk: ['Minimal', 0],
      best: 'you want a small, fast move and no change to allocation plans.' },
  ];
  const scenarios = defs.map((d) => {
    const m = d.acts.length === 3 ? full : ev(irisCombo(d.acts));
    const lost = full.net - m.net;
    const pros = {
      1: [`Largest net benefit: ${SK(m.net)}`, `Sell-through reaches ${pct(m.st)} before the first markdown`, 'All three levers support each other'],
      2: [`Keeps ${pct((m.net / full.net) * 100)} of the full benefit`, 'Stock stays inside stores that already carry the style', 'Less exposure to the thinnest sales history'],
      3: ['One change, easy to review and reverse', 'No transfer cost or logistics', 'Runs entirely in InventorySmart'],
      4: ['Fastest to execute', 'Lowest risk: no plan changes', 'Each transfer passes the net margin test'],
    }[d.id];
    const cons = {
      1: ['Store extension has the least sales history (medium confidence)', '2 plans need capacity redirects'],
      2: [`Gives up ${SK(lost)} from new stores`, 'Transfers add some logistics work'],
      3: [`Leaves ${SK(lost)} on the table`, 'Transfer candidates stay at their source stores under markdown'],
      4: [`Only ${SK(m.net)} of ${SK(full.net)} captured`, '12 style-colors still head into markdown at 54%'],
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
    return { ...d, m, pros, cons, kpis };
  });
  const top = [...scenarios].sort((a, b) => b.m.net - a.m.net)[0];
  return {
    kind: 'iris', brand: 'Ask Iris', crumb: 'Protect Full-Price Selling', ctx: '12 style-colors · first markdown in 13 days',
    query: 'Show me what I can do to protect full-price selling before the markdowns land',
    phases: [
      { title: 'Assessing business risk', doing: 'Projecting 12 style-colors to their markdown dates', found: 'First markdown in 13 days · sell-through at 54%' },
      { title: 'Finding opportunities', doing: 'Testing full-price selling, margin and stock-position levers', found: `${SK(full.net)} net benefit available · +7 pts sell-through` },
      { title: 'Building recommended actions', doing: 'Checking capacity, profit gates and MarkSmart rules', found: '3 actions ready · 2 capacity warnings handled' },
      { title: 'Modelling scenarios', doing: 'Running 4 action combinations on the same stock', found: '4 scenarios compared on the same inventory' },
    ],
    lead: `<b>12 style-colors</b> go on markdown in 4–6 weeks, and sell-through is only <b>54%</b>. I found <b>${SK(full.net)}</b> of net benefit you can unlock before the first markdown, across <b>3 actions</b>. Below is what is at risk, what is available, and 4 ways to act. <b>Iris suggests Scenario 1.</b>`,
    cards: [
      { tone: 'red', title: 'Business risk', big: K1(full.net), bigLabel: 'net margin left on the table', bullets: [
        'First markdown lands in <b>13 days</b>, with 12 style-colors following over 4–6 weeks.',
        'At 54% sell-through, the remaining stock is sold at a discount instead of full price.',
        '<b>3 style-colors</b> have no stock to move. They stay on their current plan.'] },
      { tone: 'grn', title: 'Key opportunities', big: `54% → ${pct(full.st)}`, bigLabel: 'sell-through if all actions run', bullets: [
        '<b>Full-price selling:</b> re-sized plans send stock to the stores that sell it fastest.',
        `<b>Margin protection:</b> ${SK(full.net)} net, after transfer cost.`,
        `<b>Inventory positioning:</b> ${tr.transfers} transfers and ${aaExt.stores} new stores put ${fmtN(full.units)} units where demand is.`] },
      { tone: 'blu', title: 'Recommended actions', list: ['aa', 'ext', 's2s'].map((id) => ({ title: A[id].title, desc: A[id].desc, val: A[id].val })) },
    ],
    next: `I combined those actions into <b>4 scenarios</b>. Select one or more to compare, or pick one to proceed. Nothing runs until you confirm the actions.`,
    actions: A, combo: irisCombo, scenarios, top, primary: 'net',
    diffs: (list) => {
      const s = [...list].sort((a, b) => b.m.net - a.m.net), a = s[0], out = [];
      s.slice(1).forEach((b) => out.push(`<b>Scenario ${a.id}</b> delivers <b>${SK(a.m.net - b.m.net)}</b> more than <b>Scenario ${b.id}</b> and lifts sell-through <b>${(a.m.st - b.m.st).toFixed(1)} pts</b> higher.`));
      const safe = [...list].sort((x, y) => x.risk[1] - y.risk[1])[0];
      if (safe.id !== a.id) out.push(`<b>Scenario ${safe.id}</b> carries the lowest forecast risk (${safe.risk[0].toLowerCase()}).`);
      return out;
    },
    watch: (ids) => (ids.includes('aa') ? ['Alpine Fleece Vest is 12 units over capacity at Store 0213. I redirect the overflow to Store 0098.', 'Atlas Quilted Jacket is 18 units over capacity at Store 0087. I redirect the overflow to Store 0114.'] : []),
    metricsFor: (ids) => ev(irisCombo(ids)),
    summary: (ids) => {
      const m = ev(irisCombo(ids));
      return { tiles: [['Net benefit', SK(m.net), 'good'], ['Sell-through', `54% → ${pct(m.st)}`], ['Style-colors', String(m.unique)], ['Units moved', fmtN(m.units)]],
        out: ids.map((id) => ({ title: A[id].title, text: A[id].desc, val: A[id].val })),
        next: ['InventorySmart recomputes sell-through on the final stock positions.', 'MarkSmart gets an alert for each style-color, with its recommendation.', 'Anything MarkSmart changes comes back as a revised strategy version.'] };
    },
    chips: ['Why do you suggest Scenario 1?', 'What is the risk of the store eligibility increase?', 'Why are Alpine and Atlas flagged?'],
    answer: (q) => {
      const t = q.toLowerCase();
      if (/why.*(suggest|recommend|scenario 1)|recommend/.test(t)) return `Scenario 1 gives the highest net benefit (<b>${SK(full.net)}</b>) and the highest sell-through (<b>${pct(full.st)}</b>). Scenario 2 keeps <b>${pct((scenarios[1].m.net / full.net) * 100)}</b> of that with less forecast risk, so it is the safer pick if you are cautious about new stores.`;
      if (/exten|eligib|new store/.test(t)) return `The store eligibility increase adds <b>${SK(A.ext.val)}</b> across ${aaExt.stores} new stores. It carries the least sales history, so confidence is <b>medium</b>. Skip it if you want to stay inside stores that already sell the style.`;
      if (/alpine|atlas|capacity|flag/.test(t)) return 'Alpine puts 12 units more than Store 0213 can hold, and Atlas puts 18 more than Store 0087 can hold. I redirect the overflow to Store 0098 and Store 0114 and re-check the profit gate. Both still pass.';
      if (/transfer|s2s/.test(t)) return `Each transfer runs only if its net margin after transfer cost beats the source store's markdown margin. ${tr.transfers} pass, worth <b>${SK(tr.net)}</b>.`;
      if (/markdown|marksmart/.test(t)) return 'Once stock positions change, I recompute sell-through and alert MarkSmart for each style-color. MarkSmart applies its own rules and the pricing owner makes the final call.';
      return 'I can walk through any scenario, action or risk. Try one of the suggested questions, or choose a scenario above.';
    },
    start: (ids, A2) => A2.agentCommit(irisCombo(ids)),
    finish: () => {},
    doneButtons: [['primary', 'Send the alert to MarkSmart', 'toMS'], ['secondary', 'Back to Iris home', 'back']],
    doneNote: 'Stock is committed in InventorySmart.',
  };
}

/* ------------------------------------------------------------------ MarkSmart: strategy review */
export function msCfg(D) {
  const ap = D.approvedPlans();
  const base = 54;
  const chg = ap.filter((p) => p.dec !== 'keep');
  const nm = (p) => `${p.n1} · ${p.n2}`;
  const by = (f) => ap.filter(f);
  const grp = { delay: by((p) => p.dec === 'delay'), depth: by((p) => p.dec === 'depth'), cancel: by((p) => p.dec === 'cancel') };
  const net = (l) => l.reduce((a, p) => a + p.net, 0);
  const gain = (l) => l.reduce((a, p) => a + (p.to - p.from), 0) / ap.length;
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
    { id: 1, name: 'Apply All Recommendations', tag: 'All actions', tone: 'blu', desc: 'Delay, reduce depth and cancel, exactly as proposed.', rec: true, best: 'you want every style-color to follow its recommendation.' },
    { id: 2, name: 'Delay Markdowns Only', tag: 'Margin first', tone: 'grn', desc: 'Only move markdown dates later. Discounts stay as planned.', best: 'you want more full-price weeks without touching discount depth.' },
    { id: 3, name: 'Reduce Depth Only', tag: 'Focused', tone: 'pur', desc: 'Only cut discount depth. Dates stay as planned.', best: 'you need to keep the markdown dates on the calendar.' },
    { id: 4, name: 'Delay and Cancel, No Depth Cuts', tag: 'Lower excess risk', tone: 'amb', desc: 'Delay and cancel markdowns. No depth cuts, so no leftover excess to re-check.', best: 'you want to avoid leftover excess from shallower discounts.' },
  ].map((d) => ({ ...d, acts: sets[d.id].filter((x) => A[x]) }));
  const scenarios = defs.map((d) => {
    const ps = d.acts.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id));
    const g = ap.length ? ps.reduce((a, p) => a + (p.to - p.from), 0) / ap.length : 0;
    const dcount = ps.filter((p) => p.dec === 'depth' || p.dec === 'cancel').length;
    const m = { net: net(ps), st: base + g, n: ps.length, excess: dcount };
    const kpis = [
      { k: 'st', label: 'Avg sell-through', text: `${pct(base)} → ${pct(m.st)}`, v: m.st, best: 'max' },
      { k: 'net', label: 'Margin protected', text: SK(m.net), v: m.net, best: 'max' },
      { k: 'n', label: 'Style-colors changed', text: String(m.n), v: m.n },
      { k: 'ex', label: 'Excess to re-check', text: String(m.excess), v: m.excess, best: 'min' },
      { k: 'ow', label: 'Owner approvals', text: String(m.n), v: m.n, more: true },
      { k: 'ver', label: 'Strategy version', text: 'v3 → v4', v: 0, more: true },
    ];
    const pros = {
      1: [`Most margin protected: ${SK(m.net)}`, `Average sell-through reaches ${pct(m.st)}`, 'Follows the recommendation for every style-color'],
      2: ['More weeks at full price', 'No discount depth is changed', `${m.n} style-colors to approve`],
      3: ['Markdown dates stay on the calendar', 'Smaller discount protects margin per unit', `${m.n} style-colors to approve`],
      4: ['No depth cuts, so no leftover excess from shallower discounts', 'Delays keep the full discount available later', `${SK(m.net)} protected`],
    }[d.id];
    const cons = {
      1: [`${m.excess} style-colors need an excess check after depth cuts`, 'Largest number of owner approvals'],
      2: [`Leaves ${SK(net(chg) - m.net)} of margin on the table`, 'Style-colors with a depth recommendation stay as they are'],
      3: ['Smaller lift than delaying', 'Depth cuts can leave excess that Iris must re-check'],
      4: ['Style-colors that need a depth cut stay on the old depth'],
    }[d.id];
    return { ...d, m, pros, cons, kpis, risk: ['', m.excess] };
  });
  return {
    kind: 'ms', brand: 'MarkSmart', crumb: 'Strategy review', ctx: `${ap.length} style-colors · from InventorySmart`,
    query: 'Review the updated sell-through from InventorySmart and tell me what to do with each markdown strategy',
    phases: [
      { title: 'Reading the alert', doing: 'Reading the finalized style-colors from InventorySmart', found: `${ap.length} style-colors · avg sell-through ${pct(base)} → ${pct(base + gain(chg))}` },
      { title: 'Checking risk against your rules', doing: 'Checking price floors and the minimum full-price window', found: 'Every recommendation passes the strategy rules' },
      { title: 'Finding the best options', doing: 'Comparing delay, depth and cancel for each style-color', found: `${Object.keys(A).length} actions ready` },
      { title: 'Modelling scenarios', doing: 'Running 4 combinations on the strategy calendar', found: '4 scenarios compared' },
    ],
    lead: `InventorySmart finalized <b>${ap.length} style-colors</b> and raised average sell-through from <b>${pct(base)}</b> to <b>${pct(base + gain(chg))}</b>. I checked each one against your strategy rules. Below is the exposure, the options, and 4 ways to act. <b>MarkSmart suggests Scenario 1.</b>`,
    cards: [
      { tone: 'red', title: 'Markdown exposure', big: String(ap.length), bigLabel: 'style-colors on the markdown calendar', bullets: [
        'First markdown lands on <b>14 Dec</b>. Strategies stay on <b>v3</b> until the owner approves.',
        `<b>${grp.depth.length + grp.cancel.length}</b> of the proposals shrink the discount, which can leave excess stock to re-check.`,
        'Nothing is published until the markdown owner approves.'] },
      { tone: 'grn', title: 'Key opportunities', big: SK(net(chg)), bigLabel: 'margin protected if all are applied', bullets: [
        ...(A.delay ? [`<b>Delay ${grp.delay.length} markdowns:</b> about +${gain(grp.delay).toFixed(1)} pts average sell-through at full price.`] : []),
        ...(A.depth ? [`<b>Reduce depth on ${grp.depth.length}:</b> a smaller discount on stock that still sells.`] : []),
        ...(A.cancel ? [`<b>Cancel ${grp.cancel.length === 1 ? grp.cancel[0].n1 : grp.cancel.length + ' markdowns'}:</b> restores the standard plan.`] : [])] },
      { tone: 'blu', title: 'Recommended actions', list: Object.values(A).map((a) => ({ title: a.title, desc: a.desc, val: a.val })) },
    ],
    next: 'I combined the actions into <b>4 scenarios</b>. Select one or more to compare, or pick one to proceed. Nothing is sent to the owner until you confirm.',
    actions: A, combo: (ids) => ids.join('+'), scenarios, top: scenarios[0], primary: 'net',
    diffs: (list) => {
      const s = [...list].sort((a, b) => b.m.net - a.m.net), a = s[0], out = [];
      s.slice(1).forEach((b) => out.push(`<b>Scenario ${a.id}</b> protects <b>${SK(a.m.net - b.m.net)}</b> more margin than <b>Scenario ${b.id}</b>.`));
      const safe = [...list].sort((x, y) => x.m.excess - y.m.excess)[0];
      out.push(`<b>Scenario ${safe.id}</b> leaves the least excess to re-check (${safe.m.excess}).`);
      return out;
    },
    watch: (ids) => (ids.includes('depth') || ids.includes('cancel') ? ['Depth cuts and cancellations shrink the lift. Iris re-checks leftover excess in the next Auto Allocation run.'] : []),
    metricsFor: (ids) => { const ps = ids.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id)); return { net: net(ps), st: base + ps.reduce((a, p) => a + (p.to - p.from), 0) / ap.length, n: ps.length, plans: ps }; },
    summary: (ids) => {
      const ps = ids.flatMap((x) => A[x].plans).map((id) => ap.find((p) => p.id === id)), st = base + ps.reduce((a, p) => a + (p.to - p.from), 0) / ap.length;
      return { tiles: [['Strategies published', String(ps.length), 'good'], ['Avg sell-through', `${pct(base)} → ${pct(st)}`], ['Margin protected', SK(net(ps))], ['Strategy version', 'v3 → v4']],
        out: ids.map((id) => ({ title: A[id].title, text: A[id].desc, val: A[id].val })),
        next: ['Old strategies are retired and the new ones are active.', 'Iris reads the new versions in the next Auto Allocation run.', 'Iris re-checks leftover excess where discounts got shallower.'] };
    },
    chips: ['Why do you suggest Scenario 1?', 'What does MarkSmart check first?', 'Why not reduce depth on everything?'],
    answer: (q) => {
      const t = q.toLowerCase();
      if (/why.*(suggest|recommend|scenario 1)|recommend/.test(t)) return `Scenario 1 protects the most margin (<b>${SK(scenarios[0].m.net)}</b>) and follows each style-color's own recommendation. Scenario 4 is the pick if you want to avoid leftover excess from shallower discounts.`;
      if (/check|rule/.test(t)) return 'Price floors, the minimum full-price window and the depth floor. Anything that passes goes to the markdown owner, and the result comes back as a revised strategy version.';
      if (/depth|everything/.test(t)) return 'Depth cuts give a smaller lift than delays, and they can leave excess stock once the discount is shallower. I only recommend a depth cut where the style-color still sells well at the lower discount.';
      return 'I can walk through any scenario or action. Try one of the suggested questions, or choose a scenario above.';
    },
    start: (ids, A2) => A2.agentMsRun([...new Set(ids.flatMap((x) => A[x].plans))]),
    finish: (A2) => A2.msPublish({ quiet: true }),
    doneButtons: [['primary', 'Return to Iris', 'toIris'], ['secondary', 'Back to MarkSmart', 'back']],
    doneNote: 'Strategy v4 is published.',
  };
}
void PLANS;
