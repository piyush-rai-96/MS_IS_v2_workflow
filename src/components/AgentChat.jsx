import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './agent.css';
import { useApp } from '../store.jsx';
import { EASE, Html, Icon, P } from './ui.jsx';
import { SK, irisCfg, msCfg } from './agentConfigs.js';

/* One full-screen conversation for the whole journey: analysis, scenarios, comparison, decision, execution, outcome.
   No canvas, no side panel. Every step is a card in the same thread. */

const rise = (d = 0) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, ease: EASE, delay: d } });
const Av = ({ ms }) => (ms ? <div className="msav"><Icon d={P.tag} size={15} /></div> : <div className="av"><Icon d={P.star} size={16} /></div>);
const Row = ({ ms, children, delay = 0, full }) => (
  <motion.div className="ac-row" {...rise(delay)}><Av ms={ms} /><div className={`ac-body${full ? ' full' : ''}`}>{children}</div></motion.div>
);
const User = ({ children }) => (
  <motion.div className="ac-user" initial={{ opacity: 0, x: 18, scale: 0.97 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ duration: 0.35, ease: EASE }}>{children}</motion.div>
);
const Thinking = ({ ms, label }) => (
  <Row ms={ms}><div className="typing wide"><i /><i /><i />{label && <span>{label}</span>}</div></Row>
);
const Stat = ({ l, v, t }) => (<div className={`ac-stat ${t || ''}`}><small>{l}</small><b>{v}</b></div>);

/* ---- 1. structured analysis progress ---- */
function Analysis({ cfg, ms, onDone, done, secs }) {
  const [i, setI] = useState(done ? cfg.phases.length : 0);
  useEffect(() => {
    if (done) return undefined;
    if (i >= cfg.phases.length) { const id = setTimeout(onDone, 500); return () => clearTimeout(id); }
    const id = setTimeout(() => setI((x) => x + 1), 1150);
    return () => clearTimeout(id);
  }, [i, done]); // eslint-disable-line
  const fin = i >= cfg.phases.length;
  return (
    <Row ms={ms} full>
      <div className={`ac-analysis${fin ? ' fin' : ''}`}>
        <div className="ac-an-h">
          <span className="ac-an-t">{fin ? `Process steps (${cfg.phases.length}/${cfg.phases.length})` : 'Preparing your recommendation report'}</span>
          <span className="ac-an-s">{fin ? `Completed in ${secs}s` : `Step ${Math.min(i + 1, cfg.phases.length)} of ${cfg.phases.length}`}</span>
        </div>
        {!fin && <div className="ac-bar"><motion.i initial={{ width: '4%' }} animate={{ width: `${Math.max(8, (i / cfg.phases.length) * 100)}%` }} transition={{ duration: 0.8, ease: EASE }} /></div>}
        <ol className="ac-phases">
          {cfg.phases.map((p, n) => (
            <motion.li key={p.title} className={n < i ? 'done' : n === i ? 'now' : ''} initial={false} animate={{ opacity: n <= i ? 1 : 0.35 }}>
              <span className="ac-ph-i">{n < i ? <Icon d={P.check} size={12} sw={3.2} /> : n === i ? <i className="spin" /> : n + 1}</span>
              <span className="ac-ph-t"><b>{p.title}</b><small>{n < i ? p.found : n === i ? p.doing + '…' : ''}</small></span>
            </motion.li>))}
        </ol>
      </div>
    </Row>
  );
}

/* ---- 2. insight cards: risk, opportunity, actions ---- */
function Insights({ cfg, ms }) {
  return (
    <>
      <Row ms={ms}><Html as="div" html={cfg.lead} /></Row>
      <div className="ac-ins">
        {cfg.cards.map((c, n) => (
          <motion.div key={c.title} className={`ac-ic ${c.tone}`} {...rise(0.12 + n * 0.14)}>
            <div className="ac-ic-h"><i />{c.title}</div>
            {c.big && <div className="ac-ic-big"><b>{c.big}</b><span>{c.bigLabel}</span></div>}
            {c.bullets && <ul>{c.bullets.map((b, k) => <li key={k}><Html html={b} /></li>)}</ul>}
            {c.list && <ol>{c.list.map((a, k) => (<li key={a.title}><span className="n">{k + 1}</span><span><b>{a.title}</b><small>{a.desc}</small></span><em>{SK(a.val)}</em></li>))}</ol>}
          </motion.div>))}
      </div>
      <Row ms={ms} delay={0.5}><Html as="div" html={cfg.next} /></Row>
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

function ScenarioCard({ s, cfg, view, on, toggle, win, disabled, delay }) {
  const exp = view === 'expanded';
  const rows = s.kpis.filter((k) => exp || !k.more);
  return (
    <motion.div layout className={`ac-sc${on ? ' on' : ''}${s.rec ? ' rec' : ''}${disabled ? ' off' : ''}`} {...rise(delay)}>
      <div className="ac-sc-top"><span className={`ac-tag ${s.tone}`}>{s.tag}</span>{s.rec && <span className="ac-star"><Icon d={P.star} size={11} sw={2} />{cfg.kind === 'ms' ? 'MarkSmart suggests' : 'Iris suggests'}</span>}</div>
      <div className="ac-sc-n"><span>Scenario {s.id}</span><b>{s.name}</b></div>
      <p className="ac-sc-d">{s.desc}</p>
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

function Scenarios({ cfg, ms, sel, toggle, view, setView, disabled, onCompare, onProceed }) {
  const win = useMemo(() => winners(cfg), [cfg]);
  const one = sel.length === 1 ? sel[0] : null;
  return (
    <div className="ac-scen">
      <div className="ac-scen-h">
        <span className="ac-eye">SCENARIOS · SELECT THE ONES TO COMPARE</span><span className="ac-rule" />
        <div className="ac-seg" role="group" aria-label="Card size">{['compact', 'expanded'].map((v) => <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{v[0].toUpperCase() + v.slice(1)}</button>)}</div>
      </div>
      <div className="ac-grid">
        {cfg.scenarios.map((s, n) => <ScenarioCard key={s.id} s={s} cfg={cfg} view={view} on={sel.includes(s.id)} toggle={toggle} win={win} disabled={disabled} delay={0.2 + n * 0.1} />)}
      </div>
      {!disabled && (
        <motion.div className="ac-bar2" {...rise(0.3)}>
          <span>{sel.length === 0 ? 'Select a scenario to proceed, or two or more to compare.' : sel.length === 1 ? `Scenario ${one} selected.` : `Scenarios ${sel.join(', ')} selected.`}</span>
          <div>
            <button className="ac-btn sec" disabled={sel.length < 2} onClick={onCompare}>Compare {sel.length > 1 ? sel.length + ' ' : ''}scenarios</button>
            <button className="ac-btn pri" disabled={sel.length !== 1} onClick={() => onProceed(one)}>Proceed with {one ? 'Scenario ' + one : 'this scenario'}<Icon d={P.arrow} size={15} sw={2.4} /></button>
          </div>
        </motion.div>)}
    </div>
  );
}

/* ---- 4. comparison ---- */
function Compare({ cfg, ids, ms, onProceed, locked }) {
  const list = ids.map((id) => cfg.scenarios.find((s) => s.id === id));
  const keys = cfg.scenarios[0].kpis;
  const best = (k0) => { if (!k0.best) return []; const vals = list.map((s) => s.kpis.find((k) => k.k === k0.k).v), t = k0.best === 'max' ? Math.max(...vals) : Math.min(...vals); return vals.every((v) => v === vals[0]) ? [] : list.filter((s) => s.kpis.find((k) => k.k === k0.k).v === t).map((s) => s.id); };
  const maxNet = Math.max(...list.map((s) => s.m.net)) || 1;
  const rec = list.find((s) => s.rec) || [...list].sort((a, b) => b.m.net - a.m.net)[0];
  return (
    <Row ms={ms} full>
      <Html as="div" html={`Here is how <b>${list.map((s) => 'Scenario ' + s.id).join(' and ')}</b> compare. The best value in each row is highlighted.`} />
      <motion.div className="ac-cmpcard" {...rise(0.15)}>
        <div className="ac-ct" style={{ gridTemplateColumns: `minmax(130px, 1.1fr) repeat(${list.length}, minmax(0, 1fr))` }}>
          <span className="h" />
          {list.map((s) => <span key={s.id} className="h"><em>Scenario {s.id}</em><b>{s.name}</b></span>)}
          <span className="l">{cfg.kind === 'ms' ? 'Margin protected' : 'Net benefit'}</span>
          {list.map((s) => (<span key={s.id} className="v bars"><b>{SK(s.m.net)}</b><i><motion.u initial={{ width: 0 }} animate={{ width: `${(s.m.net / maxNet) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.3 }} /></i></span>))}
          {keys.filter((k) => k.k !== 'net').map((k0) => {
            const w = best(k0);
            return (<span key={k0.k} style={{ display: 'contents' }}><span className="l">{k0.label}</span>{list.map((s) => (<span key={s.id} className={`v${w.includes(s.id) ? ' win' : ''}`}>{s.kpis.find((k) => k.k === k0.k).text}</span>))}</span>);
          })}
          <span className="l">Actions</span>
          {list.map((s) => <span key={s.id} className="v acts">{s.acts.map((id) => <em key={id}>{cfg.actions[id].title}</em>)}</span>)}
        </div>
        <div className="ac-diff"><b>What differs</b><ul>{cfg.diffs(list).map((t, k) => <li key={k}><Html html={t} /></li>)}</ul></div>
        <div className="ac-trade">
          {list.map((s) => (<div key={s.id}><b>Scenario {s.id}</b><ul className="ac-pc pro">{s.pros.slice(0, 2).map((t) => <li key={t}>{t}</li>)}</ul><ul className="ac-pc con">{s.cons.slice(0, 1).map((t) => <li key={t}>{t}</li>)}</ul></div>))}
        </div>
        <div className="ac-reco"><Icon d={P.trend} size={15} sw={2} /><span><b>{cfg.kind === 'ms' ? 'MarkSmart' : 'Iris'} suggests Scenario {rec.id}.</b> It leads on {cfg.kind === 'ms' ? 'margin protected' : 'net benefit'} ({SK(rec.m.net)}). Choose the one you want to move forward with.</span></div>
        {!locked && <div className="ac-decide">{list.map((s) => <button key={s.id} className={`ac-btn ${s.id === rec.id ? 'pri' : 'sec'}`} onClick={() => onProceed(s.id)}>Proceed with Scenario {s.id}{s.id === rec.id && <Icon d={P.arrow} size={15} sw={2.4} />}</button>)}</div>}
      </motion.div>
    </Row>
  );
}

/* ---- 5. action confirmation ---- */
function Confirm({ cfg, ms, s, acts, setActs, live, onExec, onBack }) {
  const all = s.acts;
  const on = (id) => acts.includes(id);
  const flip = (id) => {
    if (!live) return;
    setActs((a) => {
      if (a.includes(id)) return a.filter((x) => x !== id && cfg.actions[x].requires !== id);
      const need = cfg.actions[id].requires; return need && !a.includes(need) ? a : [...a, id];
    });
  };
  const m = cfg.metricsFor(acts), warn = cfg.watch(acts);
  const total = acts.reduce((t, id) => t + cfg.actions[id].val, 0);
  return (
    <Row ms={ms} full>
      <Html as="div" html={`Here are the actions in <b>Scenario ${s.id}: ${s.name}</b>. Untick anything you do not want to run, then confirm.`} />
      <motion.div className={`ac-conf${live ? '' : ' lock'}`} {...rise(0.15)}>
        {all.map((id) => {
          const a = cfg.actions[id], blocked = a.requires && !on(a.requires);
          return (
            <div key={id} className={`ac-act${on(id) ? ' on' : ''}${blocked ? ' blocked' : ''}`}>
              <button className="ac-ck" role="checkbox" aria-checked={on(id)} aria-label={a.title} disabled={!live || blocked} onClick={() => flip(id)}>{on(id) && <Icon d={P.check} size={13} sw={3.4} />}</button>
              <div className="ac-act-b">
                <div className="ac-act-h"><b>{a.title}</b><span className="ac-sys">{a.sys}</span><em>{SK(a.val)}</em></div>
                <p>{a.desc}</p>
                {on(id) && <div className="ac-kv">{a.rows.map(([k, v], n) => (<span key={n} style={{ display: 'contents' }}><small>{k}</small><span>{v}</span></span>))}</div>}
                {blocked && <p className="ac-need">Needs {cfg.actions[a.requires].title.toLowerCase()}.</p>}
              </div>
            </div>);
        })}
        {warn.length > 0 && <div className="ac-warn"><Icon d={P.warn} size={15} sw={2} /><div><b>Handled for you</b>{warn.map((t) => <p key={t}>{t}</p>)}</div></div>}
        <div className="ac-total">
          <div><small>{acts.length} of {all.length} actions</small><b>{SK(total)}</b><span>{cfg.kind === 'ms' ? 'margin protected' : 'net benefit'}</span></div>
          {cfg.kind === 'iris' && <div><small>Sell-through</small><b>54% → {m.st.toFixed(1)}%</b></div>}
          {cfg.kind === 'ms' && <div><small>Strategies changed</small><b>{m.n}</b></div>}
        </div>
        {live && (<div className="ac-decide">
          <button className="ac-btn pri" disabled={!acts.length} onClick={onExec}>{ms ? 'Confirm and send' : 'Confirm and execute'} {acts.length} action{acts.length === 1 ? '' : 's'}<Icon d={P.arrow} size={15} sw={2.4} /></button>
          <button className="ac-btn sec" onClick={onBack}>Back to scenarios</button>
        </div>)}
      </motion.div>
    </Row>
  );
}

/* ---- 6. execution progress ---- */
function Exec({ cfg, ms, ids, onDone, A }) {
  const [i, setI] = useState(0);
  const [ln, setLn] = useState(0);
  const started = useRef(false), fin = useRef(false);
  useEffect(() => { if (!started.current) { started.current = true; cfg.start(ids, A); } }, []); // eslint-disable-line
  useEffect(() => {
    if (i >= ids.length) {
      if (!fin.current) { fin.current = true; cfg.finish(A); }
      const id = setTimeout(onDone, 700); return () => clearTimeout(id);
    }
    const lines = cfg.actions[ids[i]].exec;
    const id = setTimeout(() => (ln + 1 < lines.length ? setLn(ln + 1) : (setLn(0), setI(i + 1))), 780);
    return () => clearTimeout(id);
  }, [i, ln]); // eslint-disable-line
  const pctDone = Math.min(100, Math.round(((i + (i < ids.length ? (ln + 1) / cfg.actions[ids[i]].exec.length : 1)) / ids.length) * 100));
  return (
    <Row ms={ms} full>
      <Html as="div" html={ms ? 'Sending your decisions to the markdown owner and publishing the new strategy version. I will update you here.' : 'Executing in InventorySmart now. I will update you here as each action completes.'} />
      <motion.div className="ac-exec" {...rise(0.1)}>
        <div className="ac-an-h"><span className="ac-an-t">Execution progress</span><span className="ac-an-s">{i >= ids.length ? 'Done' : `${pctDone}%`}</span></div>
        <div className="ac-bar"><motion.i animate={{ width: `${i >= ids.length ? 100 : pctDone}%` }} transition={{ duration: 0.6, ease: EASE }} /></div>
        <ol className="ac-phases">
          {ids.map((id, n) => {
            const a = cfg.actions[id], state = n < i ? 'done' : n === i ? 'now' : '';
            return (
              <li key={id} className={state}>
                <span className="ac-ph-i">{state === 'done' ? <Icon d={P.check} size={12} sw={3.2} /> : state === 'now' ? <i className="spin" /> : n + 1}</span>
                <span className="ac-ph-t"><b>{a.title}</b><small>{state === 'done' ? `Done · ${SK(a.val)}` : state === 'now' ? a.exec[ln] + '…' : 'Waiting'}</small></span>
              </li>);
          })}
        </ol>
      </motion.div>
    </Row>
  );
}

/* ---- 7. outcome summary ---- */
function Done({ cfg, ms, ids, go }) {
  const sm = cfg.summary(ids);
  return (
    <Row ms={ms} full>
      <Html as="div" html={`<b>${cfg.doneNote}</b> Here is what was executed and what happens next.`} />
      <motion.div className="ac-done" {...rise(0.15)}>
        <div className="ac-done-h"><span className="ok"><Icon d={P.check} size={16} sw={3.2} /></span><b>Outcome summary</b></div>
        <div className="ac-stats">{sm.tiles.map(([l, v, t]) => <Stat key={l} l={l} v={v} t={t} />)}</div>
        <div className="ac-out"><span className="ac-eye">EXECUTED</span>{sm.out.map((o) => (<div key={o.title}><Icon d={P.check} size={14} sw={3} /><span><b>{o.title}</b><small>{o.text}</small></span><em>{SK(o.val)}</em></div>))}</div>
        <div className="ac-next"><b>What happens next</b><ol>{sm.next.map((t) => <li key={t}>{t}</li>)}</ol></div>
        <div className="ac-decide">{cfg.doneButtons.map(([k, label, act]) => <button key={act} className={`ac-btn ${k === 'primary' ? 'pri' : 'sec'}`} onClick={() => go(act)}>{label}{k === 'primary' && <Icon d={P.arrow} size={15} sw={2.4} />}</button>)}</div>
      </motion.div>
    </Row>
  );
}

/* ================================================================== */
export default function AgentChat({ kind, onBack }) {
  const { D, A, setAgent } = useApp();
  const ms = kind === 'ms';
  const cfg = useMemo(() => (ms ? msCfg(D) : irisCfg()), [kind]); // eslint-disable-line
  const [ready, setReady] = useState(false);
  const [view, setView] = useState('compact');
  const [sel, setSel] = useState([]);
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(null);
  const [phase, setPhase] = useState('ready');
  const [acts, setActs] = useState([]);
  const [text, setText] = useState('');
  const idn = useRef(1), th = useRef(null);
  const push = (e) => setLog((l) => [...l, { id: idn.current++, ...e }]);
  const later = (label, fn, ms2 = 900) => { setBusy(label); setTimeout(() => { setBusy(null); fn(); }, ms2); };
  const cur = (id) => cfg.scenarios.find((s) => s.id === id);
  const secs = useRef(((cfg.phases.length * 1150 + 500) / 1000).toFixed(1));

  useEffect(() => { const el = th.current; if (el && (ready || log.length)) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }, [log.length, busy, ready]);

  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id].sort()));
  const compare = () => {
    const ids = [...sel];
    push({ type: 'user', text: `Compare ${ids.map((i) => 'Scenario ' + i).join(' and ')}` });
    later('Comparing the scenarios…', () => push({ type: 'compare', ids }));
  };
  const proceed = (id) => {
    push({ type: 'user', text: `Proceed with Scenario ${id}` });
    setSel([id]); setPhase('confirm');
    later('Preparing the actions…', () => { setActs(cur(id).acts); push({ type: 'confirm', sid: id }); }, 700);
  };
  const back = () => {
    setPhase('ready');
    setLog((l) => l.map((e) => (e.type === 'confirm' ? { ...e, dead: true } : e)));
    push({ type: 'user', text: 'Back to the scenarios' });
    later('', () => push({ type: 'iris', html: 'No problem. Pick another scenario above, or compare more than one.' }), 500);
    setTimeout(() => { const el = th.current && th.current.querySelector('.ac-scen'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 1100);
  };
  const exec = () => {
    const ids = [...acts];
    push({ type: 'user', text: `${ms ? 'Confirm and send' : 'Confirm and execute'} ${ids.length} action${ids.length === 1 ? '' : 's'}` });
    setPhase('exec');
    later('', () => push({ type: 'exec', ids }), 500);
  };
  const ask = (q) => {
    const v = q.trim(); if (!v || busy) return;
    setText(''); push({ type: 'user', text: v.replace(/</g, '&lt;') });
    later('Looking at your data…', () => push({ type: 'iris', html: cfg.answer(v) }), 900);
  };
  const go = (a) => {
    if (a === 'back') onBack();
    else if (a === 'toMS') { setAgent(null); A.openMS(); }
    else if (a === 'toIris') { setAgent(null); A.backToIris(); }
  };
  const lastConfirm = [...log].reverse().find((e) => e.type === 'confirm' && !e.dead);

  return (
    <section className={`ac ${ms ? 'ac-ms' : 'ac-iris'}`} aria-label={`${cfg.brand} chat`}>
      <header className="ac-head">
        <button className="ac-back" onClick={onBack}><Icon d="M15 6l-6 6 6 6" size={16} sw={2.2} />Back</button>
        <nav className="ac-crumb" aria-label="Breadcrumb"><b>{cfg.brand}</b><Icon d={P.chev} size={13} sw={2.2} /><span>{cfg.crumb}</span></nav>
        <span className="ac-ctx">{cfg.ctx}</span>
      </header>
      <div className="ac-thread" ref={th}>
        <div className="ac-col">
          <div className="ac-date">Today</div>
          <User>{cfg.query}</User>
          <Analysis cfg={cfg} ms={ms} onDone={() => setReady(true)} done={ready} secs={secs.current} />
          {ready && <Insights cfg={cfg} ms={ms} />}
          {ready && <Scenarios cfg={cfg} ms={ms} sel={sel} toggle={toggle} view={view} setView={setView} disabled={phase !== 'ready'} onCompare={compare} onProceed={proceed} />}
          {log.map((e) => {
            if (e.type === 'user') return <User key={e.id}>{e.text}</User>;
            if (e.type === 'iris') return <Row key={e.id} ms={ms}><Html as="div" html={e.html} /></Row>;
            if (e.type === 'compare') return <Compare key={e.id} cfg={cfg} ids={e.ids} ms={ms} onProceed={proceed} locked={phase !== 'ready'} />;
            if (e.type === 'confirm') return <Confirm key={e.id} cfg={cfg} ms={ms} s={cur(e.sid)} acts={acts} setActs={setActs} live={phase === 'confirm' && lastConfirm && lastConfirm.id === e.id && !e.dead} onExec={exec} onBack={back} />;
            if (e.type === 'exec') return <Exec key={e.id} cfg={cfg} ms={ms} ids={e.ids} A={A} onDone={() => { push({ type: 'done', ids: e.ids }); setPhase('done'); }} />;
            if (e.type === 'done') return <Done key={e.id} cfg={cfg} ms={ms} ids={e.ids} go={go} />;
            return null;
          })}
          {busy !== null && <Thinking ms={ms} label={busy} />}
        </div>
      </div>
      <footer className="ac-foot">
        <div className="ac-col">
          {ready && phase !== 'exec' && (
            <div className="ac-chips2">{cfg.chips.map((c) => <button key={c} onClick={() => ask(c)}><Icon d={P.q} size={13} sw={2} />{c}</button>)}</div>)}
          <form className="composer" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
            <label className="sr" htmlFor="ac-input">Ask {cfg.brand}</label>
            <input id="ac-input" type="text" placeholder={`Ask ${ms ? 'MarkSmart' : 'Iris'} about these scenarios…`} autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
            <div className="crow"><span className="sp" /><button className="send" type="submit" aria-label="Send"><Icon d={P.send} size={18} /></button></div>
          </form>
        </div>
      </footer>
    </section>
  );
}
