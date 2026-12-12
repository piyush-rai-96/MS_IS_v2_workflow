import { useEffect, useRef, useState } from 'react';
import ReportCard from './ReportCard.jsx';
import SelectionCard from './SelectionCard.jsx';
import { FinalCard, IrisRich, Pipeline, ReportDoc, RichAnswer, ScenarioCard, downloadReport } from './AnswerCards.jsx';
import { CASES, OVERVIEW, SCEN, pillsFor } from '../report.js';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../store.jsx';
import { msStatus, unreleasedGroups, sameSel, f1, COL1, ORD, PLANS, cartSummary, trackStatus, STDM, answer as _a, fmt, k, nameOf, pc, s2sCount, secDone, secLab, stageInfo, sum, u3 } from '../data.js';
import { DateChip, EASE, Html, Icon, InfoCard, IrisAvatar, IrisMsg, P, Plain, Typing, UserMsg } from './ui.jsx';

void _a; void STDM; void COL1; void u3;

const ptCard = (cls, title, rows, delay) => (
  <InfoCard cls={cls} h={title} delay={delay}>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '5px 14px', alignItems: 'baseline' }}>
      {rows.map((r, i) => (<span key={i} style={{ display: 'contents' }}><span>{r[0]}</span><b style={{ textAlign: 'right' }}>{r[1]}</b></span>))}
    </div>
  </InfoCard>
);
const olCard = (cls, title, items, delay) => (
  <InfoCard cls={cls} h={title} delay={delay}>
    <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5 }}>{items.map((t, i) => <li key={i}><Html html={t} /></li>)}</ol>
  </InfoCard>
);

export function Composer({ placeholder = 'Ask Iris anything…', big }) {
  const { A } = useApp();
  const [v, setV] = useState('');
  return (
    <form className="composer" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { A.ask(v); setV(''); } }}>
      <label className="sr" htmlFor={big ? 'ask-home' : 'ask-input'}>Ask Iris</label>
      <input id={big ? 'ask-home' : 'ask-input'} type="text" placeholder={placeholder} autoComplete="off" value={v} onChange={(e) => setV(e.target.value)} />
      <div className="crow">
        <Icon d={P.plus} /><Icon d={P.clip} /><span className="sp" /><span className="fast">Fast</span><Icon d={P.mic} />
        <motion.button className="send" type="submit" aria-label="Send" whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.92 }}><Icon d={P.send} size={18} /></motion.button>
      </div>
    </form>
  );
}

/* ---- step 2: chat-first review ---- */
const LOAD = ['Reviewing today’s Auto Allocation run', 'Matching upcoming MarkSmart markdown dates', 'Preparing before-and-after impact summary'];
function Loader() {
  const [i, setI] = useState(0);
  useEffect(() => { const a = setTimeout(() => setI(1), 520), b = setTimeout(() => setI(2), 1040); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  return (
    <motion.div className="msg" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
      <IrisAvatar />
      <div className="loadcard">
        <div className="loadbar"><motion.i initial={{ width: '6%' }} animate={{ width: '96%' }} transition={{ duration: 1.5, ease: 'easeInOut' }} /></div>
        {LOAD.map((t, n) => (
          <motion.div key={t} className={`loadline${n < i ? ' done' : n === i ? ' now' : ''}`} initial={{ opacity: 0.25 }} animate={{ opacity: n <= i ? 1 : 0.25 }}>
            <span className="ld">{n < i ? <Icon d={P.check} size={11} sw={3.2} /> : n === i ? <i className="spin" /> : null}</span>{t}
          </motion.div>))}
      </div>
    </motion.div>
  );
}

function Entry() {
  const { S } = useApp();
  const c = S.entry, ov = OVERVIEW[c];
  return (
    <>
      <UserMsg html={CASES[c].user} />
      <AnimatePresence mode="wait" initial={false}>
        {!S.entryLoaded ? <Loader key="l" /> : (
          <motion.div key={'r' + S.entryNonce} className="entry" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.18 } } }}>
            <motion.div variants={{ h: { opacity: 0, y: 14 }, s: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } }}>
              <div className="msg"><IrisAvatar /><div className="mtxt"><Html html={ov.html} /></div></div>
              <div className="callout"><Html html={ov.note} /></div>
            </motion.div>
            <motion.div variants={{ h: { opacity: 0, y: 18 }, s: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } }}><ReportCard /></motion.div>
            <motion.div variants={{ h: { opacity: 0, y: 18 }, s: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } }}><SelectionCard /></motion.div>
          </motion.div>)}
      </AnimatePresence>
    </>
  );
}

function FinalSummary({ f }) {
  return (
    <motion.div className="fsum" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: EASE, delay: 0.2 }}>
      <div className="fsum-h"><span className="fok"><Icon d={P.check} size={14} sw={3.2} /></span><b>Finalization summary</b>{f.pass > 1 && <span className="pill p-blu">Pass {f.pass}</span>}</div>
      <div className="fsum-k">
        <div><small>STYLE-COLORS IN PLAY</small><b>{f.unique} of 12</b></div>
        <div><small>NET MARGIN</small><b style={{ color: 'var(--grn-fg)' }}>{k(f.net)}</b></div>
        <div><small>SELL-THROUGH</small><b>54.0% → {f.st.toFixed(1)}%</b></div>
      </div>
      <div className="fsum-l"><b>FINALIZED NOW</b>{f.items.map((x) => <div key={x.name}><span>✓ {x.name}<small>{x.detail}</small></span><em>{k(x.val)}</em></div>)}</div>
      {f.held.length > 0 && <div className="fsum-l held"><b>HELD IN THE QUEUE · UNTIL THE 6 PM CUTOFF</b>{f.held.map((x) => <div key={x.name}><span>⏸ {x.name}<small>{x.detail}</small></span><em>{k(x.val)}</em></div>)}</div>}
      <div className="fsum-n"><b>What happens next</b>
        <ol><li>Stock is released and committed for the finalized style-colors.</li><li>I recompute sell-through on the final positions.</li><li>MarkSmart is alerted with a recommendation for each one.</li></ol></div>
    </motion.div>
  );
}

function Block({ n }) {
  const { S, D } = useApp();
  if (n === 2) return <Entry />;
  if (n === 3) return (
    <>
      <UserMsg html="Review the plans" />
      <IrisMsg delay={0.1} html="Here is the review, in the order I suggest working through it." />
      {olCard('blu', 'Review order', ['<b>Markdown-aware plans by Auto Allocation.</b> Expand an Auto Allocation, then a style-color, to compare base vs Markdown-aware on units, stores, demand unfulfilled, DC remaining, net benefit, ST% and capacity before and after.', '<b>S2S transfers.</b> Each transfer shows its own benefit and net margin test. Approve or reject.', '<b>Standard allocation retained.</b> 1 style-color with the reason.'], 0.2)}
      {olCard('pur', 'How each plan is built', ['<b>Reduce mins</b> at low-ROS stores, stopping at presentation.', '<b>Prioritize</b> high ROS and high ST% stores.', '<b>Protect key sizes</b> with a curve built without markdown weeks.', '<b>Hold at DC</b>, released as stores reach target, or all of it if the markdown is delayed.', '<b>Stores added</b> are newly eligible and not under markdown.', '<b>S2S</b> only if net margin after transfer cost beats the source markdown margin.'], 0.3)}
    </>
  );
  if (n === 4) {
    const R = D.relState(), A2 = D.stAgg(), ap = A2.ap;
    const fixed = ['atlas', 'alpine'].filter((id) => S.ids.includes(id) && S.warn[id] === 'fix'), ovr = ['atlas', 'alpine'].filter((id) => S.ids.includes(id) && S.warn[id] === 'override'), held = PLANS.length - S.ids.length;
    let msg = `<b>${S.ids.length} plans are released.</b>`;
    if (fixed.length) msg += ` I redirected overflow units on ${fixed.map(nameOf).join(' and ')} and rechecked the profit gate. It still passes.`;
    if (ovr.length) msg += ` You overrode the capacity warning on ${ovr.map(nameOf).join(' and ')}, so the overflow stays at the store.`;
    const d = ap.map((p) => ({ n: p.n1, d: f1(p.to - (p.est.match(/(\d+)%\D+(\d+)%/) || [0, 0, p.to])[2]) })).sort((a, b) => b.d - a.d);
    return (
      <>
        <UserMsg html={S.batchLabel ? `Finalize ${S.batchLabel.text} (${k(S.batchLabel.net)})` : 'Finalize my selection'} />
        <IrisMsg delay={0.1} html={msg} />
        {S.final && <FinalCard f={S.final} />}
        {held > 0 && <Plain html={`${held} plans were not selected. They stay in review until the next Auto Allocation run.`} />}
        <Pipeline />
        {R.ph >= 1 && <IrisMsg html={R.ph === 1 ? 'Stock is committed. <b>Now recomputing ST% on the finalized positions.</b> It is a full forecast re-run, so it takes a moment. You can watch it live on the right.' : `<b>ST% is recomputed.</b> Average lift is <b>+${A2.lift.toFixed(1)} pts</b> across ${ap.length} style-colors, ${(A2.vs >= 0 ? '+' : '−') + Math.abs(A2.vs).toFixed(1)} against the plan-time estimate.`} />}
        {R.ph === 2 && <InfoCard cls="blu" h="What stands out" html={`<b>${d[0].n}</b> came out ${d[0].d >= 0 ? '+' : '−'}${Math.abs(d[0].d)} pts ${d[0].d >= 0 ? 'above' : 'below'} its estimate.${d[d.length - 1].d < 0 ? ` <b>${d[d.length - 1].n}</b> came out ${Math.abs(d[d.length - 1].d)} pts below, so I would read that one with care.` : ' Nothing came out below its estimate.'} ${A2.hi} of ${ap.length} are high confidence.`} />}
        {R.ph === 2 && S.rep === 'gen' && <Typing label="Generating the finalization report…" />}
        {R.ph === 2 && S.rep === 'ready' && <><IrisMsg html="<b>Your finalization report is ready.</b> It brings together what was finalized, the recomputed ST% for each style-color and what stays in the queue. Next, I send MarkSmart one alert per style-color." /><IrisRich><ReportDoc /></IrisRich></>}
      </>
    );
  }
  if (n === 5) {
    const sd = D.sndStage(), ap = D.approvedPlans();
    return (
      <>
        <DateChip>Alert to MarkSmart · {ap.length} style-colors</DateChip>
        <IrisMsg delay={0.1} html={sd < 2 ? '<b>Sending the alert to MarkSmart now.</b> It carries the recomputed ST% for each style-color, so both products show the same number.' : `<b>MarkSmart has the alert.</b> ${sd >= 3 ? 'It acknowledged receipt and is checking each style-color against its rules.' : 'Waiting for it to acknowledge.'}`} />
        <InfoCard cls="pur" h="What MarkSmart received" delay={0.2} html="Strategy ID and version (v3)<br>Baseline ST% and recomputed ST%<br>Units moved and confidence<br>Recommendation: delay the markdown or reduce depth" />
        {sd >= 3 && <InfoCard cls="blu" h="What happens next" html="MarkSmart checks each recommendation against its rules, such as minimum full-price window and depth floor. Anything that passes goes to the markdown owner for approval, and the result comes back as a revised strategy version." />}
      </>
    );
  }
  if (n === 8) {
    const ap = D.approvedPlans(), stt = (p) => msStatus(S, p), ok = ap.filter((p) => stt(p) === 'ok');
    const unsent = ap.filter((p) => stt(p) === 'unsent').length, other = ap.length - ok.length - unsent;
    const has = (id) => ok.some((p) => p.id === id);
    const diff = [has('coastal') && 'kept Coastal Rain Parka as is', has('summit') && 'cancelled the markdown on Summit Anorak'].filter(Boolean);
    return (
      <>
        <DateChip>MarkSmart responded · strategy v4</DateChip>
        <IrisMsg delay={0.1} html={`MarkSmart published strategy v4 for <b>${ok.length} of ${ap.length}</b> style-colors.${unsent ? ` ${unsent} ${unsent === 1 ? 'was' : 'were'} not sent to the owner and stay on strategy v3.` : ''}${other ? ` ${other} ${other === 1 ? 'stays' : 'stay'} on v3 after the owner's decision.` : ''}`} />
        {diff.length > 0 && <Plain delay={0.2} html={`MarkSmart ${diff.join(' and ')}. ${diff.length > 1 ? 'Both differ' : 'That differs'} from my recommendation. MarkSmart applies its own rules, and I follow its decision.`} />}
        <InfoCard cls="amb" h="Check for leftover excess" delay={0.3} html="Depth cuts shrink the lift. Where today's allocation was sized for the deeper discount, it may now hold more stock than the lower demand needs. I'll check this in the next Auto Allocation run." />
      </>
    );
  }
  return null;
}

function Extras({ n }) {
  const { S } = useApp();
  return (
    <AnimatePresence initial={false}>
      {(S.extra[n] || []).map((e) => (
        <motion.div key={e.id} data-qid={e.id} className="qa-blk" layout="position" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {e.q && <UserMsg html={e.q} />}
          {e.pending ? <Typing key="t" label={e.load || 'Thinking it through…'} /> : e.card ? <IrisRich><ScenarioCard card={e.card} /></IrisRich> : <IrisRich><RichAnswer html={e.a} /></IrisRich>}
        </motion.div>
      ))}
    </AnimatePresence>
  );
}

/* ---- suggestions ---- */
function useChips() {
  const { S, D, A } = useApp();
  const step = S.step;
  const npass = PLANS.filter((p) => !p.warn).length;
  const toBk = (b) => () => (S.step === 3 ? A.bk(b) : A.door(b));
  if (step === 2) {
    const m = cartSummary(S), items = [];
    if (m.any) items.push({ t: `Finalize my current selection: ${m.unique} of 12 style-colors for ${k(m.net)}`, run: A.release, primary: true });
    items.push(...SCEN.filter((x) => !sameSel(S, x.type)).slice(0, 5).map((x) => x.q));
    return { next: [], ask: [], groups: [['FINALIZE OPTIONS', items]] };
  }
  if (step === 3) {
    const bk = S.bk || 'aa';
    if (bk === 's2s') return { next: [['', 'Approve transfers', 'Creates transfer orders', A.s2sApprove], ['', 'Back to Markdown-aware plans', 'Release is next', () => A.bk('aa')]], ask: ['Why S2S for Cedar Corduroy Overshirt?', 'What does the transfer cost cover?'] };
    if (bk === 'std') return { next: [['', 'Confirm no change', 'Closes these out', A.ovStd], ['', 'Review S2S transfers', 'Own approval', () => A.bk('s2s')]], ask: ['Why was Slate Merino Polo left alone?', 'What would it take to plan Slate Merino Polo?'] };
    return { next: [['', `Approve ${npass} passing plans`, 'Atlas and Alpine stay out', A.approvePassing], ['', 'Review S2S transfers', 'After the plans', () => A.bk('s2s')]], ask: ['What happens if I override?', 'Why are Atlas and Alpine flagged?', 'What if I wait a week?'] };
  }
  if (step === 4) {
    const R = D.relState(), items = [];
    if (R.done && S.rep === 'ready') {
      items.push({ t: 'Send the alert to MarkSmart with these results', run: A.sendAlert, primary: true }, { t: 'Download the finalization report', run: () => downloadReport(D) }, 'Show which style-colors moved most against the estimate', 'Summarize what MarkSmart will receive');
    } else if (R.done) items.push('Show which style-colors moved most against the estimate');
    else { items.push('Explain how the ST% resimulation works', 'Show what is being committed for each style-color', { t: 'Skip ahead to the recompute results', run: A.skip }); }
    return { next: [], ask: [], groups: [['NEXT STEPS', items]] };
  }
  if (step === 5) {
    const items = D.sndStage() >= 3 ? [{ t: 'Open the alert in MarkSmart and review its decision', run: A.openMS, primary: true }, 'Explain what MarkSmart checks first', 'Explain why some recommendations reduce depth instead of delaying'] : ['Explain what MarkSmart checks first'];
    return { next: [], ask: [], groups: [['NEXT STEPS', items]] };
  }
  const rem = unreleasedGroups(S), items = ['Show what changes in the next Auto Allocation run', 'Compare the original and revised markdown dates'];
  if (rem.length) items.unshift({ t: `Review the remaining unreleased groups (${rem.map((g) => `${g.name} +$${g.val.toFixed(1)}K`).join(', ')})`, run: A.reviewRemaining, primary: true });
  items.push({ t: 'Return to Ask Iris Home', run: () => A.go(1) });
  return { next: [], ask: [], groups: [['NEXT STEPS', items]] };
}

function Chips() {
  const { S: S0, A } = useApp();
  const c = useChips();
  if (S0.step === 2 && !S0.entryLoaded) return null;
  const sig = c.next.map((x) => x[1]).join('|') + '#' + c.ask.join('|') + (c.groups ? c.groups.map((g) => g[1].map((x) => (typeof x === 'string' ? x : x.t)).join('|')).join('#') : '');
  return (
    <motion.div className="qwrap" key={sig} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
      {c.next.length > 0 && <><div className="qlab">QUICK ACTIONS</div><div className="qnext">
        {c.next.map((x, i) => (
          <motion.button key={i} className="qn" onClick={x[3]} whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            <span className="ic"><Icon d={P.next} size={15} sw={2} /></span><span><b>{x[1]}</b><small>{x[2]}</small></span>
          </motion.button>))}
      </div></>}
      {c.groups ? c.groups.map(([label, qs]) => (
        <div key={label} className="qgrp"><div className="qlab">{label}</div>
          {qs.map((q) => { const o = typeof q === 'string' ? { t: q } : q; return (
            <motion.button key={o.t} className={`ql${o.primary ? ' prim' : ''}`} onClick={() => (o.run ? o.run() : A.chip(o.t))} whileHover={{ x: 3 }} whileTap={{ scale: 0.99 }}><Icon d={o.primary ? P.next : P.q} size={14} sw={2} /><span>{o.t}</span><Icon d={P.chev} size={13} sw={2.2} /></motion.button>); })}
        </div>)) : (
        <><div className="qlab">ASK IRIS</div>
          <div className="qask">{c.ask.map((q) => (
            <motion.button key={q} className="qa" onClick={() => A.chip(q)} whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}><Icon d={P.q} size={14} sw={2} />{q}</motion.button>))}
          </div></>)}
    </motion.div>
  );
}

export function LeftPanel({ wide, width = 470, instant }) {
  const { S, D } = useApp();
  const relPh = S.step >= 4 ? D.relState().ph : 0;
  const th = useRef(null);
  const cur = S.step;
  const ex = Object.values(S.extra).reduce((a, v) => a + v.length, 0);
  const pend = Object.values(S.extra).some((v) => v.some((e) => e.pending));
  useEffect(() => {
    const el = th.current; if (!el) return;
    if (cur === 2 && !ex) { el.scrollTop = 0; return; }
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [cur, ex, pend, S.rep, relPh, S.entryLoaded]);
  return (
    <motion.section className={`lp${wide ? ' wide' : ''}`} aria-label="Chat" initial={false} animate={{ width: wide ? '100%' : width }} transition={instant ? { duration: 0 } : { duration: 0.55, ease: EASE }}>
      <div className="thread" id="thread" ref={th}>
        {[2, 3, 4, 5, 8].map((n) => (n > cur || !S.vis[n] ? null : <div key={n} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}><Block n={n} /><Extras n={n} /></div>))}
        <Chips />
      </div>
      <Composer />
    </motion.section>
  );
}
