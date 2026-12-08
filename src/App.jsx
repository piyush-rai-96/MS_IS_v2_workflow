import { useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { Header, Sidebar } from 'impact-ui';
import { useApp } from './store.jsx';
import { STEPS } from './data.js';
import { EASE, Icon, P } from './components/ui.jsx';
import { LeftPanel } from './components/Chat.jsx';
import Home from './views/Home.jsx';
import Workstreams, { Manifest } from './views/Workstreams.jsx';
import Review from './views/Review.jsx';
import Release from './views/Release.jsx';
import { MsAlert, MsDecision } from './views/MarkSmart.jsx';
import MsApp from './views/MsApp.jsx';
import XApp from './views/Excess.jsx';
import DemoGuide, { DemoPill } from './components/DemoGuide.jsx';
import AgentChat from './components/AgentChat.jsx';

const ic = (d) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const routes = [
  { value: 'home', label: 'Home', icon: ic('M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z'), link: '/', children: [] },
  { value: 'plans', label: 'Plans', icon: ic('M7 3h7l4 4v14H7z M14 3v4h4 M10 12h5 M10 16h5'), link: '/plans', isDisabled: true, children: [] },
  { value: 'forecast', label: 'Forecast', icon: ic('M3 17l5-5 4 3 6-7 M3 7h4'), link: '/forecast', isDisabled: true, children: [] },
  { value: 'alerts', label: 'Alerts', icon: ic('M12 3l10 18H2z M12 10v5 M12 18h.01'), link: '/alerts', isDisabled: true, children: [] },
  { value: 'reports', label: 'Reports', icon: ic('M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4'), link: '/reports', isDisabled: true, children: [] },
];

const Y = (s) => (s === 1 ? 'home' : s === 6 || s === 7 ? 'ms' : 'split');

function FlowBar() {
  const { S, A } = useApp();
  return (
    <nav className="flowbar" aria-label="Flow steps">
      <span className="fl">DEMO FLOW</span>
      <LayoutGroup id="flow">
        <div className="fsteps">
          {STEPS.map((s, i) => {
            const n = i + 1, on = S.step === n, done = (S.hi || 1) > n && !on;
            return (
              <button key={s} className={`fs${on ? ' on' : ''}${done ? ' done' : ''}`} aria-current={on ? 'step' : undefined} onClick={() => A.go(n)}>
                {on && <motion.span layoutId="fs-pill" className="fs-bg" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <b>{done ? <Icon d={P.check} size={11} sw={3.2} /> : n}</b><span>{s}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
      <DemoPill />
      <button className="fs-reset" onClick={A.replay}>Reset</button>
      <motion.i className="fprog" initial={false} animate={{ width: ((S.step - 1) / (STEPS.length - 1) * 100) + '%' }} transition={{ duration: 0.6, ease: EASE }} />
    </nav>
  );
}

function RightPane({ setWidth, width }) {
  const { S, A } = useApp();
  const rp = useRef(null);
  const view = S.step === 2 ? <Workstreams rpRef={rp} /> : S.step === 3 ? <Review /> : S.step === 4 ? <Release /> : S.step === 5 ? <MsAlert /> : <MsDecision />;
  return (
    <motion.section className="rp" ref={rp} aria-label="Plans" initial={{ opacity: 0, x: 70 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 70 }} transition={{ duration: 0.5, ease: EASE }}>
      {S.step === 2 && (
        <div className="wsbar">
          <b>Decision workspace</b>
          <div className="wsw" role="group" aria-label="Layout">
            {[['Chat wider', 640], ['Balanced', 470], ['Report wider', 340]].map(([l, v]) => (
              <button key={l} className={Math.abs(width - v) < 40 ? 'on' : ''} onClick={() => setWidth(v)}>{l}</button>))}
          </div>
          <button className="wsx" onClick={A.closeWorkspace} aria-label="Close workspace, keep the conversation"><Icon d="M5 5l14 14 M19 5L5 19" size={15} sw={2.2} />Close</button>
        </div>)}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={S.step} className="rpin" initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.32, ease: EASE }}>
          {view}
        </motion.div>
      </AnimatePresence>
    </motion.section>
  );
}

function Divider({ splitRef, setWidth, setDrag, width }) {
  const down = (e) => {
    e.preventDefault(); setDrag(true);
    const move = (ev) => { const l = splitRef.current.getBoundingClientRect().left; setWidth(Math.max(320, Math.min(760, ev.clientX - l))); };
    const up = () => { setDrag(false); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  return (
    <div className="vdiv" role="separator" aria-orientation="vertical" aria-label="Drag to resize chat and report" tabIndex={0} onPointerDown={down} onDoubleClick={() => setWidth(470)}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') setWidth(Math.max(320, width - 30)); if (e.key === 'ArrowRight') setWidth(Math.min(760, width + 30)); }}>
      <i />
    </div>
  );
}

function AppSwitch() {
  const { appSwitch } = useApp();
  const toMs = appSwitch && appSwitch.to === 'MarkSmart';
  const tile = (ms) => (<div className={`appsw-tile ${ms ? 'ms' : 'iris'}`}><Icon d={ms ? P.tag : P.star} size={30} sw={1.8} /></div>);
  return (
    <AnimatePresence>
      {appSwitch && (
        <motion.div key={appSwitch.to} className="appsw" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          <motion.div className="appsw-card" initial={{ scale: 0.9, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }} transition={{ type: 'spring', stiffness: 240, damping: 24 }}>
            <div className="appsw-row">
              {tile(!toMs)}
              <div className="appsw-line"><motion.i initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.3, ease: 'easeInOut' }} /></div>
              <motion.div initial={{ scale: 0.6, opacity: 0.3 }} animate={{ scale: 1.1, opacity: 1 }} transition={{ delay: 0.55, type: 'spring', stiffness: 300, damping: 14 }}>{tile(toMs)}</motion.div>
            </div>
            <b>{toMs ? 'Opening MarkSmart' : 'Back to Iris'}</b>
            <span>{appSwitch.sub}</span>
          </motion.div>
        </motion.div>)}
    </AnimatePresence>
  );
}

function Celebrate() {
  const { celebrate } = useApp();
  return (
    <AnimatePresence>
      {celebrate && (
        <motion.div key={celebrate.id} className="celebrate" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <motion.div className="cel-card" initial={{ scale: 0.8, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
            <div className="cel-ring">
              {[0, 1, 2].map((i) => <motion.span key={i} className="cel-wave" initial={{ scale: 0.6, opacity: 0.55 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ duration: 1.4, delay: i * 0.25, ease: 'easeOut' }} />)}
              <svg width="64" height="64" viewBox="0 0 64 64"><motion.circle cx="32" cy="32" r="28" fill="none" stroke="#16A34A" strokeWidth="4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} />
                <motion.path d="M20 33l8 8 16-18" fill="none" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.4 }} /></svg>
            </div>
            <b>{celebrate.publish ? 'Strategies published' : 'Releasing stock'}</b>
            <span>{celebrate.publish ? 'Old strategies are retired and the new ones are active.' : `${celebrate.n} plans committed. Recomputing ST% next.`}</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  const { S, A, toast, xf, setXf, agent, setAgent } = useApp();
  const [open, setOpen] = useState(false);
  const [lpW, setLpW] = useState(470);
  const [drag, setDrag] = useState(false);
  const splitRef = useRef(null);
  const ms = S.step === 6 || S.step === 7, v = Y(S.step);
  return (
    <>
      <Sidebar isOpen={open} setIsOpen={setOpen} handleClose={() => setOpen((p) => !p)} routes={routes} actionRoutes={[]} parentActive="home" childActive="" handleParentRouteChange={() => { setXf(null); setAgent(null); A.go(1); }} handleChildRouteChange={() => {}} />
      <Header title={ms || agent === 'ms' || (xf && xf.app === 'ms') ? 'MarkSmart' : 'InventorySMART'} userName="Chris" showNotificationIcon notificationIndicator={S.step <= 2} showHelpIcon showMessageIcon showChatBotIcon avatarType="withoutPicture" avatarProps={{ label: 'Chris' }}
        dropMenuOptions={[{ label: 'Profile', onClick: () => {} }, { label: 'Logout', onClick: () => {} }]} handleLogoClick={() => { setXf(null); setAgent(null); A.go(1); }} handleNotificationClick={() => A.go(2)} handleChatBotClick={() => A.go(1)} />
      <div className="stage">
        {agent ? <AgentChat key={agent} kind={agent} onBack={() => setAgent(null)} /> : xf ? <XApp /> : <>
        <FlowBar />
        <div className={`frame${ms ? ' ms-theme' : ''}`}>
          {!ms && S.step > 1 && (
            <motion.div className="phead" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <Icon d={P.star} size={26} sw={1.6} style={{ color: '#6D5BF0' }} /><span className="t">Ask Iris</span><div className="sp" />
              <button className="sq" aria-label="Back to Iris home" onClick={() => A.go(1)}><Icon d="M5 5l14 14 M19 5L5 19" size={18} sw={2} /></button>
            </motion.div>)}
          <main id="view">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={v} className={v === 'home' ? 'v-home' : 'v-fill'} initial={{ opacity: 0, y: 18, scale: 0.995 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35, ease: EASE }}>
                {v === 'home' ? <Home /> : v === 'ms'
                  ? <MsApp />
                  : <div className="split" ref={splitRef}><LeftPanel wide={S.step === 2 && !S.wsOpen} width={lpW} instant={drag} />{!(S.step === 2 && !S.wsOpen) && <Divider splitRef={splitRef} setWidth={setLpW} setDrag={setDrag} width={lpW} />}<AnimatePresence initial={false}>{!(S.step === 2 && !S.wsOpen) && <RightPane key="rp" setWidth={setLpW} width={lpW} />}</AnimatePresence></div>}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
        </>}
      </div>
      <AnimatePresence>
        {toast && <motion.div key={toast.id} className={`toast ${toast.tone}`} initial={{ opacity: 0, y: 24, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.3, ease: EASE }}><Icon d={P.check} size={16} sw={3} />{toast.msg}</motion.div>}
      </AnimatePresence>
      <Manifest />
      <Celebrate />
      <AppSwitch />
      {!xf && !agent && <DemoGuide />}
    </>
  );
}
