import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../store.jsx';
import { DEC, PLANS, RSN, f1, sum } from '../data.js';
import { Bar, Btn, Check, DateChip, EASE, Icon, Num, P, Panel, Pill, Scroll, Th, Tr, UserMsg } from '../components/ui.jsx';
import { RichAnswer, downloadStoreLevel } from '../components/AnswerCards.jsx';
import { MSA } from '../report.js';
void MSA;

const sidOld = (id) => 'MS-' + (2000 + PLANS.findIndex((p) => p.id === id) + 1);
const sidNew = (id) => 'MS-' + (3000 + PLANS.findIndex((p) => p.id === id) + 1);
export const agrees = (p) => p.dec === (p.rec === 'Delay markdown' ? 'delay' : 'depth');
const up = (d = 0) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, ease: EASE, delay: d } });


const Av = () => <div className="msav"><Icon d={P.tag} size={15} /></div>;
const Row = ({ children, delay = 0 }) => (
  <motion.div className="msg" {...up(delay)}><Av /><div className="mtxt" style={{ minWidth: 0 }}>{children}</div></motion.div>
);

const MS_LOAD = ['Reading the alert from InventorySmart', 'Checking each style-color against your strategy rules', 'Preparing your review summary'];
function MsLoader() {
  const [i, setI] = useState(0);
  useEffect(() => { const a = setTimeout(() => setI(1), 560), b = setTimeout(() => setI(2), 1120); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  return (
    <motion.div className="msg" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <Av />
      <div className="loadcard">
        <div className="loadbar"><motion.i initial={{ width: '6%' }} animate={{ width: '96%' }} transition={{ duration: 1.6, ease: 'easeInOut' }} /></div>
        {MS_LOAD.map((t, n) => (
          <motion.div key={t} className={`loadline${n < i ? ' done' : n === i ? ' now' : ''}`} initial={{ opacity: 0.25 }} animate={{ opacity: n <= i ? 1 : 0.25 }}>
            <span className="ld">{n < i ? <Icon d={P.check} size={11} sw={3.2} /> : n === i ? <i className="spin" /> : null}</span>{t}
          </motion.div>))}
      </div>
    </motion.div>
  );
}

/* MarkSmart home: the alert arrives below the greeting, the same way it does on the InventorySmart home */
function MsHome() {
  const { setAgent } = useApp();
  const A = { msOpenChat: () => setAgent('ms') };
  const { ap, base, upd, cnt } = useStats();
  const names = (f) => { const l = ap.filter(f).map((p) => p.n1.split(' ')[0]); return l.length > 3 ? l.slice(0, 3).join(', ') + ` and ${l.length - 3} more` : l.join(', '); };
  const gain = (f) => { const l = ap.filter(f); return l.length ? l.reduce((a, p) => a + (p.to - p.from), 0) / l.length : 0; };
  const rows = [
    { c: 'var(--primary)', t: 'Delay the markdown', f: (p) => p.dec === 'delay', n: cnt.delay },
    { c: '#7C3AED', t: 'Reduce the markdown depth', f: (p) => p.dec === 'depth', n: cnt.depth },
    { c: 'var(--gry)', t: 'Keep as is or cancel', f: (p) => p.dec === 'keep' || p.dec === 'cancel', n: cnt.keep + cnt.cancel },
  ];
  return (
    <div className="mshome">
      <div className="home">
        <div className="glow" />
        <motion.div className="mshome-mark" initial={{ opacity: 0, scale: 0.4, rotate: -45 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.8, ease: EASE }}><Icon d={P.tag} size={34} sw={1.7} /></motion.div>
        <motion.h1 {...up(0.1)}><span>Good Afternoon <span className="grad">Chris!</span></span></motion.h1>
        <motion.p className="sub" {...up(0.2)}>I am the MarkSmart assistant. How can I help with your markdown strategies today?</motion.p>
        <motion.div style={{ width: 'min(740px,100%)' }} {...up(0.3)}><MsComposer big /></motion.div>
        <motion.div className="sect" {...up(0.4)}>
          <div className="sechead"><span className="l">A DAY IN YOUR MARKDOWN STRATEGY · MARKSMART HAS PREPARED</span><span className="num" style={{ fontSize: 12.5 }}>1 new alert</span><span className="rule" /></div>
          <div className="cards" style={{ gridTemplateColumns: 'minmax(250px,560px)' }}>
            <motion.div className="card hl l1 l1clean" tabIndex={0} onClick={A.msOpenChat} onKeyDown={(e) => { if (e.key === 'Enter') A.msOpenChat(); }}
              initial={{ opacity: 0, y: 28, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease: EASE, delay: 0.55 }} whileHover={{ y: -3 }}>
              <div className="l1h"><span className="l1eye">01 · STRATEGY REVIEW</span><span className="newtag">NEW ALERT</span></div>
              <div>
                <h3 className="l1t">Updated sell-through from InventorySmart</h3>
                <p className="l1sum">InventorySmart finalized <b>{ap.length} style-colors</b> and recomputed their average sell-through. MarkSmart checked each one against your strategy rules and has proposals ready for your review.</p>
              </div>
              <div className="l1metric">
                <div className="hero"><Num value={upd} format={(v) => base.toFixed(1) + '% → ' + v.toFixed(1) + '%'} duration={1.3} /></div>
                <span className="l1m">avg sell-through</span>
                <Pill c="p-grn" style={{ marginLeft: 'auto' }}>+{(upd - base).toFixed(1)} pts</Pill>
              </div>
              <div className="l1rows">
                {rows.map((r) => (
                  <button key={r.t} className="l1row" onClick={(e) => { e.stopPropagation(); A.msOpenChat(); }}>
                    <i className="d" style={{ background: r.c }} /><span><b>{r.t}</b><small>{r.n} style-colors · {names(r.f) || '—'}</small></span><em>{r.n ? '+' + gain(r.f).toFixed(1) + ' pts avg' : '—'}</em><Icon d={P.chev} size={14} sw={2} />
                  </button>))}
              </div>
              <div className="l1foot">
                <Btn onClick={(e) => { e.stopPropagation(); A.msOpenChat(); }}>Review &amp; Decide →</Btn>
                <div className="l1links" onClick={(e) => e.stopPropagation()} style={{ marginLeft: 'auto' }}><button>Snooze</button><span style={{ margin: 0 }}>·</span><button>Dismiss</button><span style={{ marginLeft: 12 }}>Nothing is published until the owner approves.</span></div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function useStats() {
  const { S, D } = useApp();
  const st = D.stAgg(), ap = st.ap;
  const cnt = { delay: 0, depth: 0, keep: 0, cancel: 0 }; ap.forEach((p) => { cnt[p.dec] += 1; });
  return { ap, st, base: 54.0, upd: S.final ? S.final.st : 54 + st.lift, cnt, diff: ap.filter((p) => !agrees(p)) };
}

/* ================= chat ================= */
function AlertCard() {
  const { S, A } = useApp();
  const { ap, st, base, upd } = useStats();
  return (
    <motion.div className={`msalert${S.msCanvas ? ' open' : ''}`} {...up(0.1)} onClick={() => A.msCanvas(true)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') A.msCanvas(true); }}>
      <div className="msalert-top"><span className="live"><i />New alert</span><span>from InventorySmart · just now</span></div>
      <b>Updated average sell-through for {ap.length} style-colors</b>
      <p>Recomputed on finalized stock positions. Review each recommendation, then decide what goes to the markdown owner.</p>
      <div className="scard-kpis">
        <div><small>AVG SELL-THROUGH</small><b>{base.toFixed(1)}% <em>→</em> <Num value={upd} format={(v) => v.toFixed(1) + '%'} /></b></div>
        <div><small>STYLE-COLORS</small><b>{ap.length}</b><span>{st.hi} high confidence</span></div>
        <div><small>UNITS MOVED</small><b><Num value={st.units} /></b></div>
      </div>
      <div className="msalert-act">{S.msCanvas ? <span className="ok">✓ Review canvas is open</span> : <Btn size="small" onClick={(e) => { e.stopPropagation(); A.msCanvas(true); }}>Open review canvas →</Btn>}</div>
    </motion.div>
  );
}

function Suggestions() {
  const { S, A } = useApp();
  const items = [];
  const asked = new Set(S.msx.map((e) => e.q));
  const ask = (q) => { if (!asked.has(q)) items.push(q); };
  if (S.pub) {
    items.push({ t: 'Return to Iris and start the next Auto Allocation run', run: A.backToIris, primary: true }, { t: 'Download the strategy change log (CSV)', run: () => downloadLog(S) });
  } else if (S.step === 7 && S.affOpen) {
    items.push({ t: 'Discard all old strategies and create new ones for every approved style-color', run: () => A.msStratAll('new'), primary: true }, { t: 'Update all approved strategies in place instead', run: () => A.msStratAll('update') });
    ask('Explain the difference between discarding old strategies and updating in place');
  } else if (S.step === 7) {
    const ap = Object.values(S.oa || {}).filter(Boolean).length;
    items.push({ t: 'Approve all style-colors as the markdown owner', run: () => A.oaAll('1'), primary: !ap });
    if (ap) items.push({ t: `Review the ${ap} affected strategies before publishing`, run: () => A.msAffected(true), primary: true });
    ask('Explain what happens to my existing strategies when I publish');
  } else if (!S.msCanvas) {
    items.push({ t: 'Open the review canvas', run: () => A.msCanvas(true), primary: true });
    ask('Explain why MarkSmart differs from Iris on Coastal and Summit');
  } else {
    const n = Object.values(S.msSel || {}).filter(Boolean).length;
    items.push({ t: n ? `Send the ${n} selected style-colors for owner approval` : 'Select style-colors to send for owner approval', run: n ? A.msSend : () => A.msSelect('all'), primary: true }, { t: 'Select only the style-colors where MarkSmart agrees with Iris', run: () => A.msSelect('agree') });
    ask('Explain why MarkSmart differs from Iris on Coastal and Summit'); ask('Show which style-colors pass every MarkSmart rule');
  }
  return (
    <motion.div className="qgrp" key={items.map((x) => (typeof x === 'string' ? x : x.t)).join('|')} {...up(0)}>
      <div className="qlab">NEXT STEPS</div>
      {items.map((q) => { const o = typeof q === 'string' ? { t: q } : q; return (
        <motion.button key={o.t} className={`ql${o.primary ? ' prim' : ''}`} onClick={() => (o.run ? o.run() : A.msAsk(o.t))} whileHover={{ x: 3 }} whileTap={{ scale: 0.99 }}><Icon d={o.primary ? P.next : P.q} size={14} sw={2} /><span>{o.t}</span><Icon d={P.chev} size={13} sw={2.2} /></motion.button>); })}
    </motion.div>
  );
}

function downloadLog(S) {
  const rows = [['Strategy', 'Style-color', 'Action', 'Old strategy', 'New strategy', 'Previous (v3)', 'Revised (v4)']];
  (S.pub ? S.pub.items : []).forEach((x) => rows.push([x.oldId, x.name, x.choice === 'new' ? 'Discarded and recreated' : x.choice === 'update' ? 'Updated in place' : 'Kept at v3', x.oldId + ' v3', x.newId ? x.newId + ' v4' : '—', x.orig, x.rev]));
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = document.createElement('a'); a.href = url; a.download = 'strategy-change-log-30-Nov.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 500);
}

function StrategyCard() {
  const { A, S } = useApp();
  const it = S.pub.items;
  const nNew = it.filter((x) => x.choice === 'new').length, nUp = it.filter((x) => x.choice === 'update').length, nKeep = it.filter((x) => x.choice === 'keep').length;
  return (
    <motion.div className="strcard" {...up(0)}>
      <div className="strcard-h"><span className="fok"><Icon d={P.check} size={14} sw={3.2} /></span><div><b>Strategies updated</b><small>Published {S.pub.at}</small></div></div>
      <div className="strcard-k"><div><b>{nNew}</b><small>old discarded, new created</small></div><div><b>{nUp}</b><small>updated in place</small></div><div><b>{nKeep}</b><small>kept at v3</small></div></div>
      <div className="strcard-l">
        {it.map((x, i) => (
          <motion.div key={x.id} className="strrow" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.06 }}>
            <b>{x.name}</b>
            <span className="old"><s>{x.oldId} · v3</s>{x.choice === 'new' && <em>Discarded</em>}</span>
            <span className="arr">→</span>
            <span className={`new ${x.choice}`}>{x.choice === 'keep' ? 'Kept at v3' : `${x.newId} · v4`}<em>{x.choice === 'new' ? 'New · Active' : x.choice === 'update' ? 'Updated · Active' : ''}</em></span>
          </motion.div>))}
      </div>
      <div className="scard-act"><Btn size="small" kind="secondary" onClick={() => downloadLog(S)}>Strategy change log (CSV)</Btn><Btn size="small" onClick={A.backToIris}>Return to Iris →</Btn></div>
    </motion.div>
  );
}

function Thread() {
  const { S, D, A } = useApp();
  const { ap, cnt, diff } = useStats();
  const sent = S.sent, oa = S.oa || {};
  const nAppr = Object.values(oa).filter((v) => v === true).length, nRej = Object.values(oa).filter((v) => v === false).length;
  return (
    <>
      <DateChip>MarkSmart · Strategy Workbench · 30 Nov</DateChip>
      <UserMsg html="Review the updated sell-through from InventorySmart" />
      {!S.msLoaded ? <MsLoader /> : (<>
      <AlertCard />
      <Row delay={0.4}>
        <p style={{ margin: '0 0 10px' }}>I checked each alert against your strategy rules: <b>minimum full-price window</b>, <b>depth floor and vendor margin</b>, and <b>season-end commitments</b>.</p>
        <div className="mschips"><span className="pill p-blu">{cnt.delay} delay</span><span className="pill p-pur">{cnt.depth} reduce depth</span><span className="pill p-gry">{cnt.keep} keep as is</span><span className="pill p-tea">{cnt.cancel} cancel</span></div>
        {diff.length > 0 && <div className="callout" style={{ margin: '12px 0 0' }}>MarkSmart differs from InventorySmart on {diff.length} style-colors: {diff.map((p) => `${p.n1} (${p.dec === 'keep' ? 'kept' : 'cancelled'})`).join(', ')}. The rules decide, and the recommendation is advisory.</div>}
      </Row>
      {S.msCanvas && <Row delay={0.1}>Review each style-color in the canvas. Send <b>all of them</b>, or just the ones you select, to the markdown owner for approval. Nothing is published until the owner approves.</Row>}
      {sent && <>
        <UserMsg html={sent.length === ap.length ? `Send all ${sent.length} style-colors for owner approval` : `Send the ${sent.length} selected style-colors for owner approval`} />
        <Row delay={0.1}>
          <b>Sent to the markdown owner.</b> {sent.length} of {ap.length} style-colors are waiting for approval.
          {sent.length < ap.length && <span style={{ color: 'var(--muted)' }}> Not sent: {ap.filter((p) => !sent.includes(p.id)).map((p) => p.n1).join(', ')}.</span>}
          {S.step >= 7 && <div className="ownbar"><div><b>{nAppr}</b><small>approved</small></div><div><b>{nRej}</b><small>rejected</small></div><div><b>{sent.length - nAppr - nRej}</b><small>pending</small></div></div>}
        </Row>
      </>}
      {S.affOpen && !S.pub && <Row delay={0.1}><b>Before publishing, here are the strategies this will change.</b> For each approved style-color you can <b>discard the old strategy and create a new one</b> (my default), <b>update it in place</b>, or <b>keep v3</b>. The canvas shows the old and new version side by side.</Row>}
      {S.pub && <><UserMsg html={`Publish ${S.pub.items.length} strategies`} /><Row delay={0.15}><StrategyCard /></Row></>}
      {S.msx.map((e) => (<div key={e.id} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}><UserMsg html={e.q} /><Row><RichAnswer html={e.a} /></Row></div>))}
      <Suggestions />
      </>)}
    </>
  );
}

function MsComposer({ big }) {
  const { A } = useApp();
  const [v, setV] = useState('');
  return (
    <form className="composer" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { A.msAsk(v.trim()); setV(''); } }}>
      <input type="text" placeholder="Ask MarkSmart about a strategy…" value={v} onChange={(e) => setV(e.target.value)} aria-label="Ask MarkSmart" />
      <div className="crow"><Icon d={P.plus} /><span className="sp" /><motion.button className="send ms" type="submit" aria-label="Send" whileTap={{ scale: 0.92 }}><Icon d={P.send} size={18} /></motion.button></div>
    </form>
  );
}

/* ================= canvas ================= */
function ReviewCanvas() {
  const { S, A } = useApp();
  const { ap, base, upd } = useStats();
  const sel = S.msSel || {}, n = ap.filter((p) => sel[p.id]).length;
  const C = '28px minmax(150px,1.3fr) 150px 112px minmax(170px,1.6fr) 108px 110px';
  return (
    <>
      <div className="cv-head"><span className="tag" style={{ background: 'var(--primary)' }}>REVIEW</span><h2>Updated average sell-through · {ap.length} style-colors</h2></div>
      <div className="cv-kp">
        <div><small>AVG SELL-THROUGH (STYLE-COLOR LEVEL)</small><b>{base.toFixed(1)}% → {upd.toFixed(1)}%</b></div>
        <div><small>SELECTED FOR OWNER APPROVAL</small><b>{n} of {ap.length}</b></div>
        <div><small>STRATEGY VERSION</small><b>v3 → v4</b></div>
      </div>
      <div className="cv-tools"><Btn size="small" kind="secondary" onClick={() => A.msSelect('all')}>Select all</Btn><Btn size="small" kind="secondary" onClick={() => A.msSelect('agree')}>Only where MarkSmart agrees with Iris</Btn><Btn size="small" kind="tertiary" onClick={() => A.msSelect('none')}>Clear</Btn><div style={{ flex: 1 }} /><Btn size="small" kind="tertiary" onClick={() => downloadStoreLevel({ approvedPlans: () => ap })}>Store-level export (CSV)</Btn></div>
      <Panel><Scroll min={900}>
        <Th cols={C}><span /><span>STYLE-COLOR</span><span>AVG SELL-THROUGH</span><span>IRIS RECOMMENDS</span><span>MARKSMART RULE CHECK</span><span>PROPOSED</span><span>REVISED</span></Th>
        {ap.map((p, i) => { const r = RSN[p.id] || ['', '']; const on = !!sel[p.id]; return (
          <motion.div key={p.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: on ? 1 : 0.5, x: 0 }} transition={{ delay: 0.04 * i, duration: 0.3 }}>
            <Tr cols={C} h={62} style={{ paddingTop: 6, paddingBottom: 6 }}>
              <Check checked={on} onChange={() => A.msToggle(p.id)} label={`Select ${p.n1}`} />
              <span className="nm">{p.n1} <small>· {p.n2}</small></span>
              <span><b>{p.from}%</b> → <b style={{ color: 'var(--grn-fg)' }}>{p.to}%</b><span className="mbar"><i style={{ width: p.to + '%' }} /><u style={{ left: p.from + '%' }} /></span></span>
              <span><Pill c="p-pur">{p.rec}</Pill></span>
              <span style={{ fontSize: 12.5, lineHeight: 1.4 }}><b>{r[0]}.</b> {r[1]}</span>
              <span><Pill c={DEC[p.dec][1]}>{DEC[p.dec][0]}</Pill></span><span style={{ fontWeight: 600 }}>{p.rev}</span>
            </Tr>
          </motion.div>); })}
      </Scroll></Panel>
      <Bar>
        <div className="sum"><b>{n} of {ap.length} style-colors selected</b><div>{n === ap.length ? 'Everything goes to the markdown owner.' : n ? 'Only the selected style-colors go to the owner. The rest stay on strategy v3.' : 'Select at least one style-color to continue.'}</div></div>
        <Btn size="small" onClick={A.msSend} disabled={!n}>Send {n} for owner approval →</Btn>
      </Bar>
    </>
  );
}

function OwnerCanvas() {
  const { S, A, D } = useApp();
  const ap = D.approvedPlans().filter((p) => (S.sent || []).includes(p.id)), oa = S.oa || {};
  const n = ap.filter((p) => oa[p.id] === true).length;
  const C = 'minmax(150px,1.4fr) 120px 120px 100px 190px';
  return (
    <>
      <div className="cv-head"><span className="tag" style={{ background: 'var(--primary)' }}>OWNER APPROVAL</span><h2>Strategy v3 → v4 · {ap.length} style-colors</h2><span className="r">{n} of {ap.length} approved</span></div>
      <div className="cv-tools"><span className="plab">SET ALL</span><Btn size="small" kind="secondary" onClick={() => A.oaAll('1')}>Approve all</Btn><Btn size="small" kind="secondary" onClick={() => A.oaAll('0')}>Reject all</Btn><Btn size="small" kind="tertiary" onClick={() => A.oaAll('x')}>Clear</Btn></div>
      <Panel><Scroll min={700}>
        <Th cols={C}><span>STYLE-COLOR</span><span>CURRENT</span><span>PROPOSED</span><span>STATUS</span><span>OWNER ACTION</span></Th>
        {ap.map((p) => { const v = oa[p.id]; return (
          <Tr key={p.id} cols={C} h={54}><span className="nm">{p.n1} <small>· {p.n2}</small></span><span style={{ color: 'var(--muted)' }}>{p.orig}</span><span style={{ fontWeight: 600 }}>{p.rev}</span>
            <span><motion.span key={String(v)} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ display: 'inline-block' }}>{v === true ? <Pill c="p-grn">Approved</Pill> : v === false ? <Pill c="p-gry">Rejected</Pill> : <Pill c="p-amb">Pending</Pill>}</motion.span></span>
            <span style={{ display: 'flex', gap: 8 }}><Btn size="small" kind={v === true ? 'primary' : 'secondary'} onClick={() => A.oa(p.id, true)}>Approve</Btn><Btn size="small" kind={v === false ? 'primary' : 'secondary'} onClick={() => A.oa(p.id, false)}>Reject</Btn></span></Tr>); })}
      </Scroll></Panel>
      <Bar>
        <div className="sum"><b>{n ? `${n} approved. Next, review the affected strategies` : 'Approve at least one change'}</b><div>Only approved changes are published. Pending or rejected style-colors keep strategy v3.</div></div>
        <Btn size="small" onClick={() => A.msAffected(true)} disabled={!n}>Review affected strategies →</Btn>
      </Bar>
    </>
  );
}

function AffectedCanvas() {
  const { S, A, D } = useApp();
  const oa = S.oa || {}, ap = D.approvedPlans().filter((p) => oa[p.id] === true);
  const C = 'minmax(150px,1.2fr) 150px 150px minmax(300px,1.8fr)';
  const OPT = [['new', 'Discard old & create new'], ['update', 'Update in place'], ['keep', 'Keep v3']];
  const choice = (id) => S.strat[id] || 'new';
  return (
    <>
      <div className="cv-head"><span className="tag" style={{ background: 'var(--primary)' }}>AFFECTED STRATEGIES</span><h2>{ap.length} strategies will change</h2></div>
      <div className="banner"><span style={{ color: 'var(--primary)' }}><Icon d={P.loop} size={22} /></span><div className="tx"><b>Choose what happens to each existing strategy</b><div>The default discards the old strategy and creates a new one, so the history shows exactly what was replaced.</div></div></div>
      <div className="cv-tools"><Btn size="small" kind="secondary" onClick={() => A.msStratAll('new')}>Discard old &amp; create new for all</Btn><Btn size="small" kind="secondary" onClick={() => A.msStratAll('update')}>Update all in place</Btn><div style={{ flex: 1 }} /><button className="linkbtn" onClick={() => A.msAffected(false)}>← Back to owner approval</button></div>
      <Panel><Scroll min={820}>
        <Th cols={C}><span>STRATEGY</span><span>CURRENT (V3)</span><span>NEW (V4)</span><span>WHAT HAPPENS</span></Th>
        {ap.map((p) => { const c = choice(p.id); return (
          <Tr key={p.id} cols={C} h={64}>
            <span><b className="nm" style={{ display: 'block' }}>{p.n1}</b><small style={{ color: 'var(--muted)' }}>{sidOld(p.id)}</small></span>
            <span style={{ color: 'var(--muted)', textDecoration: c === 'new' ? 'line-through' : 'none' }}>{p.orig}</span>
            <span style={{ fontWeight: 600, opacity: c === 'keep' ? 0.35 : 1 }}>{p.rev}<small style={{ display: 'block', fontWeight: 500, color: 'var(--muted)' }}>{c === 'new' ? sidNew(p.id) : c === 'update' ? sidOld(p.id) : '—'}</small></span>
            <div className="seg3" role="group" aria-label={`Action for ${p.n1}`}>
              {OPT.map(([v, l]) => (<button key={v} className={c === v ? 'on' : ''} aria-pressed={c === v} onClick={() => A.msStrat(p.id, v)}>{c === v && <motion.span layoutId={`s3-${p.id}`} className="s3bg" transition={{ type: 'spring', stiffness: 480, damping: 36 }} />}<span>{l}</span></button>))}
            </div>
          </Tr>); })}
      </Scroll></Panel>
      <Bar>
        <div className="sum"><b>{ap.filter((p) => choice(p.id) !== 'keep').length} strategies will change</b><div>{ap.filter((p) => choice(p.id) === 'new').length} discarded and recreated · {ap.filter((p) => choice(p.id) === 'update').length} updated in place · {ap.filter((p) => choice(p.id) === 'keep').length} kept at v3</div></div>
        <Btn size="small" onClick={A.msPublish}>Publish strategies →</Btn>
      </Bar>
    </>
  );
}

function ResultCanvas() {
  const { S, A } = useApp();
  const it = S.pub.items;
  return (
    <>
      <div className="cv-head"><span className="tag" style={{ background: 'var(--grn)' }}>PUBLISHED</span><h2>Strategies updated · {S.pub.at}</h2></div>
      <Panel><Scroll min={760}>
        <Th cols="minmax(150px,1.2fr) 190px 24px 210px 130px"><span>STYLE-COLOR</span><span>OLD STRATEGY</span><span /><span>NEW STRATEGY</span><span>STATUS</span></Th>
        {it.map((x, i) => (
          <motion.div key={x.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * i }}>
            <Tr cols="minmax(150px,1.2fr) 190px 24px 210px 130px" h={54}>
              <span className="nm">{x.name}</span>
              <span style={{ color: 'var(--muted)' }}><s>{x.oldId} · v3 · {x.orig}</s></span><span style={{ color: 'var(--muted)' }}>→</span>
              <span style={{ fontWeight: 600 }}>{x.choice === 'keep' ? 'Unchanged' : `${x.newId} · v4 · ${x.rev}`}</span>
              <span>{x.choice === 'new' ? <Pill c="p-grn">Old discarded · new active</Pill> : x.choice === 'update' ? <Pill c="p-blu">Updated in place</Pill> : <Pill c="p-gry">Kept at v3</Pill>}</span>
            </Tr>
          </motion.div>))}
      </Scroll></Panel>
      <Bar><div className="sum"><b>Strategies are live</b><div>Iris reads the new versions in the next daily Auto Allocation run.</div></div><Btn size="small" onClick={A.backToIris}>Return to Iris →</Btn></Bar>
    </>
  );
}

function Divider({ boxRef, setW, setDrag, w }) {
  const down = (e) => {
    e.preventDefault(); setDrag(true);
    const move = (ev) => setW(Math.max(320, Math.min(760, ev.clientX - boxRef.current.getBoundingClientRect().left)));
    const up2 = () => { setDrag(false); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up2); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up2);
  };
  return <div className="vdiv" role="separator" aria-orientation="vertical" tabIndex={0} aria-label="Drag to resize chat and canvas" onPointerDown={down} onDoubleClick={() => setW(430)} onKeyDown={(e) => { if (e.key === 'ArrowLeft') setW(Math.max(320, w - 30)); if (e.key === 'ArrowRight') setW(Math.min(760, w + 30)); }}><i /></div>;
}

/* ================= app ================= */
export default function MsApp() {
  const { S, A } = useApp();
  const [w, setW] = useState(430), [drag, setDrag] = useState(false);
  const box = useRef(null), th = useRef(null);
  const open = S.msCanvas;
  useEffect(() => { const el = th.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }, [S.msCanvas, S.sent, S.affOpen, S.pub, S.msx.length, S.step, Object.values(S.oa || {}).length]);
  const canvas = S.step === 6 ? <ReviewCanvas /> : S.pub ? <ResultCanvas /> : S.affOpen ? <AffectedCanvas /> : <OwnerCanvas />;
  const key = S.step === 6 ? 'rv' : S.pub ? 'rs' : S.affOpen ? 'af' : 'ow';
  return (
    <div className="msapp">
      <div className="msbar">
        <span className="mslogo"><Icon d={P.tag} size={18} sw={2} /></span><b>MarkSmart</b><span className="mssub">Strategy Workbench</span>
        <nav className="mstabs" aria-label="MarkSmart sections"><span className="on">Alerts<em>1</em></span><span>Strategies</span><span>Calendar</span><span>Rules</span></nav>
        <span className="msenv">Markdown owner view</span>
      </div>
      {S.msView === 'home' && S.step === 6 ? <MsHome /> : (
      <div className="mssplit" ref={box}>
        <motion.section className={`mschat${open ? '' : ' wide'}`} aria-label="MarkSmart chat" initial={false} animate={{ width: open ? w : '100%' }} transition={drag ? { duration: 0 } : { duration: 0.5, ease: EASE }}>
          <div className="mthread" ref={th}><Thread /></div>
          <MsComposer />
        </motion.section>
        {open && <Divider boxRef={box} setW={setW} setDrag={setDrag} w={w} />}
        <AnimatePresence initial={false}>
          {open && (
            <motion.section className="rp mscanvas" aria-label="Review canvas" key="cv" initial={{ opacity: 0, x: 70 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 70 }} transition={{ duration: 0.5, ease: EASE }}>
              <div className="wsbar">
                <b>Review canvas</b>
                <div className="wsw" role="group" aria-label="Layout">{[['Chat wider', 600], ['Balanced', 430], ['Canvas wider', 330]].map(([l, v]) => <button key={l} className={Math.abs(w - v) < 40 ? 'on' : ''} onClick={() => setW(v)}>{l}</button>)}</div>
                <button className="wsx" onClick={() => A.msCanvas(false)} aria-label="Close canvas, keep the conversation"><Icon d="M5 5l14 14 M19 5L5 19" size={15} sw={2.2} />Close</button>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={key} className="rpin" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.3, ease: EASE }}>{canvas}</motion.div>
              </AnimatePresence>
            </motion.section>)}
        </AnimatePresence>
      </div>)}
    </div>
  );
}
void f1; void sum;
