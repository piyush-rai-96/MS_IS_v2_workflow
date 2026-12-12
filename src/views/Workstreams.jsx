import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../store.jsx';
import { extLift, itemVal, COL1, COL2, COL3, J, NOEXT, PRESETS, S2SIDS, TRACKS, WITHEXT, byId, cartSummary, extMode, fmt, hasExt, heldGroups, k, planNet, planUnits, presetActive, presetNet, s2sNetOf, trackMax, trackStatus, u2, u3 } from '../data.js';
import { Bar, Btn, Check, Collapse, EASE, Icon, Num, P, Panel, Pill, RHead, Scroll, Th, Tr } from '../components/ui.jsx';

const RP = (S, t, id, on) => (S.released[t][id] ? <span className="relpill">Released ✓</span> : on ? <Pill c="p-grn">{t === 's2s' ? 'Approved' : 'Included'}</Pill> : <Standard />);
const Standard = () => <Pill c="p-gry">Retained on Standard</Pill>;
const cap = (p) => (p.warn ? <Pill c="p-amb">1 capacity warning</Pill> : <Pill c="p-grn">Capacity OK</Pill>);

function Track({ idx, n, col, title, sub, track, actions, head, children }) {
  const { S, A } = useApp();
  const st = trackStatus(S, track), held = st[0] === 'Held', done = st[0] === 'Released ✓';
  const include = track === 'withExt' ? 'withExt:allWith' : track + ':all';
  return (
    <motion.section className={`osec ws${held ? ' held' : ''}${done ? ' rel' : ''}`} data-idx={idx} style={{ '--c': col }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.1 + idx * 0.08 }}>
      <div className="osh">
        <span className="osn">{n}</span>
        <div className="tt"><h3>{title}</h3><p>{sub}</p></div>
        <div className="osk" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!done && <button className="solo" title="Stage only this workstream and hold the other two" onClick={() => A.cart('solo:' + track, null, { label: `Stage only ${TRACKS[track].name}` })}>Solo</button>}
          <motion.span key={st[0]} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ display: 'inline-block' }}><Pill c={st[1]} style={{ fontSize: 12.5, padding: '5px 12px' }}>{st[0]}</Pill></motion.span>
        </div>
      </div>
      {held && (
        <div className="heldbar"><Pill c="p-gry">Held · +${trackMax(track).toFixed(1)}K uncaptured (stays in queue until 6 PM cutoff)</Pill><Btn size="small" kind="secondary" onClick={() => A.cart(include, null, { label: `Include ${TRACKS[track].name}` })}>Include</Btn></div>)}
      <Collapse open={!held}>
        <div className="wsact">{actions}</div>
        <div className="osb" style={{ paddingTop: 4 }}><Panel><Scroll min={head.min}>
          <Th cols={head.cols}>{head.labels.map((l, i) => <span key={i}>{l}</span>)}</Th>
          {children}
        </Scroll></Panel></div>
      </Collapse>
    </motion.section>
  );
}

const Row = ({ on, cols, children }) => <Tr cols={cols} h={54} style={{ opacity: on ? 1 : 0.5, transition: 'opacity .3s' }}>{children}</Tr>;

function NoExt() {
  const { S, A } = useApp();
  const C = '28px minmax(160px,1.6fr) 74px 90px 130px 90px 160px';
  const clean = NOEXT.every((id) => (id === 'alpine' ? !S.cart.noExt[id] : S.cart.noExt[id]));
  return (
    <Track idx={0} n={1} col={COL1} track="noExt" title="Markdown-Aware Plans · No Store Expansion" sub="4 style-colors rebalanced strictly within existing eligible stores."
      actions={<><Btn size="small" kind="secondary" onClick={() => A.cart('noExt:all', null, { label: 'Include all 4 No-Expansion plans' })}>Include All 4</Btn>
        <Btn size="small" kind={clean ? 'primary' : 'secondary'} onClick={() => A.cart('noExt:clean', null, { label: 'Include 3 clean, hold Alpine' })}>Include 3 Clean (Hold Alpine)</Btn>
        <Btn size="small" kind="tertiary" onClick={() => A.cart('noExt:skip', null, { label: 'Skip No-Expansion plans' })}>Skip</Btn></>}
      head={{ cols: C, min: 760, labels: ['', 'STYLE-COLOR', 'MARKDOWN', 'UNITS', 'CAPACITY', 'NET', 'STATUS'] }}>
      {NOEXT.map(byId).map((p) => { const on = !!S.cart.noExt[p.id]; return (
        <Row key={p.id} on={on} cols={C}>
          <Check checked={on} disabled={!!S.released.noExt[p.id]} onChange={(v) => A.cart('noExt:row', { id: p.id, v })} label={`Include ${p.n1}`} />
          <span className="nm">{p.n1} <small>· {p.n2}</small></span><span>{p.md}</span><span>{fmt(planUnits(p, 'without'))}</span><span>{cap(p)}</span>
          <span className="net">{k(itemVal(S, 'noExt', p.id))}</span><span>{RP(S, 'noExt', p.id, on)}</span>
        </Row>); })}
    </Track>
  );
}

function Seg({ value, disabled, onChange, id }) {
  return (
    <div className={`seg2${disabled ? ' off' : ''}`} role="group" aria-label="Store expansion">
      {['with', 'without'].map((m) => (
        <button key={m} className={value === m ? 'on' : ''} disabled={disabled} aria-pressed={value === m} onClick={() => onChange(m)}>
          {value === m && <motion.span layoutId={`seg-${id}`} className="seg2-bg" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
          <span>{m === 'with' ? 'With Expansion' : 'Without'}</span>
        </button>))}
    </div>
  );
}

function WithExt() {
  const { S, A } = useApp();
  const C = '28px minmax(160px,1.4fr) 70px 196px 130px 80px 130px 110px';
  const all = (m) => WITHEXT.every((id) => S.cart.withExt[id] && extMode(S, byId(id)) === m);
  return (
    <Track idx={1} n={2} col={COL2} track="withExt" title="Markdown-Aware Plans · With Store Expansion" sub="5 style-colors, each runnable with or without 6 newly eligible stores matched on similar style-color ROS."
      actions={<><Btn size="small" kind={all('with') ? 'primary' : 'secondary'} onClick={() => A.cart('withExt:allWith', null, { label: 'Include all With-Expansion plans' })}>Include All With Extension</Btn>
        <Btn size="small" kind={all('without') ? 'primary' : 'secondary'} onClick={() => A.cart('withExt:allWithout', null, { label: 'Include all plans without extension' })}>Include All Without Extension</Btn>
        <Btn size="small" kind="tertiary" onClick={() => A.cart('withExt:skip', null, { label: 'Skip With-Expansion plans' })}>Skip</Btn></>}
      head={{ cols: C, min: 900, labels: ['', 'STYLE-COLOR', 'MARKDOWN', 'STORE EXPANSION', 'UNITS · STORES', 'NET', 'EXTENSION LIFT', 'STATUS'] }}>
      {WITHEXT.map(byId).map((p) => {
        const on = !!S.cart.withExt[p.id], m = extMode(S, p), ext = hasExt(p), lift = extLift(p);
        return (
          <Row key={p.id} on={on} cols={C}>
            <Check checked={on} disabled={!!S.released.withExt[p.id]} onChange={(v) => A.cart('withExt:row', { id: p.id, v })} label={`Include ${p.n1}`} />
            <span className="nm">{p.n1} <small>· {p.n2}</small>{p.warn && <span style={{ marginLeft: 6 }}><Pill c="p-amb" style={{ fontSize: 10.5, padding: '1px 7px' }}>capacity</Pill></span>}</span><span>{p.md}</span>
            <span>{ext ? <Seg id={p.id} value={m} onChange={(v) => A.cart('withExt:mode', { id: p.id, m: v })} /> : <small style={{ color: 'var(--muted)' }}>No extension stores</small>}</span>
            <span>{fmt(planUnits(p, m))}u{ext && m === 'with' && <> · <b style={{ color: 'var(--pur-fg)' }}>+{J[p.id].s2.length}</b></>}{ext && <small style={{ display: 'block', color: 'var(--muted)' }}>{m === 'with' ? `+${u2(p)}u from extension` : `${u2(p)}u not placed`}</small>}</span>
            <span className="net">{k(itemVal(S, 'withExt', p.id))}</span>
            <span>{ext ? <span style={{ color: m === 'with' ? 'var(--grn-fg)' : 'var(--muted)', fontWeight: 600 }}>{m === 'with' ? '+$' + lift.toFixed(1) + 'K' : '—'}</span> : '—'}</span>
            <span>{RP(S, 'withExt', p.id, on)}</span>
          </Row>); })}
    </Track>
  );
}

function S2S() {
  const { S, A } = useApp();
  const C = '28px minmax(160px,1.4fr) 90px 80px minmax(150px,1.6fr) 90px 110px';
  const tr = S2SIDS.map(byId).reduce((a, p) => a + J[p.id].t.length, 0);
  return (
    <Track idx={2} n={3} col={COL3} track="s2s" title="S2S Transfers Recommended" sub={`${tr} transfers across 4 style-colors moving trapped store stock to full-price stores. Separate transfer approval.`}
      actions={<><Btn size="small" kind="secondary" onClick={() => A.cart('s2s:all', null, { label: `Approve all ${tr} S2S transfers` })}>Approve All {tr} Transfers</Btn>
        <Btn size="small" kind="tertiary" onClick={() => A.cart('s2s:skip', null, { label: 'Skip S2S transfers' })}>Skip</Btn></>}
      head={{ cols: C, min: 820, labels: ['', 'STYLE-COLOR', 'TRANSFERS', 'UNITS', 'ROUTES', 'NET', 'STATUS'] }}>
      {S2SIDS.map(byId).map((p) => { const on = !!S.cart.s2s[p.id]; return (
        <Row key={p.id} on={on} cols={C}>
          <Check checked={on} disabled={!!S.released.s2s[p.id]} onChange={(v) => A.cart('s2s:row', { id: p.id, v })} label={`Approve transfers for ${p.n1}`} />
          <span className="nm">{p.n1} <small>· {p.n2}</small></span><span>{J[p.id].t.length}</span><span>{u3(p)}</span>
          <span style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>{J[p.id].t.map((x) => `${x[0]} → ${x[1]}`).join(' · ')}</span>
          <span className="net">{k(itemVal(S, 's2s', p.id))}</span><span>{RP(S, 's2s', p.id, on)}</span>
        </Row>); })}
    </Track>
  );
}

function PresetBar() {
  const { S, A } = useApp();
  const act = presetActive(S), locked = Object.values(S.released).some((o) => Object.keys(o).length);
  if (locked) return <div className="presets"><span className="plab">PASS {S.pass}</span><span className="pnote">Tracks released in an earlier pass are locked <b style={{ color: 'var(--grn-fg)' }}>✓</b>. Stage the rest below.</span></div>;
  return (
    <div className="presets" role="group" aria-label="Scope presets">
      <span className="plab">QUICK SCOPE</span>
      {PRESETS.map((pr) => (
        <button key={pr.id} className={`pp${act && act.id === pr.id ? ' on' : ''}`} onClick={() => A.cart('preset:' + pr.id, null, { label: pr.label.replace('✦ ', '') })}>
          {act && act.id === pr.id && <motion.span layoutId="pp-bg" className="pp-bg" transition={{ type: 'spring', stiffness: 460, damping: 36 }} />}
          <span>{pr.label} <small>({pr.sub ? pr.sub + ' · ' : ''}{k(presetNet(S, pr))})</small></span>
        </button>))}
      {!act && <motion.span className="pp custom" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>Custom Selection</motion.span>}
    </div>
  );
}

export function Manifest() {
  const { S, A } = useApp();
  const m = cartSummary(S), held = heldGroups(S);
  const lines = [];
  if (m.plans) lines.push([`Allocation plans (${m.plans} styles · ${fmt(m.units - m.sS.reduce((a, p) => a + u3(p), 0))}u)`, m.net - m.sS.reduce((a, p) => a + s2sNetOf(p), 0)]);
  if (m.transfers) lines.push([`Store transfers (${m.transfers} transfers · ${fmt(m.sS.reduce((a, p) => a + u3(p), 0))}u)`, m.sS.reduce((a, p) => a + s2sNetOf(p), 0)]);
  return (
    <AnimatePresence>
      {S.manifest && (
        <motion.div className="celebrate" style={{ zIndex: 3500 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={A.closeManifest}>
          <motion.div className="manifest" role="dialog" aria-label="Release manifest" onClick={(e) => e.stopPropagation()} initial={{ y: 30, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 16, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}>
            <h3>Confirm finalization</h3>
            <p className="msub">{m.unique} unique style-colors impacted · {k(m.net)} of {k(m.max)} potential</p>
            <div className="mblock ok"><b>EXECUTING NOW</b>{lines.map((l, i) => <div key={i}><span>✓ {l[0]}</span><em>{k(l[1])}</em></div>)}<div className="mtot"><span>Total</span><em>{k(m.net)}</em></div></div>
            <div className="mblock hold"><b>DEFERRED · UNTOUCHED TODAY</b>{held.map((g) => <div key={g.t}><span>⏸ {g.name} ({g.n} {g.unit} · +${g.val.toFixed(1)}K) — Remains on standard draft; can be released separately before 6:00 PM cutoff</span></div>)}</div>
            <div className="mact"><Btn kind="tertiary" onClick={A.closeManifest}>Cancel</Btn><Btn onClick={() => A.release(true)}>Confirm &amp; Finalize →</Btn></div>
          </motion.div>
        </motion.div>)}
    </AnimatePresence>
  );
}

function Summary() {
  const { S, A } = useApp();
  const [open, setOpen] = useState(false);
  const m = cartSummary(S);
  const kpis = [
    ['UNIQUE STYLE-COLORS IMPACTED', <><Num value={m.unique} /> of 12</>, `${m.plans} AA plans · ${m.transfers} of ${m.allT} S2S transfers`],
    ['STORE FOOTPRINT', <>{m.stores ? '+' : ''}<Num value={m.stores} /> stores</>, m.stores ? 'new stores extended' : '0 stores added'],
    ['COMBINED NET BENEFIT', <span style={{ color: 'var(--grn-fg)' }}><Num value={m.net} format={k} /></span>, `of ${k(m.max)} max potential`],
    ['PROJECTED POST-MOVE ST%', <>54.0% → <Num value={m.st} format={(v) => v.toFixed(1) + '%'} /></>, 'weighted estimate'],
  ];
  const exe = [], std = [], pend = [];
  const addT = (label, ids, c, tk) => { const on = ids.filter((id) => c[id]), off = ids.filter((id) => !c[id]); const nm = (a) => a.map((id) => byId(id).n1.split(' ')[0]).join(', ');
    if (on.length) exe.push(`${label}: ${nm(on)}`); if (off.length) (trackStatus(S, tk)[0] === 'Pending review' ? pend : std).push(`${label}: ${nm(off)}`); };
  addT('No-Expansion', NOEXT, S.cart.noExt, 'noExt'); addT('With-Expansion', WITHEXT, S.cart.withExt, 'withExt'); addT('S2S', S2SIDS, S.cart.s2s, 's2s');
  return (
    <motion.div className="csum" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
      <div className="csum-h"><b>Combined Release Summary</b><span className="live"><i />Live</span><div style={{ flex: 1 }} />
        <Btn size="small" onClick={A.release} disabled={!m.any}>Finalize Selection →</Btn></div>
      <div className="kpis">{kpis.map((x, i) => <div key={i}><small>{x[0]}</small><b>{x[1]}</b><span>{x[2]}</span></div>)}</div>
      <button className="audit-t" aria-expanded={open} onClick={() => setOpen(!open)}><Icon d={P.chev} size={13} sw={2.4} style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .2s' }} />What executes vs. what stays on standard</button>
      <Collapse open={open}>
        <div className="audit">
          <div><b style={{ color: 'var(--grn-fg)' }}>Executes</b><span>{exe.length ? exe.join(' · ') : 'Nothing selected yet'}</span></div>
          <div><b>Stays on standard</b><span>{std.length ? std.join(' · ') : 'Nothing held back'}</span></div>
          <div><b style={{ color: 'var(--amb-fg)' }}>Pending review</b><span>{pend.length ? pend.join(' · ') : 'All workstreams decided'}</span></div>
        </div>
      </Collapse>
    </motion.div>
  );
}

function FinalizeSection() {
  const { S, A } = useApp();
  const m = cartSummary(S), hg = heldGroups(S);
  const lines = [];
  if (m.sNo.length) lines.push(['Existing-store plans', `${m.sNo.length} style-colors`, m.sNo.reduce((a, p) => a + itemVal(S, 'noExt', p.id), 0)]);
  if (m.sWith.length) lines.push(['Store-expansion plans', `${m.sWith.length} style-colors · ${m.stores ? m.stores + ' new stores' : 'existing stores only'}`, m.sWith.reduce((a, p) => a + itemVal(S, 'withExt', p.id), 0)]);
  if (m.sS.length) lines.push(['Store transfers', `${m.transfers} transfers`, m.sS.reduce((a, p) => a + itemVal(S, 's2s', p.id), 0)]);
  return (
    <motion.section className="osec ws fin4" style={{ '--c': 'var(--grn)' }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.4 }}>
      <div className="osh"><span className="osn">4</span><div className="tt"><h3>Finalize your selection</h3><p>Review what goes out, then finalize. Anything held stays in the queue until the 6 PM cutoff.</p></div>
        <div className="osk"><b style={{ color: m.any ? 'var(--grn-fg)' : 'var(--muted)' }}><Num value={m.net} format={k} /></b><small>net margin if finalized</small></div></div>
      <div className="osb">
        <div className="finlines">
          {lines.length ? lines.map((l) => <div key={l[0]}><span>✓ {l[0]}<small>{l[1]}</small></span><em>{k(l[2])}</em></div>) : <div className="finempty">0 workstreams staged — select at least 1 track to finalize.</div>}
          {hg.map((g) => <div key={g.t} className="hold"><span>⏸ {g.name}<small>{g.n} {g.unit} · stays on standard allocation</small></span><em>+${g.val.toFixed(1)}K left</em></div>)}
          <div className="fintot"><span>{m.unique} of 12 style-colors · sell-through 54.0% → {m.st.toFixed(1)}%</span><em>{k(m.net)}</em></div>
        </div>
      </div>
      <div className="osf"><span className="nt">{m.any ? (hg.length ? 'You will see a short summary of what goes out and what is held before anything is committed.' : 'All three groups are in. Nothing is left in the queue.') : 'Nothing will move until you stage at least one group.'}</span>
        <Btn onClick={A.release} disabled={!m.any}>Finalize Selection →</Btn></div>
    </motion.section>
  );
}

export default function Workstreams({ rpRef }) {
  const { S, A } = useApp();
  const m = cartSummary(S);
  useEffect(() => {
    if (!S.scrollTo) return;
    const el = rpRef.current && rpRef.current.querySelectorAll('.osec')[S.scrollTo.i]; if (!el) return;
    if (S.scrollTo.scroll) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }, [S.scrollTo, rpRef]);
  return (
    <>
      <RHead tag="MARKDOWN PREVENTION" title="Choose what to release · Auto Allocation run 30 Nov" right="Pick one workstream, all three, or any subset. Nothing moves until you release." />
      <Summary />
      <PresetBar />
      <NoExt /><WithExt /><S2S />
      <FinalizeSection />
      <Bar>
        <div className="sum"><b>{m.any ? `${m.unique} unique style-colors · ${m.plans} plans · ${m.transfers} transfers` : '0 workstreams staged'}</b><div>{!m.any ? 'select at least 1 track to release' : <><b style={{ color: 'var(--grn-fg)' }}>{k(m.net)}</b> of {k(m.max)} · ST% 54.0% → {m.st.toFixed(1)}% · everything else stays on standard allocation.</>}</div></div>
        <Btn size="small" onClick={A.release} disabled={!m.any}>Finalize Selection →</Btn>
      </Bar>
    </>
  );
}
void COL1; void u2;
