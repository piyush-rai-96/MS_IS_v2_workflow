/* ======================================================================================================
   DEMO DATA: the single place to hardcode inputs.
   Everything here is an INPUT. Totals, shares, scenario nets, sell-through and counts are computed from
   these tables (see data.js and components/agentConfigs.js), so changing a number here changes it everywhere.

   Reconciliation rules the numbers rely on (run checkDemoData() after editing, it prints what breaks):
   - STYLE COLORS      total in play = PLANS.length + STANDARD.length. The Home alert, the chat and MarkSmart all use it.
   - NET BENEFIT       full plan = SPEC_NO + SPEC_EXT[0] + SPEC_S2S, summed over the ids in NOEXT / WITHEXT / S2SIDS.
   - SELL-THROUGH      any selection = PORTFOLIO.baseST + PORTFOLIO.fullLiftPts x (selection net / full net).
   - DATE EXTENSION    a slice of the MD-aware plans' net, carved out of that action so the parts add up to the total.
   - STORES / UNITS    J[plan].s1 (stock in existing stores), .s2 (new-store allocations), .t (transfers), .dc (held at the DC).
   - OVERFLOWS         CAPACITY drives every capacity warning and redirect in both flows.
   - PRIMARY LEVER     per style: on-hand WOS above the weeks left to its markdown gives store-to-store, below gives MD-aware plan
                       (lower Min on Low-ROS stores, raise WOS on High-ROS stores). ROS below RULES.rosThreshold is Low, above is High.
   - STYLE VALUE       a style's net (PLANS[].net) = its primary lever + store extension (if any) + date extension slice (if any).
   ====================================================================================================== */

/* ------------------------------------------------------------------ portfolio and calendar */
export const PORTFOLIO = {
  baseST: 54,                 // average sell-through at the first markdown if nothing is done, in %
  fullLiftPts: 7,             // points the full plan adds on top of baseST
  today: { day: 1, label: '1 Dec' },
  horizonWeeks: 6,            // markdowns land over this many weeks
  stores: 16,                 // stores in scope
  dcs: 2,                     // distribution centres in scope
};

/* style-colors in play that no plan or transfer touches (kept on standard allocation) */
export const STANDARD = [
  { name: 'Slate Merino Polo', color: 'Heather', reason: 'Net margin gain after cost is below the client minimum, so standard allocation stays.' },
];

/* ------------------------------------------------------------------ stores that overflow under the MD-aware plans */
export const CAPACITY = [
  { planId: 'atlas', units: 18, store: '0087', redirectTo: '0114' },
  { planId: 'alpine', units: 12, store: '0213', redirectTo: '0098' },
];
const capacityFields = (planId) => {
  const c = CAPACITY.find((x) => x.planId === planId);
  return { warn: `Store ${c.store} is over capacity by ${c.units} units. Next best: Store ${c.redirectTo}.`, alt: `Redirect ${c.units} units to Store ${c.redirectTo}` };
};

/* ------------------------------------------------------------------ raw tables: plans, stock, economics */
export const PLANS = [
  { id: 'atlas', n1: 'Atlas Quilted Jacket', n2: 'Black', md: '14 Dec', units: 0, net: 5.5, ...capacityFields('atlas'), from: 52, to: 59.2, conf: 'High', rec: 'Delay markdown', dec: 'delay', orig: '14 Dec · 40%', rev: '28 Dec · 40%', own: true, next: 'Replenish at full price', nx: 'good',
    gains: [['0142', '2.4', '+120'], ['0087', '2.1', '+95'], ['0211', '1.8', '+80']], cuts: [['0305', '0.4', 'min 4 → 0'], ['0118', '0.6', 'min 3 → 1']] },
  { id: 'harbor', n1: 'Harbor Wool Coat', n2: 'Camel', md: '14 Dec', units: 0, net: 4.4, warn: null, from: 55, to: 61.2, conf: 'High', rec: 'Delay markdown', dec: 'delay', orig: '14 Dec · 30%', rev: '21 Dec · 30%', own: true, next: 'Replenish at full price', nx: 'good',
    gains: [['0098', '2.6', '+110'], ['0176', '2.0', '+90'], ['0044', '1.7', '+70']], cuts: [['0261', '0.5', 'min 4 → 1'], ['0132', '0.7', 'min 3 → 1']] },
  { id: 'meridian', n1: 'Meridian Puffer', n2: 'Navy', md: '21 Dec', units: 0, net: 2.8, warn: null, from: 53.5, to: 59.3, conf: 'Medium', rec: 'Reduce depth', dec: 'depth', orig: '21 Dec · 40%', rev: '21 Dec · 30%', own: true, next: 'Re-plan, check excess', nx: 'warn',
    gains: [['0142', '2.2', '+70'], ['0310', '1.9', '+60']], cuts: [['0305', '0.3', '−80'], ['0221', '0.5', '−50']] },
  { id: 'alpine', n1: 'Alpine Fleece Vest', n2: 'Slate', md: '21 Dec', units: 0, net: 2.7, ...capacityFields('alpine'), from: 54.5, to: 60.3, conf: 'Medium', rec: 'Reduce depth', dec: 'depth', orig: '21 Dec · 35%', rev: '21 Dec · 25%', own: true, next: 'Re-plan, check excess', nx: 'warn',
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

export const DEFAULT_SEL = { atlas: 1, harbor: 1, meridian: 1, alpine: 0, coastal: 1, trail: 0, ridge: 1, birch: 1, summit: 1 };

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

export const NOEXT = ['harbor', 'coastal', 'alpine', 'trail'];

export const WITHEXT = ['atlas', 'ridge', 'birch', 'summit', 'meridian'];

export const S2SIDS = ['harbor', 'ridge', 'cedar', 'dune'];

export const SPEC_NO = { harbor: 3.0, coastal: 4.0, trail: 1.7, alpine: 2.7 };

export const SPEC_EXT = { atlas: [5.5, 4.2], ridge: [4.8, 3.9], birch: [4.6, 4.0], summit: [4.3, 3.9], meridian: [2.8, 2.4] };

export const SPEC_S2S = { harbor: 1.4, ridge: 1.2, cedar: 1.5, dune: 0.9 };

/* the full plan: every allocation plan with store extension plus every transfer. Derived, never typed. */
export const SPEC_MAX = Math.round((Object.values(SPEC_NO).reduce((a, x) => a + x, 0) + Object.values(SPEC_EXT).reduce((a, x) => a + x[0], 0) + Object.values(SPEC_S2S).reduce((a, x) => a + x, 0)) * 10) / 10;

/* ------------------------------------------------------------------ style-color inputs for the recommendation table */
/* planId: the MD-aware allocation plan (MDA-) or store-to-store batch (S2S-) that Iris creates for the style-color.
   ROS is units per store per week. Stores below RULES.rosThreshold are Low-ROS, above it High-ROS.
   wos: on-hand weeks of supply today. min: [before, after] store minimum (units) set on Low-ROS stores.
   wosTarget: [before, after] weeks-of-supply target set on High-ROS stores. Styles that get store-to-store need neither. */
export const RULES = { rosThreshold: 1 };
export const STYLES = {
  atlas:    { sku: 'SC-4101', planId: 'MDA-2601', category: 'Outerwear', type: 'Seasonal', wos: 1.6, ros: { low: { stores: 5, ros: 0.5 }, high: { stores: 4, ros: 1.9 } }, min: [12, 6], wosTarget: [4, 5] },
  harbor:   { sku: 'SC-4118', planId: 'S2S-2601', category: 'Outerwear', type: 'Core',     wos: 4.6, ros: { low: { stores: 3, ros: 0.6 }, high: { stores: 3, ros: 2.0 } } },
  meridian: { sku: 'SC-4125', planId: 'MDA-2602', category: 'Outerwear', type: 'Seasonal', wos: 2.4, ros: { low: { stores: 4, ros: 0.7 }, high: { stores: 3, ros: 1.6 } }, min: [10, 5], wosTarget: [3, 4] },
  alpine:   { sku: 'SC-4132', planId: 'MDA-2603', category: 'Outerwear', type: 'Core',     wos: 2.6, ros: { low: { stores: 6, ros: 0.6 }, high: { stores: 4, ros: 1.7 } }, min: [12, 4], wosTarget: [4, 5] },
  coastal:  { sku: 'SC-4139', planId: 'MDA-2604', category: 'Outerwear', type: 'Core',     wos: 3.2, ros: { low: { stores: 5, ros: 0.8 }, high: { stores: 5, ros: 1.5 } }, min: [14, 8], wosTarget: [4, 5] },
  trail:    { sku: 'SC-4146', planId: 'MDA-2605', category: 'Knitwear',  type: 'Core',     wos: 3.4, ros: { low: { stores: 4, ros: 0.6 }, high: { stores: 3, ros: 1.4 } }, min: [8, 4],  wosTarget: [3, 4] },
  ridge:    { sku: 'SC-4153', planId: 'S2S-2602', category: 'Outerwear', type: 'Seasonal', wos: 4.2, ros: { low: { stores: 3, ros: 0.5 }, high: { stores: 3, ros: 2.0 } } },
  birch:    { sku: 'SC-4160', planId: 'MDA-2606', category: 'Knitwear',  type: 'Seasonal', wos: 2.2, ros: { low: { stores: 5, ros: 0.7 }, high: { stores: 3, ros: 1.8 } }, min: [10, 4], wosTarget: [4, 5] },
  summit:   { sku: 'SC-4167', planId: 'MDA-2607', category: 'Outerwear', type: 'Seasonal', wos: 3.3, ros: { low: { stores: 4, ros: 0.5 }, high: { stores: 4, ros: 1.6 } }, min: [12, 6], wosTarget: [4, 5] },
  cedar:    { sku: 'SC-4174', planId: 'S2S-2603', category: 'Shirts',    type: 'Core',     wos: 5.0, ros: { low: { stores: 3, ros: 0.4 }, high: { stores: 2, ros: 1.9 } } },
  dune:     { sku: 'SC-4181', planId: 'S2S-2604', category: 'Outerwear', type: 'Seasonal', wos: 6.1, ros: { low: { stores: 3, ros: 0.4 }, high: { stores: 2, ros: 1.9 } } },
};
/* colour name to swatch, for the style-color column */
export const SWATCH = { Black: '#1F2937', Camel: '#C19A6B', Navy: '#1E3A8A', Slate: '#64748B', Olive: '#6B705C', Oat: '#E4D8BF', Charcoal: '#374151', Ivory: '#F3EEDD', Rust: '#B7410E', Brown: '#7B4B2A', Sand: '#D6C3A1' };

/* weeks between today and a markdown date ("14 Dec"), and the primary lever the rule picks */
const dayNum = (md) => parseInt(md, 10);
export const weeksLeft = (md) => (dayNum(md) - PORTFOLIO.today.day) / 7;
export const leverOf = (id) => { const p = PLANS.find((x) => x.id === id); return STYLES[id].wos > weeksLeft(p.md) ? 's2s' : 'cons'; };

/* ------------------------------------------------------------------ rules that decide what the chat recommends */
/* markdown date extension: which style-colors qualify, how the lift is projected, how much is realised on its own */
export const DATE_EXTENSION = {
  minConfidence: 'High',      // forecast confidence a style-color needs
  decision: 'delay',          // its strategy decision must already be a delay
  horizonDays: 13,            // days the plan-time sell-through lift was earned over (today to the first markdown)
  standaloneFactor: 0.5,      // share of the lift realised with no MD-aware plans: no DC release, no re-allocation
};
/* store extension: how sure we are, and the stress used in the sensitivity line */
export const STORE_EXTENSION = { confidenceLevel: 2, confidenceText: 'Medium', downsideShare: 0.3 };
/* the suggested scenario: highest net, unless a lower-risk scenario keeps at least this share of it */
export const REC_RULE = { keepShare: 0.85 };

/* ------------------------------------------------------------------ scenario catalogue (labels, tags, risk, who it suits) */
/* acts: aa MD-aware plans, ext store extension, s2s transfers, md date extension (add-on), mdo date extension on its own */
export const IRIS_SCENARIOS = [
  { id: 1, name: 'Complete Action Plan', tag: 'All actions', tone: 'blu', desc: 'Execute all recommended actions.', acts: ['aa', 'ext', 's2s', 'md'], risk: ['Medium', 2], best: 'you want the most full-price margin before the first markdown.' },
  { id: 2, name: 'Excluding Store Extension', tag: 'Lower risk', tone: 'grn', desc: 'All actions except the store extension.', acts: ['aa', 's2s', 'md'], risk: ['Low', 1], best: 'you want most of the benefit without betting on new stores.' },
  { id: 3, name: 'MD-Aware Plan Only', tag: 'Focused', tone: 'pur', desc: 'Only the MD-aware allocation plan.', acts: ['aa'], risk: ['Low', 1], best: 'you want one change in InventorySmart and no transfers.' },
  { id: 4, name: 'S2S Transfer Only', tag: 'Quick win', tone: 'amb', desc: 'Only the store-to-store transfers.', acts: ['s2s'], risk: ['Minimal', 0], best: 'you want a small, fast move and no change to allocation plans.' },
  { id: 5, name: 'Date Extension Only', tag: 'Pricing only', tone: 'pur', desc: 'Only push the markdown dates later. No stock moves.', acts: ['mdo'], risk: ['Low', 1], best: 'stock cannot move but sell-through is still climbing toward the date.' },
];
/* MarkSmart builds its scenarios from whatever Iris finalized; these are the labels it can use */
export const MS_SCENARIOS = {
  all: { name: 'Apply All Recommendations', tag: 'All actions', tone: 'blu', desc: 'Apply every proposal as recommended.', best: 'every style-color should follow its recommendation.' },
  delay: { name: 'Delay Markdowns Only', tag: 'Margin first', tone: 'grn', desc: 'Move markdown dates later. Discounts stay as planned.', best: 'you want more full-price weeks without touching depth.' },
  depth: { name: 'Reduce Depth Only', tag: 'Focused', tone: 'pur', desc: 'Cut discount depth. Dates stay as planned.', best: 'the markdown dates must stay on the calendar.' },
  nodepth: { name: 'Delay and Cancel, No Depth Cuts', tag: 'Lower excess risk', tone: 'amb', desc: 'No depth cuts, so no leftover excess to re-check.', best: 'you want to avoid leftover excess from shallower discounts.' },
  top2: { name: 'Top Two Wins', tag: 'Focused', tone: 'pur', desc: 'Only the two changes with the most margin.', best: 'you want most of the margin from fewer approvals.' },
  top: { name: 'Biggest Win Only', tag: 'Quick win', tone: 'amb', desc: 'Only the largest single change: {label}.', best: 'you want the largest gain from one change.' },
};

/* ------------------------------------------------------------------ action copy (titles, systems, steps shown while it runs) */
/* {tokens} are filled from the computed numbers */
export const ACTION_COPY = {
  aa: { title: 'MD-aware allocation plans', short: 'MD-aware plans', sys: 'InventorySmart', method: ['Lower Min at Low-ROS stores', 'Raise WOS at High-ROS stores', 'Hold stock at the DC'],
    exec: ['Setting Min and WOS on {n} styles', 'Updating store minimums and DC holds', 'Recomputing demand at the markdown date'] },
  ext: { title: 'Store extension', short: 'Store extension', sys: 'InventorySmart', exec: ['Adding {stores} stores to the plans', 'Sending first allocations to the new stores'] },
  s2s: { title: 'Store-to-store transfers', short: 'Transfers', sys: 'InventorySmart', exec: ['Creating {transfers} transfer orders', 'Updating store stock positions'] },
  md: { title: 'Markdown date extension', short: 'Date extension', sys: 'MarkSmart', exec: ['Preparing {n} date requests', 'Checking season-end and calendar limits', 'Sending to MarkSmart for approval'] },
};
export const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : `{${k}}`));

/* ------------------------------------------------------------------ derived facts (do not type these) */
const dayOf = (md) => parseInt(md, 10);
export const STYLE_COLORS_TOTAL = PLANS.length + STANDARD.length;
export const FIRST_MARKDOWN = PLANS.map((p) => p.md).sort((a, b) => dayOf(a) - dayOf(b))[0];
export const DAYS_TO_FIRST = dayOf(FIRST_MARKDOWN) - PORTFOLIO.today.day;
export const FULL_ST = PORTFOLIO.baseST + PORTFOLIO.fullLiftPts;
export const PLANS_READY = PLANS.filter((p) => !p.s2sOnly).length;
export const DATE_EXTENSION_PLANS = PLANS.filter((p) => p.conf === DATE_EXTENSION.minConfidence && p.dec === DATE_EXTENSION.decision);

/* ------------------------------------------------------------------ consistency check: run after hardcoding new data */
export function checkDemoData() {
  const issues = [], ids = PLANS.map((p) => p.id), near = (a, b) => Math.abs(a - b) < 0.05;
  ids.forEach((id) => { if (!J[id]) issues.push(`J is missing stock for ${id}`); });
  PLANS.forEach((p) => {
    if (!(p.from < p.to)) issues.push(`${p.id}: sell-through "to" (${p.to}) must be above "from" (${p.from})`);
    if (!/^\d{1,2} [A-Z][a-z]{2}$/.test(p.md)) issues.push(`${p.id}: md "${p.md}" should look like "14 Dec"`);
    if (!['High', 'Medium', 'Low'].includes(p.conf)) issues.push(`${p.id}: conf "${p.conf}" should be High, Medium or Low`);
    if (!/^\d{1,2} [A-Z][a-z]{2} · \d+%$/.test(p.orig)) issues.push(`${p.id}: orig "${p.orig}" should look like "14 Dec · 40%"`);
    if (p.rev !== 'Cancelled' && !/^\d{1,2} [A-Z][a-z]{2} · \d+%$/.test(p.rev)) issues.push(`${p.id}: rev "${p.rev}" should look like "28 Dec · 40%" or "Cancelled"`);
    if (p.warn && !CAPACITY.some((c) => c.planId === p.id)) issues.push(`${p.id}: has a capacity warning but no CAPACITY entry`);
  });
  CAPACITY.forEach((c) => { if (!ids.includes(c.planId)) issues.push(`CAPACITY refers to unknown plan ${c.planId}`); });
  NOEXT.forEach((id) => { if (SPEC_NO[id] === undefined) issues.push(`SPEC_NO is missing ${id}`); });
  WITHEXT.forEach((id) => { if (!SPEC_EXT[id]) issues.push(`SPEC_EXT is missing ${id}`); else if (!(SPEC_EXT[id][0] >= SPEC_EXT[id][1])) issues.push(`${id}: SPEC_EXT with extension must be at least the value without`); if (J[id] && !J[id].s2.length) issues.push(`${id}: is in WITHEXT but has no new-store allocations in J`); });
  S2SIDS.forEach((id) => { if (SPEC_S2S[id] === undefined) issues.push(`SPEC_S2S is missing ${id}`); if (J[id] && !J[id].t.length) issues.push(`${id}: is in S2SIDS but has no transfers in J`); });
  [...NOEXT, ...WITHEXT, ...S2SIDS].forEach((id) => { if (!ids.includes(id)) issues.push(`${id} is listed in a track but is not in PLANS`); });
  if (!near(SPEC_MAX, Object.values(SPEC_NO).reduce((a, x) => a + x, 0) + Object.values(SPEC_EXT).reduce((a, x) => a + x[0], 0) + Object.values(SPEC_S2S).reduce((a, x) => a + x, 0))) issues.push('SPEC_MAX does not equal the sum of the plan and transfer values');
  const dx = DATE_EXTENSION_PLANS;
  if (!dx.length) issues.push('No style-color qualifies for the date extension: check DATE_EXTENSION');
  dx.forEach((p) => { if (!(dayOf(p.rev.split(' · ')[0]) > dayOf(p.md))) issues.push(`${p.id}: proposed date ${p.rev} is not later than ${p.md}`); });
  IRIS_SCENARIOS.forEach((s) => s.acts.forEach((a) => { if (!['aa', 'ext', 's2s', 'md', 'mdo'].includes(a)) issues.push(`Scenario ${s.id} uses unknown action ${a}`); }));
  if (DATE_EXTENSION.horizonDays <= 0) issues.push('DATE_EXTENSION.horizonDays must be above zero');
  PLANS.forEach((p) => {
    const s = STYLES[p.id];
    if (!s) { issues.push(`STYLES is missing ${p.id}`); return; }
    if (!(s.ros.low.ros < RULES.rosThreshold)) issues.push(`${p.id}: Low-ROS stores must sell below ${RULES.rosThreshold} a week`);
    if (!(s.ros.high.ros > RULES.rosThreshold)) issues.push(`${p.id}: High-ROS stores must sell above ${RULES.rosThreshold} a week`);
    if (!SWATCH[p.n2]) issues.push(`SWATCH is missing the colour ${p.n2}`);
    const lever = leverOf(p.id), alloc = NOEXT.includes(p.id) ? SPEC_NO[p.id] : WITHEXT.includes(p.id) ? SPEC_EXT[p.id][1] : 0, s2sV = SPEC_S2S[p.id] || 0, ext = WITHEXT.includes(p.id) ? SPEC_EXT[p.id][0] - SPEC_EXT[p.id][1] : 0;
    if (lever === 's2s' && !(J[p.id].t.length && s2sV > 0)) issues.push(`${p.id}: rule picks store-to-store (WOS ${s.wos} > ${weeksLeft(p.md).toFixed(1)} weeks left) but it has no transfers`);
    if (lever === 'cons' && !(alloc > 0 && s.min && s.wosTarget)) issues.push(`${p.id}: rule picks the MD-aware plan (WOS ${s.wos} < ${weeksLeft(p.md).toFixed(1)} weeks left) but it has no plan value, min or wosTarget`);
    if (s.min && !(s.min[1] < s.min[0])) issues.push(`${p.id}: min should go down on Low-ROS stores`);
    if (s.wosTarget && !(s.wosTarget[1] > s.wosTarget[0])) issues.push(`${p.id}: wosTarget should go up on High-ROS stores`);
    if (Math.abs(alloc + s2sV + ext - p.net) > 0.05) issues.push(`${p.id}: plan value ${alloc.toFixed(1)} + transfers ${s2sV.toFixed(1)} + extension ${ext.toFixed(1)} does not equal net ${p.net}`);
  });
  return issues;
}
