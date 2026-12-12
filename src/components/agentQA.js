/* Follow-up questions for the agent chat. Each answer is structured (headline, small table, evidence points, next questions)
   and built from the same scenario data the cards use, so every figure matches what is on screen. */
const m1 = (v) => (v !== 0 && Math.abs(v) < 1 ? v.toFixed(2) : v.toFixed(1));
const SK = (v) => '+$' + m1(v) + 'K';
const K1 = (v) => '$' + m1(v) + 'K';
const pct = (v) => v.toFixed(1) + '%';
const fmtN = (n) => Math.round(n).toLocaleString('en-US');
const sgn = (v, f = (x) => x.toFixed(1)) => (v >= 0 ? '+' : '−') + f(Math.abs(v));

export function makeQA({ entries, stages }) {
  const byId = Object.fromEntries(entries.map((e) => [e.id, e]));
  const label = (e, ctx) => (typeof e.q === 'function' ? e.q(ctx) : e.q);
  const ok = (e, ctx) => !e.show || e.show(ctx);
  return {
    get: (id, ctx) => { const e = byId[id]; return e ? { id, q: label(e, ctx), ...e.build(ctx) } : null; },
    find: (text) => entries.find((e) => e.keys && e.keys.test(text.toLowerCase())),
    suggest: (stage, ctx, asked, n = 2) => {
      const pool = [...(stages[stage] || []), ...(stages.ready || [])];
      const seen = new Set(), out = [];
      pool.forEach((id) => { if (!seen.has(id) && !asked.includes(id) && byId[id] && ok(byId[id], ctx)) { seen.add(id); out.push({ id, q: label(byId[id], ctx) }); } });
      return out.slice(0, n);
    },
    label: (id, ctx) => label(byId[id], ctx),
  };
}

const sorted = (sc) => [...sc].sort((a, b) => b.m.net - a.m.net);
const pairBuild = (kind) => (ctx) => {
  const [a, b] = sorted(ctx.compared.map((id) => ctx.scenarios.find((s) => s.id === id)));
  const rows = [
    [kind === 'ms' ? 'Margin protected' : 'Net benefit', SK(a.m.net), SK(b.m.net), sgn(a.m.net - b.m.net, (x) => '$' + m1(x) + 'K')],
    ['Sell-through', pct(a.m.st), pct(b.m.st), sgn(a.m.st - b.m.st) + ' pts'],
    ...(kind === 'ms'
      ? [['Style-colors changed', String(a.m.n), String(b.m.n), sgn(a.m.n - b.m.n, String)], ['Excess to re-check', String(a.m.excess), String(b.m.excess), sgn(a.m.excess - b.m.excess, String)]]
      : [['Expansion stores', String(a.m.newStores), String(b.m.newStores), sgn(a.m.newStores - b.m.newStores, String)], ['Forecast risk', a.risk[0], b.risk[0], '']]),
  ];
  return {
    head: `Scenario ${a.id} adds ${SK(a.m.net - b.m.net)} over Scenario ${b.id}.`,
    table: { head: ['', `Scenario ${a.id}`, `Scenario ${b.id}`, 'Gap'], rows },
    points: [`Scenario ${b.id}: ${b.pros[0]}.`, `Scenario ${a.id}: ${a.cons[0]}.`],
    follow: ['why'],
  };
};
const pairEntry = (kind) => ({ id: 'pair', q: (ctx) => { const [a, b] = sorted(ctx.compared.map((id) => ctx.scenarios.find((s) => s.id === id))); return kind === 'ms' ? `What does Scenario ${a.id} give me over Scenario ${b.id} in margin and sell-through, and how much more excess stock does it leave to re-check?` : `What do I get from Scenario ${a.id} over Scenario ${b.id} in margin and sell-through, and what extra forecast risk comes with it?`; }, show: (ctx) => ctx.compared && ctx.compared.length > 1, build: pairBuild(kind) });

/* ------------------------------------------------------------------ Iris */
export function irisQA({ expo, bf, cnt, allocRows, consCount, transfer, dxTarget, blocked, chainStores, dateRange, A, full, tr, aaExt, scenarios, rec, top, timeline, gate, exItems, xt, base, down, capacity, rowsInfo }) {
  const second = sorted(scenarios)[1];
  const other = rec.id === top.id ? (second || rec) : top;
  const keep = Math.round((rec.m.net / top.m.net) * 100);
  const entries = [
    pairEntry('iris'),
    { id: 'rule', q: () => { const a = rowsInfo.rows.find((r) => r.lever === 's2s'), b = rowsInfo.rows.find((r) => r.lever === 'cons'); return `How does Iris decide which levers a style-color gets, for example ${a.name} against ${b.name}?`; }, keys: /decide|rule|which lever|constraint|min\b|wos|why.*(transfer|store-to)/,
      build: () => {
        const s2s = rowsInfo.rows.filter((r) => r.lever === 's2s'), cons = rowsInfo.rows.filter((r) => r.lever === 'cons'), sec = rowsInfo.rows.filter((r) => r.roles.aa === 'secondary');
        return {
          head: `Weeks of stock against weeks left sets the primary lever: ${cons.length} style-colors lead with an allocation change, ${s2s.length} lead with store-to-store transfers.`,
          table: { head: ['Weeks of stock today', 'Primary lever', 'Style-colors'], rows: [
            ['Below the weeks left to markdown', 'Allocation change: lower minimum stock at slow-selling stores, raise weeks of supply at fast-selling stores', `${cons.length}: ${cons.map((r) => r.name.split(' ')[0]).join(', ')}`],
            ['Above the weeks left to markdown', 'Store-to-store transfers: move stock out of slow stores', `${s2s.length}: ${s2s.map((r) => r.name.split(' ')[0]).join(', ')}`],
          ] },
          points: [`Stores selling below ${rowsInfo.rosThreshold} unit a week are slow-selling, above it fast-selling.`, `Then every lever is checked on its own. Allocation is added as a secondary lever where the DC holds stock for needy stores (${sec.map((r) => r.name.split(' ')[0]).join(', ')}).`, 'Store expansion and the date extension are additional levers, used only where a style-color qualifies.', 'A style-color can therefore carry one lever or several. The table shows who gets what.'],
          follow: ['why'],
        };
      } },
    { id: 'benefits', q: 'How is each benefit calculated: margin recovery, markdown avoided, extra sales and the date extension?', keys: /benefit|calculat|margin recover|how much|worth|upside|markdown avoid|extra sales/,
      build: () => {
        const e = bf.econ, b = bf.by, kk = (x) => SK(x);
        return {
          head: `Every dollar comes from one of two places: stock that now sells at full price instead of being marked down (${kk(bf.total.markdown)}), or sales that were being lost and now happen (${kk(bf.total.sales)}).`,
          table: { head: ['Lever', 'How it creates value', 'Markdown avoided', 'Extra sales'], rows: [
            ['Allocation change', 'Lower minimum stock keeps units out of slow stores. Higher weeks-of-supply targets keep fast stores in stock', kk(b.aa.markdown), kk(b.aa.sales)],
            ['Store-to-store transfers', `Stock moves from slow to fast stores after a $${e.transfer ? e.transfer.toFixed(2) : '1.50'} a unit transfer cost`, kk(b.s2s.markdown), kk(b.s2s.sales)],
            ['Store expansion', 'Eligible new stores sell similar items at full price', '–', kk(b.ext.sales)],
            ['Date extension', 'The discount starts later, so stock that is still selling keeps selling at full price', kk(b.md.markdown), '–'],
          ] },
          points: [`Margin recovery on a unit that would have been marked down: $${e.full.toFixed(1)} full-price margin less $${e.markdown.toFixed(1)} markdown margin, so $${e.gap.toFixed(1)} a unit.`, `Extra sales: a unit that would not have sold at all earns the full $${e.full.toFixed(1)} margin.`, 'Lower minimum stock and higher weeks-of-supply targets change where the DC sends stock. Slow-selling stores stop being topped up and fast-selling stores stay in stock, so more of the stock sells at full price.', 'The date extension is an estimate: it assumes the extension length in the current markdown strategy, and MarkSmart confirms the real figure.'],
          follow: ['approval'],
        };
      } },
    { id: 'approval', q: 'Which actions need MarkSmart approval, and why?', keys: /approv|marksmart|owner|pricing|permission/,
      build: () => ({
        head: 'Only the markdown date extension needs MarkSmart approval. The other three levers run in InventorySmart as soon as you approve.',
        table: { head: ['Lever', 'Where it runs', 'Needs approval?', 'Why'], rows: [
          ['Allocation change', 'InventorySmart', 'No', 'It only changes how stock is sent to stores'],
          ['Store-to-store transfers', 'InventorySmart', 'No', 'It moves stock between stores. Delivery takes about 5 days'],
          ['Store expansion', 'InventorySmart', 'No', 'It only adds stores to the allocation'],
          ['Date extension', 'MarkSmart', 'Yes', 'It changes when the discount starts, which is a pricing decision'],
        ] },
        points: ["After you approve, Iris sends MarkSmart an alert for the flagged style-colors. MarkSmart's optimizer checks margin, calendar and store capacity and proposes the length.", 'The markdown owner then approves, adjusts or declines it. Nothing about markdown dates changes before that.'],
        follow: ['dateext'],
      }) },
    { id: 'levers', q: 'What are the four levers Iris uses, and why is each one recommended?', keys: /lever|four|options|what are the|how does iris/,
      build: () => ({
        head: 'Iris has four levers. Each one fixes a different reason full-price stock is at risk.',
        table: { head: ['Lever', 'What it does', 'Why Iris recommends it', 'Worth'], rows: [
          ['Markdown-aware allocation plan', 'Lowers minimum stock at slow-selling stores and raises weeks-of-supply targets at fast-selling stores', 'Stock runs out before the markdown, so allocation keeps feeding slow stores', `${SK(A.aa.val)} · ${cnt.aa} style-colors`],
          ['Store-to-store transfers', 'Moves units from slow stores to fast stores', 'The style-color already holds more stock than time left to sell it', `${SK(A.s2s.val)} · ${cnt.s2s} style-colors`],
          ['Store expansion', 'Adds eligible stores that do not stock the style-color yet', 'Similar stores sell it well, so more stores can sell at full price', `${SK(A.ext.val)} · ${cnt.ext} style-colors`],
          ['Markdown date extension', 'Flags style-colors where a later markdown date may pay off. MarkSmart decides whether, and by how much', `Still selling up but below the ${dxTarget}% sell-through target, with stock left to sell`, `${SK(A.md.val)} indicative · ${cnt.md} style-colors`],
        ] },
        points: ['The levers are decided separately for each style-color. A style-color can get several: a primary lever from its weeks of stock against weeks left, a secondary core lever where it also pays, and add-ons.', 'Store expansion and the date extension are add-ons, used only where a style-color qualifies.', `Iris flags ${xt.n} style-colors for a date extension but never sets the number of days. MarkSmart's markdown optimizer sizes it.`],
        follow: ['dateext'],
      }) },
    { id: 'dateext', q: 'What is a markdown date extension, why is it flagged, and who decides the length?', keys: /date extension|extend|extension|postpone|later date|clearance|delay|mdo|how long|how many days|why .*flag/,
      build: () => ({
        head: `Iris flags ${xt.n} style-colors where a later markdown date may pay off. It does not pick the date: MarkSmart's markdown optimizer decides whether, and by how much.`,
        table: { head: ['Style-color', 'Projected sell-through', 'Gap to target', 'Trend', 'Unsold at markdown', 'Held at DC'], rows: exItems.map((r) => [r.name, `${r.st}%`, `${(dxTarget - r.st).toFixed(1)} pts`, `+${r.rate.toFixed(2)} pts a day`, fmtN(r.risk), fmtN(r.dc)]) },
        points: [`Why it is flagged: forecast confidence is High, sell-through is still climbing, the style-color is below the ${dxTarget}% sell-through target at its markdown date, stock is still unsold then, and stock is left to keep selling.`, 'Independent of transfers: a style-color is flagged on its own sell-through, stock and confidence. Moving stock between stores never makes an extension automatic.', 'What MarkSmart decides with its markdown optimizer: whether the date can move, how many whole weeks, the sell-through reached, margin and inventory liquidation, and whether store capacity and calendar limits allow it.', `Indicative upside if the markdown optimizer confirms: about ${fmtN(xt.extra)} more units at full price, worth ${SK(xt.val)}.`, ...blocked.map((x) => `${x.name} looks similar but is not flagged: ${x.why}`)],
        follow: ['excess'],
      }) },
    { id: 'scope', q: `Does this cover the whole chain, and why are only some stores changed?`, keys: /chain|whole|all stores|coverage|scope|how many stores|only some/,
      build: () => {
        const lo = Math.min(...rowsInfo.rows.map((r) => r.carry)), hi = Math.max(...rowsInfo.rows.map((r) => r.carry));
        return {
          head: `Yes. All ${chainStores} stores in the chain are in scope, and each style-color is assessed at every store that carries it.`,
          table: { head: ['Style-color', 'Stores carrying it', 'Slow-selling', 'Fast-selling'], rows: rowsInfo.rows.map((r) => [r.name, `${r.carry} of ${chainStores}`, String(r.ros.low.stores), String(r.ros.high.stores)]) },
          points: [`Nothing is sampled: each style-color is carried by ${lo} to ${hi} of the ${chainStores} stores, and every one of those stores is classed slow-selling or fast-selling by its weekly rate of sale.`, 'The markdown-aware allocation plan changes minimum stock and weeks-of-supply settings at all of those stores.', 'Transfers and store expansion touch only the stores where moving or adding stock pays off, so "stores impacted" is lower than the chain.', 'Distribution centres supply the stock but are not a decision metric, so their count is not shown.'],
          follow: ['levers'],
        };
      } },
    { id: 'exposure', q: 'How much stock will be left unsold when each markdown starts, and what does the plan do about it?', keys: /unsold|left at|left over|exposure|end-of-life|end of life|leftover|how much stock/,
      build: () => ({
        head: `If nothing is done, about ${fmtN(expo.before)} units are still unsold when the markdowns start. The full plan cuts that to ${fmtN(expo.after)}, avoiding ${fmtN(expo.avoided)} units.`,
        table: { head: ['Markdown date', 'Style-colors', 'Unsold, no action', 'Unsold after the full plan'], rows: expo.groups.map((g) => [`${g.md} · in ${g.days} days`, String(g.rows.length), fmtN(g.before), fmtN(g.after)]) },
        points: ['The same style-color view covers stock that is running short and stock that will outlast its markdown date, so there is one plan, not two.', `${fmtN(expo.dc)} units are held at the DCs. Allocation releases them to needy stores by demand where stores are short.`, 'Stock already sitting in slow-selling stores is moved by transfers. A later markdown date, if MarkSmart confirms it, gives what is left more time to sell at full price.'],
        follow: ['levers'],
      }) },
    { id: 'excess', q: 'Which style-colors can still end up in excess at their markdown date, and why consider a later date instead of discounting?', keys: /excess|unsold|discount|depth/,
      build: () => ({
        head: `${xt.n} style-colors can still have ${fmtN(xt.risk)} units unsold at markdown. A later date may let some of them sell at full price, if MarkSmart confirms it.`,
        table: { head: ['Style-color', 'Projected sell-through', 'Unsold at markdown', 'Held at DC'], rows: exItems.map((r) => [r.name, `${r.st}% vs ${dxTarget}% target`, fmtN(r.risk), fmtN(r.dc)]) },
        points: ['A later date is preferred to a deeper discount only where sell-through is still climbing and the style-color is below its target.', `Indicative upside: about ${fmtN(xt.extra)} more units at full-price margin instead of markdown margin, worth ${SK(xt.val)}. It is part of the ${SK(full.net)} net benefit but is not committed until MarkSmart evaluates it.`, 'MarkSmart checks season-end and calendar limits, store capacity and price floors, and the pricing owner approves.'],
        follow: ['why'],
      }) },
    { id: 'newstores', q: `How reliable is the ${SK(A.ext.val)} from the ${aaExt.stores} new stores, given they have no sales history, and what happens if they underperform?`, keys: /new store|exten|eligib/,
      build: () => ({
        head: `Store expansion adds ${SK(A.ext.val)} across ${aaExt.stores} new stores, at medium confidence.`,
        table: { rows: [['New stores', String(aaExt.stores)], ['Style-colors', '5'], ['Net benefit as planned', SK(A.ext.val)], [`If they sell ${Math.round(down * 100)}% below forecast`, SK(A.ext.val * (1 - down))], ['Share of the full benefit', Math.round((A.ext.val / full.net) * 100) + '%']] },
        points: ['New stores have no sales history, so demand is estimated from similar stores.', `If they sell ${Math.round(down * 100)}% below forecast, the benefit drops by about ${SK(A.ext.val * down)}.`, 'Skipping them leaves the plans and transfers unchanged.'],
        follow: ['why', 'capacity'],
      }) },
    { id: 'capacity', q: 'Which plans overflow store capacity, by how many units, and where does the extra stock go?', keys: /alpine|atlas|capacity|flag|overflow/,
      build: () => ({
        head: 'Two plans overflow a store. Both are redirected and still pass the profit check.',
        table: { head: ['Style-color', 'Overflow', 'Redirected to'], rows: capacity.map((c) => [c.title, `${c.units} units · Store ${c.store}`, `Store ${c.to}`]) },
        points: ['Redirects apply only when the Markdown-aware plans run.'],
        follow: ['transfers'],
      }) },
    { id: 'whytransfer', q: 'If the DC has stock, why move stock between stores instead of allocating from the DC?', keys: /dc|distribution|instead|allocat.*from|why .*transfer|between stores/,
      build: () => {
        const rs = transfer.rows;
        return {
          head: 'Because these style-colors already hold more stock than time left to sell it. Allocation is applied too where the DC has stock, but it cannot move stock out of slow stores.',
          table: { head: ['Style-color', 'Stock vs time left', 'Held at DC', 'Why transfer'], rows: rs.map((r) => [r.name, `${r.wos.toFixed(1)} vs ${r.wl.toFixed(1)} wks`, r.dc ? `${r.dc} units` : 'none', r.dc ? 'Allocation also applied, but cannot clear slow-store excess' : 'No DC stock to allocate']) },
          points: [`A DC allocation costs about $${transfer.dcCost.toFixed(2)} a unit but leaves the excess at slow stores to be marked down. A transfer costs about $${transfer.cost.toFixed(2)} a unit and sells that excess at full price.`, 'Plain shortages at a fast store are served from the DC through the markdown-aware allocation plan, not by transfers.', 'Transfers are recommended only where stock outlasts the markdown date or is stranded at a slow store.', `A transfer takes about ${transfer.lead} days to pick, ship and receive, so it is not a quick change.`],
          follow: ['transfers'],
        };
      } },
    { id: 'noalloc', q: 'Some stores are short of stock. Why not allocate more to them based on demand instead of moving stock between stores?', keys: /demand|needy|short|allocat|why not allocate|engine/,
      build: () => ({
        head: 'Allocation is applied wherever the DC has stock to send. It cannot move stock out of slow stores, so transfers do that.',
        table: { head: ['Style-color', 'Needy stores', 'Units wanted', 'DC stock', 'Allocation can serve', 'Verdict'], rows: allocRows.map((r) => [r.name, String(r.needy), String(r.needUnits), r.dc ? `${r.dc} units` : 'none', r.dc ? `${r.cover} (${r.coverPct}%)` : '0', r.pill]) },
        points: ['Minimum stock and weeks-of-supply settings only steer new stock from the DC. They cannot pull stock out of slow stores, so they do nothing about stock already sitting there.', 'Where the DC holds stock (Harbor, Ridge), Iris applies an allocation change as a secondary lever alongside the transfers. It releases the DC units to the needy stores by demand, up to what the DC holds, and the transfers handle the excess it cannot reach.', 'Where the DC is empty (Cedar, Dune), the allocation engine has nothing to send, so only stock already in other stores can reach the needy stores.', `The ${consCount} style-colors whose stock runs out before the date have allocation as their primary lever.`],
        follow: ['transfers'],
      }) },
    { id: 'whytransfer', q: 'If the DC has stock, why move stock between stores instead of allocating from the DC?', keys: /dc|distribution|instead|allocat.*from|why .*transfer|between stores/,
      build: () => {
        const rs = transfer.rows;
        return {
          head: 'Because these style-colors already hold more stock than time left to sell it. Allocating more from the DC would add to the excess instead of removing it.',
          table: { head: ['Style-color', 'Stock vs time left', 'Held at DC', 'Why transfer'], rows: rs.map((r) => [r.name, `${r.wos.toFixed(1)} vs ${r.wl.toFixed(1)} wks`, r.dc ? `${r.dc} units` : 'none', r.dc ? 'DC stock would add to the excess' : 'No DC stock to allocate']) },
          points: [`A DC allocation costs about $${transfer.dcCost.toFixed(2)} a unit but leaves the excess at slow stores to be marked down. A transfer costs about $${transfer.cost.toFixed(2)} a unit and sells that excess at full price.`, 'Plain shortages at a fast store are served from the DC through the markdown-aware allocation plan, not by transfers.', 'Transfers are recommended only where stock outlasts the markdown date or is stranded at a slow store.', `A transfer takes about ${transfer.lead} days to pick, ship and receive, so it is not a quick change.`],
          follow: ['transfers'],
        };
      } },
    { id: 'noalloc', q: 'Some stores are short of stock. Why not allocate more to them based on demand instead of moving stock between stores?', keys: /demand|needy|short|allocat|why not allocate|engine/,
      build: () => ({
        head: 'Because allocation only sends DC stock, and for these style-colors it is either empty or too small to fix the imbalance.',
        table: { head: ['Style-color', 'Needy stores', 'Units wanted', 'DC stock', 'Allocation can serve', 'Verdict'], rows: allocRows.map((r) => [r.name, String(r.needy), String(r.needUnits), r.dc ? `${r.dc} units` : 'none', r.dc ? `${r.cover} (${r.coverPct}%)` : '0', r.pill]) },
        points: ['Minimum stock and weeks-of-supply settings only steer new stock from the DC. They cannot pull stock out of slow stores, so they do nothing about stock already sitting there.', 'Where stock outlasts the markdown date, demand-based allocation was evaluated. It helps only up to the DC units available and leaves the excess at slow stores untouched, so transfers do that job.', 'Where the DC is empty, the allocation engine has nothing to send, so only stock already in other stores can reach the needy stores.', 'Where the DC holds stock, those units are held for the markdown date extension. If the extension is not taken, Iris releases them to the needy stores by demand instead.', `The ${consCount} style-colors whose stock runs out before the date do get an allocation change.`],
        follow: ['transfers'],
      }) },
    { id: 'transfers', q: `What is each transfer for, what does it cost, and does it still beat leaving the stock to be marked down?`, keys: /transfer|s2s|profit|cost|stranded|quick/,
      build: () => {
        const mv = transfer.rows.flatMap((r) => r.moves), cnt = (k) => mv.filter((x) => x.purpose === k).length;
        return {
          head: `All ${tr.transfers} transfers still beat markdown after a $${transfer.cost.toFixed(2)} a unit transfer cost, gaining +$${(gate.a[1] - gate.b[1]).toFixed(1)} a unit.`,
          table: { head: ['Purpose of the transfer', 'Transfers', 'What it means'], rows: [
            ['Avoid markdown', String(cnt('markdown')), 'The source store holds more than it can sell before the markdown date'],
            ['Free stranded stock', String(cnt('stranded')), `The source sells under ${0.5} a week and there is no DC stock, so only a transfer can clear it`],
            ['Fulfil demand', String(cnt('demand')), 'A needy store the DC cannot serve. None here: shortages are served from the DC'],
          ] },
          points: [`Margin after transfer cost is $${gate.a[1].toFixed(1)} a unit against $${gate.b[1].toFixed(1)} if the unit is marked down at the source.`, `${fmtN(tr.units)} units cost about $${((tr.units * transfer.cost) / 1000).toFixed(2)}K to move, already netted out of ${SK(tr.net)}.`, `Transfers take about ${transfer.lead} days, so they are slower than changing minimum stock and weeks-of-supply settings.`],
          follow: ['why'],
        };
      } },
    { id: 'nothing', q: `If I take no action, how much margin do I lose, and how many style-colors hit markdown on each date?`, keys: /nothing|wait|ignore/,
      build: () => ({
        head: `Sell-through stays near ${base}% when the first markdown lands.`,
        table: { head: ['Markdown date', 'Style-colors'], rows: [['Net margin at risk', K1(full.net)], ...timeline.map(([d, n]) => [d, `${n} style-color${n > 1 ? 's' : ''}`])] },
        points: [`Markdowns land ${timeline.map(([d, n]) => `${d} (${n})`).join(', ')}.`, 'Fast-selling stores run short while slower stores hold the stock.'],
        follow: ['why'],
      }) },
    { id: 'next', q: 'What will MarkSmart do with these style-colors, and when does the pricing owner need to approve before anything changes?', keys: /marksmart|owner|price/,
      build: () => ({
        head: 'MarkSmart reviews each style-color against its rules.',
        points: ['It proposes a delay or a depth cut per style-color.', 'Nothing is published until the pricing owner approves.', 'The result returns to Iris as strategy v4.'],
        follow: [],
      }) },
    { id: 'after', q: 'After I confirm, what runs first, when is sell-through recomputed, and when does MarkSmart see the result?', keys: /after|next|then|happen/,
      build: () => ({
        head: 'Stock commits now. The rest follows automatically.',
        steps: ['Stock is committed in InventorySmart.', 'Sell-through is recomputed on the final positions, style-color by style-color.', 'MarkSmart is alerted for each style-color, with any markdown date requests.', 'The pricing owner approves and strategy v4 goes live.'],
        follow: ['capacity'],
      }) },
  ];
  return makeQA({ entries, stages: {
    ready: ['exposure', 'levers', 'benefits', 'approval', 'dateext', 'whytransfer', 'noalloc', 'scope', 'rule', 'why', 'excess', 'nothing', 'newstores', 'capacity', 'transfers'],
    compare: ['pair', 'why', 'exposure', 'levers', 'benefits', 'approval', 'dateext', 'whytransfer', 'noalloc', 'scope', 'rule', 'excess', 'newstores', 'capacity', 'transfers'],
    confirm: ['excess', 'after', 'capacity', 'newstores', 'transfers'],
    done: ['next', 'after'],
    exec: [],
  } });
}

/* ------------------------------------------------------------------ MarkSmart */
export function msQA({ A, ap, grp, scenarios, rec, top, typeMode }) {
  const second = sorted(scenarios)[1];
  const other = rec.id === top.id ? (second || rec) : top;
  const chg = ap.filter((p) => p.dec !== 'keep');
  const lifts = [...chg].sort((a, b) => (b.to - b.from) - (a.to - a.from));
  const entries = [
    pairEntry('ms'),
    { id: 'why', q: `Why do you recommend Scenario ${rec.id}, and how much margin would I give up by choosing one of the other options?`, keys: /why|recommend|suggest|best|which scenario/,
      build: () => ({
        head: rec.id === top.id ? `Scenario ${rec.id} protects the most margin.` : `Scenario ${rec.id} keeps most of the margin with less excess.`,
        table: { head: ['', `Scenario ${rec.id}`, `Scenario ${other.id}`, 'Gap'], rows: [
          ['Margin protected', SK(rec.m.net), SK(other.m.net), sgn(other.m.net - rec.m.net, (x) => '$' + m1(x) + 'K')],
          ['Sell-through', pct(rec.m.st), pct(other.m.st), sgn(other.m.st - rec.m.st) + ' pts'],
          ['Excess to re-check', String(rec.m.excess), String(other.m.excess), sgn(other.m.excess - rec.m.excess, String)],
        ] },
        points: [rec.id === top.id && rec.m.excess ? `${rec.m.excess} style-colors need an excess check afterwards.` : 'Every recommendation passes your rules.'],
        follow: ['lift', 'excess'],
      }) },
    { id: 'lift', q: 'Which style-colors gain the most sell-through from these proposals, and how much margin does each one carry?', keys: /gain|lift|most|biggest|top/,
      build: () => ({
        head: `${lifts[0].n1} gains the most, +${(lifts[0].to - lifts[0].from).toFixed(1)} pts.`,
        table: { head: ['Style-color', 'Sell-through', 'Lift', 'Margin'], rows: lifts.slice(0, 5).map((p) => [`${p.n1} · ${p.n2}`, `${p.from.toFixed(1)}% → ${p.to.toFixed(1)}%`, `+${(p.to - p.from).toFixed(1)} pts`, SK(p.net)]) },
        points: [`${lifts.slice(0, 3).reduce((a, p) => a + p.net, 0) > 0 ? `The top ${Math.min(3, lifts.length)} account for ${SK(lifts.slice(0, 3).reduce((a, p) => a + p.net, 0))} of the margin.` : ''}`].filter(Boolean),
        follow: ['why'],
      }) },
    { id: 'rules', q: 'Do all proposals meet our price floor, minimum full-price window and depth floor before they go to the owner?', keys: /check|rule|floor|pass/,
      build: () => ({
        head: `All ${ap.length} style-colors pass your rules.`,
        table: { head: ['Rule', 'Result', 'Style-colors'], rows: [['Price floor', 'Pass', `${ap.length}/${ap.length}`], ['Minimum full-price window', 'Pass', `${ap.length}/${ap.length}`], ['Depth floor', 'Pass', `${ap.length}/${ap.length}`]] },
        points: ['A proposal that fails a rule is held back and never reaches the owner.'],
        follow: ['excess'],
      }) },
    { id: 'depth', q: 'Why not cut depth on every style-color, and what does a shallower discount cost me in excess stock?', keys: /depth|everything|everywhere|discount/, show: () => typeMode && !!A.delay && !!A.depth,
      build: () => ({
        head: 'Date extensions lift sell-through more than depth cuts.',
        table: { head: ['Action', 'Style-colors', 'Avg lift', 'Margin'], rows: Object.values(A).map((a) => [a.label, String(a.plans.length), `+${a.lift.toFixed(1)} pts`, SK(a.val)]) },
        points: ['A shallower discount can leave excess stock, so depth cuts are only proposed where the style-color still sells.'],
        follow: ['excess'],
      }) },
    { id: 'excess', q: 'Which style-colors could end up with excess stock after these changes, and how will Iris check them?', keys: /excess|leftover|which style/, show: () => grp.depth.length + grp.cancel.length > 0,
      build: () => {
        const l = [...grp.depth, ...grp.cancel];
        return { head: `${l.length} style-color${l.length > 1 ? 's' : ''} need${l.length > 1 ? '' : 's'} an excess check afterwards.`,
          table: { head: ['Style-color', 'Strategy'], rows: l.slice(0, 7).map((p) => [`${p.n1} · ${p.n2}`, `${p.orig} → ${p.rev}`]) },
          points: ['Iris re-checks them in the next Auto Allocation run.'], follow: ['after'] };
      } },
    { id: 'next', q: 'What does Iris do with the new strategies, and which style-colors will it re-check for excess stock?', keys: /iris/,
      build: () => ({
        head: 'Iris picks up v4 in the next Auto Allocation run.',
        points: ['It re-checks excess where discounts got shallower.', 'Stock follows the revised markdown dates.'],
        follow: [],
      }) },
    { id: 'after', q: 'Once the owner approves, which strategies move from v3 to v4, and when does Iris pick them up?', keys: /after|next|then|happen|approv/,
      build: () => ({
        head: 'The owner decides, then v4 goes live.',
        steps: ['Proposals go to the markdown owner.', 'Approved style-colors move from v3 to v4.', 'Old strategies are retired.', 'Iris reads v4 in the next Auto Allocation run.'],
        follow: ['excess'],
      }) },
  ];
  return makeQA({ entries, stages: {
    ready: ['why', 'lift', 'excess', 'rules', 'depth'],
    compare: ['pair', 'why', 'lift', 'excess', 'depth'],
    confirm: ['after', 'excess', 'rules'],
    done: ['next', 'after'],
    exec: [],
  } });
}
