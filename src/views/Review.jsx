import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../store.jsx';
import { extLift, s2sNetOf, AAS, COL1, COL3, J, PLANS, STDM, STDR, SIMN, byId, eco, fmt, k, pc, s2sCount, s2sNet, s2sRows, sum, u2, u3 } from '../data.js';
import { Btn, Check, Collapse, EASE, Html, Icon, Num, P, Panel, Pill, RHead, Scroll, Th, Tile, Tiles, Tr, Bar, Stagger, Item } from '../components/ui.jsx';

function SecCard({ id, col, title, sub, big, small, on, onClick }) {
  return (
    <motion.button onClick={onClick} aria-pressed={on} whileHover={{ y: -3 }} whileTap={{ scale: 0.985 }}
      animate={{ borderColor: on ? col : 'var(--line)', boxShadow: on ? '0 10px 28px var(--shadow)' : '0 0 0 rgba(0,0,0,0)' }} transition={{ duration: 0.25 }}
      style={{ textAlign: 'left', flex: '1 1 240px', minWidth: 0, background: 'var(--app)', border: '1.5px solid var(--line)', borderRadius: 14, padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 4, position: 'relative', overflow: 'hidden' }}>
      {on && <motion.span layoutId="seccard-bar" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 3, background: col }} />}
      <b style={{ fontSize: 14.5 }}>{title}</b>
      <span style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.4 }}>{sub}</span>
      <span style={{ fontSize: 13, marginTop: 2 }}><Html html={big} /></span>
      <span style={{ fontSize: 12, fontWeight: 600, color: col }}>{small}</span>
    </motion.button>
  );
}

const Net = ({ children }) => <span className="net">{children}</span>;

function BaseVs({ p }) {
  const { D } = useApp();
  const m = D.mx(p), j = J[p.id], un = p.id === 'ridge' ? 24 : 0;
  const cap = m.capM ? <Pill c="p-amb">{m.capM} soft warning</Pill> : <Pill c="p-grn">OK</Pill>;
  const C = 'minmax(0,1.6fr) 1fr 1fr 1fr';
  const r = (l, b, x, c) => <Tr key={l} cols={C} h={38}><span>{l}</span><span style={{ color: 'var(--muted)' }}>{b}</span><span><b>{x}</b></span><span>{c}</span></Tr>;
  return (
    <Panel style={{ background: 'var(--app)' }}>
      <Th cols={C}><span /><span>BASE PLAN</span><span>MD-AWARE</span><span>CHANGE</span></Th>
      {r('Units allocated', fmt(m.uB), fmt(m.uMD), j.dc ? '−' + j.dc + ' held at DC' : '0')}
      {r('Stores allocated', m.stB, m.stM, m.added ? `+${m.added} (${m.added} added)` : '0')}
      {r('Style-colors allocated', '1', '1', '0')}
      {r('Demand requirement', fmt(m.dem), fmt(m.dem), 'Same')}
      {r('Demand unfulfilled', `${m.unfB} (${pc(m.unfB, m.dem)})`, `${m.unfM} (${pc(m.unfM, m.dem)})`, <Net>−{((m.unfB - m.unfM) / m.dem * 100).toFixed(1)} pts</Net>)}
      {r('Units held at DC by design', '0', m.held, m.held ? <Pill c="p-blu">Lever 5 working</Pill> : '—')}
      {r('DC remaining', m.dcB, m.dcM, m.held ? '+' + m.held : '0')}
      {r('Units that could not be placed', '0', un, un ? <Pill c="p-amb">Flag: no store with runway</Pill> : '0')}
      {r('Net benefit', 'Reference', <Net>{k(m.net)}</Net>, 'Excludes S2S')}
      {r('ST% (estimate)', m.est[0] + '%', m.est[1] + '%', <Net>+{m.est[1] - m.est[0]} pts</Net>)}
      {r('Capacity check', m.capB + ' stores over', cap, m.capB + ' → ' + m.capM)}
    </Panel>
  );
}

function StoresAdded({ p }) {
  const { D, A } = useApp();
  const j = J[p.id]; if (!j.s2.length) return null;
  return (
    <div style={{ marginTop: 12 }}>
      <h4>STORES ADDED · NEWLY ELIGIBLE</h4>
      <Panel style={{ background: 'var(--app)' }}><Scroll min={640}>
        {j.s2.map((x) => (
          <Tr key={x[0]} cols="90px 70px 130px minmax(0,1fr) 80px" h={44}><span className="nm">Store {x[0]}</span><span><b>{x[2]}</b></span><span><Pill c="p-grn">Min viable 24 met</Pill></span>
            <span style={{ fontSize: 12.5 }}>Similar style-color ROS <b>{x[1]}</b> is strong here, and the store is not under markdown.</span><span><Pill c="p-grn">Capacity OK</Pill></span></Tr>))}
      </Scroll></Panel>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12.5, marginTop: 8 }}>
        <Check checked={D.inc(p, 'ext')} onChange={(c) => A.inc('ext', p.id, c)} label="Include stores added" /> Include stores added in this plan. Leaving them out changes the plan's net margin.
      </label>
    </div>
  );
}

function AaDetail({ p }) {
  const { S, D, A } = useApp();
  const j = J[p.id], g = p.gains, c = p.cuts, dl = S.delay[p.id], w = D.warnState(p);
  const Mini = ({ on, onClick, children }) => <button className={on ? 'on' : ''} aria-pressed={!!on} onClick={onClick}>{children}</button>;
  let wh;
  if (p.warn) {
    wh = (<>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={w || 'x'} className={`warnbox${w === 'fix' ? ' done' : ''}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {w === 'fix' ? `${p.alt}. Profit gate rechecked and still passes.` : w === 'override' ? 'Warning overridden. The overflow stays at the store and the plan keeps a warning flag.' : `${p.warn} Planner can override.`}
        </motion.div>
      </AnimatePresence>
      <div className="mini"><Mini on={w === 'fix'} onClick={() => A.warn(p.id, 'fix')}>{p.alt}</Mini><Mini on={w === 'override'} onClick={() => A.warn(p.id, 'override')}>Override warning</Mini></div>
    </>);
  } else wh = <div style={{ fontSize: 13, color: 'var(--muted)' }}>No capacity warning on this plan.</div>;
  return (
    <div className="detail">
      <div><h4>REDUCE MINS · LOW-ROS STORES</h4><ul>{c.map((x) => <li key={x[0]}>Store {x[0]} · ROS {x[1]} · <b>{x[2]}</b></li>)}</ul><div style={{ fontSize: 12, color: 'var(--muted)' }}>Stops at presentation minimum.</div></div>
      <div><h4 className="g">PRIORITIZE · HIGH ROS AND ST%</h4><ul>{g.map((x) => <li key={x[0]}>Store {x[0]} · ROS {x[1]} · ST% {Math.round(40 + parseFloat(x[1]) * 10)}% · <b>{x[2]}</b></li>)}</ul></div>
      <div><h4>PROTECT KEY SIZES</h4><div style={{ fontSize: 13, lineHeight: 1.5 }}>M and L filled first in Store {g[0][0]}. Size curve built from clean weeks, markdown weeks excluded.</div></div>
      {j.dc > 0 && <div><h4>HOLD AT DC</h4><div style={{ fontSize: 13, lineHeight: 1.5 }}>{j.dc} units held back from stores that cannot sell them before their date. {dl ? <b style={{ color: 'var(--grn-fg)' }}>Markdown delayed: all {j.dc} units released now.</b> : 'Released as better stores reach target.'}
        <div className="mini"><Mini on={dl} onClick={() => A.delay(p.id)}>If markdown is delayed</Mini></div></div></div>}
      <div style={{ flex: '1.2 1 240px' }}><h4>CAPACITY AND CHECKS</h4>{wh}<div style={{ fontSize: 13, lineHeight: 1.5, marginTop: 8 }}>Profit gate <b>{k(p.net)}</b>. ST% estimate <b>{p.est}</b>.</div></div>
    </div>
  );
}

function AaStyleRow({ p }) {
  const { S, D, A } = useApp();
  const j = J[p.id], open = S.open === p.id, C = '28px minmax(170px,1.9fr) 96px 72px 104px 80px 84px 100px';
  const cap = !p.warn ? <Pill c="p-grn">OK</Pill> : S.warn[p.id] === 'fix' ? <Pill c="p-grn">Redirected</Pill> : S.warn[p.id] === 'override' ? <Pill c="p-amb">Overridden</Pill> : <Pill c="p-amb">1 overflow</Pill>;
  const dim = S.aaMode && (S.aaMode === 'ext') !== (j.s2.length > 0);
  return (
    <div style={dim ? { opacity: 0.4, transition: 'opacity .3s' } : { transition: 'opacity .3s' }}>
      <Tr cols={C}>
        <Check checked={!!S.sel[p.id]} onChange={(c) => A.toggle(p.id, c)} label={`Select ${p.n1}`} />
        <button className="rowbtn" aria-expanded={open} onClick={() => A.expand(p.id)}><Icon d={P.chev} size={14} sw={2.2} /><span className="nm">{p.n1} <small>· {p.n2}</small></span></button>
        <span>{p.md}</span><span><Pill c="p-grn">Passed</Pill></span><span className="net">{k(D.pnet(p))}</span><span>+{p.to - p.from} pts</span><span title="Stores added">{D.inc(p, 'ext') ? j.s2.length : 0}</span><span>{cap}</span>
      </Tr>
      <Collapse open={open}>
        <div className="detail" style={{ display: 'block' }}>
          <h4>BASE VS MD-AWARE</h4><BaseVs p={p} /><StoresAdded p={p} />
          <div style={{ marginTop: 12 }}><h4>HOW EACH LEVER WORKED</h4></div><AaDetail p={p} />
          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 8 }}>Gate is checked at plan level. {j.s2.length ? <>Stores added moved this plan's net margin by about <b>{k(extLift(p))}</b>.</> : 'No stores were added.'}</div>
        </div>
      </Collapse>
    </div>
  );
}

function AaSection() {
  const { S, D, A } = useApp();
  const C = '28px minmax(170px,1.9fr) 96px 72px 104px 80px 84px 100px';
  const held = PLANS.filter((p) => p.warn).length;
  const sa = sum(PLANS, (p) => (D.inc(p, 'ext') ? J[p.id].s2.length : 0));
  return (
    <>
      <Tiles>
        <Tile l="Plans" v="9" s="3 Auto Allocation runs, each with its own plan" />
        <Tile l="Net margin change" num={sum(PLANS, D.pnet)} fmtFn={k} s="projected, after transfer cost and lost sales" cls="g" />
        <Tile l="Stores added" num={sa} s="newly eligible, shown inside the style-color" />
        <Tile l="Capacity warnings" v={held} s="excluded from approve all passing" />
      </Tiles>
      <Panel><Scroll min={860}>
        <Th cols={C}><span /><span>AUTO ALLOCATION</span><span>STYLE-COLORS</span><span>GATE</span><span>NET MARGIN CHANGE</span><span>ST% CHANGE</span><span>STORES ADDED</span><span>CAPACITY</span></Th>
        {AAS.map((a) => {
          const ps = a[1].map(byId), open = S.aaOpen[a[0]], n = ps.filter((p) => S.sel[p.id]).length;
          const sadd = sum(ps, (p) => (D.inc(p, 'ext') ? J[p.id].s2.length : 0));
          return (
            <div key={a[0]}>
              <Tr cols={C} h={54} style={{ background: 'var(--chip)' }}>
                <Check checked={n === ps.length} onChange={(c) => A.aaSel(a[0], c)} label={`Select all in ${a[0]}`} />
                <button className="rowbtn" aria-expanded={!!open} onClick={() => A.aaOpen(a[0])}><Icon d={P.chev} size={14} sw={2.2} /><span className="nm">{a[0]}</span><small style={{ color: 'var(--muted)', marginLeft: 8, whiteSpace: 'nowrap' }}>{n} of {ps.length} selected</small></button>
                <span>{ps.length} style-colors</span><span><Pill c="p-grn">Passed</Pill></span><span className="net">{k(sum(ps, D.pnet))}</span>
                <span>+{Math.round(sum(ps, (p) => p.to - p.from) / ps.length)} pts</span><span>+{sadd} stores</span><span />
              </Tr>
              <Collapse open={open}>{ps.map((p) => <AaStyleRow key={p.id} p={p} />)}</Collapse>
            </div>
          );
        })}
      </Scroll></Panel>
    </>
  );
}

function S2sSection() {
  const { S, D, A } = useApp();
  const ps = s2sRows(), u = sum(ps, u3), n = s2sCount();
  const G = 'minmax(0,1.2fr) 36px minmax(0,1.2fr) 70px 110px 110px 80px 130px 90px';
  const st = S.s2sOk, selN = ps.filter((p) => D.inc(p, 's2s')).length;
  return (
    <>
      <Tiles>
        <Tile l="Transfers" num={n} s={`across ${ps.length} style-colors`} />
        <Tile l="Units moved" num={u} s="stock already in stores" />
        <Tile l="Net benefit" num={s2sNet()} fmtFn={k} s="itemised per transfer below" cls="g" />
        <Tile l="Approval" v="Own route" s="creates transfer orders, not an allocation" />
      </Tiles>
      <div className="note" style={{ margin: 0 }}>A transfer passes only if net margin after transfer cost beats the source store's markdown margin and the stock lands with runway left. Untick a style-color to leave its transfers out.</div>
      {ps.map((p) => {
        const on = D.inc(p, 's2s'), e = eco(p);
        return (
          <Panel key={p.id} dim={!on}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '12px 16px', background: 'var(--chip)' }}>
              <Check checked={on} onChange={(c) => A.inc('s2s', p.id, c)} label={`Include transfers for ${p.n1}`} />
              <b style={{ fontSize: 14 }}>{p.n1} <span style={{ fontWeight: 400, color: 'var(--muted)' }}>· {p.n2}</span></b>
              <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{J[p.id].t.length} transfers</span>
              <span style={{ marginLeft: 'auto', fontSize: 12.5 }}><b>{u3(p)} units</b> · <b style={{ color: 'var(--grn-fg)' }}>{k(s2sNetOf(p))}</b> total</span>
            </div>
            <Scroll min={980}>
              <Th cols={G}><span>FROM</span><span /><span>TO</span><span>UNITS</span><span>COST AND TRANSIT</span><span>VALUE PER UNIT</span><span>RUNWAY ON ARRIVAL</span><span>NET MARGIN TEST</span><span>BENEFIT</span></Th>
              {J[p.id].t.map((x, i) => {
                const sr = (p.cuts.find((c) => c[0] === x[0]) || [0, '0.4'])[1], dr = (p.gains.find((c) => c[0] === x[1]) || [0, '2.1'])[1], nm = e[0] - i * 0.4, ben = Math.round(s2sNetOf(p) * x[2] / u3(p) * 1000);
                return (
                  <Tr key={i} cols={G} h={54}>
                    <span><Pill c="p-amb">Store {x[0]}</Pill><br /><small style={{ color: 'var(--muted)' }}>MD {p.md} · ROS {sr}</small></span>
                    <span style={{ color: 'var(--muted)' }}><Icon d={P.arrow} size={16} sw={2} /></span>
                    <span><Pill c="p-grn">Store {x[1]}</Pill><br /><small style={{ color: 'var(--muted)' }}>Full price · ROS {dr}</small></span>
                    <span><b>{x[2]}</b><br /><small style={{ color: 'var(--muted)' }}>M, L</small></span>
                    <span>${e[3].toFixed(1)}/unit<br /><small style={{ color: 'var(--muted)' }}>{e[2]} days transit</small></span>
                    <span>${(e[1] * 2).toFixed(1)} → ${(e[0] * 2.6).toFixed(1)}</span><span>{(4.2 - i * 0.5).toFixed(1)} wks</span>
                    <span><b>${nm.toFixed(1)}</b> vs ${e[1].toFixed(1)}<br /><Pill c="p-grn" style={{ padding: '1px 8px', fontSize: 11 }}>Pass</Pill></span><span className="net">+${fmt(ben)}</span>
                  </Tr>);
              })}
            </Scroll>
          </Panel>);
      })}
      <Bar>
        <div className="sum"><b>{st === true ? 'Transfer orders created' : st === false ? 'Transfers rejected' : 'Review transfers'}</b>
          <div>{st === true ? `${selN} style-colors approved. Nothing changes in the Auto Allocation plans.` : st === false ? 'Stock stays where it is. The Auto Allocation plans are unaffected.' : `${selN} style-colors selected. Approve to create transfer orders, or reject.`}</div></div>
        <Btn kind="tertiary" size="small" onClick={A.s2sReject} disabled={st !== undefined}>Reject transfers</Btn>
        <Btn size="small" onClick={A.s2sApprove} disabled={st !== undefined || !selN}>Approve transfers</Btn>
      </Bar>
    </>
  );
}

function StdSection() {
  const C = 'minmax(0,1.3fr) 190px minmax(0,1.8fr)';
  return (
    <>
      <div className="note" style={{ margin: 0 }}>Iris held back where repositioning did not pay. Nothing is forced.</div>
      <Panel><Scroll min={620}>
        <Th cols={C}><span>STYLE</span><span>REASON</span><span>DETAIL</span></Th>
        {STDR.map((r) => <Tr key={r[0]} cols={C} h={54}><span className="nm">{r[0]}</span><span><Pill c={r[3]}>{r[1]}</Pill></span><span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{r[2]}</span></Tr>)}
      </Scroll></Panel>
    </>
  );
}
void STDM; void pc;

export default function Review() {
  const { S, D, A } = useApp();
  const sel = D.selected(), net = sum(sel, D.pnet), units = sum(sel, D.pu), bk = S.bk || 'aa';
  const sa = sum(PLANS, (p) => (D.inc(p, 'ext') ? J[p.id].s2.length : 0));
  const tc = s2sRows().length;
  return (
    <>
      <RHead tag="MARKDOWN-AWARE ALLOCATION" title="Auto Allocation run 30 Nov" right={<>Projected net benefit <b style={{ color: 'var(--grn-fg)' }}>+$38.4K</b> after transfer cost and lost sales</>} />
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <SecCard id="aa" col={COL1} on={bk === 'aa'} onClick={() => A.bk('aa')} title="Markdown-aware plans by Auto Allocation" sub="Per Auto Allocation run, style-color, then store detail. Stores added sit inside the style-color." big={`<b>9 plans</b> · incl. ${sa} stores added`} small={`Net margin ${k(sum(PLANS, D.pnet))} projected`} />
        <SecCard id="s2s" col={COL3} on={bk === 's2s'} onClick={() => A.bk('s2s')} title="S2S transfers" sub="Separate review path with its own gate, cost and approval." big={`<b>${s2sCount()} transfers</b> · ${tc} style-colors`} small={`Net benefit ${k(s2sNet())} projected`} />
        <SecCard id="std" col="var(--gry)" on={bk === 'std'} onClick={() => A.bk('std')} title="Standard allocation retained" sub="Styles with no Markdown-aware plan, each with its reason." big="<b>1 style</b>" small="Where repositioning did not pay" />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={bk} style={{ display: 'flex', flexDirection: 'column', gap: 14 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28, ease: EASE }}>
          {bk === 's2s' ? <S2sSection /> : bk === 'std' ? <StdSection /> : <AaSection />}
        </motion.div>
      </AnimatePresence>
      {bk === 'aa' && (
        <Bar>
          <div className="sum"><b><Num value={sel.length} /> of 9 plans selected</b>
            <div><b style={{ color: 'var(--grn-fg)' }}><Num value={net} format={k} /></b> projected net margin change · <Num value={units} /> units · ST% is an estimate and is not sent to MarkSmart. Nothing changes until you approve.</div></div>
          <Btn kind="tertiary" size="small" onClick={A.reject}>Reject</Btn>
          <Btn kind="secondary" size="small" onClick={A.approvePassing}>Approve all passing plans</Btn>
          <Btn size="small" onClick={A.approve} disabled={!sel.length}>Approve {sel.length} plans</Btn>
        </Bar>)}
    </>
  );
}
void Stagger; void Item; void u2;
