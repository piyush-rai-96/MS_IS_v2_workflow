import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, animate, motion } from 'framer-motion';
import './agent.css';
import './agentTheme.css';
import { useApp } from '../store.jsx';
import { EASE, Html, Icon, Num, P } from './ui.jsx';
import { SK, K1, irisCfg, msCfg } from './agentConfigs.js';
import { benefitLines, exposureOf } from '../styleModel.js';
import { est2, PORTFOLIO } from '../data.js';
import { RULES, PURPOSE, TRANSFER } from '../demoData.js';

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
function Stream({ html, onEnd, speed = 14 }) {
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
  if (data.length === 1) return <div className="ac-tl"><small>{label}</small><div className="ac-tl-one"><b>{data[0][1]}</b><span>{data[0][1] === 1 ? 'style-color goes' : 'style-colors all go'} on markdown on <u>{data[0][0]}</u></span></div></div>;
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
      {c.story && <div className="ac-story"><Html html={c.story} /></div>}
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
                {x.appr && <span className={`ap${x.appr.need ? ' need' : ''}`}>{x.appr.need ? 'Needs MarkSmart approval' : 'Runs in InventorySmart'}</span>}
                <div><em>{SK(x.val)}</em><span>{Math.round(x.share * 100)}% of the benefit</span></div>
              </div>))}
          </div>
        </div>)}
      {c.insight && <div className="ac-ic-in"><Icon d={P.trend} size={13} sw={2.2} /><span>{c.insight}</span></div>}
    </motion.div>
  );
}

const Sec = ({ t }) => <div className="ac-sec-h"><span className="ac-eye">{t}</span><span className="ac-rule" /></div>;

/* lead and headline numbers, the filter, early cards, scenarios (children), supporting analysis, then the recommendation (after) */
function Insights({ cfg, vcfg, ms, live, filter, mdo, hold, children, after }) {
  const [ld, setLd] = useState(false);
  const early = (live ? vcfg || cfg : cfg).cards;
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
          {live && filter}
          {mdo}
          {!hold && early.length > 0 && <div className="ac-rep">{early.map((x, n) => <InsightCard key={x.title} c={x} n={n} />)}</div>}
          {!live && filter}
          {!hold && children}
          {!hold && after}
        </>)}
    </>
  );
}

/* ---- MarkSmart: the markdown optimizer decides what Iris only flagged ---- */
const MDO_STEPS = ['Checking whether each markdown date can move', 'Sizing the extension in whole weeks', 'Forecasting sell-through in the extended period', 'Estimating margin and inventory liquidation', 'Checking store capacity, price floors and the calendar'];
function MdoCard({ cands, target, state, onRun, onDone }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (state !== 'run') return undefined;
    if (i >= MDO_STEPS.length) { const id = setTimeout(onDone, 450); return () => clearTimeout(id); }
    const id = setTimeout(() => setI(i + 1), 650);
    return () => clearTimeout(id);
  }, [state, i]); // eslint-disable-line
  const n = cands.length, ok = cands.filter((r) => r.feasible), margin = ok.reduce((a, r) => a + r.margin, 0), units = ok.reduce((a, r) => a + r.units, 0);
  return (
    <motion.div className="md" {...rise(0.1)}>
      <div className="md-h">
        <div>
          <span className="ac-eye">MARKDOWN OPTIMIZER · DATE EXTENSION</span>
          <b>{state === 'done' ? `Markdown optimizer result: ${ok.length} of ${n} can be extended` : `Iris flagged ${n} style-color${n > 1 ? 's' : ''}. Can their markdown dates move?`}</b>
          <p>{state === 'done' ? `Margin +${'$' + margin.toFixed(2)}K and ${units} more units sold at full price, after checking sell-through, store capacity, price floors and the calendar.` : `Iris flags style-colors that are still selling up but sit below the ${target}% sell-through target with stock left to sell. It does not set a date. The markdown optimizer decides whether an extension is feasible, how many weeks, and what it is worth. It runs here only because the approved scenario includes a date extension. Scenarios without one never need it.`}</p>
        </div>
        {state === 'idle' && <button className="ac-btn pri" onClick={onRun}>Run markdown optimizer<Icon d={P.arrow} size={15} sw={2.4} /></button>}
      </div>
      {state !== 'done' && (
        <div className="md-cs">
          {cands.map((r) => (
            <div key={r.id} className="md-c"><i style={{ background: r.swatch }} /><b>{r.name}</b>
              <span>Projected <strong>{r.stNow}%</strong> on {r.md}, target {target}%</span><span>Climbing <strong>+{r.rate.toFixed(2)}</strong> pts a day</span><span><strong>{r.risk0}</strong> units unsold at markdown</span></div>))}
        </div>)}
      {state === 'run' && (
        <div className="md-run">
          <div className="ac-bar"><motion.i animate={{ width: `${Math.max(6, (i / MDO_STEPS.length) * 100)}%` }} transition={{ duration: 0.5, ease: EASE }} /></div>
          <ol>{MDO_STEPS.map((t, k) => <li key={t} className={k < i ? 'done' : k === i ? 'now' : ''}><span>{k < i ? <Icon d={P.check} size={11} sw={3.4} /> : k === i ? <i className="spin" /> : k + 1}</span>{t}</li>)}</ol>
        </div>)}
      {state === 'done' && (
        <div className="md-rs">
          {cands.map((r, k) => (
            <motion.div key={r.id} className="md-r" {...rise(0.05 + k * 0.1)}>
              <div className="md-rh"><i style={{ background: r.swatch }} /><b>{r.name}</b><em>{r.color}</em>
                <span className={`md-ok${r.feasible ? '' : ' no'}`}>{r.feasible ? `Extend ${r.weeks} week${r.weeks > 1 ? 's' : ''}` : 'Not feasible'}</span>
                {r.capped && <span className="md-fl">Calendar limit</span>}{r.flag && <span className="md-fl">Owner confirms</span>}</div>
              <div className="md-kv">
                <div><small>Markdown date</small><b>{r.md} → {r.nd}</b><span>+{r.days} days</span></div>
                <div><small>Sell-through</small><b>{r.stNow}% → {r.stExt.toFixed(1)}%</b><span>{r.reaches ? `reaches the ${r.target}% target` : `${(r.target - r.stExt).toFixed(1)} pts under the ${r.target}% target`}</span></div>
                <div><small>Margin</small><b>+${r.margin.toFixed(2)}K</b><span>against no extension</span></div>
                <div><small>Liquidation</small><b>+{r.units} units</b><span>unsold {r.risk0} → {r.risk1}</span></div>
              </div>
              <div className="md-st"><i style={{ width: `${r.stNow}%` }} /><s style={{ width: `${r.stExt - r.stNow}%` }} /><u style={{ left: `${r.target}%` }} /></div>
              <ul className="md-ck">{r.checks.map((k2) => <li key={k2.name} className={k2.ok ? 'ok' : 'warn'}><i /><b>{k2.name}</b><span>{k2.note}</span></li>)}</ul>
              <p className="md-why">{r.why}</p>
            </motion.div>))}
        </div>)}
    </motion.div>
  );
}

/* ---- end-of-life exposure: what is still unsold when each markdown starts, before and after the scenario ---- */
function ExposureChart({ res, scn }) {
  const x = exposureOf(res), n0 = (n) => Math.round(n).toLocaleString('en-US');
  return (
    <motion.div className="xp" {...rise(0.05)}>
      <div className="xp-h">
        <div>
          <span className="ac-eye">END-OF-LIFE EXPOSURE · SCENARIO {scn}</span>
          <h4>What is still unsold when each markdown starts</h4>
          <p>Units that would otherwise sell at a discount, before and after this scenario, grouped by the date each style-color goes on markdown.</p>
        </div>
        <div className="xp-lg"><span><i className="left" />Still unsold</span><span><i className="gone" />Avoided</span></div>
      </div>
      <div className="xp-k">
        <div><small>Unsold at markdown, no action</small><b>{n0(x.before)}</b><span>units across {x.rows.length} style-colors</span></div>
        <div className="good"><small>Unsold after this scenario</small><b><Num value={x.after} format={n0} duration={0.5} /></b><span>{x.before ? Math.round((x.after / x.before) * 100) : 0}% of the original</span></div>
        <div className="good"><small>Avoided</small><b><Num value={x.avoided} format={(v) => `−${n0(v)}`} duration={0.5} /></b><span>units sell at full price instead</span></div>
        <div><small>Held at the DCs</small><b>{n0(x.dc)}</b><span>units allocation can release by demand</span></div>
      </div>
      <div className="xp-g">
        {x.groups.map((g, gi) => (
          <div key={g.md} className="xp-grp">
            <div className="xp-gh">
              <div className="xp-gd"><b>{g.md}</b><span className="xp-chip">Markdown in {g.days} days</span><span className="xp-chip soft">{g.rows.length} style-color{g.rows.length === 1 ? '' : 's'}</span></div>
              <div className="xp-gt"><span>{n0(g.before)} → <b>{n0(g.after)}</b></span>{g.before - g.after > 0 && <em>−{n0(g.before - g.after)}</em>}</div>
            </div>
            {g.rows.map((r) => (
              <div key={r.id} className={`xp-r${r.on ? '' : ' off'}`}>
                <span className="xp-n"><i style={{ background: r.swatch }} />{r.name}</span>
                <div className="xp-bar" title={`${n0(r.before)} unsold with no action`}>
                  <motion.u initial={false} animate={{ width: `${(r.after / x.max) * 100}%` }} transition={{ duration: 0.5, ease: EASE, delay: gi * 0.05 }} />
                  <motion.i initial={false} animate={{ width: `${(r.avoided / x.max) * 100}%` }} transition={{ duration: 0.5, ease: EASE, delay: gi * 0.05 + 0.08 }} />
                </div>
                <span className="xp-v">{n0(r.before)} → <b>{n0(r.after)}</b>{r.avoided > 0 && <em>−{n0(r.avoided)}</em>}</span>
              </div>))}
          </div>))}
      </div>
    </motion.div>
  );
}

/* ---- the four levers, side by side, for every style-color ---- */
function LeverMatrix({ cfg, res, onOpen }) {
  const vmap = Object.fromEntries(res.views.map((v) => [v.id, v])), b = res.byLever;
  const ks = ['aa', 's2s', 'ext', 'md'];
  return (
    <motion.div className="lm" {...rise(0.05)}>
      <div className="lm-h">
        <div><span className="ac-eye">LEVERS BY STYLE-COLOR</span><h4>Which levers each style-color gets</h4><p>Each lever is decided on its own signals, so a style-color can get more than one.</p></div>
        <div className="lm-lg"><span><i className="primary" />Primary: set by weeks of stock vs weeks left</span><span><i className="secondary" />Secondary: a second core lever that also pays</span><span><i className="additional" />Additional: expansion and date extension</span></div>
      </div>
      <div className="lm-t">
        <div className="lm-r lm-hd"><span>Style-color</span>{ks.map((k) => <span key={k} style={{ '--c': cfg.actions[k].color }}><i />{LV_NAME[k]}<small className="ap2">{cfg.actions[k].appr.need ? 'Needs MarkSmart approval' : 'Runs in InventorySmart'}</small><small>{b[k].styles ? `${b[k].styles} style-color${b[k].styles === 1 ? '' : 's'} · ${SK(b[k].val)}` : cfg.rows.filter((r) => r.roles[k]).length ? `${cfg.rows.filter((r) => r.roles[k]).length} qualify · not in this scenario` : 'none qualify'}</small></span>)}<span className="r">Net</span></div>
        {cfg.rows.map((r) => {
          const v = vmap[r.id];
          return (
            <button key={r.id} className={`lm-r${v.applies ? '' : ' off'}`} onClick={() => onOpen(r.id)}>
              <span className="lm-n"><i style={{ background: r.swatch }} /><b>{r.name}</b><small>{r.color}</small></span>
              {ks.map((k) => (
                <span key={k} className="lm-c" style={{ '--c': cfg.actions[k].color }}>
                  {r.roles[k] ? <em className={`${r.roles[k]}${v.lv[k] ? '' : ' dim'}`}>{ROLE[r.roles[k]]}<b>{SK(r.val[k])}</b></em> : <u>–</u>}
                </span>))}
              <span className="r lm-t2"><b>{v.applies ? SK(v.net) : '–'}</b></span>
            </button>);
        })}
      </div>
    </motion.div>
  );
}

/* how the benefit builds: each lever on its own, then stacked */
function LeverBuild({ steps }) {
  if (!steps || !steps.length) return null;
  const last = steps[steps.length - 1], total = last.cum, best = [...steps].sort((x, y) => y.alone - x.alone)[0];
  return (
    <motion.div className="lb" {...rise(0.1)}>
      <div className="lb-h">
        <div>
          <span className="ac-eye">HOW THE BENEFIT BUILDS</span>
          <h4>Start with the biggest lever, then add the next</h4>
          <p>Each lever is worth the same alone or combined, so nothing overlaps and nothing is lost when you stack them.</p>
        </div>
        <div className="lb-tot"><small>{steps.length === 1 ? 'The lever' : `All ${steps.length} levers together`}</small><b>{SK(total)}</b><span>{last.st.toFixed(1)}% sell-through</span></div>
      </div>
      <div className="lb-t">
        {steps.map((s, k) => (
          <div key={s.id} className="lb-r" style={{ '--c': s.color }}>
            <span className="lb-i">{k + 1}</span>
            <span className="lb-n"><b>{s.title}</b><small>{s.styles} style-color{s.styles === 1 ? '' : 's'}</small></span>
            <span className="lb-a"><small>On its own</small><b>{SK(s.alone)}</b></span>
            <div className="lb-bar"><u style={{ width: `${((s.cum - s.add) / (total || 1)) * 100}%` }} /><motion.i initial={{ width: 0 }} animate={{ width: `${(s.add / (total || 1)) * 100}%` }} transition={{ duration: 0.8, ease: EASE, delay: 0.1 + k * 0.1 }} /></div>
            <span className="lb-c"><small>Running total</small><b>{SK(s.cum)}</b><em>{k === 0 ? 'First lever' : `+${K1(s.add)} added`} · {s.st.toFixed(1)}% sell-through</em></span>
          </div>))}
      </div>
      {steps.length > 1 && <div className="lb-f"><span>Stacking pays</span>Together the levers give <b>{SK(total)}</b>, which is <b>{K1(total - best.alone)}</b> more than the best single lever, {best.title.toLowerCase()} ({SK(best.alone)}).</div>}
    </motion.div>
  );
}

/* ---- where the benefit comes from, in plain business terms ---- */
function BenefitCard({ cfg, res, scn }) {
  const bn = res.benefit, tot = (bn.markdown + bn.sales) || 1, e = cfg.econ, ks = ['aa', 's2s', 'ext', 'md'].filter((k) => res.byLever[k].styles);
  const how = { aa: 'Lower minimum stock keeps units out of slow stores. Higher weeks-of-supply targets keep fast stores in stock.', s2s: `Stock moves from slow to fast stores after a $${e.transfer.toFixed(2)} a unit transfer cost.`, ext: 'Eligible new stores that sell similar items start carrying the style-color.', md: 'The discount starts later, so stock that is still selling keeps selling at full price.' };
  return (
    <motion.div className="bf" {...rise(0.05)}>
      <div className="bf-h"><span className="ac-eye">WHERE THE BENEFIT COMES FROM · SCENARIO {scn}</span><h4>Where every dollar of benefit comes from</h4><p>Every dollar comes from one of two places: stock that would have been marked down now sells at full price, or sales that were being lost now happen.</p></div>
      <div className="bf-k">
        <div className="md"><small>Markdown avoided · margin recovery</small><strong>{SK(bn.markdown)}</strong><i><u style={{ width: `${(bn.markdown / tot) * 100}%` }} /></i><span>Units that would have sold at a discount now sell at full price. Each recovers <b>${e.gap.toFixed(1)}</b>: the ${e.full.toFixed(1)} full-price margin less the ${e.markdown.toFixed(1)} markdown margin.</span></div>
        <div className="sl"><small>Extra sales · sales upside</small><strong>{SK(bn.sales)}</strong><i><u style={{ width: `${(bn.sales / tot) * 100}%` }} /></i><span>Stores that were running out of stock keep selling. Each extra unit earns the <b>${e.full.toFixed(1)}</b> full-price margin.</span></div>
      </div>
      <div className="bf-t">
        <div className="bf-r bf-hd"><span>Lever</span><span>How it creates value</span><span className="r">Markdown avoided</span><span className="r">Extra sales</span><span className="r">Total</span></div>
        {ks.map((k) => { const x = bn.by[k]; return (
          <div key={k} className="bf-r" style={{ '--c': cfg.actions[k].color }}>
            <span className="bf-n"><i /><b>{LV_NAME[k]}</b><small className={`ap${cfg.actions[k].appr.need ? ' need' : ''}`}>{cfg.actions[k].appr.need ? 'Needs MarkSmart approval' : 'Runs in InventorySmart'}</small></span>
            <span className="bf-w">{how[k]}</span>
            <span className="r">{x.markdown ? SK(x.markdown) : '–'}</span><span className="r">{x.sales ? SK(x.sales) : '–'}</span><span className="r bf-tt">{SK(x.markdown + x.sales)}</span>
          </div>); })}
      </div>
      <p className="bf-note">The ${e.transfer.toFixed(2)} a unit transfer cost is already deducted. The date extension is an estimate: MarkSmart's optimizer confirms the real figure and the markdown owner approves it.</p>
    </motion.div>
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
    <motion.div layout className={`ac-sc${on ? ' on' : ''}${s.rec ? ' rec' : ''}${disabled || s.none ? ' off' : ''}${chosen ? ' chosen' : ''}${onChoose ? ' pick' : ''}`} {...rise(delay)} onClick={(e) => { if (onChoose && !disabled && !s.none && !e.target.closest('label')) onChoose(s.id); }}>
      <div className="ac-sc-top"><span className={`ac-tag ${s.tone}`}>{s.tag}</span>{s.rec && <span className="ac-star"><Icon d={P.star} size={11} sw={2} />Suggested</span>}{chosen && <span className="ac-chosen"><Icon d={P.check} size={11} sw={3.2} />Showing</span>}</div>
      <div className="ac-sc-n"><span>Scenario {s.id}</span><b>{s.name}</b></div>
      {s.none && <div className="sf-none">Does not apply to the selected style-colors</div>}
      <p className="ac-sc-d">{s.desc}</p>
      {s.changes && s.changes.length > 0 && (
        <div className="ch">
          <div className="ch-l">What changes{exp ? '' : ' in your selection'}</div>
          {s.changes.map((x) => (
            <div key={x.id} className="ch-i" style={{ '--c': cfg.actions[x.id].color }}>
              <i />
              <div><b>{x.head}</b>{x.appr && <small className={`ap${x.appr.need ? ' need' : ''}`}>{x.appr.need ? 'Needs MarkSmart approval' : 'Runs in InventorySmart'}</small>}{exp && <><span>{x.sub}</span><ul>{x.detail.slice(0, 4).map(([a, b]) => <li key={a}><span>{a}</span><em>{b}</em></li>)}{x.detail.length > 4 && <li className="mu">+{x.detail.length - 4} more style-color{x.detail.length - 4 === 1 ? '' : 's'}</li>}</ul></>}</div>
              <em>{SK(x.val)}</em>
            </div>))}
        </div>)}
      <div className="ac-meter stack" title="Net benefit by action, scaled to the best scenario">{s.acts.map((id, i) => <motion.u key={id} style={{ background: cfg.actions[id].color }} initial={{ width: 0 }} animate={{ width: `${(cfg.actions[id].val / cfg.maxNet) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: delay + 0.2 + i * 0.08 }} />)}</div>
      <div className="ac-kpis">
        {rows.map((k) => (<div key={k.k} className={`ac-kpi${win[k.k] && win[k.k].includes(s.id) ? ' win' : ''}`}><span>{k.label}</span><b>{k.text}</b></div>))}
      </div>
      <AnimatePresence initial={false}>
        {exp && (
          <motion.div className="ac-exp" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: EASE }}>
            {!s.changes && <><div className="ac-exp-l">Actions included</div>
            <div className="ac-chips">{s.acts.map((id) => <span key={id}>{cfg.actions[id].title}<em>{SK(cfg.actions[id].val)}</em></span>)}</div></>}
            <div className="ac-exp-l">Benefits</div>
            <ul className="ac-pc pro">{s.pros.map((t) => <li key={t}>{t}</li>)}</ul>
            <div className="ac-exp-l">Trade-offs</div>
            <ul className="ac-pc con">{s.cons.map((t) => <li key={t}>{t}</li>)}</ul>
            <div className="ac-best"><b>Best when</b> {s.best}</div>
          </motion.div>)}
      </AnimatePresence>
      <label className="ac-cmp"><input type="checkbox" checked={on} disabled={disabled || s.none} onChange={() => toggle(s.id)} /><span className="bx">{on && <Icon d={P.check} size={11} sw={3.4} />}</span>Compare scenario</label>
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

/* ---- 4. comparison report: verdict, side-by-side numbers, where the value comes from, what you give up ---- */
const LV = (s, cfg, id) => (s.m.byLever ? (s.m.byLever[id] ? s.m.byLever[id].val : 0) : cfg.actions[id] ? cfg.actions[id].val : 0);
function Compare({ cfg, ids, ms, onProceed, locked, inline, onClose }) {
  const [openC, setOpenC] = useState(true);
  const list = ids.map((id) => cfg.scenarios.find((s) => s.id === id));
  const iris = cfg.kind === 'iris', rec = cfg.rec, recIn = list.length > 1 && list.some((s) => s.id === rec.id);
  const kp = (s, k) => s.kpis.find((x) => x.k === k);
  const best = [...list].sort((x, y) => y.m.net - x.m.net)[0], maxNet = best.m.net, maxSt = Math.max(...list.map((s) => s.m.st));
  const win = (r) => {
    const vals = list.map((s) => kp(s, r.k).v);
    if (!r.dir || vals.every((v) => v === vals[0])) return [];
    const t = r.dir === 'max' ? Math.max(...vals) : Math.min(...vals);
    return list.filter((s) => kp(s, r.k).v === t).map((s) => s.id);
  };
  const levers = [...new Set(list.flatMap((s) => s.acts))];
  const riskTxt = (s) => (iris ? `${s.risk[0].toLowerCase()} forecast risk` : `${s.m.excess} style-color${s.m.excess === 1 ? '' : 's'} to re-check for excess`);
  const kk = (v) => SK(v).replace('+', ''), lc = (t) => (/^[A-Z]{2,}/.test(t) ? t : t.toLowerCase());
  const names = (arr) => arr.join(', ').replace(/, ([^,]*)$/, ' and $1');
  const insights = [];
  list.filter((s) => s !== best).forEach((s) => {
    const missing = best.acts.filter((x) => !s.acts.includes(x)).map((x) => cfg.actions[x].short).map(lc);
    insights.push({ tone: 'amb', t: `Scenario ${s.id} gives up <b>${kk(best.m.net - s.m.net)}</b> (${Math.round(((best.m.net - s.m.net) / (best.m.net || 1)) * 100)}%) against Scenario ${best.id}${missing.length ? `, because it leaves out ${names(missing)}` : ''}, and ends <b>${(best.m.st - s.m.st).toFixed(1)} pts</b> lower on sell-through.` });
  });
  const lowRisk = [...list].sort((x, y) => (iris ? x.risk[1] - y.risk[1] : x.m.excess - y.m.excess))[0], riskDiffers = list.some((s) => (iris ? s.risk[1] !== lowRisk.risk[1] : s.m.excess !== lowRisk.m.excess));
  if (riskDiffers) insights.push({ tone: 'grn', t: `Scenario ${lowRisk.id} carries the lowest risk: <b>${riskTxt(lowRisk)}</b>. ${list.filter((s) => s !== lowRisk).map((s) => `Scenario ${s.id} has ${riskTxt(s)}`).join('; ')}.` });
  const only = (s) => s.acts.filter((x) => list.every((o) => o === s || !o.acts.includes(x)));
  list.forEach((s) => { const o = only(s); if (o.length && list.length > 1) insights.push({ tone: 'blu', t: `Only Scenario ${s.id} includes <b>${names(o.map((x) => lc(cfg.actions[x].short)))}</b>, worth ${SK(o.reduce((t, x) => t + LV(s, cfg, x), 0))}.` }); });
  const singles = cfg.scenarios.filter((s) => s.acts.length === 1), multis = list.filter((s) => s.acts.length > 1);
  if (singles.length && multis.length) { const bs = [...singles].sort((x, y) => y.m.net - x.m.net)[0], tp = [...multis].sort((x, y) => y.m.net - x.m.net)[0]; insights.push({ tone: 'blu', t: `Combining levers pays: Scenario ${tp.id} applies ${tp.acts.length} levers for <b>${SK(tp.m.net)}</b>, <b>${kk(tp.m.net - bs.m.net)}</b> more than the best single lever (Scenario ${bs.id}, ${bs.name.toLowerCase()}).` }); }
  const tk = cfg.takeaway(list);
  const kr = cfg.cmp.filter((r) => r.t !== 'stack');
  const tile = (s, r) => {
    const k = kp(s, r.k), w = win(r).includes(s.id);
    let val = k.text, sub = null;
    if (r.t === 'dot') val = <><i className={`cx-dot r${s.risk[1]}`} />{k.text}</>;
    if (r.t === 'count') val = <>{k.text}<em> {r.unit}</em></>;
    if (r.t === 'range') sub = `+${(s.m.st - BASE).toFixed(1)} pts`;
    if (!r.t && r.sub && ms) sub = r.sub(s);
    return <div key={r.l} className={`cp-t${w ? ' win' : ''}`}><small>{r.l}{w && <u>Best</u>}</small><b>{val}</b>{sub && <span>{sub}</span>}</div>;
  };
  const card = (
    <motion.div className={`ac-cmpcard${inline ? ' inl' : ''}`} {...rise(0.1)}>
      <div className="cx-bar">
        <button className="cx-tg" onClick={() => setOpenC((o) => !o)} aria-expanded={openC}>
          <Icon d={openC ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} size={15} sw={2.4} /><span className="ac-eye">COMPARISON REPORT</span><b>{list.map((s) => `Scenario ${s.id}`).join(' vs ')}</b>
        </button>
        {onClose && <button className="cx-x" onClick={onClose}>Close</button>}
      </div>
      <AnimatePresence initial={false}>
        {openC && (
          <motion.div key="cb" className="cx-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
            <div className="cp-grid" style={{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>
              {list.map((s, i) => (
                <div key={s.id} className={`cp-c${s.rec && recIn ? ' rec' : ''}${s.id === best.id ? ' ldr' : ''}`}>
                  <div className="cp-top"><em>Scenario {s.id}</em>{s.rec && recIn && <u>Suggested</u>}</div>
                  <b className="cp-n">{s.name}</b>
                  <div className="cp-hero">
                    <small>{cfg.cmp.find((r) => r.t === 'stack').l}</small>
                    <strong>{SK(s.m.net)}</strong>
                    <span className={s.id === best.id ? 'hi' : 'lo'}>{s.id === best.id ? 'Highest of the set' : `${kk(maxNet - s.m.net)} less than Scenario ${best.id}`}</span>
                  </div>
                  <div className="cp-stack">{s.acts.map((id, n) => <motion.u key={id} style={{ background: cfg.actions[id].color }} initial={{ width: 0 }} animate={{ width: `${(LV(s, cfg, id) / (maxNet || 1)) * 100}%` }} transition={{ duration: 0.8, ease: EASE, delay: 0.15 + n * 0.08 + i * 0.05 }} />)}</div>
                  <div className="cp-lg">{s.acts.map((id) => <span key={id}><i style={{ background: cfg.actions[id].color }} />{cfg.actions[id].short}<b>{SK(LV(s, cfg, id))}</b></span>)}</div>
                  <div className="cp-k">{kr.map((r) => tile(s, r))}</div>
                </div>))}
            </div>
            {insights.length > 0 && (
              <div className="cp-in">
                <div className="cp-v"><i /><div><small>OUR READ</small><b>{tk.head}</b><span>{tk.sub}</span></div></div>
                <ul>{insights.map((x, n) => <li key={n} className={x.tone}><i /><Html html={x.t} /></li>)}</ul>
              </div>)}
            {!locked && <div className="ac-decide">{list.map((s) => <button key={s.id} className={`ac-btn ${recIn && s.id === rec.id ? 'pri' : 'sec'}`} onClick={() => onProceed(s.id)}>{iris ? 'Use' : 'Proceed with'} Scenario {s.id}{recIn && s.id === rec.id && <Icon d={P.arrow} size={15} sw={2.4} />}</button>)}</div>}
          </motion.div>)}
      </AnimatePresence>
    </motion.div>
  );
  if (inline) return card;
  return (
    <Row ms={ms} full>
      <Html as="div" html={cfg.intro.compare(list)} />
      {card}
    </Row>
  );
}

/* ---- what the chosen scenario does for the selection, shown at the top of the table card ---- */
const fmtU = (n) => Math.round(n).toLocaleString('en-US');
function OutcomeKpis({ cfg, scn, res }) {
  const s = cfg.scenarios.find((x) => x.id === scn), none = res.styles.total - res.styles.applicable;
  return (
    <motion.div key={scn} className="oc-in" {...rise(0.05)}>
      {s.changes && s.changes.length > 0 && <p className="oc-say">If you approve, Iris will {s.changes.map((x) => x.head.charAt(0).toLowerCase() + x.head.slice(1)).join(', ').replace(/, ([^,]*)$/, ' and $1')}.{none ? ` ${none} style-color${none === 1 ? ' has' : 's have'} no action in this scenario.` : ''}</p>}
      <div className="oc-k">
        <div className="good"><small>Net benefit</small><b><Num value={res.net} format={(v) => SK(v)} duration={0.5} /></b><span>{Math.round((res.net / cfg.maxNet) * 100)}% of {SK(cfg.maxNet)} available</span></div>
        <div><small>Sell-through</small><b><Num value={res.st} format={(v) => `${BASE}% → ${v.toFixed(1)}%`} duration={0.5} /></b><span>+{(res.st - BASE).toFixed(1)} pts</span></div>
        <div><small>Excess avoided</small><b><Num value={res.avoided} format={fmtU} duration={0.5} /> <em>units</em></b><span>fewer unsold at markdown</span></div>
        <div><small>Units moved</small><b><Num value={res.units} format={fmtU} duration={0.5} /></b><span>{res.transfers} transfers · {res.newStores} expansion stores</span></div>
        <div><small>Stores impacted</small><b><Num value={res.stores} format={fmtU} duration={0.5} /></b><span>stores see a change</span></div>
      </div>
    </motion.div>
  );
}

/* ---- style-color table: what is recommended for each, with the decision KPIs, filter, selection and approval ---- */
const LEVER_CHIPS = [['all', 'All'], ['aa', 'Allocation change'], ['s2s', 'Store-to-store transfers'], ['ext', 'Store expansion'], ['md', 'Date extension flagged']];
const LEVER_TAG = { cons: ['Markdown-aware plan', 'aa'], s2s: ['Store-to-store', 's2s'] };

const ROLE = { primary: 'Primary', secondary: 'Secondary', additional: 'Additional' };
const LV_NAME = { aa: 'Allocation change', s2s: 'Store-to-store transfers', ext: 'Store expansion', md: 'Date extension' };
function Recommend({ v, cols }) {
  const r = v.r;
  if (!v.applies) return <span className="st-none">No action in this scenario</span>;
  const nf = new Set(r.moves.map((m) => m.from)).size, nt = new Set(r.moves.map((m) => m.to)).size, rank = { primary: 0, secondary: 1, additional: 2 };
  const ks = ['aa', 's2s', 'ext', 'md'].filter((k) => v.lv[k]).sort((x, y) => rank[r.roles[x]] - rank[r.roles[y]]);
  return (
    <div className="st-rec">
      {ks.map((k) => (
        <div key={k} className={`st-lv ${r.roles[k]}`} style={{ '--c': cols[k] }}>
          <div className="st-lh"><em>{ROLE[r.roles[k]]}</em><b>{LV_NAME[k]}</b></div>
          {k === 'aa' && <div className="st-sum"><span>Minimum stock <s>{r.min[0]}</s> <Icon d={P.arrow} size={11} sw={2.6} /> <b>{r.min[1]}</b></span><span>Weeks of supply <s>{r.wosTarget[0]}</s> <Icon d={P.arrow} size={11} sw={2.6} /> <b>{r.wosTarget[1]}</b> wks</span>{r.roles.aa === 'secondary' && <span>releases <b>{r.dc}</b> DC units</span>}</div>}
          {k === 's2s' && <><div className="st-sum"><span>Move <b>{r.units.s2s}</b> units</span><span><b>{nf}</b> <Icon d={P.arrow} size={11} sw={2.6} /> <b>{nt}</b> stores</span></div>
            <div className="st-chips">{!r.roles.aa && <span className="a">No DC stock to allocate</span>}{Object.entries(r.mix).map(([k2, n]) => <span key={k2} className={`p ${k2}`}>{n} {PURPOSE[k2].toLowerCase()}</span>)}</div></>}
          {k === 'ext' && <div className="st-sum"><span><b>+{r.newStores}</b> eligible store{r.newStores > 1 ? 's' : ''}</span></div>}
          {k === 'md' && <div className="st-sum"><span>Needs MarkSmart approval: it changes when the discount starts</span></div>}
        </div>))}
    </div>
  );
}

function WosGauge({ r }) {
  const mx = Math.max(r.wos, r.wl) * 1.2, over = r.wos > r.wl;
  return (
    <div className="st-wo">
      <div className="st-wh"><b>{r.wos.toFixed(1)}</b><span> wks on hand · {r.wl.toFixed(1)} left</span></div>
      <div className="st-g"><i className={over ? 'ov' : 'un'} style={{ width: `${(r.wos / mx) * 100}%` }} /><u style={{ left: `${(r.wl / mx) * 100}%` }} /></div>
      <span className={`st-pill ${over ? 'ov' : 'un'}`}>{over ? 'Stock outlasts the date' : 'Allocation will trigger'}</span>
    </div>
  );
}

/* global filter: which style-colors to evaluate. Everything below it follows the selection. */
function StyleFilter({ rows, value, onChange, sel, hint, disabled }) {
  const [openP, setOpenP] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef(null);
  useEffect(() => {
    if (!openP) return undefined;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpenP(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, [openP]);
  const on = value || new Set(rows.map((r) => r.id)), all = on.size === rows.length;
  const list = rows.filter((r) => `${r.name} ${r.color} ${r.sku} ${r.planId}`.toLowerCase().includes(q.toLowerCase()));
  const flip = (id) => { const n = new Set(on); if (n.has(id)) { if (n.size > 1) n.delete(id); } else n.add(id); onChange(n.size === rows.length ? null : n); };
  const chosen = rows.filter((r) => on.has(r.id));
  const label = all ? `All ${rows.length} style-colors` : chosen.length <= 2 ? chosen.map((r) => r.name).join(', ') : `${chosen[0].name}, ${chosen[1].name} +${chosen.length - 2}`;
  return (
    <div className="sf">
      <div className="sf-l"><span className="ac-eye">EVALUATE FOR</span><span className="sf-hint">{hint}</span></div>
      <div className="sp sf-p" ref={ref}>
        <button className={`sp-b${openP ? ' on' : ''}`} disabled={disabled} onClick={() => setOpenP((o) => !o)} aria-haspopup="listbox" aria-expanded={openP}>
          <span className="sf-sw">{chosen.slice(0, 4).map((r) => <i key={r.id} style={{ background: r.swatch }} />)}</span>
          <span><b>{label}</b><em>{all ? 'Default selection' : `${chosen.length} of ${rows.length} selected`}</em></span>
          <Icon d={openP ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} size={14} sw={2.2} />
        </button>
        <AnimatePresence>
          {openP && (
            <motion.div className="sp-m sf-m" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }} role="listbox" aria-multiselectable="true">
              <input autoFocus placeholder="Search style, colour, SKU or plan ID" value={q} onChange={(e) => setQ(e.target.value)} />
              <div className="sf-a"><button onClick={() => onChange(null)} disabled={all}>Select all</button><button onClick={() => onChange(new Set([rows[0].id]))}>Clear</button><span>{on.size} of {rows.length}</span></div>
              <div className="sp-l">
                {list.map((r) => { const tg = r.tag, c = on.has(r.id); return (
                  <button key={r.id} className={`sp-o${c ? ' cur' : ''}`} onClick={() => flip(r.id)} role="option" aria-selected={c}>
                    <span className={`sf-bx${c ? ' on' : ''}`}>{c && <Icon d={P.check} size={11} sw={3.4} />}</span>
                    <i style={{ background: r.swatch }} />
                    <span className="sp-n"><b>{r.name}</b><em>{r.color} · {r.sku}</em></span>
                    <span className="sp-t"><span className={`lv ${tg[1]}`}>{tg[0]}</span><code>{r.planId}</code></span>
                    <strong>{SK(r.val)}</strong>
                  </button>); })}
                {list.length === 0 && <div className="sp-e">No match</div>}
              </div>
            </motion.div>)}
        </AnimatePresence>
      </div>
      <div className="sf-s"><div><small>Style-colors</small><b>{sel.n} of {sel.total}</b></div>{sel.stats.map(([l, v, g]) => <div key={l}><small>{l}</small><b className={g || ''}>{v}</b></div>)}</div>
    </div>
  );
}

function StyleTable({ cfg, res, picked, setPicked, fLever, setFLever, open, setOpen, onApprove, locked, touch, scn }) {
  const rows = cfg.rows, vmap = Object.fromEntries(res.views.map((v) => [v.id, v]));
  const inScn = rows.filter((r) => vmap[r.id].applies), outScn = rows.filter((r) => !vmap[r.id].applies);
  const has = { aa: (v) => v.lv.aa, s2s: (v) => v.lv.s2s, ext: (v) => v.lv.ext, md: (v) => v.lv.md };
  const count = { all: inScn.length, aa: 0, s2s: 0, ext: 0, md: 0 };
  inScn.forEach((r) => ['aa', 's2s', 'ext', 'md'].forEach((k) => { if (has[k](vmap[r.id])) count[k] += 1; }));
  const vis = inScn.filter((r) => (fLever === 'all' || has[fLever](vmap[r.id])));
  const allOpen = vis.length > 0 && vis.every((r) => open.has(r.id));
  const flip = (id) => { touch(); setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; }); };
  const openAll = () => { touch(); setOpen(allOpen ? new Set() : new Set(vis.map((r) => r.id))); };
  const sn = (cfg.scenarios.find((x) => x.id === scn) || {}).name || `Scenario ${scn}`;
  const shown = vis.reduce((t, r) => t + vmap[r.id].net, 0);
  return (
    <motion.div className="st" {...rise(0.1)}>
      <div className="st-bar">
        <div className="st-ttl"><span className="ac-eye">STYLE-COLOR RECOMMENDATIONS</span><span className="st-sn"><em>Scenario {scn}</em>{sn}</span><span className="st-sub">{inScn.length} style-color{inScn.length === 1 ? '' : 's'} acted on in your selection, with the numbers behind each recommendation</span></div>
      </div>
      <OutcomeKpis cfg={cfg} scn={scn} res={res} />
      <div className="st-chips2" role="group" aria-label="Filter by lever">
        {LEVER_CHIPS.filter(([k]) => k !== 'all' && count[k] > 0).map(([k, l]) => (
          <Fragment key={k}>
            {k === 'ext' || (k === 'md' && count.ext === 0) ? <span className="st-sep">Add-ons</span> : null}
            <button className={fLever === k ? 'on' : ''} onClick={() => { touch(); setFLever(fLever === k ? 'all' : k); }} aria-pressed={fLever === k}>{k === 'md' && !count.aa && !count.s2s ? 'Date extension only' : l}<em>{count[k]}</em></button>
          </Fragment>))}
        {fLever !== 'all' && <button className="st-clr" onClick={() => { touch(); setFLever('all'); }}>Show all {inScn.length}</button>}
        <span className="st-shown">Showing {vis.length} of {inScn.length} · {SK(shown)}</span>
      </div>
      <div className="st-gloss"><b>Minimum stock</b> units a store keeps on hand · <b>Weeks of supply</b> weeks of sales a store is stocked for · <b>Slow-selling</b> stores sell under 1 unit a week, <b>fast-selling</b> stores sell more · <b>DC</b> distribution center · the <b>markdown date</b> is when the discount starts</div>
      <div className="st-wrap">
        <div className="st-t">
          <div className="st-r st-h">
            <span>Style-color</span><span>Stock vs time</span><span>Sell-through</span><span className="r">Net benefit</span><span>Iris recommends</span><span />
          </div>
          {vis.length === 0 && <div className="st-empty">No style-colors match this filter.</div>}
          {vis.map((r) => {
            const v = vmap[r.id], isOpen = open.has(r.id);
            return (
              <div key={r.id} data-id={r.id} className={`st-rw${isOpen ? ' open' : ''}${v.on ? '' : ' off'}`}>
                <div className="st-r st-m" onClick={() => flip(r.id)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') flip(r.id); }}>
                  <span className="st-nm"><i style={{ background: r.swatch }} /><span><b>{r.name}</b><small>{r.color} · {r.sku}</small></span></span>
                  <WosGauge r={r} />
                  <span className="st-st"><b>{v.to.toFixed(1)}%</b><small>from {r.from}%</small><span className="up">+{(v.to - r.from).toFixed(1)} pts</span></span>
                  <span className="r st-nt"><b>{SK(v.net)}</b><small>{v.baseOn || v.lv.ext ? Math.round((r.p.units * (v.to - r.from)) / 100) : v.extraUnits} fewer units in excess</small></span>
                  <span><Recommend v={v} cols={{ aa: cfg.actions.aa.color, s2s: cfg.actions.s2s.color, ext: cfg.actions.ext.color, md: cfg.actions.md.color }} /></span>
                  <span className="st-cv"><Icon d={isOpen ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} size={14} sw={2.2} /></span>
                </div>
                <AnimatePresence initial={false}>{isOpen && <StyleDetail v={v} />}</AnimatePresence>
              </div>);
          })}
        </div>
      </div>
      {outScn.length > 0 && <div className="st-out"><b>{outScn.length} not acted on in this scenario:</b> {outScn.map((r) => `${r.name} (${r.planId})`).join(', ')}</div>}
      <div className="st-foot">
        <div className="st-fs"><b>Scenario {scn} · {res.styles.on} style-color{res.styles.on === 1 ? '' : 's'}</b><span className="st-ap">{res.byLever.md.styles ? 'Approving runs the allocation changes, transfers and store expansion in InventorySmart now. The date extension goes to MarkSmart as an alert: it changes when the discount starts, which is a pricing decision, so the markdown owner must approve it.' : 'Everything in this scenario runs in InventorySmart as soon as you approve.'}</span></div>
        <div className="st-fb">
          <button className="ac-btn sec" onClick={openAll}>{allOpen ? 'Hide detail' : 'Review in detail'}</button>
          <button className="ac-btn pri" disabled={!res.styles.on || locked} onClick={onApprove}>Approve Scenario {scn} · <Num value={res.net} format={(x) => SK(x)} duration={0.4} /><Icon d={P.arrow} size={15} sw={2.4} /></button>
        </div>
      </div>
    </motion.div>
  );
}

const KV = ({ rows }) => <div className="kv">{rows.map(([k, v, cls]) => <div key={k} className={cls || ''}><span>{k}</span><b>{v}</b></div>)}</div>;
const Tbl = ({ cols, head, rows }) => (
  <div className="tb2" style={{ '--cols': cols }}>
    <div className="tb2-h">{head.map((h, n) => <span key={h} className={n === head.length - 1 ? 'r' : ''}>{h}</span>)}</div>
    {rows.map((row, i) => <div key={i} className="tb2-r">{row.map((x, n) => <span key={n} className={n === row.length - 1 ? 'r' : ''}>{x}</span>)}</div>)}
  </div>
);

function StyleDetail({ v }) {
  const r = v.r, over = r.wos > r.wl, mda = v.lv.aa, s2s = v.lv.s2s;
  const avoided = v.baseOn || v.lv.ext ? Math.round((r.p.units * (v.to - r.from)) / 100) : v.extraUnits;
  const stores = v.stores;
  const lv = ['aa', 's2s', 'ext', 'md'].filter((k) => v.lv[k]).map((k) => [`${LV_NAME[k]} (${ROLE[r.roles[k]].toLowerCase()})`, SK(v.parts[k]), 'g']);
  return (
    <motion.div className="st-d" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }}>
      <div className="st-d-in">
        <div className="st-d-c">
          <small>Why Iris recommends this</small>
          <div className="st-roles">{['aa', 's2s', 'ext', 'md'].filter((k) => r.roles[k]).map((k) => <span key={k} className={`${r.roles[k]}${v.lv[k] ? '' : ' off'}`}>{ROLE[r.roles[k]]}: {LV_NAME[k]}</span>)}</div>
          <KV rows={[
            ['Stores carrying it', `${r.carry} of ${PORTFOLIO.stores}`],
            ['Stock on hand', `${r.wos.toFixed(1)} wks`],
            ['Weeks left to ' + r.md, `${r.wl.toFixed(1)} wks`],
            ['Slow-selling stores', `${r.ros.low.stores} · ${r.ros.low.ros} a week`],
            ['Fast-selling stores', `${r.ros.high.stores} · ${r.ros.high.ros} a week`],
            ['Forecast confidence', r.conf],
          ]} />
          <p className="st-why"><span className={`st-pill ${over ? 'ov' : 'un'}`}>{over ? 'Stock outlasts the date' : 'Allocation will trigger'}</span>{over ? 'Stock already outlasts the markdown date, so extra stock is not what is missing. The imbalance is where the stock sits.' : 'Stock runs out before the markdown date, so allocation keeps feeding slow stores. Lowering minimum stock there and raising weeks-of-supply targets at fast stores keeps full-price stock where it sells.'}</p>
          {v.baseOn && r.alloc && (
            <div className="st-al">
              <div className="st-alh"><small>Demand-based allocation check</small><span className={`st-pill al ${r.alloc.mode}`}>{r.alloc.pill}</span></div>
              <KV rows={[['Needy stores', `${r.alloc.needy} · ${r.alloc.needUnits} units wanted`], ['DC stock', r.alloc.dc ? `${r.alloc.dc} units` : 'none'], ['Allocation could serve', r.alloc.dc ? `${r.alloc.cover} of ${r.alloc.needUnits} (${r.alloc.coverPct}%)` : '0 units'], ...(r.alloc.excessUnits ? [['Excess in slow stores', `about ${r.alloc.excessUnits} units`]] : [])]} />
              <p className="st-note">{r.alloc.text}</p>
            </div>)}
        </div>
        <div className="st-d-c">
          <small>What Iris will do</small>
          {mda && <Tbl cols="1.1fr .6fr .7fr 1.5fr 1fr" head={['Store group', 'Stores', 'Sales / wk', 'Setting', 'Change']} rows={[
            ['Slow-selling', r.ros.low.stores, r.ros.low.ros, 'Minimum stock (units)', <><s>{r.min[0]}</s> → <b>{r.min[1]}</b></>],
            ['Fast-selling', r.ros.high.stores, r.ros.high.ros, 'Weeks-of-supply target', <><s>{r.wosTarget[0]}</s> → <b>{r.wosTarget[1]}</b></>],
            ['DC stock', '–', '–', r.roles.aa === 'secondary' ? 'Released by demand' : 'Held for stores', <><b>{r.dc}</b> units</>],
          ]} />}
          {s2s && <Tbl cols="1fr 1fr .55fr 1.35fr" head={['From', 'To', 'Units', 'Why']} rows={r.moves.map((m) => [<>Store {m.from} <em>{m.fromRos}</em></>, <>Store {m.to} <em>{m.toRos}</em></>, <b>{m.units}</b>, <span className={`st-pur ${m.purpose}`}>{PURPOSE[m.purpose]}</span>])} />}
          {s2s && (
            <>
              <div className="st-opt">Options considered, per unit</div>
              <Tbl cols="1.5fr .8fr .9fr 1.4fr" head={['Option', 'Cost', 'Margin', 'Result']} rows={[
                r.dc > 0 ? ['Allocate from the DC', `$${r.options.dc.cost.toFixed(2)}`, `$${r.options.dc.margin.toFixed(1)}`, 'Also applied, up to the DC stock. It cannot clear slow-store excess'] : ['Allocate from the DC', '–', '–', 'No DC stock available'],
                ['Transfer between stores', `$${r.options.transfer.cost.toFixed(2)}`, `$${r.options.transfer.margin.toFixed(1)}`, <b>{`+$${r.options.transfer.gain.toFixed(1)} vs markdown ($${r.options.transfer.src.toFixed(1)})`}</b>],
              ]} />
              <p className="st-note">Takes about {TRANSFER.leadDays} days to pick, ship and receive. Transfer cost of ${(r.tCost).toFixed(2)}K is already netted out of the value.</p>
            </>)}
          {v.parts.ext > 0 && <div className="st-add"><i className="x" /><span><b>Store expansion</b>{r.newStores} eligible store{r.newStores > 1 ? 's' : ''} that sell similar items but do not stock this style-color yet · {r.units.ext} units · medium forecast confidence</span></div>}
          {v.parts.md > 0 && r.dxCriteria && (
            <div className="st-add dx"><i className="d" /><span>
              <b>Flagged for a markdown date extension</b>
              Iris does not set the date. MarkSmart's markdown optimizer decides if it is feasible and by how much. Indicative upside: about {v.extraUnits} more units at full price.
              <ul className="st-crit">{r.dxCriteria.map((k) => <li key={k.k} className={k.ok ? 'ok' : 'no'}><i />{k.label}<em>{k.value}</em></li>)}</ul>
              <small>Decided on this style-color's own sell-through and stock. Store transfers never trigger it.</small>
            </span></div>)}
        </div>
        <div className="st-d-c">
          <small>Impact</small>
          <KV rows={[...lv, ['Net benefit', SK(v.net), 'tot'], ['Sell-through', `${r.from}% → ${v.to.toFixed(1)}%`], ['Excess avoided', `${avoided} units`], ...(s2s ? [['Transfer cost (netted out)', `$${r.tCost.toFixed(2)}K`]] : []), ['Stores impacted', stores]]} />
        </div>
        {benefitLines(v).length > 0 && (
          <div className="st-d-c st-bn">
            <small>How the benefit is calculated</small>
            <div className="bn-g">
              {benefitLines(v).map((x) => (
                <div key={x.k} className="bn-l">
                  <div className="bn-h"><b>{LV_NAME[x.k]}</b><em>{SK(x.total)}</em>{x.k === 'md' && <u>Needs MarkSmart approval</u>}</div>
                  {x.parts.map((p) => <p key={p.label}><strong>{p.label} {SK(p.amount)}.</strong> {p.text}</p>)}
                </div>))}
            </div>
          </div>)}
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
                  <div className="cf-av"><b>{SK(a.val)}</b><small>{a.pending ? 'indicative · ' : ''}{Math.round((a.val / total) * 100)}% of the benefit</small></div>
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
                        <div className="cf-av"><b>{SK(k.val)}</b><small>{k.pending ? 'indicative · ' : ''}{Math.round((k.val / total) * 100)}% of the benefit</small></div>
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
      <motion.div className="cf-run" {...rise(0.1)}>
        <div className="cf-runk">
          <div><small>{ms ? 'Margin sent' : 'Committed so far'}</small><b><Num value={committed} format={(v) => SK(v)} duration={0.7} /></b></div>
          <div><small>{hasPending ? 'Indicative (optimizer confirms)' : 'Progress'}</small><b>{hasPending ? <Num value={pendingSum} format={(v) => SK(v)} duration={0.7} /> : <Num value={pctDone} format={(v) => Math.round(v) + '%'} duration={0.5} />}</b></div>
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
            <div key={o.title} className={o.pending ? 'pend' : ''}><i style={{ background: o.color }} /><span><b>{o.title}</b><small>{o.text}</small></span><em>{SK(o.val)}<small>{o.pending ? 'indicative, markdown optimizer confirms' : `${Math.round((o.val / sm.total) * 100)}% of the benefit`}</small></em></div>))}</div>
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
  const { D, S, A, setAgent, agentAuto, setAgentAuto } = useApp();
  const ms = kind === 'ms';
  const iris = !ms;
  const cfg0 = useMemo(() => (ms ? msCfg(D, S) : irisCfg()), [kind]); // eslint-disable-line
  const [sset, setSset] = useState(null);
  const cfg = useMemo(() => (sset ? (iris ? irisCfg(sset) : msCfg(D, S, sset)) : cfg0), [sset, cfg0]); // eslint-disable-line
  const [cmpIds, setCmpIds] = useState(null);
  const [mdoSt, setMdoSt] = useState(() => (ms && cfg0.mdo ? (agentAuto ? 'run' : 'idle') : 'none'));
  useEffect(() => { if (agentAuto) setAgentAuto(false); }, []); // eslint-disable-line
  const holdMdo = ms && !!cfg.mdo && mdoSt !== 'done' && mdoSt !== 'none';
  const fRows = useMemo(() => (iris ? cfg0.rows.map((r) => ({ id: r.id, name: r.name, color: r.color, sku: r.sku, planId: r.planId, swatch: r.swatch, tag: LEVER_TAG[r.lever], val: r.p.net })) : cfg0.fx.rows), [cfg0]); // eslint-disable-line
  const [ready, setReady] = useState(false);
  const [view, setView] = useState('compact');
  const [sel, setSel] = useState([]);
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(null);
  const [phase, setPhase] = useState('ready');
  const [acts, setActs] = useState([]);
  const [scn, setScn] = useState(cfg.rec ? cfg.rec.id : null);
  const applicableIn = (c, id) => (iris ? new Set(c.evaluate(c.scenarios.find((x) => x.id === id).acts).views.filter((v) => v.applies).map((v) => v.id)) : new Set());
  const applicable = (id) => applicableIn(cfg, id);
  const [picked, setPicked] = useState(() => applicable(cfg.rec ? cfg.rec.id : null));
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
  const res = useMemo(() => (iris ? cfg.evaluate(cur(scn).acts, picked) : null), [cfg, scn, picked]); // eslint-disable-line
  const lastCompare = iris ? (cmpIds ? { ids: cmpIds } : null) : [...log].reverse().find((e) => e.type === 'compare');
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
    if (iris) { setCmpIds(ids); setTimeout(() => { const el = th.current && th.current.querySelector('.ac-cmpcard'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 250); return; }
    push({ type: 'user', text: <><b>Compare {ids.map((i) => 'Scenario ' + i).join(' and ')}</b><div>{ids.map((i) => `Scenario ${i}: ${cur(i).name}`).join(' · ')}. Show margin protected, sell-through and what each gives up.</div></> });
    later('table', () => push({ type: 'compare', ids }), 1300, 'Comparing the scenarios');
  };
  const proceed = (id) => {
    push({ type: 'user', text: <><b>Proceed with Scenario {id} · {cur(id).name}</b><div>Review the actions, the margin they protect and the approvals needed before anything is sent.</div></> });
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
  const chooseScn = (id) => { setScn(id); setFLever('all'); setPicked(applicable(id)); };
  const setStyles = (ids) => { const n = ids ? (iris ? irisCfg(ids) : msCfg(D, S, ids)) : cfg0; setSset(ids); setSel([]); setCmpIds(null); setLog((l) => l.filter((e) => e.type !== 'compare')); if (iris) { setScn(n.rec.id); setFLever('all'); setPicked(applicableIn(n, n.rec.id)); setOpen(new Set()); setTouched(true); } };
  const openRow = (id) => { setTouched(true); setOpen((o) => new Set([...o, id])); setTimeout(() => { const el = th.current && th.current.querySelector(`.st-rw[data-id="${id}"]`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 200); };
  const useScenario = (id) => { chooseScn(id); setTimeout(() => { const el = th.current && th.current.querySelector('.st'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 250); };
  const approve = () => {
    const list = cfg.actionsFor(res), n = res.styles.on;
    const sc = cur(scn), heads = (sc.changes || []).map((x) => x.head.charAt(0).toLowerCase() + x.head.slice(1)), joinL = (l) => l.join(', ').replace(/, ([^,]*)$/, ' and $1');
    const md = res.byLever.md.styles, nowHeads = (sc.changes || []).filter((x) => x.id !== 'md').map((x) => x.head.charAt(0).toLowerCase() + x.head.slice(1));
    push({ type: 'user', text: <><b>Approve Scenario {scn} · {sc.name}</b><div>For {n} style-color{n === 1 ? '' : 's'}: {joinL(heads) || 'no stock changes'}. Expected net benefit <strong>{SK(res.net)}</strong>, sell-through {BASE}% → {res.st.toFixed(1)}%.</div></> });
    push({ type: 'iris', html: `<b>Running Scenario ${scn} now.</b> In InventorySmart I will ${nowHeads.length ? joinL(nowHeads) : 'hold stock where it is'}${res.transfers ? `, and the transfers take about ${TRANSFER.leadDays} days to deliver` : ''}. Then I will recompute sell-through on the final stock positions.${md ? ` I will not change any markdown date myself: ${md} style-color${md === 1 ? ' is' : 's are'} sent to MarkSmart as an alert, where the markdown optimizer proposes the length and the markdown owner approves it.` : ''}` });
    setPhase('exec');
    later('dots', () => push({ type: 'exec', acts: list, arg: res }), 500);
  };
  const exec = () => {
    const ids = effective(cfg, acts);
    push({ type: 'user', text: <><b>{ms ? 'Confirm and send' : 'Confirm and execute'} {ids.length} action{ids.length === 1 ? '' : 's'}</b><div>{ids.map((id) => cfg.actions[id].title).join(' · ')}</div></> });
    if (ms) push({ type: 'iris', html: `<b>Sending to the markdown owner.</b> MarkSmart checks price floors and the minimum full-price window for each request, then writes strategy v4 once the owner approves. I will report back with the result and the style-colors that need an excess check.` });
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
          <AnimatePresence>{!ready && <motion.div key="load" exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}><Analysis cfg={cfg0} ms={ms} onDone={() => setReady(true)} done={false} secs={secs.current} /></motion.div>}</AnimatePresence>
          {ready && (
            <Insights cfg={cfg0} vcfg={cfg} ms={ms} live={ms} hold={holdMdo}
              mdo={ms && cfg.mdo ? <MdoCard key={cfg.mdo.cands.map((x) => x.id).join()} cands={cfg.mdo.cands} target={cfg.mdo.target} state={mdoSt} onRun={() => setMdoSt('run')} onDone={() => setMdoSt('done')} /> : null}
              filter={<StyleFilter rows={fRows} value={sset} onChange={setStyles} sel={cfg.sel} disabled={phase !== 'ready'} hint={iris ? 'Every scenario, comparison, table and total below follows this selection' : 'These are the style-colors Iris recommended. Deselect any to leave it out of every scenario below'} />}
              after={iris && res ? (
                <>
                  <Sec t="RECOMMENDATION" />
                  <ExposureChart res={res} scn={scn} />
                  <LeverMatrix cfg={cfg} res={res} onOpen={openRow} />
                  <BenefitCard cfg={cfg} res={res} scn={scn} />
                  <StyleTable cfg={cfg} res={res} picked={picked} setPicked={setPicked} fLever={fLever} setFLever={setFLever} open={open} setOpen={setOpen} onApprove={approve} locked={phase !== 'ready'} touch={() => setTouched(true)} scn={scn} />
                </>) : null}>
              <Scenarios cfg={cfg} sel={sel} toggle={toggle} view={view} setView={setView} disabled={phase !== 'ready'} onCompare={compare} onProceed={proceed} iris={iris} chosen={iris ? scn : null} onChoose={iris && phase === 'ready' ? chooseScn : null} />
              {iris && <LeverBuild steps={cfg.buildUp} />}
              {iris && cmpIds && <Compare key={cmpIds.join()} cfg={cfg} ids={cmpIds} ms={false} inline onProceed={useScenario} locked={phase !== 'ready'} onClose={() => setCmpIds(null)} />}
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
