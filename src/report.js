import { MD } from './demoData.js';
/* Narrative content for the chat-first entry. Figures are the planner-facing summary for today's run. */

export const CASES = {
  all: { user: 'Walk me through today’s pre-markdown run and what I should release', btn: 'Open Details & Release Plans →' },
  noExt: { user: 'Show me the existing-store plans and what they would deliver', btn: 'Open Existing-Store Plans (+$11.4K) →', more: '+2 other opportunities available in today’s run (+$27.0K)', others: ['withExt', 's2s'] },
  withExt: { user: 'Show me the store-expansion plans and what the new stores add', btn: 'Open Store-Expansion Plans (+$22.0K) →', more: '+2 other opportunities available in today’s run (+$16.4K)', others: ['noExt', 's2s'] },
  s2s: { user: 'Show me the store transfers and what they would deliver', btn: 'Open Store Transfers (+$5.0K) →', more: '+2 allocation groups available (+$33.4K)', others: ['noExt', 'withExt'] },
};

export const OVERVIEW = {
  all: {
    html: 'Hi Chris, welcome to today’s pre-markdown review. MarkSmart identified <b>12 style-colors</b> scheduled for markdown over the next 4 to 6 weeks. Nine are part of today’s Auto Allocation run and four qualify for store-to-store transfers, covering <b>11 unique style-colors</b> (with 1 kept on standard allocation) for a combined <b>+$38.4K</b> net margin lift and a projected pre-markdown sell-through increase from <b>54.0% to 61.0%</b>.',
    note: `Three urgent ${MD[14]} style-colors (Atlas, Harbor, Ridge) drive 41% of the total gain. Seven allocation plans and all 10 store transfers pass every check automatically. Only two store capacity warnings (Alpine, Atlas) and six new store additions need your call.`,
  },
  noExt: {
    html: 'Hi Chris, welcome. Let’s start with the plans that work entirely inside your existing stores: <b>4 style-colors</b> (Harbor, Coastal, Trail and Alpine) for a <b>+$11.4K</b> margin lift, taking projected sell-through from <b>55.0% to 60.8%</b> before markdown.',
    note: 'Three of the four are clean. Alpine Fleece Vest would put 12 more units into Store 0213 than it can hold, so it needs your call.',
  },
  withExt: {
    html: 'Hi Chris, welcome. These <b>5 style-colors</b> (Atlas, Ridge, Birch, Summit and Meridian) can also reach <b>6 new non-markdown stores</b> that sell similar styles well. That lifts margin by <b>+$22.0K</b>, compared with <b>+$18.4K</b> using existing stores only, a <b>+$3.6K</b> difference.',
    note: 'Atlas Quilted Jacket would overfill Store 0087 by 18 units, so it needs your call. The new stores have the shortest sales history, so they are worth a look.',
  },
  s2s: {
    html: 'Hi Chris, welcome. Today’s run recommends <b>10 store-to-store transfers</b> across <b>4 style-colors</b>, moving <b>360 units</b> from stores that are about to mark down to stores still selling at full price. After <b>$0.47K</b> of freight, that is a <b>+$5.0K</b> net lift.',
    note: 'Cedar Corduroy Overshirt and Dune Sherpa Jacket have no distribution-center stock left, so transfers are the only way to move them before markdown.',
  },
};

export const OVERALL_STRIP = [
  ['Style-colors impacted', '11 of 12', '1 kept on standard'],
  ['Allocation stores', '310 → 310', '+6 new stores added, −6 slow stores trimmed'],
  ['Units actioned', '4,860', '4,830 → 4,500 allocation units (330 held at DC) + 360 transfer units'],
  ['Demand unfulfilled', '15.5% → 7.1%', '−8.4 pts improvement'],
  ['Store inventory (OH + OO + IT)', '14,260 → 13,930', 'units'],
  ['Pre-markdown sell-through', '54.0% → 61.0%', '+7.0 pts'],
  ['Total net margin lift', '+$38.4K', 'after transfer cost and lost sales'],
];

export const SECTIONS = {
  noExt: {
    n: 1, color: 'var(--primary)', title: 'Markdown-Aware Plans · Existing Stores Only', head: '+$11.4K',
    sub: 'Same stores, smarter quantities. 4 style-colors: Harbor, Coastal, Trail, Alpine.',
    rows: [
      ['Style-colors allocated', '4 → 4', '3 clean, 1 capacity warning on Alpine Fleece Vest (+12 units at Store 0213)'],
      ['Stores allocated', '142 → 136', '6 slow stores trimmed to presentation minimum'],
      ['Units allocated', '2,370 → 2,190', '180 units held back at the DC'],
      ['Demand unfulfilled', '14.8% → 7.4%', '−7.4 pts'],
      ['Store inventory (OH + OO + IT)', '6,840 → 6,660', 'units'],
      ['Pre-markdown sell-through', '55.0% → 60.8%', '+5.8 pts'],
      ['Net margin lift', '+$11.4K', '+$8.7K if you hold Alpine'],
    ],
  },
  withExt: {
    n: 2, color: 'var(--pur-solid)', title: 'Markdown-Aware Plans · With Store Expansion', head: '+$22.0K',
    sub: '5 style-colors: Atlas, Ridge, Birch, Summit, Meridian, plus 6 new stores.',
    cols: ['Today', 'With 6 new stores', 'Existing stores only'],
    rows: [
      ['Style-colors allocated', '5', '5', '5', 'Atlas carries a capacity warning (+18 units at Store 0087)'],
      ['Stores allocated', '168', '174', '160', ''],
      ['Units allocated', '2,460', '2,310', '1,940', '1,940 existing + 370 in new stores · 150 held at DC (520 if existing only)'],
      ['Demand unfulfilled', '16.2%', '6.8%', '8.9%', ''],
      ['Store inventory (OH + OO + IT)', '7,420', '7,270', '6,900', ''],
      ['Pre-markdown sell-through', '53.0%', '59.4%', '58.1%', ''],
      ['Net margin lift', '—', '+$22.0K', '+$18.4K', 'New stores add +$3.6K'],
    ],
  },
  s2s: {
    n: 3, color: '#0D9488', title: 'Store-to-Store Transfers', head: '+$5.0K',
    sub: 'Separate transfer approval. Moves stock out of stores about to mark down.',
    rows: [
      ['Style-colors covered', '4', '2 overlap with allocation plans (Harbor, Ridge) · 2 rely only on transfers (Cedar, Dune)'],
      ['Transfers and stores', '10 transfers', '10 sending markdown stores → 8 receiving full-price stores · 3-day transit'],
      ['Transfer quantity', '0 → 360 units', '210 units for the 2 transfer-only styles'],
      ['Sending stores inventory', '1,480 → 1,120', '360 units cleared before markdown'],
      ['Receiving stores inventory', '1,920 → 2,280', '+360 units, 3.8 weeks average full-price runway'],
      ['Receiving stores demand unfulfilled', '18.4% → 9.2%', '−9.2 pts'],
      ['Pre-markdown sell-through', '51.5% → 58.9%', 'across the 4 styles · +1.0 pt run-wide'],
      ['Freight and handling', '$0.47K', '$0.28K for the transfer-only styles'],
      ['Net margin lift', '+$5.0K', 'after freight · +$2.4K for the transfer-only styles'],
    ],
  },
};

export const PILLS = {
  all: ['How do unfulfilled demand, sell-through, and margin change if we skip the 6 new stores?', 'Why did allocated units drop from 4,830 to 4,500 while unfulfilled demand improved?', `Which ${MD[14]} urgent style-colors drive 41% of the total margin lift?`, 'How do allocation plans and store transfers work together on Harbor and Ridge?'],
  noExt: ['Why is Alpine Fleece Vest over capacity by 12 units at Store 0213?', 'What is the impact if we hold Alpine and release the 3 clean plans (+$8.7K)?', 'Which 6 slow-selling stores were trimmed to presentation minimums?', 'Show the full +$38.4K opportunity across all three groups'],
  withExt: ['How were the 6 new non-markdown stores matched using similar style-color selling rates?', 'Compare style-by-style margin lift with new stores vs. existing stores only', 'What happens if we redirect Atlas Quilted Jacket’s 18 overflow units to Store 0114?', 'Show the full +$38.4K opportunity across all three groups'],
  s2s: ['Do all 8 receiving stores have enough full-price selling weeks left after 3-day transit?', 'Compare the 2 transfer-only styles (Cedar & Dune) against the 2 overlap styles (Harbor & Ridge)', 'Show freight cost ($0.47K) vs. avoided markdown loss across the 10 transfers', 'Show the full +$38.4K opportunity across all three groups'],
};

export const FULL_Q = 'Show the full +$38.4K opportunity across all three groups';

export const ANSWERS = {
  'How do unfulfilled demand, sell-through, and margin change if we skip the 6 new stores?': 'Skipping the new stores keeps the plan inside stores that already carry these styles. Unfulfilled demand on those five styles ends at 8.9% instead of 6.8%, sell-through reaches 58.1% instead of 59.4%, and you give up $3.6K of margin. It is the more cautious choice because the new stores have the least sales history.',
  'Why did allocated units drop from 4,830 to 4,500 while unfulfilled demand improved?': 'We are placing fewer units, but in better places. About 330 units stay at the distribution center for stores that cannot sell them before their markdown date, and minimums are trimmed at slow stores. The units that do go out land where the selling rate is strongest, so more demand is met.',
  [`Which ${MD[14]} urgent style-colors drive 41% of the total margin lift?`]: `Atlas, Harbor and Ridge mark down first, on ${MD[14]}, and they are also the highest-volume styles. Even a small shift in where their stock sits protects a lot of full-price sales, which is why they carry about 41% of the gain. I would review those three first.`,
  'How do allocation plans and store transfers work together on Harbor and Ridge?': 'On these two styles, the allocation plan sends new stock to the best stores, and the transfers pull leftover stock out of stores about to mark down. Together they lift sell-through more than either one alone. If you release only one of them, the improvement is smaller and MarkSmart may recommend a shallower change.',
  'Why is Alpine Fleece Vest over capacity by 12 units at Store 0213?': 'Store 0213 has the strongest selling rate for Alpine, so the plan puts the most stock there, but it is 12 units more than the store can hold. You can redirect those units to Store 0098, the next best fit, or hold Alpine and release the other three plans.',
  'What is the impact if we hold Alpine and release the 3 clean plans (+$8.7K)?': 'You would release Harbor, Coastal and Trail for +$8.7K, and Alpine stays on its standard allocation. You give up about $2.7K today, and Alpine can still be released later once the capacity question is settled.',
  'Which 6 slow-selling stores were trimmed to presentation minimums?': 'These are stores that sell these styles slowly and are already close to their markdown date, such as Stores 0305, 0118, 0261, 0132, 0392 and 0075. Trimming them frees stock for stores that will sell it at full price, and none went below the display minimum.',
  'How were the 6 new non-markdown stores matched using similar style-color selling rates?': 'I looked for stores that are not under markdown and already sell a very similar style-color well. Each new store gets at least the minimum quantity that makes sense to display, and only where it has room. They are the least proven part of the plan, so treat them as medium confidence.',
  'Compare style-by-style margin lift with new stores vs. existing stores only': 'Atlas and Ridge gain the most from new stores, together about $2.2K. Birch and Summit add smaller amounts, and Meridian gains nothing because no similar stores qualify. If you want a simple rule, keep the new stores on the first two and skip them elsewhere.',
  'What happens if we redirect Atlas Quilted Jacket’s 18 overflow units to Store 0114?': `The 18 units would land at Store 0114, which sells Atlas at a similar rate and has room. The profit check still passes, and Atlas stays in the release. I would take the redirect rather than hold Atlas, since it is one of the three urgent ${MD[14]} styles.`,
  'Do all 8 receiving stores have enough full-price selling weeks left after 3-day transit?': 'Yes. After the 3-day transit, the receiving stores average 3.8 weeks of full-price selling, and every transfer was kept only if it arrives with runway left. None of them is close to its own markdown date.',
  'Compare the 2 transfer-only styles (Cedar & Dune) against the 2 overlap styles (Harbor & Ridge)': 'Cedar and Dune have no distribution-center stock, so transfers are their only lever: 210 units and about +$2.4K. Harbor and Ridge also get new allocation, so transfers add to a bigger plan. If you hold transfers, Cedar and Dune stay untouched.',
  'Show freight cost ($0.47K) vs. avoided markdown loss across the 10 transfers': 'Freight and handling is $0.47K for all 10 transfers. Moving that stock at full price instead of selling it down through the markdown avoids roughly $5.5K of margin loss, which is how the net lift comes to +$5.0K.',
};

/* ---------- style-level detail behind each section ---------- */
export const SEC_STYLES = {
  noExt: [['Harbor Wool Coat', 'Clean', 3.0], ['Coastal Rain Parka', 'Clean', 4.0], ['Trail Knit Cardigan', 'Clean', 1.7], ['Alpine Fleece Vest', 'Capacity warning · +12 units at Store 0213', 2.7, null, true]],
  withExt: [['Atlas Quilted Jacket', 'Capacity warning · +18 units at Store 0087', 5.5, 4.2, true], ['Ridge Down Vest', 'Clean', 4.8, 3.9], ['Birch Shawl Cardigan', 'Clean', 4.6, 4.0], ['Summit Anorak', 'Clean', 4.3, 3.9], ['Meridian Puffer', 'Clean', 2.8, 2.4]],
  s2s: [['Harbor Wool Coat', 'Also in the allocation plans', 1.4], ['Ridge Down Vest', 'Also in the allocation plans', 1.2], ['Cedar Corduroy Overshirt', 'Transfers only · no DC stock', 1.5], ['Dune Sherpa Jacket', 'Transfers only · no DC stock', 0.9]],
};
export const EXT_ROWS = [
  ['Style-colors allocated', '5 → 5', '5 → 5', 'Atlas carries a capacity warning (+18 units at Store 0087)'],
  ['Stores allocated', '168 → 174', '168 → 160', '6 new non-markdown stores matched on similar selling rates'],
  ['Units allocated', '2,460 → 2,310', '2,460 → 1,940', '370 units go to new stores · 150 held at DC (520 if existing only)'],
  ['Demand unfulfilled', '16.2% → 6.8%', '16.2% → 8.9%', ''],
  ['Store inventory (OH + OO + IT)', '7,420 → 7,270', '7,420 → 6,900', 'units'],
  ['Pre-markdown sell-through', '53.0% → 59.4%', '53.0% → 58.1%', ''],
  ['Net margin lift', '+$22.0K', '+$18.4K', 'New stores add +$3.6K'],
];

/* ---------- natural-language wording for selection actions ---------- */
export const ACTION_Q = {
  'preset:full': 'Stage the full optimal plan: all three groups',
  'preset:aa': 'Stage the Markdown-aware plans and hold the store transfers',
  'preset:noext': 'Stage everything, but skip the 6 new stores',
  'preset:s2sonly': 'Stage only the store transfers',
  'preset:clean': 'Start with only the 3 clean plans',
  'solo:noExt': 'Stage only the existing-store plans',
  'solo:withExt': 'Stage only the store-expansion plans',
  'solo:s2s': 'Stage only the store transfers',
  'noExt:all': 'Include all 4 existing-store plans',
  'noExt:clean': 'Include the 3 clean plans and hold Alpine',
  'noExt:skip': 'Hold the existing-store plans for now',
  'withExt:allWith': 'Include the store-expansion plans, with the 6 new stores',
  'withExt:allWithout': 'Include the store-expansion plans, without the new stores',
  'withExt:skip': 'Hold the store-expansion plans for now',
  's2s:all': 'Approve all 10 store transfers',
  's2s:skip': 'Hold the store transfers for now',
};
export const ACTION_LEAD = {
  'preset:full': 'All three groups are staged.',
  'preset:aa': 'The Markdown-aware plans are staged and the transfers are on hold.',
  'preset:noext': 'Everything is staged except the 6 new stores.',
  'preset:s2sonly': 'Only the transfers are staged.',
  'preset:clean': 'Harbor, Coastal and Trail are staged and everything else is on hold, which is the lowest-risk starting point.',
  'solo:noExt': 'Only the existing-store plans are staged.',
  'solo:withExt': 'Only the store-expansion plans are staged.',
  'solo:s2s': 'Only the transfers are staged.',
  'noExt:all': 'All four existing-store plans are in, including Alpine’s capacity warning.',
  'noExt:clean': 'Harbor, Coastal and Trail are in, and Alpine is on hold until the capacity question is settled.',
  'noExt:skip': 'The existing-store plans are on hold.',
  'withExt:allWith': 'The store-expansion plans are in, with the 6 new stores.',
  'withExt:allWithout': 'The store-expansion plans are in, using existing stores only.',
  'withExt:skip': 'The store-expansion plans are on hold.',
  's2s:all': 'All 10 transfers are approved.',
  's2s:skip': 'The transfers are on hold.',
};
export const OPEN_Q = 'Open the details so I can review and release plans';
export const OPEN_A = 'Here is the decision workspace. Everything you staged is already selected, and you can change anything there. I will keep your selection summary here in sync, and you can close the workspace or drag the divider to give the chat more room.';

/* ---------- follow-up questions that follow what is staged ---------- */
export const SCEN = [
  { type: 'combo:ABC', title: 'All three groups together', q: 'Finalize all three groups together: the existing-store plans, the store-expansion plans with the 6 new stores, and the store transfers.',
    lead: 'the existing-store plans, the store-expansion plans with the 6 new stores, and the store transfers', tradeoff: 'Nothing is left in the queue. Before you finalize, check Atlas (+18 units at Store 0087) and Alpine (+12 units at Store 0213): you can redirect their overflow or hold them.' },
  { type: 'combo:AB', title: 'Both Markdown-aware plan groups · transfers held', q: 'Finalize the existing-store plans and the store-expansion plans with the 6 new stores, and hold the store transfers for later.',
    lead: 'the existing-store plans and the store-expansion plans, with the store transfers held', tradeoff: 'You give up +$5.0K from the transfers, which stay in the queue until the 6 PM cutoff. Cedar and Dune are not touched, and Harbor and Ridge gain a little less.' },
  { type: 'combo:AC', title: 'Existing-store plans + transfers · extension held', q: 'Finalize the existing-store plans and the store transfers, and hold the store-expansion plans.',
    lead: 'the existing-store plans and the store transfers, with the store-expansion plans held', tradeoff: `The store-expansion plans (+$22.0K) stay in the queue. Atlas and Ridge, two of the three urgent ${MD[14]} styles, would stay on standard allocation until a second pass.` },
  { type: 'combo:BC', title: 'Store-expansion plans + transfers · existing-store held', q: 'Finalize the store-expansion plans with the 6 new stores and the store transfers, and hold the existing-store plans.',
    lead: 'the store-expansion plans and the store transfers, with the existing-store plans held', tradeoff: `The existing-store plans (+$11.4K) stay in the queue. That leaves Harbor, one of the urgent ${MD[14]} styles, on standard allocation until a second pass.` },
  { type: 'combo:Ab', title: 'Markdown-aware plans, existing stores only · no transfers', q: 'Finalize the Markdown-aware plans without the 6 new stores (existing stores only) and skip the store transfers.',
    lead: 'the existing-store plans and the store-expansion plans using existing stores only, with no new stores and no transfers', tradeoff: 'This is the cautious route. You leave +$3.6K from the new stores and +$5.0K from the transfers in the queue, and nothing depends on stores with little sales history.' },
  { type: 'preset:clean', title: 'The 3 clean plans only', q: 'Finalize only the three clean existing-store plans (Harbor, Coastal and Trail) and hold the rest.',
    lead: 'only the three clean plans: Harbor, Coastal and Trail', tradeoff: 'This is the lowest-risk start. Alpine, the store-expansion plans and the transfers stay in the queue until the 6 PM cutoff, so you can add them in a second pass.' },
  { type: 'combo:C', title: 'Store transfers only', q: 'Finalize only the store transfers and hold both Markdown-aware plan groups.',
    lead: 'only the store transfers, with both Markdown-aware plan groups held', tradeoff: 'Cedar and Dune, which have no distribution-center stock, get moved, and the allocation plans stay in the queue. Harbor and Ridge gain a little less until the plans are added.' },
];
export const ALIAS_Q = {
  'Explain how the ST% resimulation works': 'Why does the recompute take time?',
  'Show which style-colors moved most against the estimate': 'Which style-colors moved most vs the estimate?',
  'Summarize what MarkSmart will receive': 'What does MarkSmart receive?',
  'Explain what MarkSmart checks first': 'What does MarkSmart check first?',
  'Explain why some recommendations reduce depth instead of delaying': 'Why do some recommend reducing depth?',
  'Show what changes in the next Auto Allocation run': 'What changes in the next run?',
  'Compare the original and revised markdown dates': 'Show original vs revised',
};

/* questions about the current selection, written the way a planner would ask them */
export function pillsFor(S) {
  const on = (t) => Object.values(S.cart[t]).some(Boolean);
  const key = (on('noExt') ? 'A' : '') + (on('withExt') ? 'B' : '') + (on('s2s') ? 'C' : '');
  const sets = {
    ABC: ['Atlas and Alpine each carry a capacity warning. Should I redirect their overflow or hold them and finalize everything else?', 'Harbor and Ridge appear in both the plans and the transfers. How much of the +$38.4K depends on running them together?'],
    AB: ['The 6 new stores add +$3.6K but have the least sales history. Should I keep them in the store-expansion plans or use existing stores only?', 'Cedar and Dune rely only on transfers. What happens to them if I hold the transfers today?'],
    AC: [`Atlas and Ridge are urgent ${MD[14]} styles in the store-expansion plans. What is the risk of leaving them out of today’s release?`, 'How do the existing-store plans and the store transfers work together on Harbor?'],
    BC: [`Harbor is an urgent ${MD[14]} style in the existing-store plans. What is the risk of leaving it out of today’s release?`, 'Should I use the 6 new stores if the transfers are also running?'],
    A: ['Alpine Fleece Vest is 12 units over capacity at Store 0213. Should I redirect to Store 0098, or hold it and finalize the 3 clean plans?', 'What would the 6 new stores add on top of the existing-store plans (+$3.6K)?'],
    B: ['Atlas Quilted Jacket is 18 units over capacity at Store 0087. Should I redirect the overflow to Store 0114 and finalize?', 'Why use the 6 new stores instead of existing stores only (+$3.6K difference)?'],
    C: ['Do all 8 receiving stores have enough full-price selling weeks left after 3-day transit?', 'What happens to Cedar and Dune if I do not finalize the transfers today?'],
    '': ['Which of the three groups should I start with if I only want to finalize one today?', `Which style-colors are the most urgent before the ${MD[14]} markdowns?`],
  };
  return sets[key] || sets.ABC;
}
Object.assign(ANSWERS, {
  'What happens if I finalize all three groups now?': 'Stock for the staged plans is released, the transfers become transfer orders, and I recompute sell-through on the final positions before telling MarkSmart anything. All three groups together add +$38.4K and take sell-through from 54.0% to 61.0%. Nothing is left in the queue.',
  'Can I finalize only part of this today and the rest later?': 'Yes. Finalize any mix of the three groups, or even part of a group, and the rest stays in the queue until the 6 PM cutoff. I will show you a short summary of what goes out and what is held before anything is committed.',
  'Should I hold Alpine and Atlas and finalize everything else?': `It is a safe route. Both carry a capacity warning (Alpine +12 units at Store 0213, Atlas +18 at Store 0087), and holding them costs about $8.2K today. Atlas is one of the urgent ${MD[14]} styles, so I would redirect its overflow instead if you can.`,
  'What happens if I finalize the plans and hold the transfers?': 'You finalize +$33.4K now and leave +$5.0K in the queue. Cedar and Dune are not touched, and Harbor and Ridge gain a little less. You can still finalize the transfers before the 6 PM cutoff.',
  'Can I finalize the transfers later today?': 'Yes. Held transfers stay in the queue until the 6 PM cutoff, and I will bring you back to them after this batch is on its way.',
  'Should I hold Alpine and Atlas and finalize the rest?': `It is a safe route. Both carry a capacity warning, and holding them costs about $8.2K today. Atlas is one of the urgent ${MD[14]} styles, so I would redirect its overflow instead if you can.`,
  'What happens if I finalize without the store-expansion plans?': `You finalize +$16.4K now (existing-store plans plus transfers) and leave +$22.0K in the queue. Atlas and Ridge, two urgent ${MD[14]} styles, would wait for a second pass.`,
  'Can I finalize the store-expansion plans later today?': 'Yes. They stay in the queue until the 6 PM cutoff, and you can finalize them in a second pass once this batch is moving.',
  'Should I hold Alpine and finalize the rest?': 'That is a clean choice. You hold +$2.7K and avoid the 12-unit overflow at Store 0213, and Alpine can still go later once the capacity question is settled.',
  'What happens if I finalize without the existing-store plans?': `You finalize +$27.0K now and leave +$11.4K in the queue. Harbor, one of the urgent ${MD[14]} styles, would wait for a second pass.`,
  'Can I finalize the existing-store plans later today?': 'Yes. They stay in the queue until the 6 PM cutoff.',
  'Should I redirect Atlas’s overflow and finalize?': `I would. Redirecting the 18 units keeps Atlas in this batch, the profit check still passes, and Atlas is one of the three urgent ${MD[14]} styles.`,
  'What happens if I finalize only the existing-store plans?': 'You finalize +$11.4K across 4 style-colors with no new stores. The store-expansion plans (+$22.0K) and the transfers (+$5.0K) stay in the queue until the 6 PM cutoff.',
  'Can I add the other two groups after this?': 'Yes. After this batch is finalized, I will bring you back to what is left, and the first group stays locked as finalized.',
  'Should I hold Alpine and finalize the 3 clean plans?': 'That is the lowest-risk start. You finalize +$8.7K now and hold Alpine until the capacity question is settled.',
  'What happens if I finalize only the store-expansion plans?': 'You finalize +$22.0K across 5 style-colors, including the 6 new stores. The existing-store plans and transfers stay in the queue until the 6 PM cutoff.',
  'What happens if I finalize only the transfers?': 'You finalize +$5.0K and move 360 units out of stores about to mark down. The allocation plans stay in the queue, and Harbor and Ridge gain a little less until they are added.',
  'Can I add the allocation plans after this?': 'Yes. They stay in the queue until the 6 PM cutoff, and you can finalize them in a second pass.',
  'Is it safe to move stock before the plans are final?': 'Yes. The transfers use stock already sitting in stores, so they do not depend on the plans. They just do more for Harbor and Ridge once the plans are added.',
  'Which group should I finalize first?': 'If you want the most value, the store-expansion plans (+$22.0K). If you want the safest move, the 3 clean existing-store plans (+$8.7K). Or stage all three and finalize together for +$38.4K.',
  'Can I finalize all three at once?': 'Yes. Choose Stage all three groups and finalize. All three together add +$38.4K and lift sell-through from 54.0% to 61.0%.',
  'Can I finalize part of a group?': 'Yes. Open the workspace and switch individual style-colors off. Anything you leave out stays on standard allocation and in the queue until the 6 PM cutoff.',

  'Should I release the Markdown-aware plans with or without the 6 new stores?': 'With the new stores, the plans add +$22.0K and reach 59.4% sell-through. Without them you keep +$18.4K and 58.1%. I would include them for Atlas and Ridge, where the gain is clearest, and use existing stores only on the rest. You can switch this in the workspace.',
  'What do all three groups deliver together compared with releasing them one at a time?': 'Together they add +$38.4K. On their own, the existing-store plans add +$11.4K, the store-expansion plans +$22.0K and the transfers +$5.0K. Running them together also helps Harbor and Ridge, which gain more when plans and transfers both apply.',
  'Which style-colors need a check before I release everything?': 'Two: Alpine Fleece Vest (12 units over capacity at Store 0213) and Atlas Quilted Jacket (18 units over at Store 0087). Everything else passes every check. You can redirect the overflow or hold those two and release the rest.',
  'How do plans and transfers work together on Harbor and Ridge?': 'The plan sends new stock to the best stores, and the transfers pull leftover stock out of stores about to mark down. Together they lift sell-through more than either alone, which is why MarkSmart can recommend a longer delay for them.',
  'What do I give up by holding the store transfers?': 'You give up +$5.0K. Cedar and Dune, which have no distribution-center stock, would not be touched at all, and Harbor and Ridge would improve a little less. The transfers can still be added before the 6 PM cutoff.',
  'Do the Markdown-aware plans still work well without the transfers?': 'Yes. The plans stand on their own and cover nine style-colors. For Harbor and Ridge, MarkSmart may suggest a shallower change than if the transfers also ran.',
  'Which style-colors depend on transfers the most?': 'Cedar Corduroy Overshirt and Dune Sherpa Jacket. They have no stock left at the distribution center, so transfers are the only way to move them before markdown.',
  'Can I add the transfers later today after releasing the plans?': 'Yes. After this release, the transfers stay in the queue until the 6 PM cutoff, and I will bring you back to them from the last screen or from the Home card.',
  'What do I give up by leaving out the store-expansion plans (+$22.0K)?': `You would leave five style-colors on standard allocation: Atlas, Ridge, Birch, Summit and Meridian. Atlas and Ridge are two of the three urgent ${MD[14]} styles, so that is the part I would think about most.`,
  'How do existing-store plans and transfers work together?': 'The plans rebalance stock inside stores that already carry the style, and the transfers move leftover stock out of stores about to mark down. Harbor and Trail appear in both, so they gain from the pairing.',
  'Which style-colors would still be untouched?': 'The five store-expansion styles, and Slate Merino Polo, which stays on standard allocation because its margin gain is too small.',
  'Can I add the store-expansion plans later today?': 'Yes. They stay in the queue until the 6 PM cutoff, so you can release them in a second pass once the first batch is on its way.',
  'What do I give up by leaving out the existing-store plans (+$11.4K)?': `Harbor, Coastal, Trail and Alpine stay on standard allocation. Harbor is one of the three urgent ${MD[14]} styles, so it is the one I would not leave out.`,
  'Should I use the 6 new stores if I am also running transfers?': 'Yes, they work well together. The transfers pull stock out of stores about to mark down, and the new stores give the plans somewhere healthy to put it.',
  'Which style-colors appear in both the plans and the transfers?': `Harbor and Ridge appear in both. They are also two of the three urgent ${MD[14]} styles, so they get the strongest combined lift.`,
  'Can I add the existing-store plans later today?': 'Yes. They stay in the queue until the 6 PM cutoff, so you can release them in a second pass.',
  'Why start with the existing-store plans?': 'They are the lowest-risk move: same stores, smarter quantities, and no new stores. Three of the four are clean, so this is the easiest place to build confidence.',
  'Should I hold Alpine and release the 3 clean plans?': 'That is a safe choice. You would release +$8.7K now and keep Alpine on standard allocation until the capacity question is settled. You give up about $2.7K today.',
  'What would the 6 new stores add on top (+$3.6K)?': 'They add +$3.6K of margin and about 1.3 points of sell-through, but they have the least sales history, so they are the part to look at most carefully.',
  'Why use the new stores instead of existing stores only?': 'They add +$3.6K of margin because they sell similar styles well and are not under markdown. The trade-off is less sales history, so treat them as medium confidence.',
  'Should I redirect Atlas’s 18 overflow units?': `I would. Redirecting to the next-best store keeps Atlas in the release, and Atlas is one of the three urgent ${MD[14]} styles. The profit check still passes after the redirect.`,
  'What am I leaving on the table by skipping the other two groups?': 'The existing-store plans (+$11.4K) and the transfers (+$5.0K). Both stay in the queue until the 6 PM cutoff, so you can add them later today.',
  'Why release the transfers on their own?': 'They have their own approval, and the stock is already in stores, so it lands quickly. They are also the only option for Cedar and Dune.',
  'What happens to Cedar and Dune if I wait?': 'Nothing moves for them. With no distribution-center stock, they stay in their markdown stores and sell down through the markdown. Each week of delay shortens the full-price runway at the receiving stores.',
  'Do the receiving stores have enough selling weeks left?': 'Yes. After 3-day transit they average 3.8 weeks of full-price selling, and every transfer was kept only if it arrived with runway left.',
  'Can I add the allocation plans later today?': 'Yes. They stay in the queue until the 6 PM cutoff, and I will bring you back to them after this batch is released.',
  'Which group should I start with?': 'The store-expansion plans hold the most value (+$22.0K), but the existing-store plans are the safest. If you want one click, the full optimal option stages all three.',
  'Which style-colors are the most urgent?': `Atlas, Harbor and Ridge mark down on ${MD[14]} and drive about 41% of the total gain, so they should come first.`,
  'What is the safest starting point?': 'The three clean existing-store plans (Harbor, Coastal, Trail) for +$8.7K. They need no new stores and carry no capacity warning.',
});

const alias = (n, o) => { ANSWERS[n] = ANSWERS[o]; };
ANSWERS['Atlas and Alpine each carry a capacity warning. Should I redirect their overflow or hold them and finalize everything else?'] = ANSWERS['Should I hold Alpine and Atlas and finalize everything else?'];
ANSWERS['Harbor and Ridge appear in both the plans and the transfers. How much of the +$38.4K depends on running them together?'] = 'A small share. Most of the +$38.4K comes from the allocation plans themselves. Running the plans and transfers together mainly lifts sell-through on Harbor and Ridge and lets MarkSmart recommend a longer delay for them.';
alias('The 6 new stores add +$3.6K but have the least sales history. Should I keep them in the store-expansion plans or use existing stores only?', 'Should I release the Markdown-aware plans with or without the 6 new stores?');
alias('Cedar and Dune rely only on transfers. What happens to them if I hold the transfers today?', 'What happens to Cedar and Dune if I wait?');
ANSWERS[`Atlas and Ridge are urgent ${MD[14]} styles in the store-expansion plans. What is the risk of leaving them out of today’s release?`] = `They would stay on standard allocation going into their ${MD[14]} markdown. Together they carry about +$10.3K (Atlas +$5.5K, Ridge +$4.8K), the biggest single thing you would leave behind. They stay in the queue until the 6 PM cutoff, so you can still add them.`;
alias('How do the existing-store plans and the store transfers work together on Harbor?', 'How do existing-store plans and transfers work together?');
ANSWERS[`Harbor is an urgent ${MD[14]} style in the existing-store plans. What is the risk of leaving it out of today’s release?`] = `Harbor (+$3.0K) would stay on standard allocation into its ${MD[14]} markdown, and it is one of the three styles that drive the most gain. It stays in the queue until the 6 PM cutoff, so you can still add it.`;
alias('Should I use the 6 new stores if the transfers are also running?', 'Should I use the 6 new stores if I am also running transfers?');
alias('Alpine Fleece Vest is 12 units over capacity at Store 0213. Should I redirect to Store 0098, or hold it and finalize the 3 clean plans?', 'Why is Alpine Fleece Vest over capacity by 12 units at Store 0213?');
alias('What would the 6 new stores add on top of the existing-store plans (+$3.6K)?', 'What would the 6 new stores add on top (+$3.6K)?');
alias('Atlas Quilted Jacket is 18 units over capacity at Store 0087. Should I redirect the overflow to Store 0114 and finalize?', 'What happens if we redirect Atlas Quilted Jacket’s 18 overflow units to Store 0114?');
alias('Why use the 6 new stores instead of existing stores only (+$3.6K difference)?', 'Why use the new stores instead of existing stores only?');
alias('Do all 8 receiving stores have enough full-price selling weeks left after 3-day transit?', 'Do all 8 receiving stores have enough full-price selling weeks left after 3-day transit?');
alias('What happens to Cedar and Dune if I do not finalize the transfers today?', 'What happens to Cedar and Dune if I wait?');
alias('Which of the three groups should I start with if I only want to finalize one today?', 'Which group should I finalize first?');
alias(`Which style-colors are the most urgent before the ${MD[14]} markdowns?`, 'Which style-colors are the most urgent?');

ANSWERS['Show what is being committed for each style-color'] = 'Each finalized style-color is committed on its own. Stock is released from the distribution center and store quantities are locked. Only then does its ST% unlock for recompute. The tracker on the right shows each one moving from In transit to Done.';

export const MSA = {
  'Explain why MarkSmart differs from Iris on Coastal and Summit': `MarkSmart applies its own rules, not just the sell-through gain. Coastal Rain Parka is tied to the ${MD[28]} season-end commitment, so its strategy stays as it is. Summit Anorak clears the clearance threshold at 50% sell-through, so its markdown is no longer needed and is cancelled. Iris follows MarkSmart’s decision on both.`,
  'Show which style-colors pass every MarkSmart rule': 'Seven of the nine pass every rule and match what Iris recommended. Coastal and Summit pass their rules but MarkSmart reaches a different decision. Ridge Down Vest crosses a promo event, so it goes to the owner with a note.',
  'Explain what happens to my existing strategies when I publish': 'You choose one of three options for each approved style-color. Discard old and create new retires the current v3 strategy and creates a fresh v4 with a new ID, which keeps the history clean. Update in place keeps the same strategy ID and moves it from v3 to v4. Keep v3 leaves it untouched. I recommend discarding and recreating, so the audit trail shows exactly what changed.',
  'Explain the difference between discarding old strategies and updating in place': 'Discarding retires the old strategy and starts a new one, so the old v3 stays in history as discarded and the new v4 has its own ID. Updating in place keeps one strategy and simply moves its version forward. I recommend discarding and recreating when dates or depth change, so the audit trail stays clear.',
};
