import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../store.jsx';
import { CASES, EXT_ROWS, OVERALL_STRIP, SECTIONS, SEC_STYLES } from '../report.js';
import { Btn, EASE, Icon, P } from './ui.jsx';

/* one layout for every group: header, before → after metrics, expandable style-colors */
function Section({ id, compact, startOpen }) {
  const s = SECTIONS[id];
  const [variant, setVariant] = useState('with');
  const [open, setOpen] = useState(!!startOpen);
  const ext = id === 'withExt';
  const rows = ext ? EXT_ROWS.map((r) => [r[0], variant === 'with' ? r[1] : r[2], r[3]]) : s.rows.map((r) => [r[0], r[1], r[2]]);
  const head = ext ? (variant === 'with' ? '+$22.0K' : '+$18.4K') : s.head;
  const list = SEC_STYLES[id];
  const stop = (e) => e.stopPropagation();
  return (
    <div className="rsec" style={{ '--c': s.color }} onClick={stop}>
      <div className="rsec-h">
        <span className="osn">{s.n}</span>
        <div className="tt"><h4>{s.title}</h4><p>{s.sub}</p></div>
        <AnimatePresence mode="wait" initial={false}><motion.b key={head} className="rsec-v" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>{head}</motion.b></AnimatePresence>
      </div>
      {ext && !compact && (
        <div className="rtoggle" role="group" aria-label="Store expansion view">
          {[['with', 'With the 6 new stores'], ['without', 'Existing stores only']].map(([v, l]) => (
            <button key={v} className={variant === v ? 'on' : ''} aria-pressed={variant === v} onClick={() => setVariant(v)}>
              {variant === v && <motion.span layoutId={`rt-${id}`} className="rt-bg" transition={{ type: 'spring', stiffness: 460, damping: 36 }} />}<span>{l}</span>
            </button>))}
        </div>)}
      {!compact && (
        <div className="rkpis">
          {rows.map((r, i) => (
            <div className="rk" key={r[0]}>
              <span>{r[0]}</span>
              <AnimatePresence mode="wait" initial={false}><motion.b key={r[1]} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, delay: i * 0.015 }}>{r[1]}</motion.b></AnimatePresence>
              <small>{r[2]}</small>
            </div>))}
        </div>)}
      {!compact && (
        <>
          <button className="rmore" aria-expanded={open} onClick={() => setOpen(!open)}>
            <Icon d={P.chev} size={13} sw={2.4} style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .2s' }} />{open ? 'Hide' : 'View'} the {list.length} style-colors behind this
          </button>
          <AnimatePresence initial={false}>
            {open && (
              <motion.div key="l" className="rlist" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} style={{ overflow: 'hidden' }}>
                {list.map((x) => (
                  <div className="rl" key={x[0]}>
                    <b>{x[0]}</b><span className={x[4] ? 'warn' : ''}>{x[1]}</span>
                    <em>+${(ext && variant === 'without' ? x[3] : x[2]).toFixed(1)}K</em>
                  </div>))}
              </motion.div>)}
          </AnimatePresence>
        </>)}
    </div>
  );
}

export default function ReportCard() {
  const { S, A } = useApp();
  const c = S.entry, cfg = CASES[c];
  const [more, setMore] = useState(false);
  const open = () => A.openWorkspace();
  return (
    <motion.div className={`rcard${S.wsOpen ? ' compact' : ''}`} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
      <div className="rcard-top">
        <span className="reyebrow">{c === 'all' ? 'TODAY’S RUN · BEFORE → AFTER' : 'BEFORE → AFTER · ' + SECTIONS[c].title.toUpperCase()}</span>
        <span className="rhint">Expand anything to see the detail</span>
      </div>
      {c === 'all' ? (
        <>
          <div className="rstrip">
            {OVERALL_STRIP.map((k, i) => <motion.div key={k[0]} className={`rs${i === 6 ? ' hero' : ''}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.06 }}><span>{k[0]}</span><b>{k[1]}</b><small>{k[2]}</small></motion.div>)}
          </div>
          {['noExt', 'withExt', 's2s'].map((id) => <Section key={id} id={id} />)}
          <div className="rfoot"><span>1 style-color (Slate Merino Polo) is kept on standard allocation because its margin gain is small.</span></div>
        </>
      ) : (
        <>
          <Section id={c} startOpen />
          <button className="rmore" aria-expanded={more} onClick={() => setMore(!more)}>
            <Icon d={P.chev} size={13} sw={2.4} style={{ transform: more ? 'rotate(90deg)' : 'none', transition: 'transform .2s' }} />{cfg.more} · Show all 3
          </button>
          <AnimatePresence initial={false}>
            {more && <motion.div key="m" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }} className="rothers">
              {cfg.others.map((id) => <Section key={id} id={id} compact />)}
            </motion.div>}
          </AnimatePresence>
        </>
      )}
      <div className="rcard-cta">
        <Btn onClick={open}>{cfg.btn}</Btn>
      </div>
    </motion.div>
  );
}
