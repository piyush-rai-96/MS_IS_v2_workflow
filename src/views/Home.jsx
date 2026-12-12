import { motion } from 'framer-motion';
import { useApp } from '../store.jsx';
import { anyReleased, committedNet, unreleasedGroups, COL1, COL2, COL3, PLANS, J, fmt, k, s2sCount, s2sNet, sum, s2sRows, SPEC_MAX, PORTFOLIO } from '../data.js';
import { STYLE_COLORS_TOTAL, DAYS_TO_FIRST, PLANS_READY, DATE_EXTENSION_PLANS, DATE_EXT_RANGE } from '../demoData.js';
import { Btn, EASE, Icon, Num, P, Pill } from '../components/ui.jsx';
import { Composer } from '../components/Chat.jsx';
import AlertShell from '../components/AlertShell.jsx';
import { buildRows, evaluateRows, exposureOf } from '../styleModel.js';

/* end-of-life exposure for the full plan, so the single alert speaks about both stock that runs short and stock that will outlast its markdown */
const XPO = exposureOf(evaluateRows(buildRows(), ['aa', 'ext', 's2s', 'md'], null));
const n0 = (n) => Math.round(n).toLocaleString('en-US');

const up = (d = 0) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, ease: EASE, delay: d } });

function L1Card() {
  const { S, D, A, setAgent } = useApp();
  const hi = S.hi || 1, life = hi >= 4;
  const status = hi >= 8 ? ['MarkSmart revised · replenishing at full price', 'ok'] : hi >= 5 ? ['Sent to MarkSmart · awaiting revision', 'blue'] : hi >= 4 ? [(S.ids.length || 7) + ' plans approved · stock moving', 'blue'] : ['First MD in 13 days', 'warn'];
  const rem = unreleasedGroups(S), partial = anyReleased(S) && rem.length > 0;
  if (partial) { status[0] = `Partially Released (+$${committedNet(S).toFixed(1)}K committed · ${rem.map((g) => `+$${g.val.toFixed(1)}K ${g.t === 's2s' ? 'S2S' : g.name} pending`).join(' · ')})`; status[1] = 'warn'; }
  const lstep = hi >= 8 ? 8 : hi >= 5 ? 5 : 4;
  const npass = PLANS.filter((p) => !p.warn).length;
  const pn = sum(PLANS, D.pnet), sn = s2sNet();
  const sa = sum(PLANS, (p) => J[p.id].s2.length), sc = PLANS.filter((p) => J[p.id].s2.length).length, tc = s2sRows().length;
  

  if (S.dis) return (
    <motion.div className="card hl l1" layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
      <div className="l1h"><span className="num">01</span><span className="l1c">Markdown-aware allocation</span></div>
      <div style={{ fontSize: 14 }}>Dismissed: <b>{S.dis}</b>. This feeds later tuning.</div>
      <div><Btn kind="secondary" size="small" onClick={A.restore}>Restore alert</Btn></div>
    </motion.div>
  );

  return (
    <div className="as-wrap" data-card="l1">
      <AlertShell cls="mp" num="01" tag="End-of-Life Inventory" tagIcon={P.tag} status={S.mdReq && !S.ids.length ? `${S.mdReq.ids.length} date extension flags sent to MarkSmart` : life ? status[0] : `First MD in ${DAYS_TO_FIRST} days`} statusCls={S.mdReq && !S.ids.length ? 'blue' : life ? status[1] : 'warn'}
        title="Protect Full-Price Selling" sub="Markdowns land soon. Act now."
        lead={`<b>${STYLE_COLORS_TOTAL} style-colors</b> go on markdown over the next ${PORTFOLIO.horizonWeeks} weeks across all ${PORTFOLIO.stores} stores. About <b>${n0(XPO.before)} units</b> would still be unsold when the markdowns start.`}
        metrics={[['Projected net benefit', `+$${SPEC_MAX.toFixed(1)}K`, 'good'], ['Sell-through', `${PORTFOLIO.baseST}% → ${PORTFOLIO.baseST + PORTFOLIO.fullLiftPts}%`], ['Unsold at markdown', `${n0(XPO.before)} → ${n0(XPO.after)} units`], ['Date extension flagged', `${DATE_EXTENSION_PLANS.length} style-colors`]]}
        callout={`One plan covers stock that is running short and stock that will outlast its markdown: allocation changes, transfers and store expansion now, and <b>${DATE_EXTENSION_PLANS.length} style-colors</b> flagged for a markdown date extension that MarkSmart decides.`}
        footer="Iris · Prepared 12 min ago"
        links={!life && <span className="as-links"><button onClick={A.snooze}>Snooze</button><span>·</span><button onClick={A.dismiss}>Dismiss</button></span>}
        cta={life ? (partial ? 'Review remaining plans' : 'Follow the release') : `Unlock +$${SPEC_MAX.toFixed(1)}K Net Benefit`}
        onCta={() => (life ? (partial ? A.reviewRemaining() : A.go(lstep)) : setAgent('iris'))}
        extra={life && partial ? <button className="as-sec" onClick={() => A.go(lstep)}>View progress</button> : null} />
      {S.disOpen && (
        <motion.div className="mini" style={{ margin: '10px 4px 0' }} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
          <span style={{ fontSize: 12.5, color: 'var(--muted)', alignSelf: 'center' }}>Reason</span>
          {['Not relevant', 'Already handled', 'Plans look wrong'].map((r) => <button key={r} onClick={() => A.disR(r)}>{r}</button>)}
        </motion.div>)}
      {S.snz && <div style={{ fontSize: 12.5, color: 'var(--amb-fg)', margin: '8px 4px 0' }}>Snoozed until tomorrow's Auto Allocation run.</div>}
    </div>
  );
}

export default function Home() {
  return (
    <div className="home">
      <div className="glow" />
      <motion.svg width="68" height="68" viewBox="0 0 24 24" fill="none" stroke="url(#ig)" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"
        initial={{ opacity: 0, scale: 0.4, rotate: -90 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.9, ease: EASE }}>
        <defs><linearGradient id="ig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3B82F6" /><stop offset=".55" stopColor="#8B5CF6" /><stop offset="1" stopColor="#F472B6" /></linearGradient></defs>
        <motion.path d="M12 1.5C12.6 7.8 16.2 11.4 22.5 12 16.2 12.6 12.6 16.2 12 22.5 11.4 16.2 7.8 12.6 1.5 12 7.8 11.4 11.4 7.8 12 1.5Z" animate={{ rotate: [0, 8, 0, -8, 0] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} style={{ transformOrigin: '12px 12px' }} />
      </motion.svg>
      <motion.h1 {...up(0.15)}>
        <span>Good Afternoon <span className="grad">Chris!</span></span>
        <svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="8" fill="#FBBF24" /><g stroke="#F59E0B" strokeWidth="3" strokeLinecap="round"><path d="M20 4v4 M20 32v4 M4 20h4 M32 20h4 M8.7 8.7l2.8 2.8 M28.5 28.5l2.8 2.8 M8.7 31.3l2.8-2.8 M28.5 11.5l2.8-2.8" /></g></svg>
      </motion.h1>
      <motion.p className="sub" {...up(0.25)}>I am Iris, how can I help you today?</motion.p>
      <motion.div style={{ width: 'min(740px,100%)', marginTop: 22 }} {...up(0.35)}><Composer big /></motion.div>
      <motion.div className="sect" {...up(0.45)}>
        <div className="sechead"><span className="l">A DAY IN YOUR ALLOCATION · IRIS HAS PREPARED</span><span className="num" style={{ fontSize: 12.5 }}>1 active</span><span className="rule" /><span className="hide">Hide</span></div>
        <div className="cards" style={{ gridTemplateColumns: 'minmax(300px,560px)', alignItems: 'start' }}><L1Card /></div>
      </motion.div>
    </div>
  );
}
void fmt;
