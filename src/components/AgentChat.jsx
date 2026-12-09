import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, animate, motion } from 'framer-motion';
import './agent.css';
import './agentTheme.css';
import { useApp } from '../store.jsx';
import { EASE, Html, Icon, Num, P } from './ui.jsx';
import { SK, irisCfg, msCfg } from './agentConfigs.js';
import { est2, PORTFOLIO } from '../data.js';
import { RULES } from '../demoData.js';

const BASE = PORTFOLIO.baseST;

/* One full-screen conversation for the whole journey: analysis, scenarios, comparison, decision, execution, outcome.
   No canvas, no side panel. Every step is a card in the same thread. */

const rise = (d = 0) => ({ initial: { opacity: 0, y: 18, filter: 'blur(5px)' }, animate: { opacity: 1, y: 0, filter: 'blur(0px)' }, transition: { duration: 0.55, ease: EASE, delay: d } });
const STEP_MS = 520;

const Av = ({ ms }) => (ms ? <div className="msav"><Icon d={P.tag} size={15} /></div> : <div className="av"><Icon d={P.star} size={16} /></div>);
const Row = ({ ms, children, delay = 0, full }) => (
  <motion.div className="ac-row" {...rise(delay)}><Av ms={ms} /><div className={`ac-body${full ? ' full' : ''}`}>{children}</div></motion.div>
);
const User = ({ children }) => (
  <motion.div className="ac-user" initial={{ opacity: 0, x: 18, scale: 0.97 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ duration: 0.35, ease: EASE }}>{children}</motion.div>
);
const Thinking = ({ ms, kind, label }) => (kind === 'dots'
  ? <Row ms={ms}><div className="typing wide"><i /><i /><i /></div></Row>
  : <Row ms={ms} full><div className={`ac-sk ${kind}`}>{label && <div className="ac-sk-c"><i className="spin" />{label}…</div>}<i className="w60" /><i className="w90" /><i className="w75" />{kind !== 'answer' && <><i className="w90" /><i className="w40" /></>}</div></Row>);

/* number that counts up on mount */
function Count({ c, duration = 1.3 }) {
  const [v, setV] = useState(c.from);
  useEffect(() => { const ctl = animate(c.from, c.v, { duration, ease: EASE, onUpdate: setV }); return () => ctl.stop(); }, []); // eslint-disable-line
  return <>{c.f(v)}</>;
}

/* text that types in word by word, then reports back */
function Stream({ html, onEnd, speed = 30 }) {
  const toks = useMemo(() => html.split(' '), [html]);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= toks.length) { if (onEnd) onEnd(); return undefined; }
    const id = setTimeout(() => setN(n + 1), speed);
    return () => clearTimeout(id);
  }, [n]); // eslint-disable-line
  return <Html as="div" html={toks.slice(0, n).join(' ')} />;
}

/* ---- 1. analysis: a report being built, step by step ---- */
function Analysis({ cfg, ms, onDone, done, secs }) {
  const [p, setP] = useState(0), [s, setS] = useState(0);
  const total = cfg.phases.reduce((a, x) => a + x.steps.length, 0);
  const finished = done || p >= cfg.phases.length;
  const count = finished ? total : cfg.phases.slice(0, p).reduce((a, x) => a + x.steps.length, 0) + s;
  useEffect(() => {
    if (done) return undefined;
    if (p >= cfg.phases.length) { const id = setTimeout(onDone, 450); return () => clearTimeout(id); }
    const id = setTimeout(() => { if (s + 1 < cfg.phases[p].steps.length) setS(s + 1); else { setP(p + 1); setS(0); } }, STEP_MS);
    return () => clearTimeout(id);
  }, [p, s, done]); // eslint-disable-line
  const share = Math.round((count / total) * 100);
  return (
    <Row ms={ms} full>
      <motion.div layout className={`ac-analysis${finished ? ' fin' : ''}`} transition={{ duration: 0.45, ease: EASE }}>
        <div className="ac-an-h">
          {!finished && <span className="ac-orb"><i /><i /></span>}
          <span className="ac-an-t">{finished ? `Process steps (${cfg.phases.length}/${cfg.phases.length})` : ms ? 'Reviewing the alert against your rules' : 'Building your full-price report'}</span>
          <span className="ac-an-s">{finished ? `Completed in ${secs}s` : `${share}%`}</span>
          {!finished && <button className="ac-skip" onClick={() => setP(cfg.phases.length)}>Skip</button>}
        </div>
        {!finished && <div className="ac-bar"><motion.i animate={{ width: `${Math.max(4, share)}%` }} transition={{ duration: 0.5, ease: EASE }} /></div>}
        <ol className="ac-phases">
          {cfg.phases.map((ph, n) => {
            const st = finished || n < p ? 'done' : n === p ? 'now' : '';
            return (
              <motion.li key={ph.title} className={st} initial={false} animate={{ opacity: st || finished ? 1 : 0.38 }}>
                <span className="ac-ph-i">{st === 'done' ? <Icon d={P.check} size={12} sw={3.2} /> : st === 'now' ? <i className="spin" /> : n + 1}</span>
                <span className="ac-ph-t">
                  <b>{ph.title}</b>
                  <AnimatePresence mode="wait" initial={false}>
                    {st === 'now' && <motion.small key={`n${s}`} className="live" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.2 }}>{ph.steps[s]}…</motion.small>}
                    {st === 'done' && !finished && <motion.small key="d" className="found" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>{ph.found}</motion.small>}
                  </AnimatePresence>
                </span>
              </motion.li>);
          })}
        </ol>
      </motion.div>
    </Row>
  );
}

/* ---- 2. first response: summary line, headline numbers, three cards ---- */
function Timeline({ data, label }) {
  const max = Math.max(...data.map((d) => d[1]));
  if (data.length === 1) return <div className="ac-tl"><small>{label}</small><div className="ac-tl-one"><b>{data[0][1]}</b><span>all land on <u>{data[0][0]}</u></span></div></div>;
  return (
    <div className="ac-tl"><small>{label}</small>
      <div className="ac-tl-b">
        {data.map(([d, n], i) => (
          <div key={d} className={i === 0 ? 'first' : ''}><b>{n}</b>
            <motion.i initial={{ height: 0 }} animate={{ height: 8 + (n / max) * 40 }} transition={{ duration: 0.8, ease: EASE, delay: 0.5 + i * 0.12 }} /><span>{d}</span></div>))}
      </div>
    </div>
  );
}

function Lifts({ data }) {
  const span = data.hi - data.lo || 1;
  return (
    <div className="ac-lifts">
      {data.items.map(([nm, f, t], k) => (
        <div key={nm}>
          <span>{nm}</span>
          <i><motion.u initial={{ width: 0 }} animate={{ width: `${((t - f) / span) * 100}%` }} style={{ left: `${((f - data.lo) / span) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.6 + k * 0.1 }} /></i>
          <b>{t.toFixed(1)}%</b><em>+{(t - f).toFixed(1)}</em>
        </div>))}
      <small>Bar = lift from each style-color's baseline</small>
    </div>
  );
}

function InsightCard({ c, n }) {
  return (
    <motion.div className={`ac-ic ${c.tone}${c.wide ? ' wide' : ''}`} {...rise(0.35 + n * 0.16)}>
      <div className="ac-ic-h"><i />{c.title}{c.sub && <small>{c.sub}</small>}</div>
      {c.timeline && <Timeline data={c.timeline} label={c.tlLabel} />}
      {c.bullets && <ul>{c.bullets.map((b, k) => <li key={k}><Html html={b} /></li>)}</ul>}
      {c.lifts && <Lifts data={c.lifts} />}
      {c.excess && (
        <div className="ac-xw">
          <div className="ac-xw-t">{c.excess.tiles.map((t) => <div key={t.l}><small>{t.l}</small><b>{t.v}</b><span>{t.sub}</span></div>)}</div>
          <div className="ac-xw-tb">
            <span className="th">Style-color</span><span className="th">Markdown date</span><span className="th r">Unsold at markdown</span><span className="th r">Extra full-price units</span><span className="th r">Margin</span>
            {c.excess.items.map((r) => (
              <Fragment key={r.id}>
                <span className="k"><b>{r.name}</b><small>{r.color} · {r.dc} units at the DC</small></span>
                <span className="dt"><em>{r.md}</em><Icon d={P.arrow} size={13} sw={2.2} /><b>{r.nd}</b><u>+{r.days} days</u></span>
                <span className="r">{r.risk}</span><span className="r">+{r.extra}</span><span className="r g">{SK(r.val)}</span>
              </Fragment>))}
          </div>
          <p className="ac-xw-r">{c.excess.rule}</p>
        </div>)}
      {c.actions && (
        <div className="ac-acts">
          {c.actions.length > 1 && <div className="cf-bar">{c.actions.map((x, k) => <motion.u key={x.title} style={{ background: x.color }} initial={{ width: 0 }} animate={{ width: `${x.share * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.7 + k * 0.1 }} />)}</div>}
          <div className="ac-acts-g" style={{ gridTemplateColumns: `repeat(${c.actions.length}, minmax(0, 1fr))` }}>
            {c.actions.map((x) => (
              <div key={x.title} className="ac-act2" style={{ '--c': x.color }}>
                <i /><b>{x.title}</b><p>{x.desc}</p>{x.note && <span className="nt">{x.note}</span>}
                <div><em>{SK(x.val)}</em><span>{Math.round(x.share * 100)}% of the benefit</span></div>
              </div>))}
          </div>
        </div>)}
      {c.insight && <div className="ac-ic-in"><Icon d={P.trend} size={13} sw={2.2} /><span>{c.insight}</span></div>}
    </motion.div>
  );
}

/* lead and headline numbers, then the cards that come first, then whatever the caller puts between (scenarios, style table), then supporting analysis */
function Insights({ cfg, ms, children }) {
  const [ld, setLd] = useState(false);
  const early = cfg.cards.filter((c) => !c.late), late = cfg.cards.filter((c) => c.late);
  return (
    <>
      <Row ms={ms}><Stream html={cfg.lead} onEnd={() => setLd(true)} /></Row>
      {ld && (
        <>
          <div className="ac-strip">
            {cfg.strip.map((t, n) => (
              <motion.div key={t.l} className="ac-tile" {...rise(n * 0.09)}>
                <small>{t.l}</small><b>{t.c ? <Count c={t.c} /> : t.t}</b><span>{t.sub}</span>
              </motion.div>))}
          </div>
          {early.length > 0 && <div className="ac-rep">{early.map((c, n) => <InsightCard key={c.title} c={c} n={n} />)}</div>}
          <Row ms={ms} delay={0.6}><Html as="div" html={cfg.next} /></Row>
          {children}
          {late.length > 0 && (
            <>
              <div className="ac-sec-h"><span className="ac-eye">SUPPORTING ANALYSIS</span><span className="ac-rule" /></div>
              <div className="ac-rep">{late.map((c, n) => <InsightCard key={c.title} c={c} n={n} />)}</div>
            </>)}
        </>)}
    </>
  );
}

/* ---- 3. scenario cards ---- */
const winners = (cfg) => {
  const w = {};
  cfg.scenarios[0].kpis.forEach((k0) => {
    if (!k0.best) return;
    const vals = cfg.scenarios.map((s) => s.kpis.find((k) => k.k === k0.k).v), t = k0.best === 'max' ? Math.max(...vals) : Math.min(...vals);
    w[k0.k] = cfg.scenarios.filter((s) => s.kpis.find((k) => k.k === k0.k).v === t).map((s) => s.id);
  });
  return w;
};

function ScenarioCard({ s, cfg, view, on, toggle, win, disabled, delay, chosen, onChoose }) {
  const exp = view === 'expanded';
  const rows = s.kpis.filter((k) => exp || !k.more);
  return (
    <motion.div layout className={`ac-sc${on ? ' on' : ''}${s.rec ? ' rec' : ''}${disabled ? ' off' : ''}${chosen ? ' chosen' : ''}${onChoose ? ' pick' : ''}`} {...rise(delay)} onClick={(e) => { if (onChoose && !disabled && !e.target.closest('label')) onChoose(s.id); }}>
      <div className="ac-sc-top"><span className={`ac-tag ${s.tone}`}>{s.tag}</span>{s.rec && <span className="ac-star"><Icon d={P.star} size={11} sw={2} />Suggested</span>}{chosen && <span className="ac-chosen"><Icon d={P.check} size={11} sw={3.2} />Showing</span>}</div>
      <div className="ac-sc-n"><span>Scenario {s.id}</span><b>{s.name}</b></div>
      <p className="ac-sc-d">{s.desc}</p>
      <div className="ac-meter stack" title="Net benefit by action, scaled to the best scenario">{s.acts.map((id, i) => <motion.u key={id} style={{ background: cfg.actions[id].color }} initial={{ width: 0 }} animate={{ width: `${(cfg.actions[id].val / cfg.maxNet) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: delay + 0.2 + i * 0.08 }} />)}</div>
      <div className="ac-kpis">
        {rows.map((k) => (<div key={k.k} className={`ac-kpi${win[k.k] && win[k.k].includes(s.id) ? ' win' : ''}`}><span>{k.label}</span><b>{k.text}</b></div>))}
      </div>
      <AnimatePresence initial={false}>
        {exp && (
          <motion.div className="ac-exp" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: EASE }}>
            <div className="ac-exp-l">Actions included</div>
            <div className="ac-chips">{s.acts.map((id) => <span key={id}>{cfg.actions[id].title}<em>{SK(cfg.actions[id].val)}</em></span>)}</div>
            <div className="ac-exp-l">Benefits</div>
            <ul className="ac-pc pro">{s.pros.map((t) => <li key={t}>{t}</li>)}</ul>
            <div className="ac-exp-l">Trade-offs</div>
            <ul className="ac-pc con">{s.cons.map((t) => <li key={t}>{t}</li>)}</ul>
            <div className="ac-best"><b>Best when</b> {s.best}</div>
          </motion.div>)}
      </AnimatePresence>
      <label className="ac-cmp"><input type="checkbox" checked={on} disabled={disabled} onChange={() => toggle(s.id)} /><span className="bx">{on && <Icon d={P.check} size={11} sw={3.4} />}</span>Compare scenario</label>
    </motion.div>
  );
}

function Scenarios({ cfg, sel, toggle, view, setView, disabled, onCompare, onProceed, iris, chosen, onChoose }) {
  const win = useMemo(() => winners(cfg), [cfg]);
  const one = sel.length === 1 ? sel[0] : null;
  return (
    <div className="ac-scen">
      <div className="ac-scen-h">
        <span className="ac-eye">{iris ? 'SCENARIOS · PICK ONE, TICK TWO OR MORE TO COMPARE' : 'SCENARIOS · SELECT THE ONES TO COMPARE'}</span><span className="ac-rule" />
        <div className="ac-seg" role="group" aria-label="Card size">{['compact', 'expanded'].map((v) => <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{v[0].toUpperCase() + v.slice(1)}</button>)}</div>
      </div>
      <div className={`ac-grid n${cfg.scenarios.length}`} style={{ gridTemplateColumns: `repeat(${cfg.scenarios.length <= 4 ? cfg.scenarios.length : 3}, minmax(0, 1fr))` }}>
        {cfg.scenarios.map((s, n) => <ScenarioCard key={s.id} s={s} cfg={cfg} view={view} on={sel.includes(s.id)} toggle={toggle} win={win} disabled={disabled} delay={0.1 + n * 0.1} chosen={chosen === s.id} onChoose={onChoose} />)}
      </div>
      {!disabled && (
        <motion.div className="ac-bar2" {...rise(0.5)}>
          <span>{iris ? (sel.length < 2 ? `Scenario ${chosen} is showing below. Tick two or more to compare them.` : `Scenarios ${sel.join(', ')} ticked.`) : sel.length === 0 ? 'Select one scenario to proceed, or two or more to compare.' : sel.length === 1 ? `Scenario ${one} selected.` : `Scenarios ${sel.join(', ')} selected.`}</span>
          <div>
            <button className="ac-btn sec" disabled={sel.length < 2} onClick={onCompare}>Compare {sel.length > 1 ? sel.length + ' ' : ''}scenarios</button>
            {!iris && <button className="ac-btn pri" disabled={sel.length !== 1} onClick={() => onProceed(one)}>Proceed with {one ? 'Scenario ' + one : 'this scenario'}<Icon d={P.arrow} size={15} sw={2.4} /></button>}
          </div>
        </motion.div>)}
    </div>
  );
}

/* ---- 4. comparison: one column per scenario, one insight on top ---- */
function Compare({ cfg, ids, ms, onProceed, locked }) {
  const list = ids.map((id) => cfg.scenarios.find((s) => s.id === id));
  const all = cfg.scenarios, rec = cfg.rec, recIn = list.length > 1 && list.some((s) => s.id === rec.id);
  const maxNet = Math.max(...all.map((s) => s.m.net)), maxSt = Math.max(...all.map((s) => s.m.st));
  const kp = (s, k) => s.kpis.find((x) => x.k === k);
  const win = (r) => {
    const vals = list.map((s) => kp(s, r.k).v);
    if (!r.dir || vals.every((v) => v === vals[0])) return [];
    const t = r.dir === 'max' ? Math.max(...vals) : Math.min(...vals);
    return list.filter((s) => kp(s, r.k).v === t).map((s) => s.id);
  };
  const metric = (s, r, i) => {
    const k = kp(s, r.k), w = win(r).includes(s.id);
    let val = k.text, viz = null, sub = r.sub ? r.sub(s) : null;
    if (r.t === 'stack') { val = SK(s.m.net); viz = <div className="cx-stack">{s.acts.map((id, n) => <motion.u key={id} style={{ background: cfg.actions[id].color }} initial={{ width: 0 }} animate={{ width: `${(cfg.actions[id].val / maxNet) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.3 + n * 0.1 + i * 0.06 }} />)}</div>; }
    if (r.t === 'range') { viz = <div className="cx-track"><motion.i initial={{ width: 0 }} animate={{ width: `${((s.m.st - BASE) / (maxSt - BASE || 1)) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.35 + i * 0.06 }} /></div>; sub = `+${(s.m.st - BASE).toFixed(1)} pts`; }
    if (r.t === 'dot') val = <><i className={`cx-dot r${s.risk[1]}`} />{k.text}</>;
    if (r.t === 'count') val = <span className={s.m.excess ? 'amb' : 'grn'}>{k.text}<em> {r.unit}</em></span>;
    return (<div key={r.l} className="cx-m"><div className="cx-ml"><span>{r.l}</span>{w && <u>Best</u>}</div><b className="cx-v">{val}</b>{viz}{sub && <small>{sub}</small>}</div>);
  };
  const tk = cfg.takeaway(list);
  return (
    <Row ms={ms} full>
      <Html as="div" html={cfg.intro.compare(list)} />
      <motion.div className="ac-cmpcard" {...rise(0.1)}>
        <div className="cx-take"><i /><div><b>{tk.head}</b><span>{tk.sub}</span></div></div>
        <div className="cx-grid" style={{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>
          {list.map((s, i) => (
            <motion.div key={s.id} className={`cx-col${s.rec && recIn ? ' rec' : ''}`} {...rise(0.2 + i * 0.09)}>
              <div className="cx-hd"><span className="cx-hn"><em>Scenario {s.id}</em>{s.rec && <u className="cx-sug">Suggested</u>}</span><b>{s.name}</b></div>
              {cfg.cmp.map((r) => metric(s, r, i))}
              <div className="cx-inc">{s.acts.map((id) => <span key={id}><i style={{ background: cfg.actions[id].color }} />{cfg.actions[id].short}</span>)}</div>
            </motion.div>))}
        </div>
        {!locked && <div className="ac-decide">{list.map((s) => <button key={s.id} className={`ac-btn ${recIn && s.id === rec.id ? 'pri' : 'sec'}`} onClick={() => onProceed(s.id)}>{cfg.kind === 'iris' ? 'Use' : 'Proceed with'} Scenario {s.id}{recIn && s.id === rec.id && <Icon d={P.arrow} size={15} sw={2.4} />}</button>)}</div>}
      </motion.div>
    </Row>
  );
}

/* ---- outcome: what the chosen scenario does when applied to every style-color it fits ---- */
const fmtU = (n) => Math.round(n).toLocaleString('en-US');
function Outcome({ cfg, scn, res }) {
  const s = cfg.scenarios.find((x) => x.id === scn), b = res.byLever, none = res.styles.total - res.styles.applicable;
  const lev = [['aa', 'MD-aware plans', 'Min and WOS set'], ['s2s', 'Store-to-store', 'stock moved'], ['ext', 'Store extension', 'new stores'], ['md', 'Markdown date extension', 'pending approval'], ['mdo', 'Markdown date extension', 'pending approval']].filter(([id]) => b[id].styles);
  return (
    <motion.div key={scn} className="oc" {...rise(0.05)}>
      <div className="oc-h"><span className="ac-eye">OUTCOME · SCENARIO {s.id} · {s.name.toUpperCase()}</span>
        <span className="oc-sub">Applied to {res.styles.on} of {res.styles.applicable} applicable style-colors{none ? `. ${none} have no action in this scenario.` : '.'}</span></div>
      <div className="oc-k">
        <div className="good"><small>Net benefit</small><b><Num value={res.net} format={(v) => SK(v)} duration={0.5} /></b><span>{Math.round((res.net / cfg.maxNet) * 100)}% of {SK(cfg.maxNet)} available</span></div>
        <div><small>Sell-through</small><b><Num value={res.st} format={(v) => `${BASE}% → ${v.toFixed(1)}%`} duration={0.5} /></b><span>+{(res.st - BASE).toFixed(1)} pts</span></div>
        <div><small>Excess avoided</small><b><Num value={res.avoided} format={fmtU} duration={0.5} /> <em>units</em></b><span>fewer unsold at markdown</span></div>
        <div><small>Units moved</small><b><Num value={res.units} format={fmtU} duration={0.5} /></b><span>{res.transfers} transfers · {res.newStores} new stores</span></div>
        <div><small>Stores impacted</small><b><Num value={res.stores} format={fmtU} duration={0.5} /></b><span>stores see a change</span></div>
      </div>
      {lev.length > 0 && (
        <div className="oc-lv">
          <div className="cf-bar">{lev.map(([id], k) => <motion.u key={id} style={{ background: cfg.actions[id].color }} initial={false} animate={{ width: `${(b[id].val / cfg.maxNet) * 100}%` }} transition={{ duration: 0.5, ease: EASE, delay: k * 0.05 }} />)}</div>
          <div className="dn-rows">{lev.map(([id, t, note]) => (
            <div key={id} className={cfg.actions[id].pending ? 'pend' : ''}><i style={{ background: cfg.actions[id].color }} /><span><b>{t}</b><small>{b[id].styles} style-color{b[id].styles > 1 ? 's' : ''} · {note}</small></span><em>{SK(b[id].val)}<small>{Math.round((b[id].val / cfg.maxNet) * 100)}% of the benefit</small></em></div>))}</div>
        </div>)}
    </motion.div>
  );
}

/* ---- style-color table: what is recommended for each, with the decision KPIs, filter, selection and approval ---- */
const LEVER_CHIPS = [['all', 'All'], ['aa', 'MD-aware plans'], ['s2s', 'Store-to-store'], ['ext', 'Store extension'], ['md', 'Date extension']];
const LEVER_TAG = { cons: ['MD-aware plan', 'aa'], s2s: ['Store-to-store', 's2s'] };

function Recommend({ v }) {
  const r = v.r;
  if (!v.applies) return <span className="st-none">No action in this scenario</span>;
  const nf = new Set(r.moves.map((m) => m.from)).size, nt = new Set(r.moves.map((m) => m.to)).size;
  const mda = v.baseOn && r.lever === 'cons', s2s = v.baseOn && r.lever === 's2s';
  return (
    <div className="st-rec">
      {mda && (
        <>
          <div className="st-rh"><b>MD-aware plan</b><code>{r.planId}</code></div>
          <div className="st-set"><span className="lb">Min</span><span className="v"><s>{r.min[0]}</s><Icon d={P.arrow} size={11} sw={2.4} /><b>{r.min[1]}</b> units</span><span className="wh low">{r.ros.low.stores} Low-ROS</span></div>
          <div className="st-set"><span className="lb">WOS</span><span className="v"><s>{r.wosTarget[0]}</s><Icon d={P.arrow} size={11} sw={2.4} /><b>{r.wosTarget[1]}</b> wks</span><span className="wh high">{r.ros.high.stores} High-ROS</span></div>
        </>)}
      {s2s && (
        <>
          <div className="st-rh"><b>Store-to-store</b><code>{r.planId}</code></div>
          <div className="st-set"><span className="lb">Move</span><span className="v"><b>{r.units.s2s}</b> units</span></div>
          <div className="st-set"><span className="lb">Route</span><span className="v">{nf} <span className="wh low">Low-ROS</span><Icon d={P.arrow} size={11} sw={2.4} />{nt} <span className="wh high">High-ROS</span></span></div>
        </>)}
      {v.mdoOn && <div className="st-rh"><b>Date extension only</b><span className="st-mut">no stock moves</span></div>}
      {(v.parts.ext > 0 || v.parts.md > 0 || v.mdoOn) && (
        <div className="st-chips">
          {v.parts.ext > 0 && <span className="x">+{r.newStores} new store{r.newStores > 1 ? 's' : ''}</span>}
          {(v.parts.md > 0 || v.mdoOn) && <span className="d">Markdown {r.md} → {r.dx.nd}</span>}
        </div>)}
    </div>
  );
}

function WosGauge({ r }) {
  const mx = Math.max(r.wos, r.wl) * 1.2, over = r.wos > r.wl;
  return (
    <div className="st-wo">
      <div className="st-wh"><b>{r.wos.toFixed(1)}</b><span> wks on hand</span></div>
      <div className="st-g"><i className={over ? 'ov' : 'un'} style={{ width: `${(r.wos / mx) * 100}%` }} /><u style={{ left: `${(r.wl / mx) * 100}%` }} /></div>
      <div className="st-gl">{r.wl.toFixed(1)} wks left to {r.md} · <span className={over ? 'ov' : 'un'}>{over ? 'stock outlasts the date' : 'allocation will trigger'}</span></div>
    </div>
  );
}

/* custom picker: only style-colors the scenario acts on, each with its lever, plan ID and benefit */
function StylePicker({ rows, vmap, value, onChange, scn }) {
  const [openP, setOpenP] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef(null);
  useEffect(() => {
    if (!openP) return undefined;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpenP(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, [openP]);
  const app = rows.filter((r) => vmap[r.id].applies), sel = rows.find((r) => r.id === value);
  const list = app.filter((r) => `${r.name} ${r.color} ${r.sku} ${r.planId}`.toLowerCase().includes(q.toLowerCase()));
  const pick = (id) => { onChange(id); setOpenP(false); setQ(''); };
  return (
    <div className="sp" ref={ref}>
      <small>Style-color</small>
      <button className={`sp-b${openP ? ' on' : ''}`} onClick={() => setOpenP((o) => !o)} aria-haspopup="listbox" aria-expanded={openP}>
        {sel ? <><i style={{ background: sel.swatch }} /><span><b>{sel.name}</b><em>{sel.color} · {sel.planId}</em></span></> : <><span className="sp-all"><b>All · {scn}</b><em>{app.length} style-colors</em></span></>}
        <Icon d={openP ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} size={14} sw={2.2} />
      </button>
      <AnimatePresence>
        {openP && (
          <motion.div className="sp-m" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }} role="listbox">
            <input autoFocus placeholder="Search style, colour, SKU or plan ID" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="sp-l">
              <button className={`sp-o${!sel ? ' cur' : ''}`} onClick={() => pick('all')}><span className="sp-all"><b>All · {scn}</b><em>{app.length} style-colors</em></span><strong>{SK(app.reduce((t, r) => t + vmap[r.id].net, 0))}</strong></button>
              {list.map((r) => { const v = vmap[r.id], tg = LEVER_TAG[r.lever]; return (
                <button key={r.id} className={`sp-o${value === r.id ? ' cur' : ''}`} onClick={() => pick(r.id)} role="option" aria-selected={value === r.id}>
                  <i style={{ background: r.swatch }} />
                  <span className="sp-n"><b>{r.name}</b><em>{r.color} · {r.sku}</em></span>
                  <span className="sp-t"><span className={`lv ${tg[1]}`}>{v.mdoOn ? 'Date extension' : tg[0]}</span><code>{r.planId}</code></span>
                  <strong>{SK(v.net)}</strong>
                </button>); })}
              {list.length === 0 && <div className="sp-e">No match</div>}
            </div>
          </motion.div>)}
      </AnimatePresence>
    </div>
  );
}

function StyleTable({ cfg, res, picked, setPicked, fStyle, setStyle, fLever, setFLever, open, setOpen, onApprove, locked, touch, scn }) {
  const rows = cfg.rows, vmap = Object.fromEntries(res.views.map((v) => [v.id, v]));
  const inScn = rows.filter((r) => vmap[r.id].applies), outScn = rows.filter((r) => !vmap[r.id].applies);
  const has = { aa: (v) => v.baseOn && v.r.lever === 'cons', s2s: (v) => v.baseOn && v.r.lever === 's2s', ext: (v) => v.parts.ext > 0, md: (v) => v.parts.md > 0 || v.mdoOn };
  const count = { all: inScn.length, aa: 0, s2s: 0, ext: 0, md: 0 };
  inScn.forEach((r) => ['aa', 's2s', 'ext', 'md'].forEach((k) => { if (has[k](vmap[r.id])) count[k] += 1; }));
  const vis = inScn.filter((r) => (fStyle === 'all' || r.id === fStyle) && (fLever === 'all' || has[fLever](vmap[r.id])));
  const allOn = vis.length > 0 && vis.every((r) => picked.has(r.id)), allOpen = vis.length > 0 && vis.every((r) => open.has(r.id));
  const pick = (id) => { touch(); setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; }); };
  const pickAll = () => { touch(); setPicked((p) => { const n = new Set(p); vis.forEach((r) => (allOn ? n.delete(r.id) : n.add(r.id))); return n; }); };
  const flip = (id) => { touch(); setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; }); };
  const openAll = () => { touch(); setOpen(allOpen ? new Set() : new Set(vis.map((r) => r.id))); };
  const sn = (cfg.scenarios.find((x) => x.id === scn) || {}).name || `Scenario ${scn}`;
  const shown = vis.reduce((t, r) => t + vmap[r.id].net, 0);
  return (
    <motion.div className="st" {...rise(0.1)}>
      <div className="st-bar">
        <div className="st-ttl"><span className="ac-eye">STYLE-COLOR RECOMMENDATIONS</span><span className="st-sn"><em>Scenario {scn}</em>{sn}</span><span className="st-sub">{inScn.length} style-colors acted on, with the numbers behind each recommendation</span></div>
        <StylePicker rows={rows} vmap={vmap} value={fStyle} onChange={setStyle} scn={sn} />
      </div>
      <div className="st-chips2" role="group" aria-label="Filter by lever">
        {LEVER_CHIPS.filter(([k]) => k !== 'all' && count[k] > 0).map(([k, l]) => (
          <Fragment key={k}>
            {k === 'ext' || (k === 'md' && count.ext === 0) ? <span className="st-sep">Add-ons</span> : null}
            <button className={fLever === k ? 'on' : ''} onClick={() => { touch(); setFLever(fLever === k ? 'all' : k); }} aria-pressed={fLever === k}>{k === 'md' && !count.aa && !count.s2s ? 'Date extension only' : l}<em>{count[k]}</em></button>
          </Fragment>))}
        {fLever !== 'all' && <button className="st-clr" onClick={() => { touch(); setFLever('all'); }}>Show all {inScn.length}</button>}
        <span className="st-shown">Showing {vis.length} of {inScn.length} · {SK(shown)}</span>
      </div>
      <div className="st-wrap">
        <div className="st-t">
          <div className="st-r st-h">
            <span><input type="checkbox" checked={allOn} disabled={!vis.length || locked} onChange={pickAll} aria-label="Select all shown" /></span>
            <span>Style-color</span><span>Store ROS</span><span>WOS vs weeks left</span><span className="r">Sell-through</span><span className="r">Net benefit</span><span>Iris recommends</span><span />
          </div>
          {vis.length === 0 && <div className="st-empty">No style-colors match this filter.</div>}
          {vis.map((r) => {
            const v = vmap[r.id], isOpen = open.has(r.id);
            return (
              <div key={r.id} className={`st-rw${isOpen ? ' open' : ''}${v.on ? '' : ' off'}`}>
                <div className="st-r st-m" onClick={() => flip(r.id)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') flip(r.id); }}>
                  <span onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={v.on} disabled={locked} onChange={() => pick(r.id)} aria-label={`Select ${r.name}`} /></span>
                  <span className="st-nm"><i style={{ background: r.swatch }} /><span><b>{r.name}</b><small>{r.color} · {r.sku}</small><small>{r.type} · {r.category}</small></span></span>
                  <span className="st-ro"><b>{r.ros.low.stores} Low · {r.ros.high.stores} High</b><small>{r.ros.low.ros} / {r.ros.high.ros} a week</small></span>
                  <WosGauge r={r} />
                  <span className="r st-st"><b>{v.to.toFixed(1)}%</b><small>from {r.from}%</small><span className="up">+{(v.to - r.from).toFixed(1)} pts</span></span>
                  <span className="r st-nt"><b>{SK(v.net)}</b><small>{v.baseOn ? r.stores + (v.parts.ext > 0 ? r.newStores : 0) : 0} stores</small></span>
                  <span><Recommend v={v} /></span>
                  <span className="st-cv"><Icon d={isOpen ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} size={14} sw={2.2} /></span>
                </div>
                <AnimatePresence initial={false}>{isOpen && <StyleDetail v={v} />}</AnimatePresence>
              </div>);
          })}
        </div>
      </div>
      {outScn.length > 0 && <div className="st-out"><b>{outScn.length} not acted on in this scenario:</b> {outScn.map((r) => `${r.name} (${r.planId})`).join(', ')}</div>}
      <div className="st-foot">
        <div className="st-fs"><b>{res.styles.on} style-color{res.styles.on === 1 ? '' : 's'} selected</b><span>Draft · read-only simulation until you approve</span></div>
        <div className="st-fb">
          <button className="ac-btn sec" onClick={openAll}>{allOpen ? 'Hide detail' : 'Review in detail'}</button>
          <button className="ac-btn pri" disabled={!res.styles.on || locked} onClick={onApprove}>Approve selected · <Num value={res.net} format={(x) => SK(x)} duration={0.4} /><Icon d={P.arrow} size={15} sw={2.4} /></button>
        </div>
      </div>
    </motion.div>
  );
}

function StyleDetail({ v }) {
  const r = v.r, over = r.wos > r.wl, ids = [];
  void ids;
  const why = [
    `On-hand WOS is ${r.wos.toFixed(1)} wks against ${r.wl.toFixed(1)} wks left to the ${r.md} markdown.`,
    over ? 'Stock already outlasts the date, so allocation cannot fix it. Move stock from slow stores to fast ones.' : 'Stock runs out before the date, so allocation will keep triggering. Lower Min on slow stores and raise WOS on fast ones.',
    `${r.ros.low.stores} Low-ROS stores sell ${r.ros.low.ros} a week and ${r.ros.high.stores} High-ROS stores sell ${r.ros.high.ros} a week (threshold ${RULES.rosThreshold}).`,
    `Forecast confidence is ${r.conf}. Sell-through goes ${r.from}% → ${v.to.toFixed(1)}% with this scenario.`,
  ];
  return (
    <motion.div className="st-d" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }}>
      <div className="st-d-in">
        <div className="st-d-c"><small>Why this recommendation</small><ul>{why.map((t) => <li key={t}>{t}</li>)}</ul></div>
        <div className="st-d-c">
          <small>{v.baseOn ? `${r.planId} · ` : ''}{v.baseOn && r.lever === 'cons' ? 'Constraints being set' : v.baseOn ? 'Transfers' : 'Date extension'}</small>
          {v.baseOn && r.lever === 'cons' && (
            <div className="st-tb c5">
              <span className="th">Stores</span><span className="th">Count</span><span className="th">ROS</span><span className="th">Setting</span><span className="th r">Before → after</span>
              <span>Low-ROS</span><span>{r.ros.low.stores}</span><span>{r.ros.low.ros}</span><span>Min (units)</span><span className="r"><s>{r.min[0]}</s> → <b>{r.min[1]}</b></span>
              <span>High-ROS</span><span>{r.ros.high.stores}</span><span>{r.ros.high.ros}</span><span>WOS target (wks)</span><span className="r"><s>{r.wosTarget[0]}</s> → <b>{r.wosTarget[1]}</b></span>
              <span>DC</span><span>1</span><span>-</span><span>Held for stores</span><span className="r"><b>{r.dc}</b> units</span>
            </div>)}
          {v.baseOn && r.lever === 's2s' && (
            <div className="st-tb c4">
              <span className="th">From (ROS)</span><span className="th">To (ROS)</span><span className="th r">Units</span><span className="th r">Margin vs source</span>
              {r.moves.map((m) => (<Fragment key={`${m.from}-${m.to}`}><span>Store {m.from} <small>({m.fromRos})</small></span><span>Store {m.to} <small>({m.toRos})</small></span><span className="r">{m.units}</span><span className="r">${m.nm.toFixed(1)} vs ${m.src.toFixed(1)}</span></Fragment>))}
            </div>)}
          {v.mdoOn && <p className="st-note">No allocation change. About half of the lift is realised because no DC stock is released.</p>}
          {v.parts.ext > 0 && <p className="st-note"><b>Store extension:</b> {r.newStores} new store{r.newStores > 1 ? 's' : ''} matched on rate of sale, {r.units.ext} units, medium forecast confidence.</p>}
          {(v.parts.md > 0 || v.mdoOn) && <p className="st-note"><b>Date extension:</b> {r.md} → {r.dx.nd} (+{r.dx.days} days). About {v.extraUnits} more units sell at full price. Needs MarkSmart approval.</p>}
        </div>
        <div className="st-d-c">
          <small>Value</small>
          <div className="st-tb c2">
            {v.baseOn && <><span>{r.lever === 'cons' ? 'MD-aware plan' : 'Store-to-store'}</span><span className="r g">{SK(v.parts.base)}</span></>}
            {v.parts.ext > 0 && <><span>Store extension</span><span className="r g">{SK(v.parts.ext)}</span></>}
            {(v.parts.md > 0 || v.mdoOn) && <><span>Date extension</span><span className="r g">{SK(v.parts.md + v.mdo)}</span></>}
            <span className="tot">Net benefit</span><span className="r tot">{SK(v.net)}</span>
            <span>Sell-through</span><span className="r">{r.from}% → {v.to.toFixed(1)}%</span>
            <span>Stores impacted</span><span className="r">{v.baseOn ? r.stores + (v.parts.ext > 0 ? r.newStores : 0) : 0}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ---- follow-up answer: headline, small table or steps, evidence, next questions ---- */
const BACK = { ready: 'scenarios', compare: 'comparison', confirm: 'review', done: 'summary' };
function Answer({ ans, at, ms, cfg, ctx, asked, onAsk, onBack }) {
  const cols = ans.table ? (ans.table.head ? ans.table.head.length : ans.table.rows[0].length) : 0;
  const follow = (ans.follow || []).filter((id) => !asked.includes(id)).slice(0, 1);
  return (
    <Row ms={ms} full>
      <motion.div className="ac-ans" {...rise(0.05)}>
        <b className="ac-ans-h">{ans.head}</b>
        {ans.table && (
          <div className={`ac-at c${cols}`} style={{ gridTemplateColumns: `minmax(0, 1.5fr) repeat(${cols - 1}, minmax(0, 1fr))` }}>
            {ans.table.head && ans.table.head.map((h, i) => <span key={i} className="th">{h}</span>)}
            {ans.table.rows.map((r, i) => r.map((c, j) => <span key={`${i}-${j}`} className={j === 0 ? 'k' : 'v'}>{c}</span>))}
          </div>)}
        {ans.steps && <ol className="ac-st">{ans.steps.map((t, i) => <li key={i}><span>{i + 1}</span>{t}</li>)}</ol>}
        {ans.points && <ul className="ac-pt">{ans.points.map((t, i) => <li key={i}>{t}</li>)}</ul>}
        <div className="ac-fu">
          {BACK[at] && <button className="back" onClick={() => onBack(at)}><Icon d="M15 6l-6 6 6 6" size={12} sw={2.4} />Back to {BACK[at]}</button>}
          {follow.map((id) => <button key={id} onClick={() => onAsk({ id, q: cfg.qa.label(id, ctx) })}>{cfg.qa.label(id, ctx)}<Icon d={P.chev} size={12} sw={2.4} /></button>)}
        </div>
      </motion.div>
    </Row>
  );
}

/* ---- 5. review and confirm: live KPIs, what is captured, one switch per action ---- */
/* actions that will run, always in their natural order (plans, then extension, then transfers) */
const effective = (cfg, acts) => Object.keys(cfg.actions).filter((id) => acts.includes(id) && [].concat(cfg.actions[id].requires || []).every((r) => acts.includes(r)));

function Switch({ on, disabled, label, onClick }) {
  return <button className={`cf-sw${on ? ' on' : ''}`} role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onClick}><i /></button>;
}

function Kpis({ items }) {
  return (
    <div className="cf-kpis">
      {items.map((k) => (
        <div key={k.l} className={`cf-k ${k.tone || ''}`}><small>{k.l}</small><b><Num value={k.v} format={k.f} duration={0.55} /></b><span>{k.sub}</span></div>))}
    </div>
  );
}

function Detail({ a }) {
  const d = a.detail;
  if (!d) return <div className="ac-kv">{a.rows.map(([k, v], n) => (<span key={n} style={{ display: 'contents' }}><small>{k}</small><span>{v}</span></span>))}</div>;
  const max = d.top ? Math.max(...d.top.items.map((x) => x[1])) : 1;
  const gmax = d.gate ? Math.max(d.gate.a[1], d.gate.b[1]) : 1;
  return (
    <div className="cf-d">
      {d.tiles && <div className="cf-dt">{d.tiles.map((t) => <div key={t.l}><small>{t.l}</small><b>{t.v}</b>{t.sub && <span>{t.sub}</span>}</div>)}</div>}
      {d.why && <div className="cf-why"><small>Why</small><ul>{d.why.map((t) => <li key={t}>{t}</li>)}</ul></div>}
      {d.grid && (
        <div className="cf-grid" style={{ gridTemplateColumns: 'minmax(130px, 1.2fr) minmax(170px, 1.4fr) minmax(140px, 1.1fr) 70px 70px' }}>
          {d.grid.head.map((h, i) => <span key={h} className={`th${i > 2 ? ' r' : ''}`}>{h}</span>)}
          {d.grid.rows.map((r, i) => r.map((c, j) => <span key={`${i}-${j}`} className={`${j === 0 ? 'k' : ''}${j > 2 ? ' r' : ''}${j === 4 ? ' g' : ''}`}>{c}</span>))}
        </div>)}
      {d.flow && <div className="cf-flow">{d.flow.map((f, i) => <span key={f}><b>{i + 1}</b>{f}</span>)}</div>}
      {d.meter && (
        <div className="cf-meter">
          <div className="cf-mh"><small>{d.meter.label}</small><b>{d.meter.text}</b><span>{[0, 1, 2].map((n) => <i key={n} className={n < d.meter.level ? 'on' : ''} />)}</span></div>
          <p>{d.meter.note}</p><p className="sens">{d.meter.sens}</p>
        </div>)}
      {d.gate && (
        <div className="cf-gate">
          <small>{d.gate.label}</small>
          {[d.gate.a, d.gate.b].map(([l, v], i) => (
            <div key={l}><span>{l}</span><i><motion.u className={i ? 'b' : 'a'} initial={{ width: 0 }} animate={{ width: `${(v / gmax) * 100}%` }} transition={{ duration: 0.8, ease: EASE }} /></i><b>${v.toFixed(1)}</b></div>))}
          <p><em>+${(d.gate.a[1] - d.gate.b[1]).toFixed(1)} per unit</em>{d.gate.note}</p>
        </div>)}
      {d.top && (
        <div className="cf-top"><small>{d.top.label}</small>
          {d.top.items.map(([n, v]) => <div key={n}><span>{n}</span><i><motion.u initial={{ width: 0 }} animate={{ width: `${(v / max) * 100}%` }} transition={{ duration: 0.8, ease: EASE }} style={{ background: a.color }} /></i><b>{SK(v)}</b></div>)}
        </div>)}
      {d.note && <p className="cf-note">{d.note}</p>}
      {d.changes && (
        <div className="cf-ch"><small>{d.changes.label}</small>
          {d.changes.items.map(([n, f, t, tag]) => <div key={n}><span>{n}</span><em>{f}</em><Icon d={P.arrow} size={13} sw={2.2} /><b>{t}</b><u>{tag}</u></div>)}
          {d.changes.more > 0 && <div className="more">+ {d.changes.more} more style-colors</div>}
        </div>)}
    </div>
  );
}

function Confirm({ cfg, ms, s, acts, setActs, live, onExec, onBack }) {
  const eff = effective(cfg, acts);
  const flip = (id) => { if (live) setActs((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id])); };
  const warn = cfg.watch(eff), total = cfg.maxNet, kp = cfg.kpis(eff);
  const roots = s.acts.filter((id) => !cfg.actions[id].requires), kids = (rid) => s.acts.filter((id) => [].concat(cfg.actions[id].requires || [])[0] === rid);
  const captured = eff.reduce((t, id) => t + cfg.actions[id].val, 0);
  return (
    <Row ms={ms} full>
      <Html as="div" html={cfg.intro.confirm(s)} />
      <motion.div className={`cf${live ? '' : ' lock'}`} {...rise(0.1)}>
        <Kpis items={kp} />
        <div className="cf-cap">
          <div className="cf-capt"><span>{cfg.kind === 'ms' ? 'Margin' : 'Net benefit'} captured</span><b>{SK(captured)} <em>of {SK(total)}</em></b></div>
          <div className="cf-bar">{s.acts.map((id) => <motion.u key={id} style={{ background: cfg.actions[id].color }} initial={false} animate={{ width: `${(cfg.actions[id].val / total) * 100}%`, opacity: eff.includes(id) ? 1 : 0.16 }} transition={{ duration: 0.45, ease: EASE }} />)}</div>
          <div className="cf-leg">{s.acts.map((id) => <span key={id} className={eff.includes(id) ? '' : 'off'}><i style={{ background: cfg.actions[id].color }} />{cfg.actions[id].short}<b>{SK(cfg.actions[id].val)}</b></span>)}</div>
        </div>
        <div className="cf-list">
          {roots.map((id) => {
            const a = cfg.actions[id], on = acts.includes(id);
            return (
              <div key={id} className={`cf-act${on ? ' on' : ''}`} style={{ '--c': a.color }}>
                <div className="cf-ah">
                  <Switch on={on} disabled={!live} label={a.title} onClick={() => flip(id)} />
                  <div className="cf-an"><b>{a.title}</b><span className="ac-sys">{a.sys}</span></div>
                  <div className="cf-av"><b>{SK(a.val)}</b><small>{a.pending ? 'pending approval · ' : ''}{Math.round((a.val / total) * 100)}% of the benefit</small></div>
                </div>
                <p>{a.desc}</p>
                {on && <Detail a={a} />}
                {kids(id).map((kid) => {
                  const k = cfg.actions[kid], kon = acts.includes(kid), need = [].concat(k.requires), ok = on && need.every((r) => acts.includes(r));
                  return (
                    <div key={kid} className={`cf-kid${kon && ok ? ' on' : ''}${ok ? '' : ' lock'}`} style={{ '--c': k.color }}>
                      <div className="cf-ah">
                        <Switch on={kon && ok} disabled={!live || !ok} label={k.title} onClick={() => flip(kid)} />
                        <div className="cf-an"><b>{k.title}</b><span className="cf-add">Add-on</span>{k.sys === 'MarkSmart' && <span className="ac-sys">MarkSmart · needs approval</span>}</div>
                        <div className="cf-av"><b>{SK(k.val)}</b><small>{k.pending ? 'pending approval · ' : ''}{Math.round((k.val / total) * 100)}% of the benefit</small></div>
                      </div>
                      <p>{ok ? k.desc : `Needs ${need.map((r) => cfg.actions[r].short.toLowerCase()).join(' and ')}. Switch ${need.length > 1 ? 'them' : 'it'} on to add this.`}</p>
                      {kon && ok && <Detail a={k} />}
                    </div>);
                })}
              </div>);
          })}
        </div>
        {warn.length > 0 && (
          <div className="cf-auto">
            <div className="cf-auto-h"><span><Icon d={P.check} size={12} sw={3.4} /></span><b>Handled automatically</b><small>{warn.length} item{warn.length > 1 ? 's' : ''}, no action needed</small></div>
            {warn.map((w) => w.from ? (
              <div key={w.title} className="cf-ar">
                <span className="n"><b>{w.title}</b><small>{w.over}</small></span>
                <span className="mv"><em>{w.from}</em><Icon d={P.arrow} size={14} sw={2.2} /><em className="to">{w.to}</em></span>
                <u>Profit gate passes</u>
              </div>) : (
              <div key={w.title} className="cf-ar note">
                <span className="n"><b>{w.title}</b><small>{w.text}</small><span className="chips">{w.chips.map((c) => <em key={c}>{c}</em>)}</span></span>
              </div>))}
          </div>)}
        {live && (<div className="cf-sticky">
          <div className="cf-st-s"><small>{kp[0].l}</small><b><Num value={kp[0].v} format={kp[0].f} duration={0.5} /></b><span>{eff.length} action{eff.length === 1 ? '' : 's'}</span></div>
          <div className="cf-st-b">
            <button className="ac-btn sec" onClick={onBack}>Back to scenarios</button>
            <button className="ac-btn pri" disabled={!eff.length} onClick={onExec}>{ms ? 'Confirm and send' : 'Confirm and execute'} {eff.length} action{eff.length === 1 ? '' : 's'}<Icon d={P.arrow} size={15} sw={2.4} /></button>
          </div>
        </div>)}
      </motion.div>
    </Row>
  );
}

/* ---- 6. execution: counters, then every sub-step ---- */
function Exec({ cfg, ms, acts, arg, onDone, A }) {
  const [i, setI] = useState(0);
  const [ln, setLn] = useState(0);
  const fin = useRef(false);
  useEffect(() => {
    if (i >= acts.length) {
      if (!fin.current) { fin.current = true; cfg.start(arg, A); cfg.finish(A); }
      const id = setTimeout(onDone, 500); return () => clearTimeout(id);
    }
    const lines = acts[i].exec;
    const id = setTimeout(() => (ln + 1 < lines.length ? setLn(ln + 1) : (setLn(0), setI(i + 1))), 780);
    return () => clearTimeout(id);
  }, [i, ln]); // eslint-disable-line
  const totalLines = acts.reduce((s, x) => s + x.exec.length, 0);
  const doneLines = acts.slice(0, i).reduce((s, x) => s + x.exec.length, 0) + (i < acts.length ? ln : 0);
  const pctDone = i >= acts.length ? 100 : Math.round((doneLines / totalLines) * 100);
  const doneA = acts.slice(0, i), committed = doneA.reduce((t, x) => t + (x.pending ? 0 : x.val), 0), pendingSum = doneA.reduce((t, x) => t + (x.pending ? x.val : 0), 0), hasPending = acts.some((x) => x.pending);
  return (
    <Row ms={ms} full>
      <Html as="div" html={cfg.intro.exec} />
      <motion.div className="cf-run" {...rise(0.1)}>
        <div className="cf-runk">
          <div><small>{ms ? 'Margin sent' : 'Committed so far'}</small><b><Num value={committed} format={(v) => SK(v)} duration={0.7} /></b></div>
          <div><small>{hasPending ? 'Pending approval' : 'Progress'}</small><b>{hasPending ? <Num value={pendingSum} format={(v) => SK(v)} duration={0.7} /> : <Num value={pctDone} format={(v) => Math.round(v) + '%'} duration={0.5} />}</b></div>
          <div><small>Actions done</small><b>{Math.min(i, acts.length)} <em>of {acts.length}</em></b></div>
        </div>
        <div className="ac-bar"><motion.i animate={{ width: `${Math.max(3, pctDone)}%` }} transition={{ duration: 0.6, ease: EASE }} /></div>
        <ol className="ac-phases">
          {acts.map((a, n) => {
            const state = n < i ? 'done' : n === i ? 'now' : '';
            return (
              <li key={a.id} className={state} style={{ '--c': a.color }}>
                <span className="ac-ph-i">{state === 'done' ? <Icon d={P.check} size={12} sw={3.2} /> : state === 'now' ? <i className="spin" /> : n + 1}</span>
                <span className="ac-ph-t"><b>{a.title}{state === 'done' && <><em className="cf-res">{a.result}</em><em className="ac-ok">{SK(a.val)}</em></>}</b>
                  {state && (<ul className="ac-ex">{a.exec.map((t, k) => { const d = state === 'done' || k < ln, nw = state === 'now' && k === ln; return (
                    <li key={t} className={d ? 'd' : nw ? 'n' : ''}><span>{d ? <Icon d={P.check} size={10} sw={3.6} /> : nw ? <i className="spin" /> : null}</span>{t}</li>); })}</ul>)}
                </span>
              </li>);
          })}
        </ol>
      </motion.div>
    </Row>
  );
}

/* ---- 6b. sell-through recompute: re-run the forecast on the final stock positions, style-color by style-color ---- */
function Recompute({ cfg, arg, onDone }) {
  const { S, D } = useApp();
  const rows = useMemo(() => D.approvedPlans().map((p) => ({ id: p.id, name: p.n1, from: p.from, est: est2(p)[1], to: p.to, conf: p.conf })).sort((x, y) => (y.to - y.from) - (x.to - x.from)), []); // eslint-disable-line
  const N = rows.length;
  const [t, setT] = useState(0); /* 0 lock positions, 1..N one style-color computing at a time, N+1 reconcile, N+2 done */
  useEffect(() => {
    if (t > N + 1) { const id = setTimeout(onDone, 800); return () => clearTimeout(id); }
    const id = setTimeout(() => setT(t + 1), t === 0 || t === N + 1 ? 800 : 420);
    return () => clearTimeout(id);
  }, [t]); // eslint-disable-line
  const fin = t > N + 1;
  const resolved = Math.max(0, Math.min(t - 1, N)), shown = rows.slice(0, resolved), cur = t >= 1 && t <= N ? rows[t - 1] : null;
  const st = S.final ? S.final.st : (arg && arg.st) || 0;
  const hi = rows.filter((r) => r.conf === 'High').length;
  const vs = rows.reduce((a, r) => a + (r.to - r.est), 0) / (N || 1);
  const lo = Math.floor(Math.min(...rows.map((r) => r.from)) - 1), top = Math.ceil(Math.max(...rows.map((r) => Math.max(r.to, r.est))) + 1), span = top - lo || 1;
  const pos = (v) => `${((v - lo) / span) * 100}%`;
  const above = [...rows].sort((x, y) => (y.to - y.est) - (x.to - x.est))[0], below = [...rows].sort((x, y) => (x.to - x.est) - (y.to - y.est))[0];
  const pctDone = fin ? 100 : Math.round((t / (N + 2)) * 100);
  const units = S.batch ? S.batch.aa.units + S.batch.s2s.units : 0;
  const dl = (r) => Math.round((r.to - r.est) * 10) / 10;
  return (
    <Row ms={false} full>
      <Html as="div" html={cfg.intro.recompute} />
      <motion.div className="rc" {...rise(0.1)}>
        <div className="ac-an-h">
          {!fin && <span className="ac-orb"><i /><i /></span>}
          <span className="ac-an-t">{fin ? 'Sell-through recomputed' : 'Recomputing sell-through'}</span>
          <span className="ac-an-s">{fin ? `${N} style-colors` : `${pctDone}%`}</span>
          {!fin && <button className="ac-skip" onClick={() => setT(N + 2)}>Skip</button>}
        </div>
        {!fin && <div className="ac-bar"><motion.i animate={{ width: `${Math.max(4, pctDone)}%` }} transition={{ duration: 0.4, ease: EASE }} /></div>}
        <ul className="rc-steps">
          <li className={t > 0 ? 'd' : 'n'}><span>{t > 0 ? <Icon d={P.check} size={10} sw={3.6} /> : <i className="spin" />}</span>Final stock positions locked{t > 0 && units ? <em>{N} style-colors · {fmtU(units)} units</em> : null}</li>
          <li className={t > N ? 'd' : t > 0 ? 'n' : ''}><span>{t > N ? <Icon d={P.check} size={10} sw={3.6} /> : t > 0 ? <i className="spin" /> : null}</span>Re-running the demand forecast<em>{resolved} of {N}</em></li>
          <li className={fin ? 'd' : t > N ? 'n' : ''}><span>{fin ? <Icon d={P.check} size={10} sw={3.6} /> : t > N ? <i className="spin" /> : null}</span>Reconciling with the plan-time estimates</li>
        </ul>
        {t > 0 && (
          <div className="rc-t">
            <div className="rc-h"><span>Style-color</span><span>Baseline → recomputed <u><i />baseline</u><u><b />plan estimate</u></span><span>Now</span><span>vs estimate</span><span>Confidence</span></div>
            {shown.map((r) => (
              <motion.div key={r.id} className="rc-r" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                <b>{r.name}</b>
                <i className="rc-track"><motion.u initial={{ width: 0 }} animate={{ width: `${((r.to - r.from) / span) * 100}%` }} style={{ left: pos(r.from) }} transition={{ duration: 0.6, ease: EASE }} /><s style={{ left: pos(r.est) }} /></i>
                <span className="rc-now">{r.to.toFixed(1)}%</span>
                <span className={`rc-d ${dl(r) > 0 ? 'pos' : dl(r) < 0 ? 'neg' : ''}`}>{dl(r) > 0 ? '+' : dl(r) < 0 ? '−' : ''}{Math.abs(dl(r)).toFixed(1)}</span>
                <span className={`rc-c ${r.conf === 'High' ? 'hi' : 'md'}`}>{r.conf}</span>
              </motion.div>))}
            {cur && (
              <div key={`cp-${cur.id}`} className="rc-r rc-cp">
                <b>{cur.name}</b>
                <i className="rc-track cp"><s style={{ left: `${((cur.from - lo) / span) * 100}%` }} /></i>
                <span className="rc-now"><i className="spin" /></span>
                <span className="rc-d"><i className="sk" /></span>
                <span className="rc-c"><i className="sk" /></span>
              </div>)}
          </div>)}
        {fin && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="rc-sum">
            <div className="rc-k">
              <div className="good"><small>Avg sell-through</small><b><Count c={{ v: st, from: BASE, f: (v) => `${BASE}% → ${v.toFixed(1)}%` }} /></b><span>+{(st - BASE).toFixed(1)} pts on final stock</span></div>
              <div><small>Vs plan-time estimate</small><b>{vs >= 0 ? '+' : '−'}{Math.abs(vs).toFixed(1)} pts</b><span>average across style-colors</span></div>
              <div><small>High confidence</small><b>{hi} <em>of {N}</em></b><span>{N - hi} medium</span></div>
            </div>
            <div className="ac-ic-in"><Icon d={P.trend} size={13} sw={2.2} /><span><b>{above.name}</b> came out {dl(above) >= 0 ? '+' : '−'}{Math.abs(dl(above)).toFixed(1)} pts {dl(above) >= 0 ? 'above' : 'below'} its estimate. {dl(below) < 0 ? <><b>{below.name}</b> came out {Math.abs(dl(below)).toFixed(1)} pts below, so read that one with care.</> : 'Nothing came out below its estimate.'}</span></div>
          </motion.div>)}
      </motion.div>
    </Row>
  );
}

/* ---- 7. outcome: headline KPIs, where the value came from, what comes next ---- */
function Done({ cfg, ms, arg, go }) {
  const sm = cfg.summary(arg), tot = sm.out.reduce((t, o) => t + o.val, 0) || 1;
  return (
    <Row ms={ms} full>
      <Html as="div" html={typeof cfg.intro.done === 'function' ? cfg.intro.done(arg) : cfg.intro.done} />
      <motion.div className="dn" {...rise(0.12)}>
        <div className="ac-done-h">
          <span className="ok">
            <svg width="30" height="30" viewBox="0 0 30 30"><motion.circle cx="15" cy="15" r="13" fill="none" stroke="#fff" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} />
              <motion.path d="M9 15.5l4 4 8-9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.45 }} /></svg>
          </span>
          <b>Outcome summary</b>
        </div>
        <div className="dn-k">{sm.tiles.map(([l, v, t, c, sub], n) => (
          <motion.div key={l} className={`dn-t ${t || ''}`} {...rise(0.2 + n * 0.08)}><small>{l}</small><b>{c ? <Count c={c} /> : v}</b><span>{sub}</span></motion.div>))}</div>
        <div className="dn-src">
          <div className="dn-srch"><span className="ac-eye">CAPTURED OF THE AVAILABLE BENEFIT</span><b>{SK(tot)} <em>of {SK(sm.total)}</em></b></div>
          <div className="cf-bar">{sm.out.map((o, n) => <motion.u key={o.title} style={{ background: o.color }} initial={{ width: 0 }} animate={{ width: `${(o.val / sm.total) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.5 + n * 0.1 }} />)}</div>
          <div className="dn-rows">{sm.out.map((o) => (
            <div key={o.title} className={o.pending ? 'pend' : ''}><i style={{ background: o.color }} /><span><b>{o.title}</b><small>{o.text}</small></span><em>{SK(o.val)}<small>{o.pending ? 'pending approval' : `${Math.round((o.val / sm.total) * 100)}% of the benefit`}</small></em></div>))}</div>
        </div>
        <div className="dn-tl">
          <span className="ac-eye">WHAT HAPPENS NEXT</span>
          <ol>{sm.timeline.map(([t, st], n) => (<li key={t} className={st}><span>{st === 'done' ? <Icon d={P.check} size={11} sw={3.6} /> : n + 1}</span><em>{t}</em></li>))}</ol>
        </div>
        <div className="ac-decide">{cfg.doneButtons.map(([k, label, act]) => <button key={act} className={`ac-btn ${k === 'primary' ? 'pri' : 'sec'}`} onClick={() => go(act)}>{label}{k === 'primary' && <Icon d={P.arrow} size={15} sw={2.4} />}</button>)}</div>
      </motion.div>
    </Row>
  );
}

/* ================================================================== */
const STAGES = ['Analysis', 'Scenarios', 'Compare', 'Decide', 'Execute', 'Outcome'];
const STAGES_IRIS = ['Analysis', 'Scenario', 'Styles', 'Execute', 'Outcome'];
function Stepper({ at, stages }) {
  return (
    <nav className="ac-steps" aria-label="Progress">
      {stages.map((s, i) => (
        <span key={s} className={`${i < at ? 'done' : ''}${i === at ? ' on' : ''}`} aria-current={i === at ? 'step' : undefined}>
          {i === at && <motion.i layoutId="ac-pill" className="ac-sp" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <b>{i < at ? <Icon d={P.check} size={10} sw={3.6} /> : i + 1}</b><em>{s}</em>
        </span>))}
    </nav>
  );
}

export default function AgentChat({ kind, onBack }) {
  const { D, S, A, setAgent } = useApp();
  const ms = kind === 'ms';
  const cfg = useMemo(() => (ms ? msCfg(D, S) : irisCfg()), [kind]); // eslint-disable-line
  const [ready, setReady] = useState(false);
  const [view, setView] = useState('compact');
  const [sel, setSel] = useState([]);
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(null);
  const [phase, setPhase] = useState('ready');
  const [acts, setActs] = useState([]);
  const iris = !ms;
  const [scn, setScn] = useState(cfg.rec ? cfg.rec.id : null);
  const applicable = (id) => (iris ? new Set(cfg.evaluate(cfg.scenarios.find((x) => x.id === id).acts).views.filter((v) => v.applies).map((v) => v.id)) : new Set());
  const [picked, setPicked] = useState(() => applicable(cfg.rec ? cfg.rec.id : null));
  const [fStyle, setFStyle] = useState('all');
  const [fLever, setFLever] = useState('all');
  const [open, setOpen] = useState(() => new Set());
  const [touched, setTouched] = useState(false);
  const [asked, setAsked] = useState([]);
  const [text, setText] = useState('');
  const idn = useRef(1), th = useRef(null);
  const push = (e) => setLog((l) => [...l, { id: idn.current++, ...e }]);
  const later = (kindOf, fn, ms2 = 900, label) => { setBusy({ kind: kindOf, label }); setTimeout(() => { setBusy(null); fn(); }, ms2); };
  const cur = (id) => cfg.scenarios.find((s) => s.id === id);
  const secs = useRef(((cfg.phases.reduce((a, x) => a + x.steps.length, 0) * STEP_MS + 650) / 1000).toFixed(1));
  const res = useMemo(() => (iris ? cfg.evaluate(cur(scn).acts, picked) : null), [scn, picked]); // eslint-disable-line
  const lastCompare = [...log].reverse().find((e) => e.type === 'compare');
  const stage = phase === 'done' ? 'done' : phase === 'exec' ? 'exec' : phase === 'confirm' ? 'confirm' : lastCompare ? 'compare' : 'ready';
  const at = iris ? (!ready ? 0 : phase === 'done' ? 4 : phase === 'exec' ? 3 : touched ? 2 : 1) : (!ready ? 0 : phase === 'done' ? 5 : phase === 'exec' ? 4 : phase === 'confirm' ? 3 : lastCompare ? 2 : 1);
  const ctx = { scenarios: cfg.scenarios, compared: lastCompare ? lastCompare.ids : null };

  /* bring the newest block to the top of the view */
  useEffect(() => {
    const el = th.current; if (!el || !log.length) return;
    const last = el.querySelector('.ac-col').lastElementChild;
    if (last) el.scrollTo({ top: last.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 14, behavior: 'smooth' });
  }, [log.length, busy]);

  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id].sort()));
  const compare = () => {
    const ids = [...sel];
    push({ type: 'user', text: `Compare ${ids.map((i) => 'Scenario ' + i).join(' and ')}` });
    later('table', () => push({ type: 'compare', ids }), 1300, 'Comparing the scenarios');
  };
  const proceed = (id) => {
    push({ type: 'user', text: `Proceed with Scenario ${id}` });
    setSel([id]); setPhase('confirm');
    later('card', () => { setActs(cur(id).acts); push({ type: 'confirm', sid: id }); }, 1200, 'Preparing the actions');
  };
  const back = () => {
    setPhase('ready');
    setLog((l) => l.map((e) => (e.type === 'confirm' ? { ...e, dead: true } : e)));
    push({ type: 'user', text: 'Back to the scenarios' });
    later('dots', () => push({ type: 'iris', html: cfg.intro.back }), 500);
    setTimeout(() => { const el = th.current && th.current.querySelector('.ac-scen'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 1100);
  };
  /* Iris: choose the scenario, narrow to a style-color, approve exactly what is selected */
  const chooseScn = (id) => { setScn(id); setFStyle('all'); setFLever('all'); setPicked(applicable(id)); };
  const setStyle = (id) => { setFStyle(id); setTouched(true); const app = applicable(scn); setPicked(id === 'all' ? app : new Set([...app].filter((x) => x === id))); };
  const useScenario = (id) => { chooseScn(id); setTimeout(() => { const el = th.current && th.current.querySelector('.oc'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 200); };
  const approve = () => {
    const list = cfg.actionsFor(res), n = res.styles.on;
    push({ type: 'user', text: `Approve ${n} style-color${n === 1 ? '' : 's'} · Scenario ${scn}` });
    setPhase('exec');
    later('dots', () => push({ type: 'exec', acts: list, arg: res }), 500);
  };
  const exec = () => {
    const ids = effective(cfg, acts);
    push({ type: 'user', text: `${ms ? 'Confirm and send' : 'Confirm and execute'} ${ids.length} action${ids.length === 1 ? '' : 's'}` });
    setPhase('exec');
    later('dots', () => push({ type: 'exec', acts: ids.map((id) => cfg.actions[id]), arg: ids }), 500);
  };
  const ask = (input) => {
    if (busy) return;
    const e = typeof input === 'string' ? cfg.qa.find(input) : null;
    const id = typeof input === 'object' ? input.id : e && e.id;
    const q = typeof input === 'object' ? input.q : input.trim().replace(/</g, '&lt;');
    if (!q) return;
    setText(''); push({ type: 'user', text: q });
    if (id) setAsked((a) => [...a, id]);
    later('answer', () => push({ type: 'qa', at: stage, ans: id ? cfg.qa.get(id, ctx) : { head: 'Ask about one of these.', follow: cfg.qa.suggest(stage, ctx, [], 1).map((x) => x.id) } }), 1300, 'Checking the numbers');
  };
  const jump = (at) => {
    const sel = { ready: '.ac-scen', compare: '.ac-cmpcard', confirm: '.cf', done: '.dn' }[at];
    const els = th.current ? th.current.querySelectorAll(sel) : [];
    const el = els[els.length - 1];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const go = (a) => {
    if (a === 'back') onBack();
    else if (a === 'toMS') { A.openMS(); setTimeout(() => setAgent(null), 1700); }
    else if (a === 'toIris') { A.backToIris(); setTimeout(() => setAgent(null), 1500); }
  };
  const lastConfirm = [...log].reverse().find((e) => e.type === 'confirm' && !e.dead);
  const sug = ready && stage !== 'exec' ? cfg.qa.suggest(stage, ctx, asked) : [];

  return (
    <section className={`ac ${ms ? 'ac-ms' : 'ac-iris'}`} aria-label={`${cfg.brand} chat`}>
      <header className="ac-head">
        <button className="ac-back" onClick={onBack}><Icon d="M15 6l-6 6 6 6" size={16} sw={2.2} />Back</button>
        <nav className="ac-crumb" aria-label="Breadcrumb"><b>{cfg.brand}</b><Icon d={P.chev} size={13} sw={2.2} /><span>{cfg.crumb}</span></nav>
        <Stepper at={at} stages={iris ? STAGES_IRIS : STAGES} />
        <span className="ac-ctx">{cfg.ctx}</span>
      </header>
      <div className="ac-thread" ref={th}>
        <div className="ac-col">
          <div className="ac-date">Today</div>
          <User><Html as="div" html={cfg.query} /></User>
          <Analysis cfg={cfg} ms={ms} onDone={() => setReady(true)} done={ready} secs={secs.current} />
          {ready && (
            <Insights cfg={cfg} ms={ms}>
              <Scenarios cfg={cfg} sel={sel} toggle={toggle} view={view} setView={setView} disabled={phase !== 'ready'} onCompare={compare} onProceed={proceed} iris={iris} chosen={iris ? scn : null} onChoose={iris && phase === 'ready' ? chooseScn : null} />
              {iris && res && (
                <>
                  <Outcome cfg={cfg} scn={scn} res={res} />
                  <StyleTable cfg={cfg} res={res} picked={picked} setPicked={setPicked} fStyle={fStyle} setStyle={setStyle} fLever={fLever} setFLever={setFLever} open={open} setOpen={setOpen} onApprove={approve} locked={phase !== 'ready'} touch={() => setTouched(true)} scn={scn} />
                </>)}
            </Insights>)}
          {log.map((e) => {
            if (e.type === 'user') return <User key={e.id}>{e.text}</User>;
            if (e.type === 'iris') return <Row key={e.id} ms={ms}><Html as="div" html={e.html} /></Row>;
            if (e.type === 'qa') return <Answer key={e.id} ans={e.ans} at={e.at} ms={ms} cfg={cfg} ctx={ctx} asked={asked} onAsk={ask} onBack={jump} />;
            if (e.type === 'compare') return <Compare key={e.id} cfg={cfg} ids={e.ids} ms={ms} onProceed={iris ? useScenario : proceed} locked={phase !== 'ready'} />;
            if (e.type === 'confirm') return <Confirm key={e.id} cfg={cfg} ms={ms} s={cur(e.sid)} acts={acts} setActs={setActs} live={phase === 'confirm' && lastConfirm && lastConfirm.id === e.id && !e.dead} onExec={exec} onBack={back} />;
            if (e.type === 'exec') return <Exec key={e.id} cfg={cfg} ms={ms} acts={e.acts} arg={e.arg} A={A} onDone={() => { if (cfg.recompute && cfg.needsRecompute(e.arg)) push({ type: 'recompute', arg: e.arg }); else { push({ type: 'done', arg: e.arg }); setPhase('done'); } }} />;
            if (e.type === 'recompute') return <Recompute key={e.id} cfg={cfg} arg={e.arg} onDone={() => { push({ type: 'done', arg: e.arg }); setPhase('done'); }} />;
            if (e.type === 'done') return <Done key={e.id} cfg={cfg} ms={ms} arg={e.arg} go={go} />;
            return null;
          })}
          {busy !== null && <Thinking ms={ms} kind={busy.kind} label={busy.label} />}
        </div>
      </div>
      <footer className="ac-foot">
        <div className="ac-col">
          <AnimatePresence mode="wait" initial={false}>
            {sug.length > 0 && (
              <motion.div key={stage + asked.length} className="ac-chips2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
                {sug.map((c) => <button key={c.id} onClick={() => ask(c)}><Icon d={P.q} size={13} sw={2} />{c.q}</button>)}
              </motion.div>)}
          </AnimatePresence>
          <form className="composer" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
            <label className="sr" htmlFor="ac-input">Ask {cfg.brand}</label>
            <input id="ac-input" type="text" placeholder={`Ask ${ms ? 'MarkSmart' : 'Iris'} a follow-up…`} autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
            <div className="crow"><span className="sp" /><button className="send" type="submit" aria-label="Send"><Icon d={P.send} size={18} /></button></div>
          </form>
        </div>
      </footer>
    </section>
  );
}
