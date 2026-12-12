import { useEffect, useMemo, useRef, useState } from 'react';
import { dayLabel } from '../demoData.js';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../store.jsx';
import { Spot } from '../components/DemoGuide.jsx';
import { Btn, EASE, Icon, IrisMsg, Num, P, Pill, UserMsg } from '../components/ui.jsx';

/* ------------------------------------------------------------------ data
   Money is held in $100 units so every level reconciles exactly (284 = $28.4K). */
const K = (v) => '$' + (v / 10).toFixed(1) + 'K';
const SK = (v) => (v < 0 ? '-' : '+') + K(Math.abs(v));
const split = (total, w) => {
  const s = w.reduce((a, b) => a + b, 0), out = w.map((x) => Math.floor((total * x) / s));
  let r = total - out.reduce((a, b) => a + b, 0);
  for (let i = 0; r > 0; i = (i + 1) % out.length, r--) out[i]++;
  return out;
};
const TODAY = 2; /* the story starts two days in, so MDS offsets already count from today */
/* month-first labels that roll with the real date */
const dl = (off) => { const [dd, mm] = dayLabel(off).split(' '); return `${mm} ${dd}`; };
const CHECK = dl(14);

const LV = {
  R1: { t: 'Lower the store minimum and hold replenishment', s: 'Lower store minimums', ask: 'Lower the minimums where stock is already too high', sys: 'IS', w: 40, why: 'Stops more stock landing in a store that already cannot sell it through at full price.', tr: 0 },
  '2a': { t: 'Move the markdown date', s: 'Move the markdown date', ask: 'Move the markdown date where it makes sense', sys: 'MS', w: 20, why: 'Gives the remaining units two more weeks at full price. MarkSmart confirms season-end and calendar checks.', tr: 0 },
  '2b-i': { t: 'Send DC stock to stores early', s: 'Push DC stock to stores', ask: 'Push DC stock to the stores that will sell it', sys: 'IS', w: 40, why: 'Moves unallocated DC stock to high-potential stores before the markdown date.', tr: 4 },
  '2b-ii': { t: 'Open new stores', s: 'Open new stores', ask: 'Open new stores for the DC stock', sys: 'IS', w: 30, why: 'Ranges the style-color into new eligible stores that match its rate of sale.', tr: 5 },
  '2c-i': { t: 'Transfer between stores', s: 'Store transfers', ask: 'Move excess stock between stores', sys: 'IS', w: 40, why: 'Moves trapped stock to a store that will sell it at full price.', tr: 3 },
  '2c-ii': { t: 'Route to e-commerce', s: 'E-commerce routing', ask: 'Route surplus stock to e-commerce', sys: 'IS', w: 40, why: 'Routes surplus to e-commerce, where the full-price demand is.', tr: 6 },
};
const DEST = { '2c-i': 'Store #208 Atlanta · High ROS', '2c-ii': 'E-commerce fulfilment', '2b-i': 'Wave 2: Stores #208, #211, #224', '2b-ii': 'New stores #301, #305, #312' };
const NAMES = ['Atlas Quilted Jacket', 'Harbor Fleece Pullover', 'Meridian Wool Coat', 'Alpine Down Vest', 'Coastal Rain Parka', 'Trail Shell Jacket', 'Ridge Insulated Parka', 'Birch Knit Cardigan', 'Summit Anorak', 'Cedar Flannel Shirt', 'Dune Linen Overshirt', 'Slate Merino Polo', 'Ember Puffer Vest', 'Fjord Waterproof Shell', 'Willow Cable Sweater', 'Granite Utility Jacket', 'Maple Chore Coat', 'Opal Rib Beanie Set', 'Quartz Softshell', 'Rowan Corduroy Jacket'];
const COLORS = ['Navy', 'Black', 'Olive', 'Charcoal', 'Sand', 'Rust', 'Stone', 'Forest'];
const MDS = [[dl(4), 4], [dl(16), 16], [dl(18), 18], [dl(26), 26], [dl(29), 29]];

const BK = [
  { id: 1, kind: 'store', name: 'Store · Already in Excess', type: 'Existing', cls: 'Already Excess', pill: 'p-red', units: 890, exp: 284, net: 102, cost: 23, next: 'Open the 10 stores to review style-colors and approve the replenishment, transfer or markdown interventions.',
    lv: [['R1'], ['R1', '2c-i'], ['R1', '2c-ii'], ['R1', '2a'], ['R1', '2c-i']],
    locs: [['Boston', 101, 'Low ROS', 6, 9], ['Hartford', 114, 'Low ROS', 5, 6], ['Albany', 127, 'Low ROS', 4, 5], ['Providence', 133, 'Mid ROS', 5, 7], ['Portland', 142, 'Low ROS', 3, 4], ['Buffalo', 156, 'Low ROS', 4, 5], ['Worcester', 161, 'Mid ROS', 4, 3], ['Syracuse', 173, 'Low ROS', 3, 4], ['Stamford', 188, 'Mid ROS', 4, 5], ['Burlington', 195, 'Low ROS', 3, 3]] },
  { id: 2, kind: 'store', name: 'Store · Simulated Excess', type: 'Simulated', cls: 'Simulated', pill: 'p-amb', units: 530, exp: 176, net: 61, cost: 9, prevent: true, next: 'Open the 6 stores and prevent the excess now: cut replenishment and trim minimums. No transfer yet.',
    lv: [['R1'], ['R1', '2a'], ['R1']],
    locs: [['Charlotte', 211, 'Mid ROS', 5, 6], ['Raleigh', 219, 'Mid ROS', 4, 5], ['Nashville', 224, 'Low ROS', 4, 4], ['Tampa', 231, 'Mid ROS', 4, 4], ['Orlando', 238, 'Low ROS', 3, 3], ['Savannah', 246, 'Low ROS', 3, 3]] },
  { id: 4, kind: 'dc', name: 'DC · Already in Excess', type: 'Existing', cls: 'Already Excess', pill: 'p-red', units: 2150, exp: 221, net: 84, cost: 18, next: 'Open the DC to place unallocated stock where it will sell at full price.',
    lv: [['2b-i'], ['2b-ii'], ['2c-ii'], ['2b-i', '2c-ii']],
    locs: [['Northeast DC', 'DC-NE', 'Distribution centre', 19, 1]] },
  { id: 5, kind: 'dc', name: 'DC · Upcoming PO / Simulated', type: 'Simulated', cls: 'Upcoming PO', pill: 'p-blu', units: 950, exp: 123, net: 46, cost: 7, prevent: true, next: 'Open the DC to pre-book Wave 2 pushes and pre-approve new stores before the PO lands.',
    lv: [['2b-i'], ['2b-ii'], ['2a']],
    locs: [['Midwest DC', 'DC-MW', 'Distribution centre', 10, 1]] },
];

let gi = 0;
BK.forEach((b) => {
  b.locs = b.locs.map(([nm, num, role, sc, w]) => ({ id: `${b.id}-${num}`, name: nm, num: typeof num === 'number' ? '#' + num : num, role, sc, w, b }));
  const w = b.locs.map((l) => l.w), u = split(b.units, w), e = split(b.exp, w), n = split(b.net, w), c = split(b.cost, w);
  b.locs.forEach((l, li) => {
    l.units = u[li]; l.exp = e[li]; l.net = n[li]; l.cost = c[li];
    const rw = Array.from({ length: l.sc }, (_, i) => [5, 4, 3, 3, 2, 2, 2, 1][i % 8]);
    const ru = split(l.units, rw), re = split(l.exp, rw), rn = split(l.net, rw), rc = split(l.cost, rw);
    l.rows = ru.map((units, i) => {
      const g = gi++, levers = b.lv[g % b.lv.length], md = MDS[(g * 3 + i) % MDS.length];
      const parts = (() => { const ws = levers.map((c2) => LV[c2].w), us = split(units, ws), ns = split(rn[i], ws); return levers.map((c2, j) => ({ code: c2, units: us[j], net: ns[j] })); })();
      const move = parts.filter((p) => p.code.startsWith('2b') || p.code.startsWith('2c'));
      const trWarn = move.find((p) => LV[p.code].tr > md[1]);
      const cap = move.some((p) => p.code === '2c-i' || p.code === '2b-i') && g % 6 === 1;
      const base = 14 + ((g * 7) % 23);
      return {
        id: `${l.id}-${i}`, loc: l, b, name: NAMES[g % NAMES.length], color: COLORS[(g * 5) % COLORS.length], sku: 'SC-' + (4100 + g * 13),
        units, exp: re[i], net: rn[i], cost: rc[i], md: md[0], days: md[1] - TODAY + 2 > 0 ? md[1] : 1,
        onHand: units + base + (b.prevent ? -6 : 10), inTransit: b.prevent ? Math.round(units * 0.5) + 6 : (g % 3) * 4,
        proj: units + 8, levers, parts, move, minCur: 10 + ((g * 3) % 5) * 2,
        minRec: Math.max(2, 10 + ((g * 3) % 5) * 2 - Math.max(2, Math.round(((parts.find((p) => p.code === 'R1') || { units: 0 }).units) / 5))),
        warn: cap ? { t: 'capacity', m: `Soft capacity warning: ${DEST[move.find((p) => p.code === '2c-i' || p.code === '2b-i').code]} has room for ${Math.max(4, Math.round(move.reduce((a, p) => a + p.units, 0) * 0.7))} of ${move.reduce((a, p) => a + p.units, 0)} units.` }
          : trWarn ? { t: 'transit', m: `Transit is ${LV[trWarn.code].tr} days but only ${md[1]} days of runway remain before the markdown.` } : null,
      };
    });
  });
});
const ROWS = BK.flatMap((b) => b.locs.flatMap((l) => l.rows));
const TOT = BK.reduce((a, b) => ({ units: a.units + b.units, exp: a.exp + b.exp, net: a.net + b.net, cost: a.cost + b.cost, sc: a.sc + b.locs.reduce((x, l) => x + l.sc, 0), locs: a.locs + b.locs.length }), { units: 0, exp: 0, net: 0, cost: 0, sc: 0, locs: 0 });
const bkSC = (b) => b.locs.reduce((a, l) => a + l.sc, 0);
const lvCount = (b) => { const m = {}; b.locs.forEach((l) => l.rows.forEach((r) => r.levers.forEach((c) => { m[c] = (m[c] || 0) + 1; }))); return Object.entries(m); };
const hasIS = (r) => r.levers.some((c) => LV[c].sys === 'IS');
const has2a = (r) => r.levers.includes('2a');
const movedUnits = (r) => r.move.reduce((a, p) => a + p.units, 0);
const material = (r, a) => movedDone(r, a) >= r.units * 0.25;
const ax = (r, a) => { if (!a) return {}; if (a.acts) return a.acts; const o = {}; r.parts.forEach((p) => { if ((LV[p.code].sys === 'IS' && a.is) || (p.code === '2a' && a.ms)) o[p.code] = true; }); return o; };
const FULL = { is: true, ms: true };
const isUnits = (r, a) => r.parts.filter((p) => LV[p.code].sys === 'IS' && ax(r, a)[p.code]).reduce((x, p) => x + p.units, 0);
const msUnits = (r, a) => (ax(r, a)['2a'] ? r.parts.filter((p) => p.code === '2a').reduce((x, p) => x + Math.round(p.units * 0.6), 0) : 0);
const afterOf = (r, a) => Math.max(0, r.units - isUnits(r, a) - msUnits(r, a));
const stOf = (r, a) => 64 + Math.round((17 * (r.units - afterOf(r, a))) / r.units);
const netOf = (r, a) => r.parts.filter((p) => ax(r, a)[p.code]).reduce((x, p) => x + p.net, 0);
const movedDone = (r, a) => r.move.filter((p) => ax(r, a || FULL)[p.code]).reduce((x, p) => x + p.units, 0);
const anyIS = (r, a) => r.parts.some((p) => LV[p.code].sys === 'IS' && ax(r, a)[p.code]);
const needsAlert = (r, a) => !!a && (!!ax(r, a)['2a'] || (anyIS(r, a) && material(r, a) && !has2a(r)));
const lvList = (r) => r.levers.map((c) => LV[c].s).join(' + ');
const SYS = (r) => (hasIS(r) && has2a(r) ? 'InventorySmart + MarkSmart' : has2a(r) ? 'MarkSmart approval' : 'InventorySmart');
const SCEN = [['Excess fully resolved', 'MarkSmart can cancel the markdown.', 1.08, 'p-grn'], ['Excess partly resolved', 'MarkSmart can reduce the discount depth.', 0.97, 'p-grn'], ['Sell-through as expected', 'Keep the revised markdown strategy.', 1.0, 'p-blu'], ['Moved stock underperforms', 'Reinstate or revise the markdown at the checkpoint.', 0.82, 'p-amb'], ['Excess remains unresolved', 'InventorySmart evaluates further interventions.', 0.6, 'p-red']];

/* ------------------------------------------------------------------ shared bits */
const Metric = ({ l, v, s }) => (<div className="xm"><span>{l}</span><b>{v}</b>{s && <small>{s}</small>}</div>);
const Sys = ({ r }) => <Pill c={has2a(r) ? 'p-tea' : 'p-pur'}>{SYS(r)}</Pill>;

/* the consolidated alert card, the same on Home and in chat */
function AlertBody({ onGo, cta = 'Review Excess Locations →', onSnooze }) {
  const rows = [
    { f: 'store', c: '#DC2626', t: 'Stores · 16 locations', sub: '10 already in excess · 6 simulated to be in excess at the markdown date', v: '10 + 6' },
    { f: 'dc', c: '#7C3AED', t: 'DCs · 2 locations', sub: '1 already in excess · 1 with an upcoming PO or simulated excess', v: '1 + 1' },
    { f: null, c: '#F59E0B', t: 'Value at risk', sub: `${TOT.units.toLocaleString('en-US')} projected excess units at the markdown date`, v: K(TOT.exp) + ' exposure' },
  ];
  return (
    <>
      <div className="l1h">
        <span className="l1eye">02 · PROACTIVE EXCESS</span>
        <Pill c="p-amb" style={{ marginLeft: 'auto' }}>Next 30 Days to MD</Pill>
      </div>
      <div>
        <h3 className="l1t">Proactive Excess Alert</h3>
        <p className="l1sum"><b>{TOT.locs} locations</b> (16 stores · 2 DCs) and <b>{TOT.sc} style-colors</b> are on track to hold more stock than they can sell at full price when markdowns start. Acting early protects margin that would otherwise be discounted away.</p>
      </div>
      <div className="l1metric">
        <div className="hero"><Num value={TOT.net / 10} format={(v) => '+$' + v.toFixed(1) + 'K'} duration={1.3} /></div>
        <span className="l1m">estimated net gain</span>
        <Pill c="p-red" style={{ marginLeft: 'auto' }}>{TOT.units.toLocaleString('en-US')} units · {K(TOT.exp)} exposure</Pill>
      </div>
      <div className="l1rows">
        {rows.map((r) => (
          <button key={r.t} className="l1row" onClick={(e) => { e.stopPropagation(); onGo(r.f); }}><i className="d" style={{ background: r.c }} /><span><b>{r.t}</b><small>{r.sub}</small></span><em>{r.v} →</em></button>))}
      </div>
      <div className="l1foot">
        <Btn onClick={(e) => { e.stopPropagation(); onGo(null); }}>{cta}</Btn>
        {onSnooze && <div className="l1links" onClick={(e) => e.stopPropagation()} style={{ marginLeft: 'auto' }}><button onClick={onSnooze}>Snooze</button><span style={{ margin: 0 }}>·</span><button onClick={onSnooze}>Dismiss</button></div>}
        {!onSnooze && <div className="l1links" style={{ marginLeft: 'auto' }}><span>Excludes false alarms. Nothing runs without your approval.</span></div>}
      </div>
    </>
  );
}

export function XAlertCard() {
  const { setXf } = useApp();
  const go = (f) => setXf({ focus: f || null });
  return (
    <motion.div className="card hl l1 l1clean xalert" tabIndex={0} onClick={() => go(null)} onKeyDown={(e) => { if (e.key === 'Enter') go(null); }}
      initial={{ opacity: 0, y: 28, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease: EASE, delay: 0.7 }} whileHover={{ y: -3 }}>
      <AlertBody onGo={go} cta="Review Excess Locations →" onSnooze={() => {}} />
    </motion.div>
  );
}

function LoadLines({ lines }) {
  const [i, setI] = useState(0);
  useEffect(() => { const a = setTimeout(() => setI(1), 550), b = setTimeout(() => setI(2), 1100); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  return lines.map((t, n) => (
    <motion.div key={t} className={`loadline${n < i ? ' done' : n === i ? ' now' : ''}`} initial={{ opacity: 0.25 }} animate={{ opacity: n <= i ? 1 : 0.25 }}>
      <span className="ld">{n < i ? <Icon d={P.check} size={11} sw={3.2} /> : n === i ? <i className="spin" /> : null}</span>{t}
    </motion.div>));
}
function Loader({ lines }) {
  return (
    <motion.div className="msg" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <div className="av"><Icon d={P.star} size={16} /></div>
      <div className="loadcard">
        <div className="loadbar"><motion.i initial={{ width: '6%' }} animate={{ width: '96%' }} transition={{ duration: 1.6, ease: 'easeInOut' }} /></div>
        <LoadLines lines={lines} />
      </div>
    </motion.div>
  );
}


/* ------------------------------------------------------------------ stages */
function BucketsView({ pick, focus, all }) {
  const list = BK.filter((x) => !focus || x.kind === focus);
  const T = list.reduce((a, x) => ({ locs: a.locs + x.locs.length, sc: a.sc + bkSC(x), units: a.units + x.units, exp: a.exp + x.exp, net: a.net + x.net }), { locs: 0, sc: 0, units: 0, exp: 0, net: 0 });
  return (
    <div className="xview">
      <div className="xgrid">
        {list.map((b, i) => {
          const dates = b.locs.flatMap((l) => l.rows.map((r) => r.md)), early = MDS.map((m) => m[0]).find((d) => dates.includes(d));
          return (
            <motion.div key={b.id} className="xb" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.08 * i }}>
              <div className="xb-h"><div><b>{b.name}</b><small>{b.type} excess · earliest markdown {early}</small></div><Pill c={b.pill}>{b.cls}</Pill></div>
              <div className="xb-m">
                <Metric l={b.kind === 'dc' ? 'DCs' : 'Stores'} v={b.locs.length} s="with excess" />
                <Metric l="Style-colors" v={bkSC(b)} />
                <Metric l="Excess at MD" v={b.units.toLocaleString('en-US') + ' u'} />
                <Metric l="MD exposure" v={K(b.exp)} />
              </div>
              <div className="xb-fin">
                <div className="xb-net"><span>Net margin saved</span><b>{SK(b.net)}</b><small>{K(b.net + b.cost)} gross − {K(b.cost)} {b.kind === 'dc' ? 'holding & handling' : 'transfer & holding'} cost</small></div>
                <div className="xb-lv">
                  {lvCount(b).map(([c, n]) => <span key={c} className={`xchip ${LV[c].sys === 'MS' ? 'ms' : ''}`}>{LV[c].s} <em>{n}</em></span>)}
                </div>
              </div>
              {b.prevent && <div className="xprev"><Icon d={P.lock} size={13} sw={2} />Prevention first: no stock transfer is recommended for simulated excess.</div>}
              <p className="xb-next">{b.next}</p>
              <Btn kind="secondary" onClick={() => pick(b)}>Open {b.locs.length === 1 ? 'the DC' : `${b.locs.length} stores`} →</Btn>
            </motion.div>);
        })}
      </div>
      <div className="xtotal"><b>{focus ? (focus === 'dc' ? 'DC total' : 'Store total') : 'Total'}</b><span>{T.locs} locations · {T.sc} style-colors · {T.units.toLocaleString('en-US')} units · {K(T.exp)} exposure</span>{focus && <button className="xlink" onClick={all}>Show all four groups</button>}<Pill c="p-grn">{SK(T.net)} net · reconciles</Pill></div>
      <div className="xnote">Seven stores that are in excess today but sell through before the markdown date are false alarms. They are kept for validation and are not counted anywhere above.</div>
    </div>
  );
}

function LocsView({ b, pick }) {
  const cols = '1.5fr 1.1fr .7fr .8fr .9fr .9fr 1fr 1.1fr 140px';
  const sums = b.locs.reduce((a, l) => ({ sc: a.sc + l.sc, u: a.u + l.units, e: a.e + l.exp, n: a.n + l.net }), { sc: 0, u: 0, e: 0, n: 0 });
  return (
    <div className="xview">
      <div className="xtbl"><div className="xscroll"><div style={{ minWidth: 1100 }}>
        <div className="xth" style={{ gridTemplateColumns: cols }}><span>Location</span><span>Role / ROS</span><span>Style-colors</span><span>Excess at MD</span><span>MD exposure</span><span>Net margin saved</span><span>Classification</span><span>Target system</span><span /></div>
        {b.locs.map((l) => {
          const anyMS = l.rows.some(has2a);
          return (
            <div key={l.id} className="xtr" style={{ gridTemplateColumns: cols }}>
              <span className="nm">{l.name} <small>{l.num}</small></span><span className="mu">{l.role}</span><span>{l.sc}</span><span>{l.units.toLocaleString('en-US')} u</span><span>{K(l.exp)}</span><span className="gn">{SK(l.net)}</span>
              <span><Pill c={b.pill}>{b.cls}</Pill></span><span>{anyMS ? <Pill c="p-tea">IS → MarkSmart</Pill> : <Pill c="p-pur">InventorySmart</Pill>}</span>
              <span><Btn size="small" kind="secondary" onClick={() => pick(l)}>View {l.sc} style-colors</Btn></span>
            </div>);
        })}
        <div className="xtr xsum" style={{ gridTemplateColumns: cols }}><span className="nm">Bucket total</span><span /><span>{sums.sc}</span><span>{sums.u.toLocaleString('en-US')} u</span><span>{K(sums.e)}</span><span className="gn">{SK(sums.n)}</span><span /><span><Pill c="p-grn">Reconciles to bucket</Pill></span><span /></div>
      </div></div></div>
    </div>
  );
}

function DetailView({ l, open, ap, hl, apply }) {
  const b = l.b, cols = '1.5fr 1fr .8fr .7fr .7fr .8fr .8fr 1.9fr 1fr 1.3fr 150px';
  const sums = l.rows.reduce((a, r) => ({ u: a.u + r.units, e: a.e + r.exp, n: a.n + r.net }), { u: 0, e: 0, n: 0 });
  return (
    <div className="xview">
      <div className="xtool"><b>Recommended for {l.name}</b>
        {Object.keys(LV).map((c) => { const rows = l.rows.filter((r) => r.levers.includes(c) && !(ap[r.id] && ap[r.id].acts && ap[r.id].acts[c])); return rows.length ? <Btn key={c} size="small" kind={hl === c ? 'primary' : 'secondary'} onClick={() => apply(c, rows)}>{LV[c].s} · {rows.length}</Btn> : null; })}
      </div>
      <div className="xtbl"><div className="xscroll"><div style={{ minWidth: 1420 }}>
        <div className="xth" style={{ gridTemplateColumns: cols }}><span>Style-color</span><span>Position now</span><span>At MD</span><span>Excess</span><span>MD date</span><span>MD exposure</span><span>Net saved</span><span>Recommended intervention</span><span>Runs in</span><span>Warning</span><span /></div>
        {l.rows.map((r) => {
          const a = ap[r.id] || {}, acts = ax(r, a), done = a.is || a.ms, pendIS = r.parts.some((p) => LV[p.code].sys === 'IS' && !acts[p.code]), pendMS = has2a(r) && !acts['2a'];
          return (
            <div key={r.id} className="xtr tall" style={{ gridTemplateColumns: cols }}>
              <span className="nm">{r.name} <small>{r.color}</small><small className="sku">{r.sku}</small></span>
              <span className="mu">{r.onHand} on hand{r.inTransit ? ` + ${r.inTransit} in transit` : ''}</span><span>{r.proj} u</span><span><b>{r.units}</b> u</span><span>{r.md}</span><span>{K(r.exp)}</span><span className="gn">{SK(r.net)}</span>
              <span className="xlv">{r.levers.map((c) => (<span key={c} className={`xact${hl === c ? ' hl' : ''}${acts[c] ? ' ok' : ''}`}><span className="xact-t">{LV[c].s}{acts[c] ? ' ✓' : ''}</span><Val r={r} c={c} /></span>))}</span>
              <span><Sys r={r} /></span>
              <span>{r.warn ? <span className="xwarn"><Icon d={P.warn} size={12} sw={2.2} />{r.warn.t === 'capacity' ? 'Soft capacity' : 'Transit vs runway'}</span> : <span className="mu">None</span>}</span>
              <span>{done && <span className="xdone"><Icon d={P.check} size={12} sw={3} />{a.is && a.ms ? 'IS + MarkSmart' : a.is ? 'Approved in IS' : 'Sent to MarkSmart'}</span>}{(pendIS || pendMS) && <Btn size="small" kind={done ? 'secondary' : 'primary'} onClick={() => open(r.id)}>{done ? (pendMS ? 'Send to MarkSmart' : 'Approve in IS') : hasIS(r) ? 'Configure & approve' : 'Send to MarkSmart'}</Btn>}</span>
            </div>);
        })}
        <div className="xtr xsum" style={{ gridTemplateColumns: cols }}><span className="nm">Location total</span><span /><span /><span><b>{sums.u}</b> u</span><span /><span>{K(sums.e)}</span><span className="gn">{SK(sums.n)}</span><span><Pill c="p-grn">Reconciles to location</Pill></span><span /><span /><span /></div>
      </div></div></div>
    </div>
  );
}

/* ------------------------------------------------------------------ approval sheet */
function Sheet({ r, ap, ovr, setOvr, close, approveIS, sendMS }) {
  const a = ap[r.id] || {}, isParts = r.parts.filter((p) => LV[p.code].sys === 'IS'), ms = r.parts.find((p) => p.code === '2a');
  const capWarn = r.warn && r.warn.t === 'capacity', needOvr = capWarn && !ovr[r.id];
  const isNet = isParts.reduce((x, p) => x + p.net, 0), msNet = ms ? ms.net : 0;
  const after = afterOf(r, a.is || a.ms ? a : { is: true, ms: !!ms });
  const mat = material(r);
  const holdMS = Math.max(1, Math.round(r.cost * 0.35));
  return (
    <motion.div className="xsheet-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="xback" onClick={close} />
      <motion.aside className="xsheet" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} transition={{ duration: 0.38, ease: EASE }} role="dialog" aria-label="Recommendation">
        <div className="xs-h">
          <div><b>{r.name} · {r.color}</b><small>{r.loc.name} {r.loc.num} · {r.b.name} · markdown {r.md}</small></div>
          <button className="xs-x" onClick={close} aria-label="Close"><Icon d="M5 5l14 14 M19 5L5 19" size={16} sw={2.2} /></button>
        </div>
        <div className="xs-b">
          <div className="xs-net"><span>Net margin saved vs do nothing</span><b>{SK(r.net)}</b><small>{K(r.net + r.cost)} gross − {K(r.cost)} transfer &amp; holding cost · {r.units} excess units at MD</small></div>

          {isParts.length > 0 && (
            <section className="xs-sec">
              <div className="xs-t"><Pill c="p-pur">InventorySmart</Pill><b>Inventory plan</b><span>{SK(isNet)}</span></div>
              {isParts.map((p) => (
                <div key={p.code} className="xs-act">
                  <div className="xs-ah"><span className="xchip">{LV[p.code].t}</span><em>{p.units} units · {SK(p.net)}</em></div>
                  <p>{LV[p.code].why}</p>
                  {p.code !== 'R1' && <div className="xs-kv"><span>From</span><b>{r.loc.name} {r.loc.num}</b><span>To</span><b>{DEST[p.code]}</b><span>Transit vs runway</span><b>{LV[p.code].tr} days vs {r.days} days to markdown</b></div>}
                  {p.code === 'R1' && <div className="xs-kv"><span>What changes</span><b>Hold replenishment on {p.units} units and trim the store minimum</b></div>}
                </div>))}
              {r.warn && <div className="xs-warn"><Icon d={P.warn} size={15} sw={2.2} /><div><b>{r.warn.t === 'capacity' ? 'Capacity validation' : 'Transit warning'}</b><p>{r.warn.m}</p>
                {capWarn && <label className="xs-ovr"><input type="checkbox" checked={!!ovr[r.id]} onChange={(e) => setOvr({ ...ovr, [r.id]: e.target.checked })} />Override the soft capacity limit for this transfer</label>}</div></div>}
              <div className="xs-kv pos"><span>Excess at MD</span><b>{r.units} → {afterOf(r, { is: true, ms: false })} units</b><span>MD exposure</span><b>{K(r.exp)} → {K(Math.round((r.exp * afterOf(r, { is: true, ms: false })) / r.units))}</b></div>
              {a.is ? (
                <div className="xs-ok"><Icon d={P.check} size={15} sw={3} /><div><b>Executed in InventorySmart</b><p>Inventory position updated. {r.levers.length === isParts.length && !mat ? 'R1 stays inside InventorySmart, so no MarkSmart alert is created.' : mat ? 'The new position materially lowers markdown exposure, so a Stock Repositioned Alert goes to MarkSmart.' : 'Exposure barely moves, so no MarkSmart alert is created.'}</p></div></div>
              ) : <Btn onClick={() => approveIS(r.id)} disabled={needOvr}>{needOvr ? 'Override the capacity warning to approve' : 'Approve in InventorySmart'}</Btn>}
            </section>)}

          {ms && (
            <section className="xs-sec ms">
              <div className="xs-t"><Pill c="p-tea">MarkSmart</Pill><b>Markdown handoff</b><span>{SK(msNet)}</span></div>
              <div className="xs-kv">
                <span>Markdown date</span><b>{r.md} → {NDATE[r.md]} (+2 weeks)</b>
                <span>Discount depth</span><b>25% → 15%</b>
                <span>Projected sell-through</span><b>64% → {stOf(r, { is: false, ms: true })}%</b>
                <span>Incremental full-price margin</span><b>{SK(msNet + holdMS)}</b>
                <span>Cost of holding two more weeks</span><b>−{K(holdMS)}</b>
                <span>Net margin saved</span><b>{SK(msNet)}</b>
                <span>Re-evaluation checkpoint</span><b>{CHECK}</b>
              </div>
              <p className="xs-p">MarkSmart checks season-end, the markdown calendar and price floors. The pricing owner decides. Iris only proposes.</p>
              {a.ms ? <div className="xs-ok ms"><Icon d={P.check} size={15} sw={3} /><div><b>Sent to MarkSmart</b><p>Awaiting the pricing owner. {a.is ? 'Sent together with the executed inventory changes as one reconsideration alert.' : 'The final markdown decision stays with MarkSmart.'}</p></div></div>
                : <Btn onClick={() => sendMS(r.id)}>Send to MarkSmart</Btn>}
            </section>)}
        </div>
        <div className="xs-f"><span>Nothing executes until you approve.</span><Btn kind="secondary" size="small" onClick={close}>Close</Btn></div>
      </motion.aside>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ outcome + MarkSmart */
const alertRows = (ap) => ROWS.filter((r) => needsAlert(r, ap[r.id]));
const NDATE = Object.fromEntries([[4, 18], [16, 30], [18, 32], [26, 40], [29, 43]].map(([a, b]) => [dl(a), dl(b)]));
const DR = { delay: 'Delayed and depth reduced to 15%', cancel: 'Markdown cancelled', keep: 'Original markdown kept' };

const REC_LABEL = { cancel: 'Cancel the markdown', delay: 'Delay and reduce depth to 15%', keep: 'Keep the original markdown' };
const recOf = (r, a) => {
  const aft = afterOf(r, a), pct = aft / r.units, st = stOf(r, a), p2 = r.parts.find((p) => p.code === '2a'), hold = Math.max(1, Math.round(r.cost * 0.35)), gross = (p2 ? p2.net : Math.round(r.net * 0.3)) + hold;
  const why = [`Excess at the markdown date falls from ${r.units} to ${aft} units after the changes made in InventorySmart.`, `Projected sell-through rises from 64% to ${st}%.`];
  let act;
  if (pct <= 0.05) { act = 'cancel'; why.push('Nothing meaningful is left to clear, so a markdown would only give margin away.'); }
  else if (pct <= 0.35) { act = 'delay'; why.push(`${aft} units remain. Two more weeks at full price keeps ${K(gross)} of margin against ${K(hold)} of holding cost.`, 'A 15% discount stays above the price floor, and the season ends Feb 14, so the new date is inside the calendar.'); }
  else { act = 'keep'; why.push(`${aft} units still remain, more than two extra weeks can sell. A later date would only add holding cost.`, 'The original date and depth protect the most margin.'); }
  if (a && a.acts && a.acts['2a'] && act !== 'delay') why.unshift('InventorySmart asked to move the date. MarkSmart decides on its own rules, and they point the other way.');
  return { act, why };
};

function AlertCards({ ap, dec, setDec, limit, filter }) {
  return alertRows(ap).filter((r) => !filter || filter === 'all' || recOf(r, ap[r.id]).act === filter).slice(0, limit || 9999).map((r) => {
    const a = ap[r.id], aft = afterOf(r, a), d = dec[r.id], rec = recOf(r, a);
    const btn = (k, t) => <Btn size="small" kind={rec.act === k ? 'primary' : 'secondary'} onClick={() => setDec({ ...dec, [r.id]: k })}>{t}{rec.act === k ? ' · recommended' : ''}</Btn>;
    return (
      <motion.div key={r.id} className="xalrt" layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>
        <div className="xa-top"><b>{r.name}, {r.color}</b><small>{r.loc.name} {r.loc.num} · scheduled markdown {r.md} · 25% off</small><Pill c={a.acts && a.acts['2a'] ? 'p-tea' : 'p-pur'}>{a.acts && a.acts['2a'] ? 'Markdown date change' : 'Stock position changed'}</Pill></div>
        <div className="xa-grid">
          <div><span>Excess at MD</span><b>{r.units} → {aft} units</b></div>
          <div><span>Projected sell-through</span><b>64% → {stOf(r, a)}%</b></div>
          <div><span>Estimated net gain</span><b>{SK(netOf(r, a))}</b></div>
          <div><span>Re-evaluation checkpoint</span><b>{CHECK}</b></div>
        </div>
        <div className="xa-split">
          <div className="xa-col ex"><span>Already executed in InventorySmart</span>{anyIS(r, a) ? r.parts.filter((p) => LV[p.code].sys === 'IS' && ax(r, a)[p.code]).map((p) => <p key={p.code}><Icon d={P.check} size={12} sw={3} />{LV[p.code].t}, {p.units} units</p>) : <p className="mu">No inventory change executed.</p>}</div>
          <div className="xa-col pe"><span>Markdown change awaiting MarkSmart</span>{a.acts && a.acts['2a'] ? <p>Move the markdown date and reduce depth to 15%</p> : <p>Recalculate markdown eligibility on the new stock position</p>}</div>
        </div>
        <div className={`xrsn ${rec.act}`}>
          <div className="xrsn-h"><Icon d={P.star} size={14} sw={1.8} /><b>MarkSmart recommends: {REC_LABEL[rec.act]}</b></div>
          <ul>{rec.why.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
        {d ? <div className="xa-res"><Icon d={P.check} size={14} sw={3} /><b>{DR[d]}</b><small>{d === rec.act ? 'matches the recommendation' : 'differs from the recommendation'} · checkpoint {CHECK}</small>{setDec && <button className="xlink" style={{ marginLeft: 'auto' }} onClick={() => { const o = { ...dec }; delete o[r.id]; setDec(o); }}>Change</button>}</div> : setDec && (
          <div className="xa-act"><span>Pricing owner decides</span>
            {btn('delay', `Delay to ${NDATE[r.md]} & cut depth to 15%`)}{btn('cancel', 'Cancel MD')}{btn('keep', 'Keep original MD')}</div>)}
      </motion.div>);
  });
}

function Outcome({ ap, dec, re, setRe, back, openMS }) {
  const items = ROWS.filter((r) => ap[r.id] && (ap[r.id].is || ap[r.id].ms));
  const alerts = alertRows(ap), quiet = items.filter((r) => !alerts.includes(r));
  const est = items.reduce((a, r) => a + netOf(r, ap[r.id]), 0);
  const decided = alerts.filter((r) => dec[r.id]).length, allDone = alerts.length > 0 && decided === alerts.length;
  const act = items.map((r, i) => ({ r, s: SCEN[i % SCEN.length], n: netOf(r, ap[r.id]), act: Math.round(netOf(r, ap[r.id]) * SCEN[i % SCEN.length][2]) }));
  const actTotal = act.reduce((a, x) => a + x.act, 0);
  return (
    <div className="xview">
      {items.length === 0 ? (
        <div className="xempty"><b>Nothing approved yet</b><p>Approve a plan on any style-color and its cross-product status shows up here.</p><Btn kind="secondary" onClick={back}>Back to the excess list</Btn></div>
      ) : (
        <>
          <div className="xstats">
            <Metric l="Executed in IS" v={items.filter((r) => ap[r.id].is).length} s="inventory actions" />
            <Metric l="Alerts to MarkSmart" v={alerts.length} s={`${decided} decided`} />
            <Metric l="No alert needed" v={quiet.length} s="stay inside IS" />
            <Metric l="Estimated net" v={SK(est)} s="before re-evaluation" />
          </div>
          {alerts.length > 0 && (
            <div className="xmsblock">
              <div className="xms-h"><span className="xms-mark"><Icon d={P.tag} size={16} sw={1.8} /></span><div><b>MarkSmart handoff</b><small>{alerts.length} {alerts.length === 1 ? 'request' : 'requests'} for the pricing owner · {decided} decided</small></div>
                <Btn style={{ marginLeft: 'auto' }} kind={allDone ? 'secondary' : 'primary'} onClick={openMS}>{allDone ? 'Reopen in MarkSmart' : 'Open in MarkSmart →'}</Btn></div>
              {alerts.map((r) => (
                <div key={r.id} className="xq"><Icon d={P.check} size={12} sw={3} /><span><b>{r.name}, {r.color}</b> · {r.loc.name} · {ap[r.id].ms ? 'markdown date extension' : 'stock repositioned'}</span>
                  <Pill c={dec[r.id] ? 'p-grn' : 'p-amb'} style={{ marginLeft: 'auto' }}>{dec[r.id] ? DR[dec[r.id]] : 'Awaiting decision'}</Pill></div>))}
            </div>)}
          {quiet.length > 0 && (
            <div className="xquiet"><b>No MarkSmart alert needed yet</b><p>{quiet.length === 1 ? 'This action keeps' : 'These actions keep'} markdown exposure about the same, so Iris did not alert MarkSmart.</p>
              {quiet.map((r) => <div key={r.id} className="xq"><Icon d={P.check} size={12} sw={3} /><span><b>{r.name}, {r.color}</b> · {r.loc.name} · {lvList(r)}{has2a(r) && !ap[r.id].ms ? ' · extension not yet sent to MarkSmart' : ''}</span><em>{SK(netOf(r, ap[r.id]))}</em></div>)}</div>)}
          <div className="xre">
            <div className="xre-h"><div><b>Re-evaluation · checkpoint {CHECK}</b><small>Iris refreshes stock and sell-through, then reports actual against estimated here in chat.</small></div>
              {!re ? <Btn disabled={alerts.length > 0 && !allDone} onClick={() => setRe(true)}>{alerts.length > 0 && !allDone ? 'Waiting for MarkSmart decisions' : `Run checkpoint (${CHECK})`}</Btn> : <Pill c="p-grn">Checkpoint complete</Pill>}</div>
            <AnimatePresence>{re && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ duration: 0.4, ease: EASE }} style={{ overflow: 'hidden' }}>
                <div className="xtbl" style={{ marginTop: 12 }}><div className="xscroll"><div style={{ minWidth: 760 }}>
                  <div className="xth" style={{ gridTemplateColumns: '1.6fr .8fr .8fr 2fr' }}><span>Style-color</span><span>Estimated</span><span>Actual</span><span>What happens next</span></div>
                  {act.map(({ r, s, n: en, act: ac }) => (
                    <div key={r.id} className="xtr" style={{ gridTemplateColumns: '1.6fr .8fr .8fr 2fr' }}><span className="nm">{r.name} <small>{r.loc.name}</small></span><span>{SK(en)}</span><span className={ac >= en ? 'gn' : 'am'}>{SK(ac)}</span><span><Pill c={s[3]}>{s[0]}</Pill> <small className="mu">{s[1]}</small></span></div>))}
                  <div className="xtr xsum" style={{ gridTemplateColumns: '1.6fr .8fr .8fr 2fr' }}><span className="nm">Total</span><span>{SK(est)}</span><span className={actTotal >= est ? 'gn' : 'am'}>{SK(actTotal)}</span><span>{actTotal >= est ? 'Ahead of estimate' : `${K(est - actTotal)} below estimate`}</span></div>
                </div></div></div>
              </motion.div>)}</AnimatePresence>
          </div>
        </>)}
    </div>
  );
}

/* MarkSmart: a separate application, entered with the same transition as the first alert */
const MS_LOAD = ['Reading the requests from InventorySmart', 'Checking price floors and the markdown calendar', 'Preparing your review summary'];
const MsRow = ({ children }) => (<motion.div className="msg" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}><div className="msav"><Icon d={P.tag} size={15} /></div><div className="mtxt" style={{ minWidth: 0, flex: 1 }}>{children}</div></motion.div>);

function MsView({ ap, dec, setDec, stage, setStage, back }) {
  const rows = alertRows(ap), done = rows.filter((r) => dec[r.id]).length;
  const th = useRef(null), splitRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [ws, setWs] = useState(false);
  const [lpW, setLpW] = useState(470);
  const [drag, setDrag] = useState(false);
  const [flt, setFlt] = useState('all');
  const [mlog, setMlog] = useState([]);
  useEffect(() => { if (stage !== 'chat') return undefined; const id = setTimeout(() => setReady(true), 1700); return () => clearTimeout(id); }, [stage]);
  useEffect(() => { const el = th.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }, [ready, done, stage, mlog.length]);
  const ext = rows.filter((r) => ap[r.id].ms).length, rep = rows.length - ext;
  const before = rows.reduce((a, r) => a + r.units, 0), after = rows.reduce((a, r) => a + afterOf(r, ap[r.id]), 0);
  const net = rows.reduce((a, r) => a + netOf(r, ap[r.id]), 0);
  const allDone = rows.length > 0 && done === rows.length;
  useEffect(() => { if (stage === 'chat' && allDone) say(['i', `All <b>${rows.length}</b> requests are decided. The re-evaluation checkpoint is set for ${CHECK}, and InventorySmart will report actual against estimated. Return to Iris when you are ready.`]); }, [allDone]); // eslint-disable-line
  if (stage === 'home') {
    const rws = [
      { c: 'var(--primary)', t: 'Markdown date extensions', n: ext, s: 'Delay the markdown and reduce depth to 15%' },
      { c: '#7C3AED', t: 'Stock repositioned', n: rep, s: 'Recalculate eligibility on the new stock position' },
      { c: 'var(--gry)', t: 'Already executed in InventorySmart', n: rows.filter((r) => ap[r.id].is).length, s: 'Physical moves are done and cannot be undone here' },
    ];
    return (
      <div className="mshome"><div className="home"><div className="glow" />
        <motion.div className="mshome-mark" initial={{ opacity: 0, scale: 0.4, rotate: -45 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.8, ease: EASE }}><Icon d={P.tag} size={34} sw={1.7} /></motion.div>
        <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.1 }}><span>Good Afternoon <span className="grad">Chris!</span></span></motion.h1>
        <motion.p className="sub" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.2 }}>I am the MarkSmart assistant. How can I help with your markdown strategies today?</motion.p>
        <motion.div style={{ width: 'min(740px,100%)' }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.3 }}><XComposer onSend={() => {}} big /></motion.div>
        <motion.div className="sect" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.4 }}>
          <div className="sechead"><span className="l">A DAY IN YOUR MARKDOWN STRATEGY · MARKSMART HAS PREPARED</span><span className="num" style={{ fontSize: 12.5 }}>1 new alert</span><span className="rule" /></div>
          <div className="cards" style={{ gridTemplateColumns: 'minmax(250px,560px)' }}>
            <motion.div className="card hl l1 l1clean" tabIndex={0} onClick={() => setStage('chat')} onKeyDown={(e) => { if (e.key === 'Enter') setStage('chat'); }} initial={{ opacity: 0, y: 28, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease: EASE, delay: 0.55 }} whileHover={{ y: -3 }}>
              <div className="l1h"><span className="l1eye">01 · MARKDOWN RECONSIDERATION</span><span className="newtag">NEW ALERT</span></div>
              <div><h3 className="l1t">Reconsideration requests from InventorySmart</h3>
                <p className="l1sum">InventorySmart changed the stock position on <b>{rows.length} style-{rows.length === 1 ? 'color' : 'colors'}</b> and is asking whether their markdowns still make sense. MarkSmart has checked each against your price floors and calendar.</p></div>
              <div className="l1metric"><div className="hero"><Num value={after} format={(v) => `${before} → ${Math.round(v)} units`} duration={1.2} /></div><span className="l1m">excess at markdown</span><Pill c="p-grn" style={{ marginLeft: 'auto' }}>{SK(net)} est. net</Pill></div>
              <div className="l1rows">{rws.map((r) => (<button key={r.t} className="l1row" onClick={(e) => { e.stopPropagation(); setStage('chat'); }}><i className="d" style={{ background: r.c }} /><span><b>{r.t}</b><small>{r.n} · {r.s}</small></span><em>{r.n} →</em></button>))}</div>
              <div className="l1foot"><Btn onClick={(e) => { e.stopPropagation(); setStage('chat'); }}>Review &amp; Decide →</Btn><div className="l1links" style={{ marginLeft: 'auto' }}><span>The pricing owner makes the final call.</span></div></div>
            </motion.div>
          </div>
        </motion.div></div></div>
    );
  }
  const recs = rows.map((r) => ({ r, rec: recOf(r, ap[r.id]) }));
  const cnt = { cancel: recs.filter((x) => x.rec.act === 'cancel').length, delay: recs.filter((x) => x.rec.act === 'delay').length, keep: recs.filter((x) => x.rec.act === 'keep').length };
  const pend = rows.filter((r) => !dec[r.id]).length;
  const say = (...m) => setMlog((p) => [...p, ...m.map(([k, html]) => ({ id: xid++, k, html }))]);
  const decide = (next) => {
    const id = Object.keys(next).concat(Object.keys(dec)).find((k) => next[k] !== dec[k]), r = rows.find((q) => q.id === id);
    setDec(next);
    if (r && next[id]) say(['i', `<b>${r.name}, ${r.color}</b> at ${r.loc.name}: ${DR[next[id]].toLowerCase()}. ${next[id] === recOf(r, ap[r.id]).act ? 'That matches my recommendation.' : 'That differs from my recommendation, and I have noted it.'}`]);
  };
  const applyAll = () => {
    const o = { ...dec }; const c = { cancel: 0, delay: 0, keep: 0 };
    recs.forEach((x) => { if (!o[x.r.id]) { o[x.r.id] = x.rec.act; c[x.rec.act]++; } });
    setDec(o); say(['u', `Apply your recommendation to all ${c.cancel + c.delay + c.keep}`], ['i', `Applied. <b>${c.cancel}</b> markdowns cancelled, <b>${c.delay}</b> delayed with depth cut to 15%, <b>${c.keep}</b> kept as they are. Each follows the reasoning shown on its card.`]);
  };
  const openCanvas = (f) => { setFlt(f || 'all'); setWs(true); };
  const ask = (q) => {
    const t = q.toLowerCase(); let a = 'I can explain why I recommend each decision, which requests need a closer look, or apply my recommendation to all of them.';
    if (/cancel every|why not cancel|why not/.test(t)) a = `Cancelling is only right when the excess is gone. It is gone on <b>${cnt.cancel}</b> requests. On the other <b>${cnt.delay + cnt.keep}</b>, stock still remains, so I delay or keep the markdown to protect margin.`;
    else if (/closer look|need/.test(t)) { a = `<b>${cnt.keep}</b> requests keep a large amount of excess, so a later date would only add holding cost. They are filtered in the canvas for you.`; setFlt('keep'); setWs(true); }
    else if (/reason|why/.test(t)) a = 'For each request I compare the excess left after the inventory changes, the projected sell-through, the margin kept against the holding cost, the price floor and the season-end date.';
    say(['u', q], ['i', a]);
  };
  const SUGM = [
    ...(allDone ? [{ t: 'Return to Iris', primary: true, run: back }] : []),
    ...(!ws ? [{ t: `Review the ${rows.length} requests in the canvas`, primary: !allDone, run: () => openCanvas('all') }] : []),
    ...(pend ? [{ t: `Apply MarkSmart's recommendation to all ${pend}`, primary: ws && !allDone, run: applyAll }] : []),
    ...(cnt.keep ? [{ t: 'Which requests need a closer look?', run: () => ask('Which requests need a closer look?') }] : []),
    { t: 'Why not cancel every markdown?', run: () => ask('Why not cancel every markdown?') },
  ];
  return (
    <div className="split xmssplit" ref={splitRef}>
      <motion.section className={`lp${ws ? '' : ' wide'}`} aria-label="MarkSmart chat" initial={false} animate={{ width: ws ? lpW : '100%' }} transition={drag ? { duration: 0 } : { duration: 0.55, ease: EASE }}>
        <div className="thread" ref={th}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <UserMsg html="Review the reconsideration requests from InventorySmart" />
            {!ready ? (
              <motion.div className="msg" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><div className="msav"><Icon d={P.tag} size={15} /></div>
                <div className="loadcard"><div className="loadbar"><motion.i initial={{ width: '6%' }} animate={{ width: '96%' }} transition={{ duration: 1.6, ease: 'easeInOut' }} /></div><LoadLines lines={MS_LOAD} /></div></motion.div>
            ) : (
              <>
                <MsRow>I checked <b>{rows.length}</b> requests against price floors, the markdown calendar and your sell-through forecast. The inventory changes are already done in InventorySmart. Only the markdown needs a decision, and I have a recommendation for each, with the reasoning.</MsRow>
                <motion.div className="xmsum" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
                  <div className="xsc-h"><span className="l1eye">MARKSMART · RECOMMENDATION</span><Pill c="p-grn">{SK(net)} est. net</Pill></div>
                  <div className="xfin-r"><small>Excess at the markdown date, after InventorySmart's changes</small><div className="xfin-bar"><i className="b" style={{ width: '100%' }} /><motion.i className="a" initial={{ width: 0 }} animate={{ width: `${before ? (after / before) * 100 : 0}%` }} transition={{ duration: 1, ease: EASE, delay: 0.2 }} /></div><span><s>{before.toLocaleString('en-US')}</s> → <b>{after.toLocaleString('en-US')} units</b></span></div>
                  <div className="xmsum-rows">
                    {[['cancel', 'Cancel the markdown', 'Excess is fully resolved', '#DDF5E8', '#25744F'], ['delay', 'Delay and reduce depth to 15%', 'Excess is partly resolved', '#EAF4FD', '#2C6FA8'], ['keep', 'Keep the original markdown', 'Too much excess remains', '#FEF1E7', '#A8561F']].map(([k, t, s, bg, fg]) => (
                      <div key={k} className="xmsum-r" style={{ background: bg }}><b style={{ color: fg }}>{cnt[k]}</b><div><span>{t}</span><small>{s}</small></div></div>))}
                  </div>
                  <div className="xrsn"><div className="xrsn-h"><Icon d={P.star} size={14} sw={1.8} /><b>How I decided</b></div>
                    <ul><li>Excess left at the markdown date after the stock moves.</li><li>Projected sell-through with and without a later date.</li><li>Margin kept at full price against the cost of holding stock longer.</li><li>Price floor (15% depth) and the season-end date, Feb 14.</li></ul></div>
                </motion.div>
              </>)}
            {mlog.map((m) => (m.k === 'u' ? <UserMsg key={m.id} html={m.html} /> : <MsRow key={m.id}><span dangerouslySetInnerHTML={{ __html: m.html }} /></MsRow>))}
            {allDone && <MsRow><div className="xms-done"><Icon d={P.check} size={18} sw={3} /><div><b>All {rows.length} decided</b><small>Checkpoint set for {CHECK}.</small></div><Btn onClick={back}>Return to Iris →</Btn></div></MsRow>}
          </div>
          {ready && SUGM.length > 0 && (
            <motion.div className="qwrap" key={mlog.length + String(ws) + pend} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: 0.2 }}>
              <div className="qgrp"><div className="qlab">SUGGESTED NEXT STEPS</div>
                {SUGM.map((o) => (<motion.button key={o.t} className={`ql${o.primary ? ' prim' : ''}`} onClick={o.run} whileHover={{ x: 3 }} whileTap={{ scale: 0.99 }}><Icon d={o.primary ? P.next : P.q} size={14} sw={2} /><span>{o.t}</span><Icon d={P.chev} size={13} sw={2.2} /></motion.button>))}
              </div>
            </motion.div>)}
        </div>
        <XComposer onSend={ask} big />
      </motion.section>
      {ws && <XDivider splitRef={splitRef} setWidth={setLpW} setDrag={setDrag} width={lpW} />}
      <AnimatePresence initial={false}>
        {ws && (
          <motion.section key="msrp" className="rp" aria-label="Review canvas" initial={{ opacity: 0, x: 70 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 70 }} transition={{ duration: 0.5, ease: EASE }}>
            <div className="wsbar"><b>Review canvas</b>
              <div className="wsw" role="group" aria-label="Layout">{[['Chat wider', 640], ['Balanced', 470], ['Report wider', 340]].map(([lb, v]) => (<button key={lb} className={Math.abs(lpW - v) < 40 ? 'on' : ''} onClick={() => setLpW(v)}>{lb}</button>))}</div>
              <button className="wsx" onClick={() => setWs(false)} aria-label="Close canvas, keep the conversation"><Icon d="M5 5l14 14 M19 5L5 19" size={15} sw={2.2} />Close</button></div>
            <div className="xnav">{[['all', `All ${rows.length}`], ['cancel', `Cancel ${cnt.cancel}`], ['delay', `Delay ${cnt.delay}`], ['keep', `Keep ${cnt.keep}`]].map(([k, t]) => <button key={k} className={flt === k ? 'on' : ''} onClick={() => { setFlt(k); setShowAll(false); }}>{t}</button>)}</div>
            {pend > 0 && <div className="xmsbulk"><div><b>{pend} requests waiting</b><small>Apply my recommendation to each, or decide one by one below.</small></div><Btn onClick={applyAll}>Apply recommendation to all {pend}</Btn></div>}
            <div className="xmsblock"><AlertCards ap={ap} dec={dec} setDec={decide} limit={showAll ? 999 : 5} filter={flt} />
              {recs.filter((x) => flt === 'all' || x.rec.act === flt).length > 5 && !showAll && <button className="xlink" onClick={() => setShowAll(true)}>Show all {recs.filter((x) => flt === 'all' || x.rec.act === flt).length} requests</button>}</div>
          </motion.section>)}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ recommendations */
const ALLLOCS = BK.flatMap((x) => x.locs);
const scopeRows = (sc) => (sc.t === 'loc' ? ROWS.filter((r) => r.loc.id === sc.v) : sc.t === 'bucket' ? ROWS.filter((r) => r.b.id === sc.v) : sc.t === 'kind' ? ROWS.filter((r) => r.b.kind === sc.v) : ROWS);
const Val = ({ r, c }) => {
  const p = r.parts.find((x) => x.code === c);
  const F = (a, b, note) => <span className="xval"><s>{a}</s><i>→</i><b>{b}</b>{note && <em>{note}</em>}</span>;
  if (c === 'R1') return F(`Min ${r.minCur}`, `Min ${r.minRec}`, `hold ${p.units} units on order`);
  if (c === '2a') return F(r.md, NDATE[r.md], 'discount 25% → 15%');
  if (c === '2b-i') return F(`${p.units} units at DC`, 'Wave 2 stores', 'Stores #208, #211, #224');
  if (c === '2b-ii') return F('0 new stores', '3 new stores', `${p.units} units`);
  if (c === '2c-i') return F(r.loc.name, 'Store #208', `${p.units} units`);
  return F(r.loc.name, 'E-commerce', `${p.units} units`);
};
const LEAD = {
  R1: (u) => `lower the minimum stock level and hold <b>${u} units</b> of incoming replenishment, so more stock stops arriving where it will not sell.`,
  '2a': () => 'move the markdown two weeks later and reduce the discount from 25% to 15%. The remaining stock gets more time at full price.',
  '2b-i': (u) => `send <b>${u} units</b> of DC stock to the stores that sell it fastest, ahead of the markdown date.`,
  '2b-ii': (u) => `range <b>${u} units</b> into new stores that match the style-color's rate of sale.`,
  '2c-i': (u) => `move <b>${u} units</b> from overstocked stores to a store that will sell them at full price.`,
  '2c-ii': (u) => `route <b>${u} units</b> to e-commerce, where full-price demand is.`,
};
const RUNS = { R1: ['p-pur', 'Runs in InventorySmart', 'MarkSmart is not involved.'], '2a': ['p-tea', 'Needs MarkSmart approval', 'The pricing owner makes the final call.'] };

function RecCard({ c, sc, ap, apply, canvas, openMS, alertN }) {
  const [skip, setSkip] = useState(false);
  const all = scopeRows(sc).filter((r) => r.levers.includes(c));
  const pend = all.filter((r) => !(ap[r.id] && ap[r.id].acts && ap[r.id].acts[c]));
  const base = pend.length ? pend : all;
  const pr = base.map((r) => r.parts.find((p) => p.code === c));
  const units = pr.reduce((a, p) => a + p.units, 0), net = pr.reduce((a, p) => a + p.net, 0);
  const locs = new Set(base.map((r) => r.loc.id)).size, dc = base.every((r) => r.b.kind === 'dc');
  const run = RUNS[c] || ['p-pur', 'Runs in InventorySmart', 'If it lowers markdown exposure enough, MarkSmart gets a request automatically.'];
  const toMS = c !== 'R1';
  return (
    <motion.div className={`xrec${skip ? ' skip' : ''}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="xrec-h"><span className="xrec-ic"><Icon d={P.next} size={15} sw={2.2} /></span><div><span className="l1eye">RECOMMENDED ACTION</span><b>{LV[c].t}</b></div><Pill c={run[0]}>{run[1]}</Pill></div>
      <p className="xrec-lead" dangerouslySetInnerHTML={{ __html: `Across <b>${locs} ${dc ? (locs === 1 ? 'DC' : 'DCs') : locs === 1 ? 'store' : 'stores'}</b> and <b>${base.length} style-colors</b>, I recommend you ${LEAD[c](units)}` }} />
      <div className="xsc-tiles">
        <Metric l={dc ? 'DCs' : 'Stores'} v={locs} /><Metric l="Style-colors" v={base.length} /><Metric l="Excess removed" v={`${units.toLocaleString('en-US')} u`} /><Metric l="Net margin" v={SK(net)} />
      </div>
      <div className="xrec-t">
        <div className="xrec-th"><span>Where</span><span>Recommended change</span></div>
        {base.slice(0, 3).map((r) => (<div key={r.id} className="xrec-r"><span><b>{r.loc.name} {r.loc.num}</b><small>{r.name}, {r.color}</small></span><Val r={r} c={c} /></div>))}
        {base.length > 3 && <div className="xrec-more">+ {base.length - 3} more style-colors. See every value in the canvas.</div>}
      </div>
      <div className="xrec-why"><Icon d={P.trend} size={14} sw={2} /><span>{LV[c].why} {run[2]}</span></div>
      {pend.length > 0 && !skip ? (
        <div className="xrec-act"><Btn onClick={() => apply(c, pend)}>{c === '2a' ? `Send ${pend.length} to MarkSmart` : `Approve all ${pend.length}`}</Btn><Btn kind="secondary" onClick={() => canvas(c, sc)}>Review in canvas</Btn><button className="xlink" onClick={() => setSkip(true)}>Not now</button></div>
      ) : skip ? <div className="xrec-note">Skipped for now. It stays in the suggestions.</div> : (
        <div className="xs-ok"><Icon d={P.check} size={15} sw={3} /><div><b>{c === '2a' ? 'Sent to MarkSmart' : 'Executed in InventorySmart'}</b><p>Applied to all {all.length} style-colors.{toMS && alertN > 0 ? ' MarkSmart has requests waiting for the pricing owner.' : ''}</p></div>
          {toMS && alertN > 0 && <Btn size="small" onClick={openMS}>Open in MarkSmart →</Btn>}</div>)}
    </motion.div>
  );
}

function RecBlock({ c, sc, onReady, ...rest }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const id = setTimeout(() => { setReady(true); setTimeout(onReady, 120); }, 1200); return () => clearTimeout(id); }, []); // eslint-disable-line
  return ready ? <RecCard c={c} sc={sc} {...rest} /> : <Loader lines={['Checking capacity and sell-through', 'Pricing the action']} />;
}

/* ------------------------------------------------------------------ guided plan: steps unlock one after another */
const ICN = { min: 'M4 7h16 M7 12h10 M10 17h4', s2s: P.swap, dc: 'M3 9l9-6 9 6v11H3z M9 20v-7h6v7', md: 'M7 3v4 M17 3v4 M4 8h16v12H4z M4 13h16' };
const PLAN = [
  { id: 'min', title: 'Lower store minimums', ask: 'Lower the minimums where stock is already too high', sys: 'IS', tone: 'lav', blurb: 'Stop more stock arriving where it will not sell' },
  { id: 's2s', title: 'Store-to-store transfers', ask: 'Move excess stock between stores that can sell it', sys: 'IS', tone: 'mint', blurb: 'Move trapped stock to stores that sell it at full price' },
  { id: 'dc', title: 'Place DC stock where it sells', ask: 'Place the DC stock where it will sell', sys: 'IS', tone: 'sky', blurb: 'Allocate the stock held in the DC to stores and e-commerce' },
  { id: 'md', title: 'Move the markdown date', ask: 'Move the markdown date where it makes sense', sys: 'MS', tone: 'peach', blurb: 'Give the remaining stock more time at full price' },
];
const stepOf = (r, c) => (c === 'R1' ? 'min' : c === '2a' ? 'md' : c === '2c-i' ? 's2s' : c === '2c-ii' ? (r.b.kind === 'store' ? 's2s' : 'dc') : 'dc');
const stepItems = (id, sc) => scopeRows(sc).flatMap((r) => r.parts.filter((p) => stepOf(r, p.code) === id).map((p) => ({ r, p, c: p.code })));
const isDone = (ap, x) => !!(ap[x.r.id] && ap[x.r.id].acts && ap[x.r.id].acts[x.c]);
const stepStat = (id, sc, ap, ps) => { const it = stepItems(id, sc); if (!it.length) return 'none'; const pend = it.filter((x) => !isDone(ap, x)); return !pend.length ? 'done' : ps[id] === 'skipped' ? 'skipped' : 'pending'; };
const uOf = (x) => (x.c === '2a' ? Math.round(x.p.units * 0.6) : x.p.units);
const stepNums = (id, sc, ap, onlyPending, code) => { const it = stepItems(id, sc).filter((x) => (!onlyPending || !isDone(ap, x)) && (!code || x.c === code)); return { it, n: it.length, units: it.reduce((a, x) => a + uOf(x), 0), net: it.reduce((a, x) => a + x.p.net, 0), locs: new Set(it.map((x) => x.r.loc.id)).size }; };
const gateOk = (steps, sc, ap, ps, id) => { const i = steps.findIndex((s) => s.id === id); return i >= 0 && steps.slice(0, i).every((s) => stepStat(s.id, sc, ap, ps) !== 'pending'); };

/* DC allocation plans: stores allocated, units, % unfulfilled, DC stock left and its value */
const sn = (r) => parseInt(r.sku.slice(3), 10);
const unitCost = (r) => 28 + (Math.floor(sn(r) / 13) % 5) * 6;
const POOL = { '2b-i': ['#208 Atlanta', '#211 Charlotte', '#224 Nashville', '#238 Orlando', '#246 Savannah', '#219 Raleigh'], '2b-ii': ['#301 Dayton', '#305 Toledo', '#312 Akron', '#318 Erie', '#322 Flint'] };
const allocOf = (r, c, p) => {
  const k = Math.floor(sn(r) / 13), pct = 3 + ((k * 5) % 10), stores = c === '2c-ii' ? ['E-commerce'] : [0, 1, 2].map((i) => POOL[c][(k + i) % POOL[c].length]);
  const demand = Math.round(p.units / (1 - pct / 100));
  return { stores, pct, demand, unf: demand - p.units, left: Math.max(0, r.onHand - p.units) };
};
const D$ = (v) => '$' + (v >= 1000 ? (v / 1000).toFixed(1) + 'K' : Math.round(v));
const dcM = (its) => {
  const st = new Set(); let units = 0, demand = 0, unf = 0, net = 0, leftU = 0, leftV = 0;
  its.forEach((x) => { const a = allocOf(x.r, x.c, x.p); a.stores.forEach((s) => st.add(s)); units += x.p.units; demand += a.demand; unf += a.unf; net += x.p.net; leftU += a.left; leftV += a.left * unitCost(x.r); });
  return { n: its.length, stores: st.size, units, pct: demand ? Math.round((unf / demand) * 1000) / 10 : 0, leftU, leftV, net };
};
const DCNAME = { '2b-i': 'Push to existing stores', '2b-ii': 'Range into new stores', '2c-ii': 'Route to e-commerce' };

const rowWhy = (r, ap) => { const a = ap[r.id] || {}, acts = { ...(a.acts || {}) }; delete acts['2a']; const p = r.parts.find((q) => q.code === '2a'), hold = Math.max(1, Math.round(r.cost * 0.35)); return { resid: afterOf(r, { acts }), st0: stOf(r, { acts }), st1: stOf(r, { acts: { ...acts, '2a': true } }), hold, gross: (p ? p.net : 0) + hold }; };
const rowWhyText = (r, ap) => { const w = rowWhy(r, ap); return `<b>Why:</b> ${w.resid} units are still projected at the markdown date after your stock moves. Two more weeks lifts sell-through from ${w.st0}% to ${w.st1}% and keeps ${K(w.gross)} of margin against ${K(w.hold)} of holding cost.`; };
const whyOf = (id, sc, ap) => {
  const m = stepNums(id, sc, ap), it = m.it, u = m.units.toLocaleString('en-US'), n = it.length || 1;
  if (id === 'min') return [`Shelf stock at these stores is above the presentation minimum, and projected full-price sales before the markdown will not clear it.`, `Holding <b>${u} units</b> of incoming replenishment stops the excess growing. New minimums average <b>${Math.round(it.reduce((a, x) => a + x.r.minCur, 0) / n)} → ${Math.round(it.reduce((a, x) => a + x.r.minRec, 0) / n)}</b> units.`, 'No stock moves and the action is reversible, so it is the lowest-risk first step and does not need MarkSmart.'];
  if (id === 's2s') return [`The source stores will still hold <b>${u} surplus units</b> at the markdown date, with no full-price sales to clear them.`, 'Destination stores sell faster and have room. Transit is 3 days against at least 4 days of runway, so the stock arrives in time.', `Moving stock costs less than the margin it protects: <b>${SK(m.net)}</b> net after transfer cost.`];
  if (id === 'dc') { const M = dcM(it); return [`The DC holds <b>${u} more units</b> than the stores need at full price before the markdown.`, `Allocation follows each style-color's rate of sale: <b>${M.stores} stores</b> receive stock and <b>${M.pct}%</b> of store demand stays unfulfilled.`, `<b>${D$(M.leftV)}</b> of stock stays in the DC (${M.leftU.toLocaleString('en-US')} units) for replenishment.`]; }
  const ws = it.map((x) => rowWhy(x.r, ap)), resid = ws.reduce((a, w) => a + w.resid, 0), st0 = Math.round(ws.reduce((a, w) => a + w.st0, 0) / n), st1 = Math.round(ws.reduce((a, w) => a + w.st1, 0) / n), gross = ws.reduce((a, w) => a + w.gross, 0), hold = ws.reduce((a, w) => a + w.hold, 0);
  return [`This comes last on purpose. After the stock moves you approved, <b>${resid} units</b> are still projected at the markdown date across ${it.length} style-colors.`, `Two more weeks at full price lifts projected sell-through from <b>${st0}%</b> to <b>${st1}%</b> on average.`, `It keeps <b>${K(gross)}</b> of full-price margin against <b>${K(hold)}</b> of holding cost, a net of <b>${SK(m.net)}</b>.`, 'Season ends Feb 14 and a 15% discount stays above the price floor, so the new date fits the calendar. The pricing owner makes the final call.'];
};
const WhyBox = ({ id, sc, ap }) => (<div className="xwhy"><b><Icon d={P.star} size={14} sw={1.8} />Why I recommend this</b><ul>{whyOf(id, sc, ap).map((w, i) => <li key={i} dangerouslySetInnerHTML={{ __html: w }} />)}</ul></div>);
const STLEAD = {
  min: (m) => `lower the minimum stock level and hold <b>${m.units.toLocaleString('en-US')} units</b> of incoming replenishment, so less stock lands where it will not sell.`,
  s2s: (m) => `move <b>${m.units.toLocaleString('en-US')} units</b> out of overstocked stores, to stores and channels that will sell them at full price.`,
  dc: (m) => `approve three allocation plans that place <b>${m.units.toLocaleString('en-US')} units</b> of DC stock: early pushes to stores, new stores, and e-commerce.`,
  md: (m) => `move the markdown two weeks later and cut the discount from 25% to 15% on <b>${m.n} style-colors</b>. The remaining stock gets more time at full price.`,
};
const STNOTE = { min: 'Runs in InventorySmart. MarkSmart is not involved.', s2s: 'Runs in InventorySmart. Where stock positions change enough, MarkSmart gets a request automatically.', dc: 'Runs in InventorySmart. Where stock positions change enough, MarkSmart gets a request automatically.', md: 'Needs MarkSmart approval. The pricing owner makes the final call.' };
const tone = (t) => ({ '--tb': { lav: '#F4F0FE', mint: '#EBF8F2', sky: '#EAF4FD', peach: '#FEF1E7' }[t], '--ta': { lav: '#8E7CE6', mint: '#4DB38A', sky: '#5AA6E0', peach: '#E9985F' }[t], '--tf': { lav: '#5B47C4', mint: '#2E7D5B', sky: '#2C6FA8', peach: '#A8561F' }[t] });
const SIc = ({ s, big }) => <span className={`xps-n${big ? ' big' : ''}`}><Icon d={ICN[s.id]} size={big ? 17 : 14} sw={2} /></span>;

function StepStatus({ st }) { return st === 'done' ? <span className="xst ok"><Icon d={P.check} size={11} sw={3.2} />Done</span> : st === 'skipped' ? <span className="xst skip">Skipped</span> : st === 'locked' ? <span className="xst lock"><Icon d={P.lock} size={11} sw={2.2} />Unlocks next</span> : <span className="xst">To decide</span>; }

function PlanCard({ steps, sc, ap, ps, open }) {
  const tot = steps.reduce((a, s) => a + stepNums(s.id, sc, ap).net, 0);
  return (
    <motion.div className="xplan" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="xrec-h"><span className="xrec-ic"><Icon d={P.loop} size={15} sw={2} /></span><div><span className="l1eye">THE PLAN</span><b>{steps.length} actions, in this order</b></div><Pill c="p-grn">{SK(tot)} net</Pill></div>
      <p className="xrec-lead">Stock moves first, so the markdown decision is made on the real position. Each action unlocks when the one before it is decided, and you can approve or skip each. Nothing runs until you do.</p>
      <div className="xplan-list">
        {steps.map((s, i) => { const m = stepNums(s.id, sc, ap), st0 = stepStat(s.id, sc, ap, ps), ok = gateOk(steps, sc, ap, ps, s.id), st = st0 === 'pending' && !ok ? 'locked' : st0; return (
          <motion.button key={s.id} className={`xps${st === 'locked' ? ' off' : ''}`} style={tone(s.tone)} disabled={st === 'locked'} onClick={() => open(s.id)} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.08 }}>
            <SIc s={s} /><span className="xps-b"><b>{s.title}</b><small>{s.blurb} · {m.n} style-colors · {m.locs} {m.locs === 1 ? 'location' : 'locations'}</small></span><span className="xps-v">{SK(m.net)}</span><StepStatus st={st} />
          </motion.button>); })}
      </div>
    </motion.div>
  );
}

/* the DC allocation plans, with the numbers a planner approves against */
function DcPlans({ sc, ap, pending, onApprove, compact }) {
  const codes = ['2b-i', '2b-ii', '2c-ii'].filter((c) => stepNums('dc', sc, ap, false, c).n);
  return (
    <div className={`xdcp${compact ? ' compact' : ''}`}>
      {codes.map((c) => {
        const all = stepNums('dc', sc, ap, false, c).it, pend = all.filter((x) => !isDone(ap, x)), M = dcM(all), done = !pend.length;
        return (
          <div key={c} className={`xdcp-c${done ? ' ok' : ''}`}>
            <div className="xdcp-h"><b>{DCNAME[c]}</b>{done ? <span className="xst ok"><Icon d={P.check} size={11} sw={3.2} />Approved</span> : <span className="xst">Recommended</span>}</div>
            <div className="xdcp-g">
              <div><span>Style-colors</span><b>{M.n}</b></div><div><span>{c === '2c-ii' ? 'Channels' : 'Stores'}</span><b>{M.stores}</b></div><div><span>Allocated units</span><b>{M.units.toLocaleString('en-US')}</b></div>
              <div><span>Unfulfilled</span><b>{M.pct}%</b></div><div><span>DC left</span><b>{M.leftU.toLocaleString('en-US')} u</b></div><div><span>DC left value</span><b>{D$(M.leftV)}</b></div>
            </div>
            <div className="xdcp-f"><span>Net margin <b>{SK(M.net)}</b></span>{!compact && !done && onApprove && <Btn size="small" onClick={() => onApprove(c)}>Approve plan</Btn>}</div>
          </div>);
      })}
    </div>
  );
}

function StepCard({ id, sc, ap, ps, apply, skip, canvas }) {
  const S = PLAN.find((x) => x.id === id), st = stepStat(id, sc, ap, ps), all = stepNums(id, sc, ap), pend = stepNums(id, sc, ap, true), m = pend.n ? pend : all;
  const dc = m.it.every((x) => x.r.b.kind === 'dc'), M = id === 'dc' ? dcM(m.it) : null;
  return (
    <motion.div className="xrec xstep" style={tone(S.tone)} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="xrec-h"><SIc s={S} big /><div><span className="l1eye">RECOMMENDED</span><b>{S.title}</b></div><StepStatus st={st} /></div>
      <p className="xrec-lead" dangerouslySetInnerHTML={{ __html: `Across <b>${m.locs} ${dc ? (m.locs === 1 ? 'DC' : 'DCs') : m.locs === 1 ? 'store' : 'stores'}</b> and <b>${m.n} style-colors</b>, I recommend you ${STLEAD[id](m)}` }} />
      {id === 'dc' ? (
        <>
          <div className="xsc-tiles"><Metric l="Style-colors" v={M.n} s="allocated" /><Metric l="Stores allocated" v={M.stores} s="plus e-commerce" /><Metric l="Allocated units" v={M.units.toLocaleString('en-US')} /><Metric l="Unfulfilled" v={`${M.pct}%`} s="of store demand" /><Metric l="DC remaining" v={`${M.leftU.toLocaleString('en-US')} u`} s={D$(M.leftV) + ' of stock'} /><Metric l="Net margin" v={SK(M.net)} /></div>
          <DcPlans sc={sc} ap={ap} compact />
        </>
      ) : (
        <>
          <div className="xsc-tiles"><Metric l={dc ? 'DCs' : 'Stores'} v={m.locs} /><Metric l="Style-colors" v={m.n} /><Metric l="Excess removed" v={`${m.units.toLocaleString('en-US')} u`} /><Metric l="Net margin" v={SK(m.net)} /></div>
          <div className="xrec-t">
            <div className="xrec-th"><span>Where</span><span>Recommended change</span></div>
            {m.it.slice(0, 3).map((x) => (<div key={x.r.id + x.c} className="xrec-r"><span><b>{x.r.loc.name} {x.r.loc.num}</b><small>{x.r.name}, {x.r.color}</small></span><Val r={x.r} c={x.c} />{id === 'md' && <span className="xwhyrow" dangerouslySetInnerHTML={{ __html: rowWhyText(x.r, ap) }} />}</div>))}
            {m.n > 3 && <div className="xrec-more">+ {m.n - 3} more. The canvas shows every value.</div>}
          </div>
        </>)}
      <WhyBox id={id} sc={sc} ap={ap} />
      <div className="xrec-why"><Icon d={P.trend} size={14} sw={2} /><span>{STNOTE[id]}</span></div>
      {st === 'pending' ? (
        <div className="xrec-act"><Btn onClick={() => apply(id)}>{S.sys === 'MS' ? `Send ${pend.n} to MarkSmart` : id === 'dc' ? `Approve all plans (${pend.n})` : `Approve all ${pend.n}`}</Btn><Btn kind="secondary" onClick={() => canvas(id)}>Review in canvas</Btn><button className="xlink" onClick={() => skip(id)}>Skip, keep as is</button></div>
      ) : st === 'skipped' ? <div className="xrec-note">Skipped. Nothing changes here, and the plan moves on.</div> : <div className="xrec-note">Approved. The result is below.</div>}
    </motion.div>
  );
}

function StepBlock({ onReady, ...p }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const id = setTimeout(() => { setReady(true); setTimeout(onReady, 120); }, 1200); return () => clearTimeout(id); }, []); // eslint-disable-line
  return ready ? <StepCard {...p} /> : <Loader lines={['Checking capacity and sell-through', 'Pricing the recommendation']} />;
}

/* once a step is done, it loads, then shows what happened and what it saved */
const RLOAD = { min: ['Updating store minimums', 'Holding incoming replenishment', 'Recomputing excess at the markdown date'], s2s: ['Creating transfer orders', 'Updating store stock positions', 'Recomputing excess at the markdown date'], dc: ['Creating allocations from the DC', 'Updating DC and store positions', 'Recomputing excess at the markdown date'], md: ['Packaging the requests for MarkSmart', 'Sending to the pricing owner', 'Setting the checkpoint'] };
function ResultCard({ id, steps, sc, ap, ps, goNext, canvasBtn }) {
  const S = PLAN.find((x) => x.id === id), all = stepNums(id, sc, ap), done = all.it.filter((x) => isDone(ap, x)), net = done.reduce((a, x) => a + x.p.net, 0), units = done.reduce((a, x) => a + uOf(x), 0);
  const rows = [...new Map(done.map((x) => [x.r.id, x.r])).values()], before = rows.reduce((a, r) => a + r.units, 0), handled = units, after = Math.max(0, before - handled);
  const al = alertRows(ap).filter((r) => rows.includes(r)).length, i = steps.findIndex((s) => s.id === id), nxt = steps.slice(i + 1).find((s) => stepStat(s.id, sc, ap, ps) === 'pending');
  const M = id === 'dc' ? dcM(done) : null;
  const facts = id === 'min' ? [['Style-colors updated', done.length], ['Avg minimum', `${Math.round(done.reduce((a, x) => a + x.r.minCur, 0) / (done.length || 1))} → ${Math.round(done.reduce((a, x) => a + x.r.minRec, 0) / (done.length || 1))}`], ['Replenishment held', `${units.toLocaleString('en-US')} u`], ['MarkSmart', 'Not involved']]
    : id === 's2s' ? [['Transfers created', done.length], ['Units moved', units.toLocaleString('en-US')], ['Locations touched', new Set(done.map((x) => x.r.loc.id)).size], ['MarkSmart', al ? `${al} requests` : 'Not alerted']]
      : id === 'dc' ? [['Style-colors allocated', M.n], ['Stores allocated', M.stores], ['Unfulfilled', `${M.pct}%`], ['DC remaining', `${M.leftU.toLocaleString('en-US')} u · ${D$(M.leftV)}`]]
        : [['Requests sent', done.length], ['New markdown date', '+2 weeks'], ['Discount', '25% → 15%'], ['Checkpoint', CHECK]];
  return (
    <motion.div className="xrec xstep xresult" style={tone(S.tone)} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="xrec-h"><SIc s={S} big /><div><span className="l1eye">{S.sys === 'MS' ? 'SENT TO MARKSMART' : 'EXECUTED IN INVENTORYSMART'}</span><b>{S.title} is complete</b></div><StepStatus st="done" /></div>
      <div className="xres-hero"><div><b><Num value={net / 10} format={(v) => '+$' + v.toFixed(1) + 'K'} duration={1} /></b><span>net margin protected</span></div>
        <div className="xfin-r"><small>Excess for these style-colors at the markdown date</small><div className="xfin-bar"><i className="b" style={{ width: '100%' }} /><motion.i className="a" initial={{ width: 0 }} animate={{ width: `${before ? (after / before) * 100 : 0}%` }} transition={{ duration: 1, ease: EASE, delay: 0.2 }} /></div><span><s>{before.toLocaleString('en-US')}</s> → <b>{after.toLocaleString('en-US')} units</b></span></div></div>
      <div className="xsc-tiles">{facts.map(([l, v]) => <Metric key={l} l={l} v={v} />)}</div>
      <div className="xrec-act">{nxt ? <Btn onClick={() => goNext(nxt.id)}>Continue to {nxt.title} →</Btn> : <span className="xrec-note">That was the last action. The summary is next.</span>}{canvasBtn}</div>
    </motion.div>
  );
}
function ResultBlock({ id, onReady, ...p }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => { setReady(true); setTimeout(() => onReady && onReady(), 120); }, 1700); return () => clearTimeout(t); }, []); // eslint-disable-line
  return ready ? <ResultCard id={id} {...p} /> : <Loader lines={RLOAD[id]} />;
}

/* what InventorySmart did, what it saved, and what MarkSmart will see */
function sumData(ap) {
  const done = ROWS.filter((r) => ap[r.id] && (ap[r.id].is || ap[r.id].ms));
  const before = done.reduce((a, r) => a + r.units, 0), after = done.reduce((a, r) => a + afterOf(r, ap[r.id]), 0), net = done.reduce((a, r) => a + netOf(r, ap[r.id]), 0);
  const al = alertRows(ap), moved = al.filter((r) => !(ap[r.id].acts && ap[r.id].acts['2a'])), md = al.filter((r) => ap[r.id].acts && ap[r.id].acts['2a']);
  return { done, before, after, net, al, moved, md };
}
function SummaryCard({ steps, sc, ap, ps, openMS, dec, toOutcome, canvas }) {
  const D = sumData(ap), pend = D.al.filter((r) => !dec[r.id]);
  return (
    <motion.div className="xsum-card xfinal" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="xsc-h"><span className="l1eye">INVENTORYSMART · MOVEMENT COMPLETE</span><Pill c="p-grn">{D.done.length} style-colors updated</Pill></div>
      <div className="xfin-hero"><div><b><Num value={D.net / 10} format={(v) => '+$' + v.toFixed(1) + 'K'} duration={1.2} /></b><span>net margin protected</span></div>
        <div className="xfin-ba"><div className="xfin-r"><small>Excess at markdown</small><div className="xfin-bar"><i className="b" style={{ width: '100%' }} /><motion.i className="a" initial={{ width: 0 }} animate={{ width: `${D.before ? (D.after / D.before) * 100 : 0}%` }} transition={{ duration: 1, ease: EASE, delay: 0.2 }} /></div><span><s>{D.before.toLocaleString('en-US')}</s> → <b>{D.after.toLocaleString('en-US')} units</b></span></div></div></div>
      <div className="xfin-steps">
        {steps.map((s) => { const m = stepNums(s.id, sc, ap), st = stepStat(s.id, sc, ap, ps); return (
          <div key={s.id} className={`xfs ${st}`} style={tone(s.tone)}><SIc s={s} /><div><b>{s.title}</b><small>{st === 'done' ? `${m.n} style-colors · ${m.units.toLocaleString('en-US')} units` : st === 'skipped' ? 'Skipped. No change made.' : 'Not decided'}</small></div><em>{st === 'done' ? SK(m.net) : '–'}</em></div>); })}
      </div>
      <div className="xfin-ms">
        <div className="xms-mark"><Icon d={P.tag} size={15} sw={1.8} /></div>
        <div><b>{D.al.length ? 'What MarkSmart will see' : 'Nothing for MarkSmart'}</b>
          <p>{D.al.length ? [D.moved.length && `${D.moved.length} style-colors whose stock position changed (transfers and pushes now cut the excess)`, D.md.length && `${D.md.length} requests to move the markdown date`].filter(Boolean).join(' and ') + '. The pricing owner decides on each.' : 'The changes made keep markdown exposure about the same, so MarkSmart is not alerted.'}</p></div>
      </div>
      <div className="xsc-cta">{pend.length > 0 ? <Btn onClick={openMS}>Open {pend.length} {pend.length === 1 ? 'request' : 'requests'} in MarkSmart →</Btn> : <Btn onClick={toOutcome}>View the outcome and checkpoint →</Btn>}{canvas && <Btn kind="secondary" onClick={canvas}>See it in the canvas</Btn>}</div>
    </motion.div>
  );
}

/* canvas: only the action you are on; the next tab unlocks when this one is decided */
function PlanCanvas({ cur, steps, sc, ap, ps, apply, skip, go, openMS, dec, toOutcome, goNext }) {
  const nav = [{ id: 'overview', t: 'Overview', ok: true }, ...steps.map((s) => { const st = stepStat(s.id, sc, ap, ps); return { id: s.id, t: s.title, st, ok: gateOk(steps, sc, ap, ps, s.id) }; }), { id: 'summary', t: 'Summary', ok: steps.every((s) => stepStat(s.id, sc, ap, ps) !== 'pending') }];
  const S = PLAN.find((x) => x.id === cur);
  return (
    <div className="xview xpc">
      <div className="xnav">{nav.map((x) => <button key={x.id} disabled={!x.ok} className={`${cur === x.id ? 'on' : ''} ${x.st || ''}${x.ok ? '' : ' off'}`} onClick={() => x.ok && go(x.id)}>{x.st === 'done' && <Icon d={P.check} size={11} sw={3.2} />}{!x.ok && <Icon d={P.lock} size={11} sw={2.2} />}{x.t}</button>)}</div>
      {cur === 'overview' && (
        <div className="xovr">
          {steps.map((s, i) => { const m = stepNums(s.id, sc, ap), st0 = stepStat(s.id, sc, ap, ps), ok = gateOk(steps, sc, ap, ps, s.id), st = st0 === 'pending' && !ok ? 'locked' : st0; return (
            <motion.button key={s.id} disabled={!ok} className={`xoc${ok ? '' : ' off'}`} style={tone(s.tone)} onClick={() => go(s.id)} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i, duration: 0.45, ease: EASE }}>
              <div className="xoc-h"><SIc s={s} big /><StepStatus st={st} /></div>
              <b>{s.title}</b><small>{s.blurb}</small>
              <div className="xoc-v">{SK(m.net)}</div>
              <div className="xoc-m">{m.n} style-colors · {m.locs} {m.locs === 1 ? 'location' : 'locations'} · {m.units.toLocaleString('en-US')} units</div>
              <Pill c={s.sys === 'MS' ? 'p-tea' : 'p-pur'}>{s.sys === 'MS' ? 'Needs MarkSmart approval' : 'Runs in InventorySmart'}</Pill>
            </motion.button>); })}
        </div>)}
      {S && (() => {
        const st = stepStat(S.id, sc, ap, ps), all = stepNums(S.id, sc, ap), pend = stepNums(S.id, sc, ap, true), groups = {};
        all.it.forEach((x) => { (groups[x.r.loc.id] = groups[x.r.loc.id] || { loc: x.r.loc, it: [] }).it.push(x); });
        const M = S.id === 'dc' ? dcM(all.it) : null;
        if (st === 'done') return <ResultBlock key={'res' + S.id} id={S.id} steps={steps} sc={sc} ap={ap} ps={ps} goNext={goNext} />;
        return (
          <>
            <div className="xhead" style={tone(S.tone)}>
              <div className="xhead-t"><SIc s={S} big /><div><span className="l1eye">RECOMMENDED FOR APPROVAL</span><h3>{S.title}</h3><p>{S.blurb}.</p></div><StepStatus st={st} /></div>
              {S.id === 'dc'
                ? <div className="xsc-tiles"><Metric l="Style-colors allocated" v={M.n} /><Metric l="Stores allocated" v={M.stores} s="plus e-commerce" /><Metric l="Allocated units" v={M.units.toLocaleString('en-US')} /><Metric l="Unfulfilled" v={`${M.pct}%`} s="of store demand" /><Metric l="DC remaining" v={`${M.leftU.toLocaleString('en-US')} u`} s={D$(M.leftV) + ' of stock'} /><Metric l="Net margin" v={SK(M.net)} /></div>
                : <div className="xsc-tiles"><Metric l="Locations" v={all.locs} /><Metric l="Style-colors" v={all.n} /><Metric l="Excess removed" v={`${all.units.toLocaleString('en-US')} u`} /><Metric l="Net margin" v={SK(all.net)} /></div>}
              <WhyBox id={S.id} sc={sc} ap={ap} />
              <div className="xhead-a">{st === 'pending' ? (<><Btn onClick={() => apply(S.id)}>{S.sys === 'MS' ? `Send ${pend.n} to MarkSmart` : S.id === 'dc' ? `Approve all plans (${pend.n})` : `Approve all ${pend.n}`}</Btn><button className="xlink" onClick={() => skip(S.id)}>Skip, keep as is</button></>) : <span className="xrec-note">Skipped. No change made. The next action is unlocked.</span>}<small>{STNOTE[S.id]}</small></div>
            </div>
            {S.id === 'dc' && <><div className="xsec-t">Recommended allocation plans</div><DcPlans sc={sc} ap={ap} onApprove={(c) => apply('dc', c)} /></>}
            {S.id === 'dc' ? (
              ['2b-i', '2b-ii', '2c-ii'].map((c) => { const it = all.it.filter((x) => x.c === c); if (!it.length) return null; return (
                <div key={c} className="xloc" style={tone(S.tone)}>
                  <div className="xloc-h"><b>{DCNAME[c]}</b><span>{it.length} style-colors</span></div>
                  <div className="xalloc-h"><span>Style-color</span><span>{c === '2c-ii' ? 'Channel' : 'Stores allocated'}</span><span>Allocated</span><span>Unfulfilled</span><span>DC left</span><span>DC left value</span><span>Net</span></div>
                  {it.map((x) => { const a = allocOf(x.r, x.c, x.p); return (
                    <div key={x.r.id + x.c} className={`xalloc-r${isDone(ap, x) ? ' ok' : ''}`}>
                      <span className="xloc-n"><b>{x.r.name}</b><small>{x.r.color} · {x.r.loc.name} · markdown {x.r.md}</small>{x.r.warn && <small className="am">Heads-up: {x.r.warn.t === 'capacity' ? 'soft capacity limit' : 'transit longer than the runway'}</small>}</span>
                      <span className="xal-st">{a.stores.map((s2) => <em key={s2}>{s2}</em>)}</span><span><b>{x.p.units}</b> u</span><span>{a.pct}% <small>({a.unf} u)</small></span><span>{a.left} u</span><span>{D$(a.left * unitCost(x.r))}</span><span className="xloc-v">{SK(x.p.net)}{isDone(ap, x) && <Icon d={P.check} size={13} sw={3} />}</span>
                    </div>); })}
                </div>); })
            ) : Object.values(groups).map((g, gi) => (
              <motion.div key={g.loc.id} className="xloc" style={tone(S.tone)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(gi, 6) * 0.05, duration: 0.4, ease: EASE }}>
                <div className="xloc-h"><b>{g.loc.name} <small>{g.loc.num} · {g.loc.role}</small></b><span>{g.it.length} style-colors · {g.it.reduce((a, x) => a + uOf(x), 0)} units · <b>{SK(g.it.reduce((a, x) => a + x.p.net, 0))}</b></span></div>
                {g.it.map((x) => (
                  <div key={x.r.id + x.c} className={`xloc-r${isDone(ap, x) ? ' ok' : ''}`}>
                    <span className="xloc-n"><b>{x.r.name}</b><small>{x.r.color} · {x.r.sku} · markdown {x.r.md}</small></span>
                    <Val r={x.r} c={x.c} />
                    <span className="xloc-v">{SK(x.p.net)}{isDone(ap, x) && <Icon d={P.check} size={13} sw={3} />}</span>
                    {x.c === '2a' && <span className="xwhyrow" dangerouslySetInnerHTML={{ __html: rowWhyText(x.r, ap) }} />}
                    {x.r.warn && <span className="xwarn"><Icon d={P.warn} size={12} sw={2.2} />{x.r.warn.t === 'capacity' ? 'Soft capacity' : 'Transit vs runway'}</span>}
                  </div>))}
              </motion.div>))}
          </>);
      })()}
      {cur === 'summary' && (steps.every((s) => stepStat(s.id, sc, ap, ps) !== 'pending') ? <SummaryCard steps={steps} sc={sc} ap={ap} ps={ps} openMS={openMS} dec={dec} toOutcome={toOutcome} /> : <div className="xempty"><b>Not ready yet</b><p>Decide every action first. Approve it, or skip it to leave things as they are.</p></div>)}
    </div>
  );
}

/* ------------------------------------------------------------------ chat summary */
const totals = (sub) => sub.reduce((a, x) => ({ locs: a.locs + x.locs.length, sc: a.sc + bkSC(x), units: a.units + x.units, exp: a.exp + x.exp, net: a.net + x.net, cost: a.cost + x.cost }), { locs: 0, sc: 0, units: 0, exp: 0, net: 0, cost: 0 });
const subOf = (f) => BK.filter((x) => !f || x.kind === f);
const QUERY = { null: 'Show me the excess inventory I should act on before the next markdowns', store: 'Which stores will still be overstocked when the markdowns start?', dc: 'Which distribution centres are holding stock the stores will not need?' };
const SLOAD = {
  null: ['Scanning 16 stores and 2 distribution centres', 'Projecting stock to each markdown date in the next 30 days', 'Sizing the margin you can protect'],
  store: ['Checking stock levels across 16 stores', 'Projecting each store to its markdown date', 'Estimating the margin at risk in stores'],
  dc: ['Checking stock held in 2 distribution centres', 'Matching it to what stores can sell at full price', 'Estimating the margin at risk in the DCs'],
};

const BCOL = { 1: '#F4A3A8', 2: '#F6CB8F', 4: '#B7A6F0', 5: '#9CD0F0' };
function SumBlock({ f, open, onReady }) {
  const [ready, setReady] = useState(false);
  const [hv, setHv] = useState(null);
  useEffect(() => { const id = setTimeout(() => { setReady(true); setTimeout(onReady, 120); }, 1700); return () => clearTimeout(id); }, []); // eslint-disable-line
  if (!ready) return <Loader lines={SLOAD[f]} />;
  const sub = subOf(f), T = totals(sub), best = [...sub].sort((a, c) => c.net - a.net)[0], maxExp = Math.max(...sub.map((x) => x.exp));
  const lead = f === 'store' ? `<b>${T.locs} stores</b> hold more than they can sell at full price. 10 are overstocked today and 6 are heading there before their markdowns.`
    : f === 'dc' ? `<b>2 distribution centres</b> are holding stock the stores will not need at full price. One is overstocked today. The other will be once a purchase order lands.`
      : `If nothing changes, <b>${T.units.toLocaleString('en-US')} units</b> will still be on hand when markdowns start across <b>${T.locs} locations</b>. That puts <b>${K(T.exp)}</b> of margin at risk of being given away in discounts.`;
  return (
    <>
      <IrisMsg html={lead + ` Acting now could protect about <b>${SK(T.net)}</b>.`} />
      <motion.div className="xsum-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        <div className="xsc-h"><span className="l1eye">{f === 'store' ? 'STORE EXCESS' : f === 'dc' ? 'DC EXCESS' : 'EXCESS BEFORE MARKDOWN'}</span><Pill c="p-amb">Next 30 days to MD</Pill></div>
        <div className="xsc-tiles">
          <Metric l="Locations" v={T.locs} s={f ? (f === 'store' ? 'stores' : 'DCs') : '16 stores · 2 DCs'} />
          <Metric l="Style-colors" v={T.sc} s="affected" />
          <Metric l="Excess units" v={T.units.toLocaleString('en-US')} s="at the markdown date" />
          <Metric l="At risk" v={K(T.exp)} s="markdown exposure" />
        </div>
        <div className="xsc-viz">
          <div className="xdonut">
            <svg viewBox="0 0 160 160" width="168" height="168" role="img" aria-label="Net margin by group">
              <circle cx="80" cy="80" r="60" fill="none" stroke="var(--chip)" strokeWidth="18" />
              {(() => { const C = 2 * Math.PI * 60; let off = 0; return sub.map((x, i) => { const len = (x.net / T.net) * C, seg = Math.max(2, len - 4), o = off; off += len; return (
                <motion.circle key={x.id} cx="80" cy="80" r="60" fill="none" stroke={BCOL[x.id]} strokeWidth={hv === x.id ? 24 : 18} strokeLinecap="round" strokeDashoffset={-o} transform="rotate(-90 80 80)" style={{ cursor: 'pointer', opacity: hv && hv !== x.id ? 0.35 : 1, transition: 'opacity .2s, stroke-width .2s' }}
                  initial={{ strokeDasharray: `0 ${C}` }} animate={{ strokeDasharray: `${seg} ${C}` }} transition={{ duration: 0.9, ease: EASE, delay: 0.2 + i * 0.1 }} onMouseEnter={() => setHv(x.id)} onMouseLeave={() => setHv(null)} />); }); })()}
            </svg>
            <div className="xdonut-c"><b><Num value={(hv ? sub.find((x) => x.id === hv).net : T.net) / 10} format={(v) => '+$' + v.toFixed(1) + 'K'} duration={0.5} /></b><span>{hv ? sub.find((x) => x.id === hv).name.split(' · ')[1] : 'margin you can protect'}</span></div>
          </div>
          <div className="xlegend">
            {sub.map((x, i) => (
              <div key={x.id} className={`xlg${hv === x.id ? ' on' : ''}`} onMouseEnter={() => setHv(x.id)} onMouseLeave={() => setHv(null)}>
                <div className="xlg-h"><i style={{ background: BCOL[x.id] }} /><b>{x.name}</b><em>{SK(x.net)}</em></div>
                <div className="xlg-bar"><motion.i className="exp" style={{ background: BCOL[x.id] }} initial={{ width: 0 }} animate={{ width: `${(x.exp / maxExp) * 100}%` }} transition={{ duration: 0.8, ease: EASE, delay: 0.25 + i * 0.08 }} />
                  <motion.i className="net" style={{ background: BCOL[x.id] }} initial={{ width: 0 }} animate={{ width: `${(x.net / maxExp) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.45 + i * 0.08 }} /></div>
                <small>{x.locs.length} {x.kind === 'dc' ? (x.locs.length === 1 ? 'DC' : 'DCs') : 'stores'} · {bkSC(x)} style-colors · {x.units.toLocaleString('en-US')} units · protects {SK(x.net)} of {K(x.exp)} at risk ({Math.round((x.net / x.exp) * 100)}%)</small>
              </div>))}
            <div className="xlg-key"><span><i className="a" />At risk</span><span><i className="b" />Margin you can protect</span></div>
          </div>
        </div>
        <div className="xsc-tip"><Icon d={P.trend} size={15} sw={2} /><span>Best place to start: <b>{best.name}</b>, worth {SK(best.net)} across {best.locs.length} {best.kind === 'dc' ? 'DC' : 'stores'}.{f !== 'dc' ? ' Seven false alarms are left out.' : ''}</span></div>
        <div className="xsc-cta"><Btn onClick={() => open(f)}>Open full breakdown →</Btn><small>Opens beside this chat. The thread keeps up as you decide.</small></div>
      </motion.div>
    </>
  );
}

const ANS = (q, f, l) => {
  const t = q.toLowerCase(), sub = subOf(f), T = totals(sub), top = [...sub].sort((a, c) => c.net - a.net)[0];
  if (/start with|which group/.test(t)) return `Start with <b>${top.name}</b>: ${SK(top.net)} net across ${bkSC(top)} style-colors. ${top.type === 'Existing' ? 'The excess already exists, so stock can move now and the payback is quickest.' : 'It is simulated, so prevention is cheap and keeps the markdown from forming.'}`;
  if (/which stores|which dc|attention first/.test(t)) {
    const locs = sub.flatMap((x) => x.locs).sort((a, c) => c.net - a.net).slice(0, 3);
    return `The biggest gains are at:<br>${locs.map((x, i) => `${i + 1}. <b>${x.name} ${x.num}</b> · ${SK(x.net)} · ${x.sc} style-colors · ${x.units.toLocaleString('en-US')} units`).join('<br>')}`;
  }
  if (/nothing/.test(t)) return `If you do nothing, about <b>${T.units.toLocaleString('en-US')} units</b> go on markdown and roughly <b>${K(T.exp)}</b> of margin is given away. The recommended actions cost <b>${K(T.cost)}</b> to run and keep about <b>${SK(T.net)}</b> of it.`;
  if (/false|not counted|exclude/.test(t)) return 'Seven stores are overstocked today but will sell through before the markdown date. They are false alarms, kept for validation and left out of every total.';
  if (/marksmart|alert/.test(t)) return 'MarkSmart only hears about changes that move markdown exposure: any date extension, and stock moves that remove at least a quarter of the excess units. Replenishment-only actions stay inside InventorySmart.';
  if (/capacity|override|warning/.test(t)) return `${(l ? l.rows : ROWS).filter((r) => r.warn).length} style-colors${l ? ' here' : ''} carry a warning. A soft capacity limit needs an explicit override before you can approve. A transit warning means stock may arrive after the markdown starts.`;
  if (/approve|happens/.test(t)) return 'Approving in InventorySmart executes the replenishment hold, push, ranging or transfer. A date extension goes to MarkSmart, where the pricing owner decides. Nothing moves before you approve.';
  return 'I can explain the groups, where to start, what happens if you do nothing, or what happens after you approve. Try one of the suggestions below.';
};

/* ------------------------------------------------------------------ demo guide for the excess flow (reads the screen, so it follows any path) */
const bt = (re, root) => [...(root || document).querySelectorAll('button')].find((b) => re.test((b.textContent || '').replace(/\s+/g, ' ')) && !b.disabled && b.offsetParent !== null && !b.closest('.dgp-wrap'));
function xdemoSnap() {
  const D = document, pl = D.querySelector('.xplan'), steps = pl ? [...pl.querySelectorAll('.xps b')].map((b) => b.textContent) : PLAN.map((p) => p.title), t = steps.length;
  const res = pl ? pl.querySelectorAll('.xst.ok, .xst.skip').length : 0, N = t + 7;
  const names = ['Open the excess alert', 'Start the plan', ...steps, 'Review the summary', 'Open MarkSmart', 'Decide on the requests', 'Return to Iris', 'Run the checkpoint'];
  const out = (n, label, find, done) => ({ n, N, label, find, done: !!done, names });
  const last = (sel) => { const a = [...D.querySelectorAll(sel)]; return a[a.length - 1]; };
  if (D.querySelector('.mshome-mark')) return out(t + 4, 'Click Review & Decide on the MarkSmart alert', () => D.querySelector('.mshome .l1foot button'));
  if (D.querySelector('.xmssplit')) {
    if (bt(/Return to Iris/)) return out(t + 6, 'Return to Iris', () => bt(/Return to Iris/));
    if (!D.querySelector('.xmssplit .rp')) return out(t + 5, 'Open the review canvas to see the reasoning', () => bt(/Review the \d+ requests/));
    return out(t + 5, "Apply MarkSmart's recommendation, or decide one by one", () => bt(/Apply recommendation to all/, D.querySelector('.xmssplit .rp')));
  }
  if (D.querySelector('.xre .pill.p-grn')) return out(t + 7, null, null, true);
  if (D.querySelector('.xre')) return out(t + 7, 'Run the checkpoint', () => bt(/Run checkpoint/));
  if (D.querySelector('.xfinal')) return bt(/requests? in MarkSmart/) ? out(t + 3, 'Review the summary, then open the requests in MarkSmart', () => bt(/requests? in MarkSmart/)) : out(t + 3, 'View the outcome and checkpoint', () => bt(/View the outcome/));
  if (!pl) return out(2, 'Click Walk me through the full plan', () => bt(/Walk me through/));
  const n = Math.min(2 + res + 1, 2 + t), nm = steps[Math.min(res, t - 1)];
  const card = last('.thread .xstep:not(.xresult)');
  if (card && bt(/^(Approve all|Send \d+ to)/, card)) return out(n, `Approve “${nm}”, or skip it`, () => bt(/^(Approve all|Send \d+ to)/, last('.thread .xstep:not(.xresult)')));
  if (bt(/^(Start with|Continue to)/, D.querySelector('.qwrap'))) return out(n, 'Continue with the next action', () => bt(/^(Start with|Continue to)/, D.querySelector('.qwrap')));
  return out(n, null, null);
}
function XDemo() {
  const { demo, setDemo } = useApp();
  const [sn, setSn] = useState(null);
  const fr = useRef(null);
  useEffect(() => {
    const id = setInterval(() => { const s = xdemoSnap(); fr.current = s.find; setSn((p) => (p && p.label === s.label && p.n === s.n && p.N === s.N && p.done === s.done && p.names.join() === s.names.join() ? p : { label: s.label, n: s.n, N: s.N, done: s.done, names: s.names })); }, 300);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!demo.open) return undefined;
    const off = (e) => { if (!e.target.closest('.dgp-wrap')) setDemo((d) => ({ ...d, open: false })); };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, [demo.open, setDemo]);
  const label = sn && sn.label, cue = useMemo(() => (label ? { label, find: () => (fr.current ? fr.current() : null) } : null), [label]);
  if (!sn) return null;
  const C = 2 * Math.PI * 9, pct = Math.min(1, (sn.n - 1) / sn.N);
  return (
    <>
      <div className="dgp-wrap">
        <button className={`dgp${demo.open ? ' open' : ''}`} onClick={() => setDemo({ ...demo, open: !demo.open })} aria-expanded={demo.open} aria-label="Demo guide">
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="9" fill="none" stroke="rgba(120,113,108,.25)" strokeWidth="3" /><motion.circle cx="13" cy="13" r="9" fill="none" stroke={sn.done ? '#16A34A' : '#F59E0B'} strokeWidth="3" strokeLinecap="round" strokeDasharray={C} animate={{ strokeDashoffset: C * (1 - (sn.done ? 1 : pct)) }} transition={{ duration: 0.6 }} transform="rotate(-90 13 13)" /></svg>
          <span><b>{sn.done ? 'Demo complete' : `Demo guide · Step ${sn.n} of ${sn.N}`}</b><small>{sn.done ? 'Use Reset to start again' : sn.label ? 'Next: ' + sn.label : 'Please wait a moment…'}</small></span>
        </button>
        <AnimatePresence>
          {demo.open && (
            <motion.div className="dg-panel" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: EASE }}>
              <div className="dg-h"><b>Demo guide</b><button className={`dg-sw${demo.on ? ' on' : ''}`} role="switch" aria-checked={demo.on} onClick={() => setDemo({ ...demo, on: !demo.on })}><i /><span>Highlights</span></button></div>
              <ol>{sn.names.map((nm, i) => { const k = i + 1, st = sn.done || k < sn.n ? 'done' : k === sn.n ? 'now' : ''; return <li key={nm + i} className={st}><span>{st === 'done' ? <Icon d={P.check} size={11} sw={3.4} /> : k}</span>{nm}</li>; })}</ol>
            </motion.div>)}
        </AnimatePresence>
      </div>
      {demo.on && cue && <Spot cue={cue} idx={sn.n} />}
    </>
  );
}

/* ------------------------------------------------------------------ app: chat on the left, workspace on the right */
const STEPS = ['Alert', 'Plan', 'Execute', 'Summary', 'MarkSmart', 'Outcome'];

function XDivider({ splitRef, setWidth, setDrag, width }) {
  const down = (e) => {
    e.preventDefault(); setDrag(true);
    const move = (ev) => { const l = splitRef.current.getBoundingClientRect().left; setWidth(Math.max(320, Math.min(760, ev.clientX - l))); };
    const up = () => { setDrag(false); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  return (
    <div className="vdiv" role="separator" aria-orientation="vertical" aria-label="Drag to resize chat and workspace" tabIndex={0} onPointerDown={down} onDoubleClick={() => setWidth(470)}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') setWidth(Math.max(320, width - 30)); if (e.key === 'ArrowRight') setWidth(Math.min(760, width + 30)); }}><i /></div>
  );
}

function XComposer({ onSend, big }) {
  const [v, setV] = useState('');
  return (
    <form className="composer" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onSend(v.trim()); setV(''); } }}>
      <label className="sr" htmlFor={big ? 'x-ask-big' : 'x-ask'}>Ask</label>
      <input id={big ? 'x-ask-big' : 'x-ask'} type="text" placeholder={big ? 'Ask MarkSmart anything…' : 'Ask Iris about this excess…'} autoComplete="off" value={v} onChange={(e) => setV(e.target.value)} />
      <div className="crow"><Icon d={P.plus} /><Icon d={P.clip} /><span className="sp" /><span className="fast">Fast</span><Icon d={P.mic} />
        <motion.button className="send" type="submit" aria-label="Send" whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.92 }}><Icon d={P.send} size={18} /></motion.button></div>
    </form>
  );
}

let xid = 1;
export default function XApp() {
  const { setXf, A, xf, setAppSwitch } = useApp();
  const app = (xf && xf.app) || 'is';
  const [view, setView] = useState('alert');
  const [focus, setFocus] = useState(null);
  const [sumF, setSumF] = useState((xf && xf.focus) || null);
  const [ws, setWs] = useState(false);
  const [b, setB] = useState(null);
  const [l, setL] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [ap, setAp] = useState({});
  const [ovr, setOvr] = useState({});
  const [dec, setDec] = useState({});
  const [re, setRe] = useState(false);
  const [msStage, setMsStage] = useState('home');
  const [hl, setHl] = useState(null);
  const [pl, setPl] = useState(false);
  const [cur, setCur] = useState('overview');
  const [ps, setPs] = useState({});
  const [sumPosted, setSumPosted] = useState(false);
  const [log, setLog] = useState(() => { const f = (xf && xf.focus) || null; return [{ id: xid++, k: 'u', html: QUERY[f] }, { id: xid++, k: 'sum', f }]; });
  const [lpW, setLpW] = useState(470);
  const [drag, setDrag] = useState(false);
  const splitRef = useRef(null), th = useRef(null);
  const toEnd = () => { const el = th.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); };
  const say = (...m) => setLog((p) => [...p, ...m.map((x) => (x[0] === 'sum' ? { id: xid++, k: 'sum', f: x[1] } : x[0] === 'rec' ? { id: xid++, k: 'rec', c: x[1], sc: x[2] } : x[0] === 'step' || x[0] === 'result' ? { id: xid++, k: x[0], sid: x[1] } : x[0] === 'plan' || x[0] === 'summary' ? { id: xid++, k: x[0] } : { id: xid++, k: x[0], html: x[1] }))]);
  useEffect(toEnd, [log.length, view]);
  const row = sheet ? ROWS.find((r) => r.id === sheet) : null;
  const wsOpen = ws && view !== 'alert' && app === 'is';
  const n = app === 'ms' ? 5 : view === 'outcome' ? 6 : view === 'plan' ? (cur === 'overview' ? 2 : cur === 'summary' ? 4 : 3) : sheet ? 3 : view === 'detail' || view === 'locs' || view === 'buckets' ? 2 : 1;
  const approved = ROWS.filter((r) => ap[r.id] && (ap[r.id].is || ap[r.id].ms));
  const approvedNet = approved.reduce((a, r) => a + netOf(r, ap[r.id]), 0);
  const alerts = alertRows(ap), pendAlerts = alerts.filter((r) => !dec[r.id]);
  const nm = (r) => `${r.name}, ${r.color}`;

  const summarize = (f) => { setSumF(f); say(['u', QUERY[f]], ['sum', f]); };
  const toBuckets = (f = null) => {
    setFocus(f); setView('buckets'); setSheet(null); setWs(true);
    const t = totals(subOf(f));
    say(['u', f === 'store' ? 'Open the store breakdown' : f === 'dc' ? 'Open the DC breakdown' : 'Open the full breakdown'],
      ['i', `Opened on the right: <b>${subOf(f).length} groups</b>, ${t.sc} style-colors, <b>${SK(t.net)}</b> net margin saved. Pick a group to see its locations. You can close the canvas any time and I will keep this thread up to date.`]);
  };
  const pickBucket = (x) => {
    setB(x); setL(null); setSheet(null); setWs(true);
    if (x.locs.length === 1) { setL(x.locs[0]); setView('detail'); } else setView('locs');
    say(['u', `Open ${x.name}`], ['i', `<b>${x.name}</b>: ${x.locs.length === 1 ? '1 location' : x.locs.length + ' locations'}, ${bkSC(x)} style-colors, <b>${SK(x.net)}</b> net margin saved. ${x.prevent ? 'This excess has not formed yet, so the plan is prevention first.' : 'This excess already exists, so stock can move now.'}`]);
  };
  const pickLoc = (x) => {
    setL(x); setView('detail'); setSheet(null);
    say(['u', `View ${x.sc} style-colors for ${x.name}`], ['i', `<b>${x.name} ${x.num}</b> · ${x.role}. Each style-color shows the action, why it fits, which system runs it and what it saves. Nothing runs until you approve.`]);
  };
  const openSheet = (id) => { setSheet(id); const r = ROWS.find((q) => q.id === id); say(['i', `Opened the plan for <b>${nm(r)}</b> at ${r.loc.name}: ${lvList(r)}, worth <b>${SK(r.net)}</b> after costs.`]); };
  const mark = (p, id, codes) => { const cur = p[id] || {}, acts = { ...(cur.acts || {}) }; let is = cur.is, ms = cur.ms; codes.forEach((c) => { acts[c] = true; if (LV[c].sys === 'IS') is = true; else ms = true; }); return { ...p, [id]: { ...cur, acts, is, ms } }; };
  const approveIS = (id) => {
    const r = ROWS.find((q) => q.id === id), mat = material(r), codes = r.parts.filter((p) => LV[p.code].sys === 'IS').map((p) => p.code);
    setAp((p) => mark(p, id, codes));
    say(['i', `Executed in InventorySmart for <b>${nm(r)}</b> (${SK(netOf(r, { is: true }))}). ${has2a(r) ? 'The markdown date change still needs your Send to MarkSmart.' : mat ? 'The new position materially lowers markdown exposure, so a <b>stock repositioned</b> request is ready for MarkSmart.' : 'This keeps markdown exposure about the same, so <b>no MarkSmart alert</b> is needed.'}`]);
  };
  const sendMS = (id) => {
    const r = ROWS.find((q) => q.id === id);
    setAp((p) => mark(p, id, ['2a']));
    say(['i', `Ready for MarkSmart: <b>${nm(r)}</b>, move the markdown two weeks later and reduce depth to 15%. The pricing owner decides. Checkpoint ${CHECK}.`]);
  };
  const apply = (c, rows) => {
    const todo = rows.filter((r) => !(ap[r.id] && ap[r.id].acts && ap[r.id].acts[c]));
    if (!todo.length) return;
    setAp((p) => todo.reduce((q, r) => mark(q, r.id, [c]), p));
    const locs = new Set(todo.map((r) => r.loc.id)).size, pr = todo.map((r) => r.parts.find((p) => p.code === c)), units = pr.reduce((a, p) => a + p.units, 0), net = pr.reduce((a, p) => a + p.net, 0);
    let tail;
    if (c === '2a') tail = `The pricing owner decides in MarkSmart, and I will check back on ${CHECK}.`;
    else if (c === 'R1') tail = 'This stays inside InventorySmart, so MarkSmart is not alerted.';
    else { const k = todo.filter((r) => !has2a(r) && material(r, { is: true, acts: { ...((ap[r.id] || {}).acts || {}), [c]: true } })).length; tail = k ? `<b>${k}</b> of them cut markdown exposure enough that MarkSmart needs to review. The request is ready.` : 'Markdown exposure barely moves, so MarkSmart is not alerted.'; }
    say(['i', `${c === '2a' ? 'Sent' : 'Done'}. <b>${LV[c].s}</b> applied to <b>${todo.length}</b> style-colors across ${locs} ${locs === 1 ? 'location' : 'locations'}: about ${units.toLocaleString('en-US')} units of excess removed and ${SK(net)} net margin. ${tail}`]);
  };
  const recommend = (c, sc) => {
    const where = sc.t === 'loc' ? ` at ${ALLLOCS.find((x) => x.id === sc.v).name}` : sc.t === 'bucket' ? ` in ${BK.find((x) => x.id === sc.v).name}` : sc.t === 'kind' ? (sc.v === 'store' ? ' across the stores' : ' across the DCs') : '';
    say(['u', LV[c].ask + where], ['rec', c, sc]);
  };
  const reviewRec = (c, sc) => {
    setHl(c); setWs(true); setSheet(null);
    if (sc.t === 'loc') { const x = ALLLOCS.find((q) => q.id === sc.v); setB(x.b); setL(x); setView('detail'); }
    else if (sc.t === 'bucket') { const x = BK.find((q) => q.id === sc.v); setB(x); if (x.locs.length === 1) { setL(x.locs[0]); setView('detail'); } else { setL(null); setView('locs'); } }
    else { setFocus(sc.t === 'kind' ? sc.v : null); setView('buckets'); }
    say(['i', `Opened the detail on the right with <b>${LV[c].s}</b> highlighted. Approve it there or from here, whichever suits you.`]);
  };
  const scPlan = sumF ? { t: 'kind', v: sumF } : { t: 'all' };
  const steps = PLAN.filter((x) => stepItems(x.id, scPlan).length);
  const remaining = steps.filter((x) => stepStat(x.id, scPlan, ap, ps) === 'pending');
  const planNet = steps.reduce((a, x) => a + stepNums(x.id, scPlan, ap).net, 0);
  const startPlan = () => { setPl(true); setView('plan'); setCur('overview'); setWs(true); setSheet(null); say(['u', 'Walk me through the full plan'], ['plan']); };
  const openStep = (id) => { if (!gateOk(steps, scPlan, ap, ps, id)) return; setPl(true); setView('plan'); setCur(id); setWs(true); setSheet(null); say(['u', PLAN.find((x) => x.id === id).ask], ['step', id]); };
  const showStep = (id) => { setView('plan'); setCur(id); setWs(true); };
  const applyStep = (id, code) => {
    const todo = stepItems(id, scPlan).filter((x) => !isDone(ap, x) && (!code || x.c === code)); if (!todo.length) return;
    setAp((p) => todo.reduce((q, x) => mark(q, x.r.id, [x.c]), p));
    const m = { n: todo.length, units: todo.reduce((a, x) => a + x.p.units, 0), net: todo.reduce((a, x) => a + x.p.net, 0) };
    const keys = new Set(todo.map((x) => x.r.id + x.c)), left = stepItems(id, scPlan).filter((x) => !isDone(ap, x) && !keys.has(x.r.id + x.c)).length;
    if (left) { say(['i', `Approved <b>${code ? DCNAME[code] : PLAN.find((x) => x.id === id).title}</b>: ${m.n} style-colors, ${m.units.toLocaleString('en-US')} units, ${SK(m.net)} net margin. ${left} more ${left === 1 ? 'is' : 'are'} still waiting in this step.`]); return; }
    say(['result', id]);
  };
  const goNext = (id) => openStep(id);
  const skipStep = (id) => { setPs((p) => ({ ...p, [id]: 'skipped' })); const nxt = remaining.filter((x) => x.id !== id)[0]; say(['u', `Skip ${PLAN.find((x) => x.id === id).title.toLowerCase()}`], ['i', `Understood. <b>${PLAN.find((x) => x.id === id).title}</b> is skipped and nothing changes for it.${nxt ? ` Next up: <b>${nxt.title}</b>.` : ''}`]); };
  const skipRest = () => { setPs((p) => { const o = { ...p }; remaining.forEach((x) => { o[x.id] = 'skipped'; }); return o; }); say(['u', 'Skip the rest and show me the summary']); };
  useEffect(() => {
    if (!pl || !steps.length || remaining.length || sumPosted) return;
    setSumPosted(true);
    setTimeout(() => { say(['i', 'Every step is decided. Here is what InventorySmart did, what it saved, and what MarkSmart will see.'], ['summary']); setView('plan'); setCur('summary'); setWs(true); }, 3400);
  }, [pl, steps.length, remaining.length, sumPosted]); // eslint-disable-line
  const toOutcome = () => {
    setSheet(null); setView('outcome'); setWs(true);
    say(['u', 'Show the cross-product outcome'], ['i', `<b>${approved.length}</b> ${approved.length === 1 ? 'plan is' : 'plans are'} approved, worth <b>${SK(approvedNet)}</b>. ${alerts.length ? `<b>${alerts.length}</b> ${alerts.length === 1 ? 'needs' : 'need'} a markdown decision in MarkSmart.` : 'None of them change markdown exposure, so MarkSmart is not involved.'}`]);
  };
  const setApp = (a) => setXf((p) => ({ ...p, app: a }));
  const openMS = () => {
    setSheet(null);
    setAppSwitch({ to: 'MarkSmart', sub: `Carrying over ${alerts.length} markdown ${alerts.length === 1 ? 'request' : 'requests'} with updated stock and sell-through` });
    say(['u', 'Open in MarkSmart']);
    setTimeout(() => { setMsStage('home'); setApp('ms'); }, 1500);
    setTimeout(() => setAppSwitch(null), 1950);
  };
  const backToIris = () => {
    setAppSwitch({ to: 'Iris', sub: 'MarkSmart decisions are in. Iris sets the re-evaluation checkpoint' });
    setTimeout(() => {
      setApp('is'); setView('outcome'); setWs(true);
      const cnt = {}; alerts.forEach((r) => { const k = DR[dec[r.id]] || 'Pending'; cnt[k] = (cnt[k] || 0) + 1; }); const parts = Object.entries(cnt).map(([k, v]) => `<b>${v}</b> ${k.toLowerCase()}`);
      say(['i', `MarkSmart responded on ${alerts.length} ${alerts.length === 1 ? 'request' : 'requests'}. ${parts.join('; ')}. Checkpoint is set for ${CHECK}, when I will compare actual against estimated.`]);
    }, 1300);
    setTimeout(() => setAppSwitch(null), 1750);
  };
  const onRe = (v) => {
    setRe(v);
    const items = approved.map((r, i) => Math.round(netOf(r, ap[r.id]) * SCEN[i % SCEN.length][2])), tot = items.reduce((a, x) => a + x, 0);
    say(['u', `Run the ${CHECK} checkpoint`], ['i', `Checkpoint complete. Actual net is <b>${SK(tot)}</b> against an estimate of <b>${SK(approvedNet)}</b>. ${tot >= approvedNet ? 'You are ahead of plan.' : 'Some moved stock is under-delivering, so I flagged what to revisit.'}`]);
  };
  const ask = (q) => say(['u', q], ['i', ANS(q, view === 'alert' ? sumF : focus, l)]);

  const alertChip = pendAlerts.length ? [{ t: `Open ${alerts.length} ${alerts.length === 1 ? 'request' : 'requests'} in MarkSmart`, primary: true, run: openMS }] : [];
  const scNow = view === 'alert' ? (sumF ? { t: 'kind', v: sumF } : { t: 'all' }) : view === 'buckets' ? (focus ? { t: 'kind', v: focus } : { t: 'all' }) : view === 'locs' && b ? { t: 'bucket', v: b.id } : view === 'detail' && l ? { t: 'loc', v: l.id } : null;
  const recAll = !scNow ? [] : Object.keys(LV).map((c) => { const rows = scopeRows(scNow).filter((r) => r.levers.includes(c) && !(ap[r.id] && ap[r.id].acts && ap[r.id].acts[c])); return { c, n: rows.length, net: rows.reduce((a, r) => a + r.parts.find((p) => p.code === c).net, 0) }; }).filter((x) => x.n > 0).sort((x, y) => y.net - x.net);
  const recTop = recAll.slice(0, 3); const md = recAll.find((x) => x.c === '2a'); if (md && !recTop.includes(md)) recTop[2] = md;
  const recChips = recTop.map((x, i) => ({ t: `${LV[x.c].ask} · ${x.n} style-colors · ${SK(x.net)}`, primary: !alertChip.length && i === 0, run: () => recommend(x.c, scNow) }));
  const SUG = {
    alert: [{ t: `Walk me through the full plan · ${steps.length} steps · ${SK(planNet)}`, primary: true, run: startPlan }, 'What happens if I do nothing?'],
    plan: remaining.length ? [{ t: `${steps.some((x) => stepStat(x.id, scPlan, ap, ps) !== 'pending') ? 'Continue to' : 'Start with'} ${remaining[0].title.toLowerCase()} · ${stepNums(remaining[0].id, scPlan, ap).n} style-colors · ${SK(stepNums(remaining[0].id, scPlan, ap).net)}`, primary: true, run: () => openStep(remaining[0].id) }, { t: 'Skip the rest and show me the summary', run: skipRest }]
      : sumPosted ? [...alertChip, { t: 'View the outcome and checkpoint', primary: !alertChip.length, run: toOutcome }] : [],
    buckets: [...alertChip, ...recChips, 'Which group should I start with?', 'What happens if I do nothing?'],
    locs: [...alertChip, ...recChips, 'Which stores need attention first?'],
    detail: [...alertChip, ...recChips, 'Which items need a capacity override?'],
    outcome: [...alertChip, ...(re ? [] : ['When does MarkSmart get an alert?']), 'What happens when I approve?'],
  }[view];
  const goStep = (i) => {
    setSheet(null);
    if (i === 0) { setWs(false); setView('alert'); }
    else if (i === 1) { setWs(true); if (pl) { setView('plan'); setCur('overview'); } else setView('buckets'); }
    else if (i === 2) { setWs(true); setView('plan'); setCur((remaining[0] || steps[steps.length - 1] || { id: 'overview' }).id); }
    else if (i === 3) { setWs(true); setView('plan'); setCur('summary'); }
    else if (i === 4) openMS();
    else { setWs(true); setView('outcome'); }
  };
  const reach = [true, true, pl, sumPosted, alerts.length > 0, approved.length > 0];
  const crumbs = view === 'plan'
    ? [['Plan', () => setCur('overview'), cur === 'overview'], cur !== 'overview' && [cur === 'summary' ? 'Summary' : PLAN.find((x) => x.id === cur).title, () => {}, true]].filter(Boolean)
    : [[focus === 'store' ? 'Store excess' : focus === 'dc' ? 'DC excess' : 'Excess groups', () => { setSheet(null); setView('buckets'); }, view === 'buckets'], b && b.locs.length > 1 && [b.name, () => { setSheet(null); setView('locs'); }, view === 'locs'], l && [`${l.name} ${l.num}`, () => { setSheet(null); setView('detail'); }, view === 'detail'], view === 'outcome' && ['Outcome', () => {}, true]].filter(Boolean);
  return (
    <>
      <nav className="flowbar xbar" aria-label="Excess flow steps">
        <span className="fl">EXCESS FLOW</span>
        <div className="fsteps">
          {STEPS.map((s, i) => {
            const on = n === i + 1, done = n > i + 1, ok = reach[i] && app === 'is';
            return (
              <button key={s} className={`fs${on ? ' on' : ''}${done ? ' done' : ''}`} disabled={!ok && !on} style={!ok && !on ? { opacity: 0.45 } : undefined} onClick={() => ok && goStep(i)}>
                {on && <motion.span layoutId="xs-pill" className="fs-bg" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <b>{done ? <Icon d={P.check} size={11} sw={3.2} /> : i + 1}</b><span>{s}</span>
              </button>);
          })}
        </div>
        <XDemo />
        <button className="fs-reset" onClick={() => setXf(null)}>Back to Home</button>
        <button className="fs-reset" style={{ marginLeft: 0 }} onClick={A.replay}>Reset</button>
      </nav>
      <div className={`frame xframe${app === 'ms' ? ' ms-theme' : ''}`}>
        {app === 'ms' ? (
          <motion.div key="ms" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <MsView ap={ap} dec={dec} setDec={setDec} stage={msStage} setStage={setMsStage} back={backToIris} />
          </motion.div>
        ) : (
          <>
            <div className="phead">
              <Icon d={P.star} size={26} sw={1.6} style={{ color: '#6D5BF0' }} /><span className="t">Ask Iris</span><div className="sp" />
              <button className="sq" aria-label="Back to Iris home" onClick={() => setXf(null)}><Icon d="M5 5l14 14 M19 5L5 19" size={18} sw={2} /></button>
            </div>
            <div className="split" ref={splitRef}>
              <motion.section className={`lp${wsOpen ? '' : ' wide'}`} aria-label="Chat" initial={false} animate={{ width: wsOpen ? lpW : '100%' }} transition={drag ? { duration: 0 } : { duration: 0.55, ease: EASE }}>
                <div className="thread" ref={th}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {log.map((m) => (m.k === 'u' ? <UserMsg key={m.id} html={m.html} /> : m.k === 'i' ? <IrisMsg key={m.id} html={m.html} /> : m.k === 'plan' ? <PlanCard key={m.id} steps={steps} sc={scPlan} ap={ap} ps={ps} open={openStep} /> : m.k === 'result' ? <ResultBlock key={m.id} id={m.sid} steps={steps} sc={scPlan} ap={ap} ps={ps} goNext={goNext} onReady={toEnd} canvasBtn={<Btn kind="secondary" onClick={() => showStep(m.sid)}>See it in the canvas</Btn>} /> : m.k === 'step' ? <StepBlock key={m.id} id={m.sid} sc={scPlan} ap={ap} ps={ps} apply={applyStep} skip={skipStep} canvas={showStep} onReady={toEnd} /> : m.k === 'summary' ? <SummaryCard key={m.id} steps={steps} sc={scPlan} ap={ap} ps={ps} openMS={openMS} dec={dec} toOutcome={toOutcome} canvas={() => { setView('plan'); setCur('summary'); setWs(true); }} /> : m.k === 'rec' ? <RecBlock key={m.id} c={m.c} sc={m.sc} ap={ap} apply={apply} canvas={reviewRec} openMS={openMS} alertN={alerts.length} onReady={toEnd} /> : <SumBlock key={m.id} f={m.f} open={toBuckets} onReady={toEnd} />))}
                  </div>
                  {!wsOpen && view !== 'alert' && <div className="xreopen"><Btn kind="secondary" size="small" onClick={() => setWs(true)}>Reopen canvas</Btn></div>}
                  {SUG && SUG.length > 0 && (
                    <motion.div className="qwrap" key={view + log.length} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: 0.3 }}>
                      <div className="qgrp"><div className="qlab">SUGGESTED NEXT STEPS</div>
                        {SUG.map((q) => { const o = typeof q === 'string' ? { t: q } : q; return (
                          <motion.button key={o.t} className={`ql${o.primary ? ' prim' : ''}`} onClick={() => (o.run ? o.run() : ask(o.t))} whileHover={{ x: 3 }} whileTap={{ scale: 0.99 }}><Icon d={o.primary ? P.next : P.q} size={14} sw={2} /><span>{o.t}</span><Icon d={P.chev} size={13} sw={2.2} /></motion.button>); })}
                      </div>
                    </motion.div>)}
                </div>
                <XComposer onSend={ask} />
              </motion.section>
              {wsOpen && <XDivider splitRef={splitRef} setWidth={setLpW} setDrag={setDrag} width={lpW} />}
              <AnimatePresence initial={false}>
                {wsOpen && (
                  <motion.section key="xrp" className="rp" aria-label="Excess canvas" initial={{ opacity: 0, x: 70 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 70 }} transition={{ duration: 0.5, ease: EASE }}>
                    <div className="wsbar">
                      <div className="xcrumbs">{crumbs.map(([t, fn, on], i) => (<span key={t} className="xc">{i > 0 && <i>/</i>}<button className={on ? 'on' : ''} onClick={fn}>{t}</button></span>))}</div>
                      <div className="wsw" role="group" aria-label="Layout">
                        {[['Chat wider', 640], ['Balanced', 470], ['Report wider', 340]].map(([lb, v]) => (<button key={lb} className={Math.abs(lpW - v) < 40 ? 'on' : ''} onClick={() => setLpW(v)}>{lb}</button>))}
                      </div>
                      <button className="wsx" onClick={() => { setWs(false); setSheet(null); }} aria-label="Close canvas, keep the conversation"><Icon d="M5 5l14 14 M19 5L5 19" size={15} sw={2.2} />Close</button>
                    </div>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div key={view} className="rpin" initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.32, ease: EASE }}>
                        {view === 'plan' && <PlanCanvas cur={cur} steps={steps} sc={scPlan} ap={ap} ps={ps} apply={applyStep} skip={skipStep} go={(id) => { setCur(id); }} openMS={openMS} dec={dec} toOutcome={toOutcome} goNext={goNext} />}
                        {view === 'buckets' && <BucketsView pick={pickBucket} focus={focus} all={() => toBuckets(null)} />}
                        {view === 'locs' && b && <LocsView b={b} pick={pickLoc} />}
                        {view === 'detail' && l && <DetailView l={l} open={openSheet} ap={ap} hl={hl} apply={apply} />}
                        {view === 'outcome' && <Outcome ap={ap} dec={dec} re={re} setRe={onRe} back={() => setView(l ? 'detail' : 'buckets')} openMS={openMS} />}
                      </motion.div>
                    </AnimatePresence>
                    {view !== 'outcome' && view !== 'plan' && (
                      <div className="xapbar"><span><b>{approved.length ? SK(approvedNet) : '$0.0K'}</b> {approved.length ? `approved · ${approved.length} ${approved.length === 1 ? 'plan' : 'plans'}` : 'approved. Nothing runs without your approval.'}</span>
                        <Btn size="small" kind={approved.length ? 'primary' : 'secondary'} disabled={!approved.length} onClick={toOutcome}>View cross-product outcome →</Btn></div>)}
                  </motion.section>)}
              </AnimatePresence>
            </div>
            <AnimatePresence>{row && <Sheet key={row.id} r={row} ap={ap} ovr={ovr} setOvr={setOvr} close={() => setSheet(null)} approveIS={approveIS} sendMS={sendMS} />}</AnimatePresence>
          </>)}
      </div>
    </>
  );
}
void useMemo;
