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
      : [['New stores', String(a.m.newStores), String(b.m.newStores), sgn(a.m.newStores - b.m.newStores, String)], ['Forecast risk', a.risk[0], b.risk[0], '']]),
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
export function irisQA({ A, full, tr, aaExt, scenarios, rec, top, timeline, gate, exItems, xt, base, down, capacity, rowsInfo }) {
  const second = sorted(scenarios)[1];
  const other = rec.id === top.id ? (second || rec) : top;
  const keep = Math.round((rec.m.net / top.m.net) * 100);
  const entries = [
    pairEntry('iris'),
    { id: 'rule', q: () => { const a = rowsInfo.rows.find((r) => r.lever === 's2s'), b = rowsInfo.rows.find((r) => r.lever === 'cons'); return `How do you decide between store-to-store and an MD-aware plan for each style-color, for example ${a.name} against ${b.name}?`; }, keys: /decide|rule|store-to-store|constraint|min\b|wos|why.*(transfer|store-to)/,
      build: () => {
        const s2s = rowsInfo.rows.filter((r) => r.lever === 's2s'), cons = rowsInfo.rows.filter((r) => r.lever === 'cons');
        return {
          head: `Weeks of supply against weeks left decides it: ${s2s.length} style-colors get store-to-store, ${cons.length} get an MD-aware plan.`,
          table: { head: ['On-hand WOS today', 'Primary lever', 'Style-colors'], rows: [
            ['Above the weeks left to markdown', 'Store-to-store: stock already outlasts the date', `${s2s.length}: ${s2s.map((r) => r.name.split(' ')[0]).join(', ')}`],
            ['Below the weeks left to markdown', 'MD-aware plan: lower Min on Low-ROS stores, raise WOS on High-ROS stores', `${cons.length}: ${cons.map((r) => r.name.split(' ')[0]).join(', ')}`],
          ] },
          points: [`Stores selling below ${rowsInfo.rosThreshold} unit a week are Low-ROS, above it High-ROS.`, 'If stock already outlasts the date, allocation cannot fix it, so stock moves from slow stores to fast ones.', 'If stock runs out first, allocation keeps triggering, so Min and WOS are set to stop it feeding slow stores.', 'Store extension and the date extension are add-ons, only where a style qualifies.'],
          follow: ['why'],
        };
      } },
    { id: 'why', q: rec.id === top.id ? `Why do you recommend Scenario ${rec.id}, and how does it compare with the next best option on margin and risk?` : `Scenario ${rec.id} keeps ${keep}% of the benefit. Why do you recommend it over Scenario ${top.id}, and what exactly would I give up?`, keys: /why|recommend|suggest|best|which/,
      build: () => ({
        head: rec.id === top.id ? `Scenario ${rec.id} has the highest benefit.` : `Scenario ${rec.id} keeps ${keep}% of the benefit at lower risk.`,
        table: { head: ['', `Scenario ${rec.id}`, `Scenario ${other.id}`, 'Gap'], rows: [
          ['Net benefit', SK(rec.m.net), SK(other.m.net), sgn(other.m.net - rec.m.net, (x) => '$' + m1(x) + 'K')],
          ['Sell-through', pct(rec.m.st), pct(other.m.st), sgn(other.m.st - rec.m.st) + ' pts'],
          ['New stores', String(rec.m.newStores), String(other.m.newStores), sgn(other.m.newStores - rec.m.newStores, String)],
          ['Forecast risk', rec.risk[0], other.risk[0], ''],
        ] },
        points: rec.id === top.id
          ? ['Every action passes its check.', 'New stores carry medium forecast confidence.']
          : [`Scenario ${other.id} adds ${SK(other.m.net - rec.m.net)} but depends on ${aaExt.stores} new stores with medium forecast confidence.`, 'Both scenarios run the same plans and transfers.'],
        follow: ['newstores', 'nothing'],
      }) },
    { id: 'excess', q: 'Which style-colors can still end up in excess at their markdown date, and why extend those dates instead of discounting?', keys: /excess|extend|extension of|markdown date|delay|postpone/,
      build: () => ({
        head: `${xt.n} style-colors can still have ${fmtN(xt.risk)} units unsold at markdown. A later date puts about ${fmtN(xt.extra)} of them on sale at full price.`,
        table: { head: ['Style-color', 'Markdown date', 'Unsold', 'Extra full-price'], rows: exItems.map((r) => [r.name, `${r.md} → ${r.nd}`, fmtN(r.risk), `+${r.extra} units`]) },
        points: [`They qualify because forecast confidence is High and sell-through is still climbing toward the date.`, `${fmtN(xt.dc)} units held at the DC are released to stores once the date moves.`, `Worth ${SK(xt.val)} at full-price margin instead of markdown margin. It is part of the ${SK(full.net)} net benefit. MarkSmart checks season-end and calendar limits, and the pricing owner approves.`],
        follow: ['why'],
      }) },
    { id: 'newstores', q: `How reliable is the ${SK(A.ext.val)} from the ${aaExt.stores} new stores, given they have no sales history, and what happens if they underperform?`, keys: /new store|exten|eligib/,
      build: () => ({
        head: `Store extension adds ${SK(A.ext.val)} across ${aaExt.stores} new stores, at medium confidence.`,
        table: { rows: [['New stores', String(aaExt.stores)], ['Style-colors', '5'], ['Net benefit as planned', SK(A.ext.val)], [`If they sell ${Math.round(down * 100)}% below forecast`, SK(A.ext.val * (1 - down))], ['Share of the full benefit', Math.round((A.ext.val / full.net) * 100) + '%']] },
        points: ['New stores have no sales history, so demand is estimated from similar stores.', `If they sell ${Math.round(down * 100)}% below forecast, the benefit drops by about ${SK(A.ext.val * down)}.`, 'Skipping them leaves the plans and transfers unchanged.'],
        follow: ['why', 'capacity'],
      }) },
    { id: 'capacity', q: 'Which plans overflow store capacity, by how many units, and where does the extra stock go?', keys: /alpine|atlas|capacity|flag|overflow/,
      build: () => ({
        head: 'Two plans overflow a store. Both are redirected and still pass the profit gate.',
        table: { head: ['Style-color', 'Overflow', 'Redirected to'], rows: capacity.map((c) => [c.title, `${c.units} units · Store ${c.store}`, `Store ${c.to}`]) },
        points: ['Redirects apply only when the MD-aware plans run.'],
        follow: ['transfers'],
      }) },
    { id: 'transfers', q: `Do all ${tr.transfers} transfers pass the profit test, and how much margin does each unit gain after transfer cost?`, keys: /transfer|s2s|profit/,
      build: () => ({
        head: `All ${tr.transfers} transfers pass the profit gate, gaining +$${(gate.a[1] - gate.b[1]).toFixed(1)} per unit.`,
        table: { rows: [['Transfers', String(tr.transfers)], ['Units moved', fmtN(tr.units)], ['Margin after transfer cost', `$${gate.a[1].toFixed(1)} per unit`], ['Source markdown margin', `$${gate.b[1].toFixed(1)} per unit`], ['Net benefit', SK(tr.net)]] },
        points: ['A transfer runs only if its margin after transfer cost beats the source store markdown margin.'],
        follow: ['why'],
      }) },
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
    ready: ['rule', 'why', 'excess', 'nothing', 'newstores', 'capacity', 'transfers'],
    compare: ['pair', 'why', 'rule', 'excess', 'newstores', 'capacity', 'transfers'],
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
        head: 'Delays lift sell-through more than depth cuts.',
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
