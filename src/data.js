import { ANSWERS, ALIAS_Q } from './report.js';
/* Static data + pure helpers for the Iris markdown loop. All values are illustrative. */

export const PLANS = [
  { id: 'atlas', n1: 'Atlas Quilted Jacket', n2: 'Black', md: '14 Dec', units: 0, net: 5.5, warn: 'Store 0087 is over capacity by 18 units. Next best: Store 0114.', alt: 'Redirect 18 units to Store 0114', from: 52, to: 59.2, conf: 'High', rec: 'Delay markdown', dec: 'delay', orig: '14 Dec · 40%', rev: '28 Dec · 40%', own: true, next: 'Replenish at full price', nx: 'good',
    gains: [['0142', '2.4', '+120'], ['0087', '2.1', '+95'], ['0211', '1.8', '+80']], cuts: [['0305', '0.4', 'min 4 → 0'], ['0118', '0.6', 'min 3 → 1']] },
  { id: 'harbor', n1: 'Harbor Wool Coat', n2: 'Camel', md: '14 Dec', units: 0, net: 4.4, warn: null, from: 55, to: 61.2, conf: 'High', rec: 'Delay markdown', dec: 'delay', orig: '14 Dec · 30%', rev: '21 Dec · 30%', own: true, next: 'Replenish at full price', nx: 'good',
    gains: [['0098', '2.6', '+110'], ['0176', '2.0', '+90'], ['0044', '1.7', '+70']], cuts: [['0261', '0.5', 'min 4 → 1'], ['0132', '0.7', 'min 3 → 1']] },
  { id: 'meridian', n1: 'Meridian Puffer', n2: 'Navy', md: '21 Dec', units: 0, net: 2.8, warn: null, from: 53.5, to: 59.3, conf: 'Medium', rec: 'Reduce depth', dec: 'depth', orig: '21 Dec · 40%', rev: '21 Dec · 30%', own: true, next: 'Re-plan, check excess', nx: 'warn',
    gains: [['0142', '2.2', '+70'], ['0310', '1.9', '+60']], cuts: [['0305', '0.3', '−80'], ['0221', '0.5', '−50']] },
  { id: 'alpine', n1: 'Alpine Fleece Vest', n2: 'Slate', md: '21 Dec', units: 0, net: 2.7, warn: 'Store 0213 is over capacity by 12 units. Next best: Store 0098.', alt: 'Redirect 12 units to Store 0098', from: 54.5, to: 60.3, conf: 'Medium', rec: 'Reduce depth', dec: 'depth', orig: '21 Dec · 35%', rev: '21 Dec · 25%', own: true, next: 'Re-plan, check excess', nx: 'warn',
    gains: [['0213', '2.0', '+80'], ['0098', '1.8', '+60'], ['0176', '1.6', '+50']], cuts: [['0118', '0.5', 'min 3 → 0'], ['0407', '0.6', 'min 3 → 1']] },
  { id: 'coastal', n1: 'Coastal Rain Parka', n2: 'Olive', md: '28 Dec', units: 0, net: 4.0, warn: null, from: 56, to: 61.2, conf: 'High', rec: 'Delay markdown', dec: 'keep', orig: '28 Dec · 30%', rev: '28 Dec · 30%', own: true, next: 'No change', nx: 'none',
    gains: [['0054', '2.3', '+100'], ['0187', '1.9', '+85']], cuts: [['0392', '0.4', 'min 4 → 0'], ['0075', '0.6', 'min 3 → 1']] },
  { id: 'trail', n1: 'Trail Knit Cardigan', n2: 'Oat', md: '28 Dec', units: 0, net: 1.7, warn: null, from: 53, to: 58.8, conf: 'Medium', rec: 'Reduce depth', dec: 'depth', orig: '28 Dec · 30%', rev: '28 Dec · 25%', own: true, next: 'Re-plan, check excess', nx: 'warn',
    gains: [['0054', '2.0', '+50'], ['0187', '1.7', '+40']], cuts: [['0392', '0.4', '−45'], ['0075', '0.5', '−35']] },
  { id: 'ridge', n1: 'Ridge Down Vest', n2: 'Charcoal', md: '14 Dec', units: 0, net: 6.0, warn: null, from: 54, to: 60.6, conf: 'High', rec: 'Delay markdown', dec: 'delay', orig: '14 Dec · 40%', rev: '28 Dec · 40%', own: false, next: 'Hold until approved', nx: 'none',
    gains: [['0142', '2.5', '+180'], ['0211', '2.0', '+150'], ['0087', '1.8', '+120']], cuts: [['0305', '0.5', 'min 5 → 1'], ['0118', '0.6', 'min 4 → 1']] },
  { id: 'birch', n1: 'Birch Shawl Cardigan', n2: 'Ivory', md: '21 Dec', units: 0, net: 4.6, warn: null, from: 53, to: 59.0, conf: 'Medium', rec: 'Reduce depth', dec: 'depth', orig: '21 Dec · 35%', rev: '21 Dec · 25%', own: true, next: 'Re-plan, check excess', nx: 'warn',
    gains: [['0098', '2.1', '+140'], ['0176', '1.9', '+110']], cuts: [['0261', '0.4', 'min 4 → 0'], ['0132', '0.6', 'min 3 → 1']] },
  { id: 'summit', n1: 'Summit Anorak', n2: 'Rust', md: '28 Dec', units: 0, net: 4.3, warn: null, from: 53, to: 59.0, conf: 'Medium', rec: 'Reduce depth', dec: 'cancel', orig: '28 Dec · 30%', rev: 'Cancelled', own: true, next: 'Restore standard plan', nx: 'info',
    gains: [['0211', '2.2', '+130'], ['0054', '1.8', '+100']], cuts: [['0392', '0.3', 'min 4 → 0'], ['0407', '0.5', 'min 3 → 1']] },
  { id: 'cedar', n1: 'Cedar Corduroy Overshirt', n2: 'Brown', md: '21 Dec', units: 0, net: 1.5, warn: null, s2sOnly: true, from: 50, to: 57.5, conf: 'Medium', rec: 'Reduce depth', dec: 'depth', orig: '21 Dec · 40%', rev: '21 Dec · 30%', own: true, next: 'Re-plan, check excess', nx: 'warn',
    gains: [['0054', '2.0', '+50'], ['0187', '1.8', '+70']], cuts: [['0392', '0.4', '−50'], ['0075', '0.5', '−40']] },
  { id: 'dune', n1: 'Dune Sherpa Jacket', n2: 'Sand', md: '28 Dec', units: 0, net: 0.9, warn: null, s2sOnly: true, from: 49, to: 56.0, conf: 'Medium', rec: 'Reduce depth', dec: 'depth', orig: '28 Dec · 30%', rev: '28 Dec · 25%', own: true, next: 'Re-plan, check excess', nx: 'warn',
    gains: [['0310', '1.9', '+60'], ['0142', '2.1', '+30']], cuts: [['0221', '0.5', '−40'], ['0305', '0.3', '−50']] },
];

export const DEC = { delay: ['Delay', 'p-blu'], depth: ['Reduce depth', 'p-pur'], keep: ['Keep as is', 'p-gry'], cancel: ['Cancel', 'p-tea'] };
export const NX = { good: 'var(--grn)', warn: '#D97706', none: 'var(--gry)', info: 'var(--primary)' };
export const DEFAULT_SEL = { atlas: 1, harbor: 1, meridian: 1, alpine: 0, coastal: 1, trail: 0, ridge: 1, birch: 1, summit: 1 };
export const STEPS = ['Home', 'Markdown alert', 'Review plans', 'Release', 'Sent to MarkSmart', 'MarkSmart review', 'Owner approval', 'Iris reads v4'];

export const J = {
  harbor: { s1: 760, dc: 60, s2: [], t: [['0261', '0098', 40], ['0132', '0176', 30]] },
  coastal: { s1: 640, dc: 90, s2: [], t: [] },
  trail: { s1: 330, dc: 0, s2: [], t: [] },
  alpine: { s1: 460, dc: 30, s2: [], t: [] },
  atlas: { s1: 400, dc: 70, s2: [['0412', '1.9', '+50'], ['0419', '1.7', '+30']], t: [] },
  ridge: { s1: 520, dc: 60, s2: [['0450', '1.8', '+90']], t: [['0305', '0142', 50], ['0118', '0211', 30]] },
  birch: { s1: 430, dc: 20, s2: [['0455', '1.8', '+80']], t: [] },
  summit: { s1: 380, dc: 0, s2: [['0470', '1.5', '+70']], t: [] },
  meridian: { s1: 210, dc: 0, s2: [['0431', '1.6', '+50']], t: [] },
  cedar: { s1: 0, dc: 0, s2: [], t: [['0392', '0054', 50], ['0075', '0187', 40], ['0392', '0187', 30]] },
  dune: { s1: 0, dc: 0, s2: [], t: [['0221', '0310', 40], ['0305', '0142', 30], ['0187', '0310', 20]] },
};
export const ECON = { meridian: [14.8, 9.1, 3, 1.4], trail: [11.6, 7.4, 3, 1.2] };
export const ECON_DEFAULT = [14.2, 8.6, 3, 1.3];
export const SIMN = { atlas: 'Atlas Quilted Jacket · Charcoal', alpine: 'Alpine Fleece Vest · Moss', ridge: 'Ridge Down Vest · Navy', birch: 'Birch Shawl Cardigan · Sage', summit: 'Summit Anorak · Slate' };
export const AAS = [['Auto Allocation 0412', ['atlas', 'harbor', 'alpine']], ['Auto Allocation 0413', ['coastal', 'ridge', 'birch']], ['Auto Allocation 0414', ['trail', 'summit', 'meridian']]];
export const STDM = [[270, 30, 258, 22, 40, 41]];
export const STDR = [
  ['Slate Merino Polo · Heather', 'Low margin gain', 'Net margin gain after cost was below the client minimum, so standard allocation stays.', 'p-amb'],
];
export const RSN = {
  atlas: ['Minimum full-price window', 'Needs 6 weeks. The Iris move gives 6 if the markdown starts 28 Dec.'],
  harbor: ['Minimum full-price window', 'Needs 5 weeks. 21 Dec gives 5.'],
  meridian: ['Depth floor and vendor margin', 'The updated sell-through supports 30% instead of 40% and keeps margin above the floor.'],
  alpine: ['Depth floor and vendor margin', 'The updated sell-through supports 25%.'],
  coastal: ['Season-end commitment', 'Strategy is tied to the 28 Dec season-end commitment, so no change.'],
  trail: ['Depth floor and vendor margin', 'The updated sell-through supports 25%.'],
  ridge: ['Minimum full-price window', 'A delay of 14 days passes the rule, but it crosses a promo event, so it goes to the owner.'],
  birch: ['Depth floor and vendor margin', 'The updated sell-through supports 25%.'],
  summit: ['Clearance threshold', 'The updated sell-through clears the threshold, so the markdown is no longer needed.'],
  cedar: ['Depth floor and vendor margin', 'Transfers lift sell-through enough to support 30% instead of 40%.'],
  dune: ['Depth floor and vendor margin', 'Transfers lift sell-through enough to support 25%.'],
};
export const COL1 = 'var(--primary)', COL2 = 'var(--pur-solid)', COL3 = '#0D9488';

/* ---------- tiny helpers ---------- */
export const sum = (a, f) => a.reduce((x, p) => x + f(p), 0);
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
export const k = (n) => '+$' + n.toFixed(1) + 'K';
export const pc = (a, b) => ((a / b) * 100).toFixed(1) + '%';
export const byId = (id) => PLANS.find((p) => p.id === id);
export const nameOf = (id) => (byId(id) || {}).n1 || '';
export const est2 = (p) => { const m = p.est.match(/(\d+)%\D+(\d+)%/); return m ? [+m[1], +m[2]] : [p.from, p.to]; };
export const sg = (x) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(1);
export const jt = (x) => '+' + (x % 1 ? x.toFixed(1) : x) + ' pts';
export const u2 = (p) => J[p.id].s2.reduce((a, x) => a + parseInt(x[2], 10), 0);
export const u3 = (p) => J[p.id].t.reduce((a, x) => a + x[2], 0);
PLANS.forEach((p) => { p.units = J[p.id].s1 + J[p.id].s2.reduce((a, x) => a + parseInt(x[2], 10), 0) + J[p.id].t.reduce((a, x) => a + x[2], 0); p.est = `${Math.round(p.from)}% → ${Math.round(p.to - 0.7)}%`; });
export const sBase = (p) => 30 + (p.units % 11);
export const s2sRows = () => PLANS.filter((p) => J[p.id].t.length);
export const s2sCount = () => sum(PLANS, (p) => J[p.id].t.length);
export const s2sNet = () => sum(S2SIDS, (id) => SPEC_S2S[id]);
export const s2sCost = () => sum(s2sRows(), (p) => (u3(p) * (ECON[p.id] || ECON_DEFAULT)[3]) / 1000);
export const eco = (p) => ECON[p.id] || ECON_DEFAULT;

export function fresh() {
  return {
    step: 1, sel: { ...DEFAULT_SEL }, open: 'atlas', warn: { atlas: null, alpine: null }, approved: false, ids: [], t: 0,
    extra: {}, oa: null, hi: 1, aaOpen: {}, vis: {}, bk: 'aa', bkSeen: {}, inc: {}, delay: {}, focus: null,
    cart: { noExt: {}, withExt: {}, s2s: {}, skip: {}, extMode: { harbor: 'without', coastal: 'without', alpine: 'without', trail: 'without', atlas: 'with', ridge: 'with', birch: 'with', summit: 'with', meridian: 'with' } },
    released: { noExt: {}, withExt: {}, s2s: {} }, eff: {}, batch: null, manifest: false, pass: 1,
    rep: 'idle', msView: 'home', msLoaded: false, msNonce: 0, msCanvas: false, msSel: null, sent: null, affOpen: false, strat: {}, pub: null, msx: [],
    entry: 'all', entryLoaded: false, entryInit: false, entryNonce: 0, wsOpen: false,
    snz: false, dis: null, disOpen: false, s2sOk: undefined, stdOk: false, snd: undefined, approveAll: false,
  };
}

/* ---------- derivations from state ---------- */
export function derive(S) {
  const inc = (p, b) => (b === 'ext' ? S.cart.extMode[p.id] !== 'without' : b === 's2s' ? !!S.cart.s2s[p.id] : true);
  const pu = (p) => J[p.id].s1 + (inc(p, 'ext') ? u2(p) : 0);
  const pnet = (p) => (NOEXT.includes(p.id) ? SPEC_NO[p.id] : WITHEXT.includes(p.id) ? SPEC_EXT[p.id][inc(p, 'ext') ? 0 : 1] : 0);
  const inCart = (p) => !!(S.cart.noExt[p.id] || S.cart.withExt[p.id]);
  const selected = () => PLANS.filter(inCart);
  /* date extension requests sent on their own: the style-colors carry only the lift and value of the extension itself */
  const approvedPlans = () => {
    if (!S.ids.length && S.mdReq) return S.mdReq.ids.map((id) => { const p = PLANS.find((x) => x.id === id), r = S.mdReq.per[id]; return { ...p, dec: 'delay', to: p.from + r.lift, net: r.val }; });
    return PLANS.filter((p) => S.ids.includes(p.id)).map((p) => (S.eff && S.eff[p.id] ? { ...p, ...S.eff[p.id] } : p));
  };
  const ownerOK = (p) => (S.oa ? !!S.oa[p.id] : p.own);
  const warnState = (p) => S.warn[p.id];
  const mx = (p) => {
    const j = J[p.id], a = inc(p, 'ext') ? j.s2.length : 0, uMD = pu(p), dem = Math.round(uMD * 0.96), w = warnState(p);
    const dcB = 60 + (p.units % 5) * 10;
    return { uMD, uB: uMD + j.dc, stB: sBase(p), stM: sBase(p) + a, added: a, dem,
      unfB: Math.round(dem * (0.1 + (p.units % 7) / 100)), unfM: Math.round(dem * (0.03 + (p.units % 4) / 100)),
      dcB, dcM: dcB + j.dc, held: j.dc, capB: p.warn ? 2 + (p.units % 3) : 1 + (p.units % 2), capM: p.warn ? (w === 'fix' ? 0 : 1) : 0, net: pnet(p), est: est2(p) };
  };
  const pf = () => {
    const ms = PLANS.map(mx); const t = (f) => sum(ms, (m) => m[f]);
    return { uB: t('uB'), uMD: t('uMD'), stB: t('stB'), stM: t('stM'), added: t('added'), dem: t('dem'), unfB: t('unfB'), unfM: t('unfM'), dcB: t('dcB'), dcM: t('dcM'), held: t('held'), capB: t('capB'), capM: t('capM') };
  };
  const stage = () => (!S.approved ? 'plans' : S.s2sOk === undefined ? 's2s' : !S.stdOk ? 'std' : 'final');
  const finalNums = () => {
    const sel = S.approved ? approvedPlans() : PLANS.filter((p) => !p.warn);
    const held = PLANS.length - sel.length, pnAll = sum(PLANS, pnet), pnSel = sum(sel, pnet);
    const jump = Math.round(((6 * pnSel) / pnAll) * 10) / 10, s2 = S.s2sOk !== false, sj = s2 ? 1 : 0, ms = sel.map(mx);
    const units = sum(sel, pu), stores = sum(ms, (m) => m.stM), dc = sum(ms, (m) => m.dcM);
    const stdU = STDM.reduce((a, r) => a + r[0], 0), stdS = STDM.reduce((a, r) => a + r[1], 0), stdD = STDM.reduce((a, r) => a + r[4], 0);
    return { sel, held, jump, sj, units, stores, dc, stdU, stdS, stdD, net: pnSel + (s2 ? s2sNet() : 0), s2, end: Math.round(54 + jump + sj), ready: !!S.approved && S.s2sOk !== undefined && !!S.stdOk };
  };
  const relState = () => {
    const n = S.ids.length, t = S.t, tC = Math.ceil(1 + (n - 1) * 0.6) + 1, pr = Math.max(0, Math.min(1, (t - tC) / 12));
    return { n, tC, pr, allC: t >= tC, done: pr >= 1, ph: t < tC ? 0 : pr < 1 ? 1 : 2, com: (i) => t >= 1 + i * 0.6 };
  };
  const stAgg = () => {
    const ap = approvedPlans(), u = sum(ap, (p) => p.units) || 1;
    return { ap, lift: S.final ? S.final.st - 54 : sum(ap, (p) => (p.to - p.from) * p.units) / u, vs: sum(ap, (p) => (p.to - est2(p)[1]) * p.units) / u, hi: ap.filter((p) => p.conf === 'High').length, units: S.batch ? S.batch.aa.units + S.batch.s2s.units : sum(ap, pu) };
  };
  const topShare = () => { const a = PLANS.slice().sort((x, y) => pnet(y) - pnet(x)).slice(0, 3), t = sum(PLANS, pnet); return { n: a.map((p) => p.n1), pct: Math.round(sum(a, pnet) / t * 100) }; };
  return { inCart, inc, pu, pnet, selected, approvedPlans, ownerOK, warnState, mx, pf, stage, finalNums, relState, stAgg, topShare, sndStage: () => (S.snd === undefined ? 3 : S.snd) };
}

export function pfRows(D) {
  const f = D.pf(), dn = (f.unfB / f.dem - f.unfM / f.dem) * 100, pn = sum(PLANS, D.pnet);
  return [
    ['Total units allocated', fmt(f.uB), fmt(f.uMD), '−' + fmt(f.uB - f.uMD) + ' held at DC by design'],
    ['Stores allocated', fmt(f.stB), fmt(f.stM), '+' + f.added + ' stores added'],
    ['Style-colors allocated', '12', '12', '9 MD-aware · 3 standard'],
    ['Demand requirement to markdown dates', fmt(f.dem) + ' units', fmt(f.dem) + ' units', 'Same demand'],
    ['Demand unfulfilled at stores', fmt(f.unfB) + ' units (' + pc(f.unfB, f.dem) + ')', fmt(f.unfM) + ' units (' + pc(f.unfM, f.dem) + ')', `<span class="net">−${dn.toFixed(1)} pts</span>`],
    ['DC remaining', fmt(f.dcB), fmt(f.dcM), '+' + fmt(f.dcM - f.dcB) + ' held for later release'],
    ['Net benefit (after lost sales)', 'Reference', `<span class="net">${k(pn)}</span>`, 'Excludes S2S'],
    ['ST% (estimate)', '54%', '60%', '<span class="net">+6 pts</span>'],
    ['Capacity check', f.capB + ' stores over capacity', f.capM + ' soft warnings', 'Planner can override'],
  ];
}

/* ---------- Q&A ---------- */
const BASE_ANSWERS = {
  'Why these 9?': 'Each plan passed the profit gate, has enough runway at the stores that gain stock, and stays within soft capacity limits. Where the move did not pay, the standard allocation is retained instead. 2 plans carry a capacity warning, so they are not in approve all passing plans.',
  'Why was Slate Merino Polo left alone?': '<b>Slate Merino Polo · Heather:</b> the net margin gain after cost was below your minimum, so its standard allocation stays. Every other style-color in the run has a plan or a transfer.',
  'Why S2S for Cedar Corduroy Overshirt?': 'Cedar has no distribution-center stock left, so trimming minimums or allocating more cannot help. A store-to-store transfer to higher-selling stores is the only way to move it before its markdown.',
  'What happens if I override?': 'The plan keeps the overflow at the store. I recheck the profit gate with the override and keep the warning on the plan record, so MarkSmart sees the real positions.',
  'Show lost sales at reduced stores': 'On Atlas, about 14 units of lost sales across the 2 reduced stores. They are already counted in the +$6.2K net benefit.',
  'When will MarkSmart be alerted?': 'Per style-color, as soon as its stock is committed and ST% is recomputed on those positions.',
  'How was updated ST% calculated?': 'On the committed positions, with the same forecast model MarkSmart uses, so both products show the same number.',
  'Why recommend a delay for Atlas?': 'Atlas gains 12 points of ST% with high confidence. A later date gives a longer full-price window. MarkSmart makes the final call.',
  'What changes in the next run?': 'I read strategy v4. Delayed styles get a longer full-price window and replenishment resumes within capacity. Depth cuts are checked for leftover excess. Cancelled markdowns go back to the standard allocation.',
  'Show original vs revised': "Atlas moves from 14 Dec to 28 Dec at 40% depth. Meridian keeps 21 Dec but goes from 40% to 30%. Summit's markdown is cancelled. The table shows every style-color.",
  'What if I wait a week?': 'The 14 Dec group loses the most. Stock released later has less time to land and sell before the markdown, so the benefit on Atlas, Harbor and Ridge shrinks first and the DC hold has less room to work. The 21 and 28 Dec plans can wait longer. If you need to wait, approve the 14 Dec group now and leave the rest.',
  'Why are Atlas and Alpine flagged?': 'Both put more stock into one store than it can hold. <b>Atlas:</b> Store 0087 is over by 18 units, and Store 0156 is the next best fit. <b>Alpine:</b> Store 0213 is over by 12, next best Store 0098. These are soft limits. My pick is the redirect in both cases, because the next-best store has similar ROS and the overflow is small.',
  'How safe are the stores added?': 'They are the least proven part of the plan. These stores were not eligible and are not under markdown, so there is less sell history. I only added them where the style-color has healthy ROS and the store has room, at the minimum viable quantity. Treat them as medium confidence, and untick any in the review.',
  'What happens when I finalize?': 'Stock for the approved plans is released and committed, transfer orders are created for approved transfers, and ST% is recomputed on the finalized positions only. Then MarkSmart is alerted with a recommendation for each plan. You follow all of it in the release tracker.',
  'Can I undo this?': 'Until you finalize, yes: every decision on this page can still change. After release, stock is committed. You could still pause a style-color in MarkSmart, but the allocation itself does not roll back.',
  'What if I include Atlas and Alpine?': 'Review them first, take my redirect for the capacity overflow, and approve them. They then join the other 7 and the held count drops to zero. Your ST% estimate returns to about 61%.',
  'What does the transfer cost cover?': "Freight and handling for each store-to-store move, plus the sales lost while stock is in transit. I count it before the margin test, so every transfer already clears the source store's markdown margin after paying it.",
  'What if I reject the transfers?': 'Nothing else changes. The stock stays in the discounted stores and sells down through the markdown. You give up the projected S2S benefit and the ST% point it adds, and the MD-aware plans are unaffected.',
  'What would it take to plan Slate Merino Polo?': 'Its margin gain needs to clear your minimum after cost. A larger demand forecast or a deeper planned markdown would do it, and the next daily run will re-check it automatically.',
  'Why does the recompute take time?': 'It is a full forecast re-run, not a lookup. I rebuild store-level demand on the committed quantities, re-run sell-through to each markdown date, and check confidence per style-color. Doing it on real positions is what keeps the number the same on both sides.',
  'What does MarkSmart receive?': 'One alert per style-color: strategy ID and version, baseline and recomputed ST%, units moved, confidence, and a recommendation to delay the markdown or reduce depth. It is advisory. MarkSmart applies its own rules.',
  'Why do some recommend reducing depth?': 'Where sell history is thinner (medium confidence), a delay is a bigger bet on the forecast. I recommend a lighter markdown depth there, and a delay where confidence is high and the extra full-price weeks are well supported.',
  'What does MarkSmart check first?': 'It checks each recommendation against its rules: the minimum full-price window, the depth floor and vendor margin, and any season-end commitment. Passing ones go to the markdown owner.',
};
export function answer(q, D) {
  q = ALIAS_Q[q] || q;
  if (q === 'Where does each plan stand?') return 'Every approved plan is committed or in transit. Open the release tracker for the live status.';
  if (q === 'How do the plans compare with the base plan?') { const f = D.pf(); return `Against the base plan, the MD-aware plans allocate ${fmt(f.uMD)} units instead of ${fmt(f.uB)} (the difference is held at the DC by design), reach ${f.added} more stores, and cut unfulfilled store demand from ${pc(f.unfB, f.dem)} to ${pc(f.unfM, f.dem)}. ST% moves from 54% to 61% as an estimate.`; }
  if (q === 'What drives the plan value?') { const t = D.topShare(); return `Three style-colors, <b>${t.n.join(', ')}</b>, carry about ${t.pct}% of the plan value. They are the high-volume, high-ROS styles, so even a small shift in where stock sits moves a lot of full-price sales. The rest is spread thinly, which is why I would not spend review time on the smaller plans first.`; }
  if (q === 'Which style-colors moved most vs the estimate?') { const d = D.stAgg().ap.map((p) => ({ n: p.n1, d: p.to - est2(p)[1] })).sort((a, b) => b.d - a.d); return `<b>${d[0].n}</b> moved most above its estimate (${d[0].d >= 0 ? '+' : '−'}${Math.abs(d[0].d)} pts) and <b>${d[d.length - 1].n}</b> moved least (${d[d.length - 1].d >= 0 ? '+' : '−'}${Math.abs(d[d.length - 1].d)} pts). Differences come from stock that reached stores in full versus what the plan assumed.`; }
  return BASE_ANSWERS[q] || ANSWERS[q] || 'In this prototype I answer the suggested questions. Pick one below.';
}

/* ---------- guided stage info (step 2 left rail) ---------- */
export function stageInfo(D) {
  const f = D.pf(), pn = sum(PLANS, D.pnet), sn = s2sNet(), ps = s2sRows(), npass = PLANS.filter((p) => !p.warn).length;
  const early = PLANS.filter((p) => p.md === '14 Dec'), eS = Math.round((sum(early, D.pnet) / pn) * 100);
  const top = ps.slice().sort((x, y) => (y.net * u3(y)) / y.units - (x.net * u3(x)) / x.units)[0];
  const F = D.finalNums();
  return {
    plans: { col: COL1, t: 'MD-aware plans', sub: '9 style-colors · ' + k(pn), sec: 0,
      on: 'Section 1 on the right: base plan vs MD-aware plan.',
      look: [`<b>Demand unfulfilled</b> drops from ${pc(f.unfB, f.dem)} to ${pc(f.unfM, f.dem)}. This is the real win. The ST% jump follows from it.`, `<b>DC remaining</b> rises by ${fmt(f.dcM - f.dcB)} units. That is the hold lever working, not leftover stock. It releases as stores reach target.`, `<b>The 14 Dec group</b> (Atlas, Harbor, Ridge) is about ${eS}% of the value and marks down first, so start there.`],
      watch: '<b>Capacity check:</b> Atlas and Alpine each overflow one store. It is a soft limit. I would redirect 18 and 12 units, and both stay out of Approve all passing.',
      dod: `Approve the ${npass} that pass, then decide Atlas and Alpine in the review.` },
    s2s: { col: COL3, t: 'S2S transfers', sub: ps.length + ' style-colors · ' + k(sn), sec: 1,
      on: 'Section 2 on the right: transfers by style-color.',
      look: [`<b>Transfer cost</b> is $${s2sCost().toFixed(1)}K against ${k(sn)} net, so margin is not the question here.`, '<b>Stock is already in stores</b>, so it lands faster than a new allocation.', `<b>Largest:</b> ${top.n1} at ${k((top.net * u3(top)) / top.units)}.`],
      watch: '<b>Separate approval:</b> this creates transfer orders, not an allocation. Rejecting it does not change the plans.',
      dod: 'Approve or reject. Open the review first if you want to untick a style-color.' },
    std: { col: 'var(--gry)', t: 'No-change plans', sub: '1 style-color · no move', sec: 2,
      on: 'Section 3 on the right: style-colors left on standard allocation.',
      look: [`<b>The numbers are unchanged:</b> ${fmt(STDM.reduce((a, r) => a + r[0], 0))} units across 113 stores, the same as standard allocation produces today.`, '<b>Faux Fur Wrap</b> has no DC stock left, so there is nothing to move. <b>Corduroy</b> fails the profit gate.', '<b>Quilted Vest</b> is outside Auto Allocation scope.'],
      watch: '<b>One real action:</b> Slate Merino Polo needs a larger margin gain to be planned in the next run.',
      dod: 'Confirm to close these out. Nothing is released.' },
    final: { col: COL2, t: 'Finalize & release', sub: 'Summary, then release', sec: 3,
      on: 'Section 4 on the right: the combined final position.',
      look: [`<b>Released:</b> ${F.sel.length} MD-aware plans, ${fmt(F.units)} units, with ${fmt(F.dc)} held at the DC.`, `<b>S2S:</b> ${F.s2 ? s2sCount() + ' transfers become transfer orders.' : 'rejected, so no transfers are created.'}`, '<b>After release,</b> ST% is recomputed on finalized positions and only then goes to MarkSmart.'],
      watch: F.held ? `<b>Not included:</b> ${F.held} flagged plans stay at standard allocation. Holding them lowers the ST% estimate from 61% to ${F.end}%.` : '<b>Nothing is held.</b> All 9 plans go out together.',
      dod: 'Finalize and release. I will take you to the release tracker.' },
  };
}

export const ORD = ['plans', 's2s', 'std', 'final'];
export const secDone = (S, id) => (id === 'plans' ? !!S.approved : id === 's2s' ? S.s2sOk !== undefined : id === 'std' ? !!S.stdOk : false);
export const secLab = (S, id) => (id === 's2s' && S.s2sOk === false ? 'Rejected' : id === 'std' ? 'Confirmed' : 'Approved');

/* ---------- partial-release cart ---------- */
export const NOEXT = ['harbor', 'coastal', 'alpine', 'trail'];
export const WITHEXT = ['atlas', 'ridge', 'birch', 'summit', 'meridian'];
export const S2SIDS = ['harbor', 'ridge', 'cedar', 'dune'];
export const hasExt = (p) => J[p.id].s2.length > 0;
export const planUnits = (p, mode) => J[p.id].s1 + (mode === 'with' ? u2(p) : 0);
export const planNet = (p, mode) => (NOEXT.includes(p.id) ? SPEC_NO[p.id] : WITHEXT.includes(p.id) ? SPEC_EXT[p.id][mode === 'with' ? 0 : 1] : 0);
export const s2sNetOf = (p) => SPEC_S2S[p.id] || 0;
export const extLift = (p) => (SPEC_EXT[p.id] ? SPEC_EXT[p.id][0] - SPEC_EXT[p.id][1] : 0);
export const extMode = (S, p) => (S.cart.extMode[p.id] === 'without' ? 'without' : 'with');

export const f1 = (x) => Math.round(x * 10) / 10;
export const TRACKS = { noExt: { ids: NOEXT, name: 'Existing-store plans', unit: 'styles' }, withExt: { ids: WITHEXT, name: 'Store-extension plans', unit: 'styles' }, s2s: { ids: S2SIDS, name: 'Store transfers', unit: 'transfers' } };
export const TR = { noExt: [NOEXT, 0], withExt: [WITHEXT, 1], s2s: [S2SIDS, 2] };
const modeOf = (S, p, t) => (t === 'withExt' ? extMode(S, p) : 'without');
export const SPEC_NO = { harbor: 3.0, coastal: 4.0, trail: 1.7, alpine: 2.7 };
export const SPEC_EXT = { atlas: [5.5, 4.2], ridge: [4.8, 3.9], birch: [4.6, 4.0], summit: [4.3, 3.9], meridian: [2.8, 2.4] };
export const SPEC_S2S = { harbor: 1.4, ridge: 1.2, cedar: 1.5, dune: 0.9 };
export const SPEC_MAX = 38.4;
export const itemVal = (S, t, id) => (t === 'noExt' ? SPEC_NO[id] : t === 'withExt' ? SPEC_EXT[id][S && S.cart.extMode[id] === 'without' ? 1 : 0] : SPEC_S2S[id]);
export const trackMax = (t) => sum(TRACKS[t].ids, (id) => itemVal(null, t, id));

/* coupled ST%: overlap styles (AA + S2S) behave differently from either track alone */
export function effST(S, p) {
  const c = S.cart, inAA = !!(c.noExt[p.id] || c.withExt[p.id]), s2s = !!c.s2s[p.id], overlap = J[p.id].t.length > 0;
  const mode = c.withExt[p.id] ? extMode(S, p) : 'without', b = p.from, gain = p.to - b, trimmed = mode === 'without' && hasExt(p);
  if (p.s2sOnly) { const to0 = f1(s2s ? p.to : b); return { to: to0, dec: s2s ? p.dec : 'keep', rev: s2s ? p.rev : p.orig, rec: s2s ? p.rec : 'Keep strategy v3', gain: f1(to0 - b), inAA: false, s2s, mode: 'without' }; }
  let to;
  if (!overlap) to = inAA ? (trimmed ? b + gain * 0.9 : p.to) : b;
  else if (inAA && s2s) to = trimmed ? b + gain * 0.83 : p.to;
  else if (inAA) to = b + gain * 0.68;
  else to = b + gain * 0.3;
  to = f1(to);
  let dec = p.dec;
  if (overlap) { if (!inAA) dec = 'keep'; else if (!s2s && p.dec === 'delay') dec = 'depth'; }
  const m = p.orig.match(/^(.*) · (\d+)%$/);
  const rev = dec === p.dec ? p.rev : dec === 'keep' ? p.orig : m ? `${m[1]} · ${+m[2] - 10}%` : p.rev;
  const rec = dec === 'delay' ? 'Delay markdown' : dec === 'keep' ? 'Keep strategy v3' : 'Reduce depth';
  return { to, dec, rev, rec, gain: f1(to - b), inAA, s2s, mode };
}

export function cartSummary(S) {
  const c = S.cart, rel = S.released;
  const un = (t, id) => c[t][id] && !rel[t][id];
  const sNo = NOEXT.filter((id) => un('noExt', id)).map(byId), sWith = WITHEXT.filter((id) => un('withExt', id)).map(byId), sS = S2SIDS.filter((id) => un('s2s', id)).map(byId);
  const net = sum(sNo, (p) => itemVal(S, 'noExt', p.id)) + sum(sWith, (p) => itemVal(S, 'withExt', p.id)) + sum(sS, (p) => itemVal(S, 's2s', p.id));
  const max = SPEC_MAX;
  const transfers = sum(sS, (p) => J[p.id].t.length), allT = s2sCount();
  const stores = sum(sWith, (p) => (extMode(S, p) === 'with' ? J[p.id].s2.length : 0));
  const plans = sNo.length + sWith.length;
  const units = sum(sNo, (p) => planUnits(p, 'without')) + sum(sWith, (p) => planUnits(p, extMode(S, p))) + sum(sS, u3);
  const batchIds = [...new Set([...sNo, ...sWith, ...sS].map((p) => p.id))];
  const all = PLANS.filter((p) => c.noExt[p.id] || c.withExt[p.id] || c.s2s[p.id]);
  const aaFull = sum(PLANS, (p) => (p.to - p.from) * p.units) || 1;
  void aaFull; void all;
  const nA = NOEXT.filter((id) => c.noExt[id]).length, nB = WITHEXT.filter((id) => c.withExt[id]).length, nC = S2SIDS.filter((id) => c.s2s[id]).length;
  const unique = all.length; void nA; void nB; void nC;
  const st = 54 + (7 * (sum(NOEXT.filter((id) => c.noExt[id]), (id) => SPEC_NO[id]) + sum(WITHEXT.filter((id) => c.withExt[id]), (id) => itemVal(S, 'withExt', id)) + sum(S2SIDS.filter((id) => c.s2s[id]), (id) => itemVal(S, 's2s', id)))) / SPEC_MAX;
  return { sNo, sWith, sS, net, max, transfers, allT, stores, plans, units, st, unique, batchIds, any: sNo.length + sWith.length + sS.length > 0 };
}
export function heldGroups(S) {
  return Object.keys(TRACKS).map((t) => {
    const ids = TRACKS[t].ids.filter((id) => !S.cart[t][id] && !S.released[t][id]);
    return { t, name: TRACKS[t].name, n: t === 's2s' ? sum(ids.map(byId), (p) => J[p.id].t.length) : ids.length, unit: TRACKS[t].unit, ids, val: sum(ids, (id) => itemVal(t === 'withExt' ? null : S, t, id)) };
  }).filter((g) => g.ids.length);
}
export function unreleasedGroups(S) {
  return Object.keys(TRACKS).map((t) => {
    const ids = TRACKS[t].ids.filter((id) => !S.released[t][id]);
    return { t, name: TRACKS[t].name, ids, val: sum(ids, (id) => itemVal(t === 'withExt' ? null : S, t, id)), n: t === 's2s' ? sum(ids.map(byId), (p) => J[p.id].t.length) : ids.length, unit: TRACKS[t].unit };
  }).filter((g) => g.ids.length);
}
export const committedNet = (S) => sum(Object.keys(TRACKS), (t) => sum(TRACKS[t].ids.filter((id) => S.released[t][id]), (id) => itemVal(S, t, id)));
export const anyReleased = (S) => Object.values(S.released).some((o) => Object.keys(o).length);

export function trackStatus(S, t) {
  const c = S.cart, ids = TRACKS[t].ids, rel = ids.filter((id) => S.released[t][id]).length;
  const on = ids.filter((id) => c[t][id]);
  if (rel === ids.length) return ['Released ✓', 'p-grn'];
  if (rel) return [`Released · ${rel}/${ids.length}`, 'p-grn'];
  if (!on.length) return c.skip[t] ? ['Held', 'p-gry'] : ['Pending review', 'p-amb'];
  if (t === 's2s') { const tr = sum(on.map(byId), (p) => J[p.id].t.length), all = sum(ids.map(byId), (p) => J[p.id].t.length); return on.length === ids.length ? ['Included · ' + tr + '/' + all, 'p-grn'] : ['Partial · ' + on.length + '/' + ids.length, 'p-blu']; }
  if (t === 'withExt') {
    const modes = on.map((id) => extMode(S, byId(id)));
    if (on.length === ids.length) { const m = new Set(modes); return m.size === 1 ? ['Included · ' + (modes[0] === 'with' ? 'With' : 'Without') + ' Extension', 'p-grn'] : ['Included · Mixed', 'p-grn']; }
    return ['Partial · ' + on.length + '/' + ids.length, 'p-blu'];
  }
  return on.length === ids.length ? ['Included · ' + on.length + '/' + ids.length, 'p-grn'] : ['Partial · ' + on.length + '/' + ids.length, 'p-blu'];
}

/* ---- mutations shared by the store and preset previews ---- */
export function recommend(s) {
  NOEXT.forEach((id) => { s.cart.noExt[id] = id !== 'alpine'; });
  WITHEXT.forEach((id) => { s.cart.withExt[id] = true; s.cart.extMode[id] = 'with'; });
  S2SIDS.forEach((id) => { s.cart.s2s[id] = true; });
}
function setTrack(n, t, on, mode) {
  TR[t][0].forEach((id) => { if (n.released[t][id]) return; n.cart[t][id] = on; if (on && mode && t === 'withExt') n.cart.extMode[id] = mode; });
  n.cart.skip[t] = !on;
}
export const PRESETS = [
  { id: 'full', label: '✦ Full Optimal', sub: 'All 3', run: (n) => { setTrack(n, 'noExt', true); setTrack(n, 'withExt', true, 'with'); setTrack(n, 's2s', true); } },
  { id: 'aa', label: 'AA Only — Skip S2S', run: (n) => { setTrack(n, 'noExt', true); setTrack(n, 'withExt', true, 'with'); setTrack(n, 's2s', false); } },
  { id: 'noext', label: 'No Store Extensions', run: (n) => { setTrack(n, 'noExt', true); setTrack(n, 'withExt', true, 'without'); setTrack(n, 's2s', true); } },
  { id: 's2sonly', label: 'S2S Transfers Only', run: (n) => { setTrack(n, 'noExt', false); setTrack(n, 'withExt', false); setTrack(n, 's2s', true); } },
];
export function presetNet(S, pr) { const n = structuredClone(S); pr.run(n); return cartSummary(n).net; }
export function presetActive(S) {
  return PRESETS.find((pr) => { const n = structuredClone(S); pr.run(n); return ['noExt', 'withExt', 's2s'].every((t) => TR[t][0].every((id) => !!n.cart[t][id] === !!S.cart[t][id] && (t !== 'withExt' || !S.cart[t][id] || n.cart.extMode[id] === S.cart.extMode[id]))); });
}
export function applyCart(n, type, arg) {
  const [track, what] = type.split(':');
  if (track === 'combo') { setTrack(n, 'noExt', what.includes('A')); setTrack(n, 'withExt', /[Bb]/.test(what), what.includes('b') ? 'without' : 'with'); setTrack(n, 's2s', what.includes('C')); return; }
  if (track === 'preset' && what === 'clean') { setTrack(n, 'noExt', true); NOEXT.forEach((id) => { if (!n.released.noExt[id]) n.cart.noExt[id] = id !== 'alpine'; }); setTrack(n, 'withExt', false); setTrack(n, 's2s', false); return; }
  if (track === 'preset') { PRESETS.find((p) => p.id === what).run(n); return; }
  if (track === 'solo') { ['noExt', 'withExt', 's2s'].forEach((t) => (t === what ? setTrack(n, t, true, 'with') : setTrack(n, t, false))); return; }
  const c = n.cart, ids = TR[track][0], lock = (id) => n.released[track][id];
  if (what === 'row') { if (!lock(arg.id)) { c[track][arg.id] = arg.v; c.skip[track] = false; } return; }
  if (what === 'mode') { if (!lock(arg.id)) c.extMode[arg.id] = arg.m; return; }
  if (what === 'skip') { setTrack(n, track, false); return; }
  c.skip[track] = false;
  ids.forEach((id) => { if (lock(id)) return; c[track][id] = what === 'clean' ? id !== 'alpine' : true; if (what === 'allWith') c.extMode[id] = 'with'; if (what === 'allWithout') c.extMode[id] = 'without'; });
}
BASE_ANSWERS['What if I skip store extension?'] = 'You keep the rebalance inside existing stores and give up the lift from stores added. Extension carries the least sell history, so skipping it is the safer call where confidence is medium. Toggle it per style-color on the right.';
BASE_ANSWERS['Why hold Alpine?'] = 'Alpine puts 12 more units into Store 0213 than it can hold. Holding it keeps the other three clean while you decide whether to redirect to Store 0098 or override.';

export function sameSel(S, type) {
  const n = structuredClone(S); applyCart(n, type);
  return ['noExt', 'withExt', 's2s'].every((t) => TR[t][0].every((id) => !!n.cart[t][id] === !!S.cart[t][id] && (t !== 'withExt' || !S.cart[t][id] || n.cart.extMode[id] === S.cart.extMode[id])));
}

/* what actually happened to each style-color in MarkSmart */
export function msStatus(S, p) {
  const it = S.pub && S.pub.items.find((x) => x.id === p.id);
  if (it) return it.choice === 'keep' ? 'kept' : 'ok';
  if (S.sent) { if (!S.sent.includes(p.id)) return 'unsent'; const v = (S.oa || {})[p.id]; return v === true ? 'ok' : v === false ? 'rej' : 'pend'; }
  return p.own ? 'ok' : 'pend';
}
