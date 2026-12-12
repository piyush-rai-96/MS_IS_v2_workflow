import { motion } from 'framer-motion';
import { useApp } from '../store.jsx';
import { TRACKS, cartSummary, heldGroups, k, trackMax, trackStatus } from '../data.js';
import { Btn, EASE, Num, Pill } from './ui.jsx';

const NAMES = { noExt: 'Existing-store plans', withExt: 'Store-expansion plans', s2s: 'Store transfers' };
const SUB = { noExt: '4 style-colors · no new stores', withExt: '5 style-colors · with the 6 new stores', s2s: '10 transfers · separate approval' };
const COLOR = { noExt: 'var(--primary)', withExt: 'var(--pur-solid)', s2s: '#0D9488' };

/* one living summary of what is staged; it updates in place, never repeats in the thread */
export default function SelectionCard() {
  const { S, A } = useApp();
  const m = cartSummary(S), held = heldGroups(S).length;
  return (
    <motion.div className="selcard" layout="position" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="sel-h"><b>Your selection</b><span className="live"><i />Live</span><span className="sel-sub">Switch a group on or off. Nothing is finalized until you confirm.</span></div>
      <div className="sel-rows">
        {Object.keys(TRACKS).map((t) => {
          const st = trackStatus(S, t), locked = st[0].startsWith('Released'), on = !['Held', 'Pending review'].includes(st[0]) && !locked;
          const toggle = () => A.cart(on ? t + ':skip' : t === 'withExt' ? 'withExt:allWith' : t + ':all', null, { silent: true });
          return (
            <div key={t} className={`sel-r${on ? ' on' : ''}`} style={{ '--c': COLOR[t] }}>
              <button className="swt" role="switch" aria-checked={on} aria-label={NAMES[t]} disabled={locked} onClick={toggle}><motion.i layout transition={{ type: 'spring', stiffness: 500, damping: 34 }} /></button>
              <div className="sel-t"><b>{NAMES[t]}</b><small>{SUB[t]}</small></div>
              <div className="sel-v">{on || locked ? <Pill c={st[1]}>{st[0]}</Pill> : <span className="sel-held">Held · +${trackMax(t).toFixed(1)}K left in queue</span>}</div>
            </div>);
        })}
      </div>
      <div className="sel-f">
        <div className="sel-kpi"><small>STYLE-COLORS</small><b><Num value={m.unique} /> of 12</b></div>
        <div className="sel-kpi"><small>NET MARGIN</small><b style={{ color: 'var(--grn-fg)' }}><Num value={m.net} format={k} /></b></div>
        <div className="sel-kpi"><small>SELL-THROUGH</small><b>54.0% → <Num value={m.st} format={(v) => v.toFixed(1) + '%'} /></b></div>
        <div className="sel-act">
          <Btn size="small" kind="secondary" onClick={A.openWorkspace}>Review details</Btn>
          <Btn size="small" onClick={A.release} disabled={!m.any}>Finalize selection →</Btn>
        </div>
      </div>
      {!m.any && <div className="sel-warn">0 workstreams staged. Switch on at least one group to finalize.</div>}
      {m.any && held > 0 && <div className="sel-note">Anything held stays in the queue until the 6 PM cutoff and can be released in a second pass.</div>}
    </motion.div>
  );
}
