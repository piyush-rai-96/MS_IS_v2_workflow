import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { planUnits, CAPACITY } from './data.js';
import { FULL_Q, ACTION_Q, ACTION_LEAD, OPEN_Q, OPEN_A, SCEN, MSA } from './report.js';
import { AAS, NOEXT, WITHEXT, S2SIDS, ORD, PLANS, TR, TRACKS, PRESETS, answer, applyCart, recommend, effST, heldGroups, committedNet, cartSummary, itemVal, trackMax, planNet, derive, fresh, fmt, k, nameOf, s2sCount, s2sNet, s2sRows, sum, u3, byId, trackStatus } from './data.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

let uid = 1;
const clone = (s) => structuredClone(s);

function doApprove(s, ids, all) { s.approved = true; s.ids = ids; s.approveAll = !!all; s.t = 0; }
const GNAME = { noExt: 'Existing-store plans', withExt: 'Store-expansion plans', s2s: 'Store transfers' };
function buildCard(S2, kind, title, lead, note) {
  const sm = cartSummary(S2);
  const segs = ['noExt', 'withExt', 's2s'].map((t) => {
    const ids = TRACKS[t].ids.filter((id) => S2.cart[t][id]);
    return { t, name: GNAME[t], on: ids.length > 0, full: ids.length === TRACKS[t].ids.length, val: sum(ids, (id) => itemVal(S2, t, id)), max: trackMax(t) };
  });
  const watch = [];
  const capLine = (id) => { const c = CAPACITY.find((x) => x.planId === id); return `${nameOf(id)} is ${c.units} units over capacity at Store ${c.store}`; };
  if (S2.cart.noExt.alpine) watch.push(capLine('alpine'));
  if (S2.cart.withExt.atlas) watch.push(capLine('atlas'));
  return { kind, title, lead, note, segs, watch, unique: sm.unique, net: sm.net, max: sm.max, st: sm.st };
}

function commit(n) {
  const sm = cartSummary(n);
  n.eff = {}; sm.batchIds.forEach((id) => { n.eff[id] = effST(n, byId(id)); });
  const parts = [];
  if (sm.sNo.length) parts.push(sm.sNo.length === 4 ? 'the existing-store plans' : `${sm.sNo.length} existing-store plans`);
  if (sm.sWith.length) parts.push(`the store-expansion plans (${sm.sWith.every((p) => n.cart.extMode[p.id] === 'without') ? 'without the new stores' : 'with the new stores'})`);
  if (sm.sS.length) parts.push(sm.sS.length === 4 ? 'the store transfers' : `${sm.transfers} store transfers`);
  n.batchLabel = { text: parts.join(' + '), net: sm.net };
  const held = heldGroups(n);
  n.final = {
    pass: n.pass, net: sm.net, unique: sm.unique, st: sm.st, segs: buildCard(n, '', '', '', '').segs,
    items: [
      ...(sm.sNo.length ? [{ name: 'Existing-store plans', detail: `${sm.sNo.length} style-colors · no new stores`, val: sum(sm.sNo, (p) => itemVal(n, 'noExt', p.id)) }] : []),
      ...(sm.sWith.length ? [{ name: 'Store-expansion plans', detail: `${sm.sWith.length} style-colors · ${sm.sWith.every((p) => n.cart.extMode[p.id] === 'without') ? 'existing stores only' : sm.stores + ' new stores'}`, val: sum(sm.sWith, (p) => itemVal(n, 'withExt', p.id)) }] : []),
      ...(sm.sS.length ? [{ name: 'Store transfers', detail: `${sm.transfers} transfers · ${sum(sm.sS, u3)} units`, val: sum(sm.sS, (p) => itemVal(n, 's2s', p.id)) }] : []),
    ],
    held: held.map((g) => ({ name: TRACKS[g.t].name, detail: `${g.n} ${g.unit}`, val: g.val })),
  };
  n.batch = { aa: { n: sm.plans, units: sum(sm.sNo, (p) => planUnits(p, 'without')) + sum(sm.sWith, (p) => planUnits(p, n.cart.extMode[p.id] === 'without' ? 'without' : 'with')) }, s2s: { n: sm.transfers, units: sum(sm.sS, u3) } };
  [['noExt', sm.sNo], ['withExt', sm.sWith], ['s2s', sm.sS]].forEach(([t, ps]) => ps.forEach((p) => { n.released[t][p.id] = true; }));
  n.s2sOk = Object.values(n.cart.s2s).some(Boolean); n.stdOk = true; n.manifest = false; n.rep = 'idle'; n.msView = 'home'; n.msLoaded = false; n.msCanvas = false; n.msSel = null; n.sent = null; n.affOpen = false; n.strat = {}; n.pub = null; n.msx = []; n.oa = null;
  doApprove(n, sm.batchIds, false);
}
const kf = (x) => '+$' + x.toFixed(1) + 'K';
function cartMsg(type, arg, S2) {
  const sm = cartSummary(S2), [track, what] = type.split(':');
  let a;
  if (track === 'preset') a = `Applied the ${PRESETS.find((p) => p.id === what).label.replace('✦ ', '')} scope: ${sm.unique} unique style-colors impacted.`;
  else if (track === 'solo') a = `Staged only ${TRACKS[what].name}; the other two workstreams are held on standard allocation.`;
  else if (what === 'skip') a = track === 'noExt' ? 'Held the No-Expansion plans, so those 4 stay on standard allocation.' : track === 'withExt' ? 'Held the With-Expansion plans, so those 5 stay on standard allocation.' : 'Held the S2S transfers, so stock stays where it is and sources keep their markdown.';
  else if (what === 'row') a = `Updated: ${arg.v ? 'included' : 'moved to standard'} ${nameOf(arg.id)}.`;
  else if (what === 'mode') a = `Updated: ${nameOf(arg.id)} now runs ${arg.m === 'with' ? 'with' : 'without'} store expansion.`;
  else if (track === 'noExt') { const k2 = sm.sNo.length, held = NOEXT.filter((id) => !S2.cart.noExt[id]).map(nameOf); a = `Updated: Included ${k2} of 4 No-Expansion plans (${kf(sum(sm.sNo, (p) => planNet(p, 'without')))})${held.length ? ' and held ' + held.join(', ') + (held.includes('Alpine Fleece Vest') ? ' due to its +12u Store 0213 capacity warning' : '') : ''}.`; }
  else if (track === 'withExt') a = `Updated: Included all ${sm.sWith.length} With-Expansion plans ${what === 'allWithout' ? 'without' : 'with'} store expansion, ${what === 'allWithout' ? 'so no new stores are added' : `adding ${sm.stores} new stores`}.`;
  else a = `Updated: Approved all ${sm.transfers} S2S transfers across ${sm.sS.length} style-colors, moving ${sm.sS.reduce((x, p) => x + u3(p), 0)} units to full-price stores.`;
  return `${a} Your Combined Release Summary is updated on the right: ${kf(sm.net)} of ${kf(sm.max)} max.`;
}
const S_WS = (s) => s.wsOpen;
function doGo(s, n) {
  if (n === 2 && !s.entryInit) { s.entryInit = true; s.entry = 'all'; applyCart(s, 'preset:full'); }
  const D = derive(s);
  if (n >= 4 && !s.approved && !s.mdReq) {
    if (!cartSummary(s).any) recommend(s);
    commit(s);
  }
  if (n === 6 && !s.msSel) { s.msSel = {}; derive(s).approvedPlans().forEach((p) => { s.msSel[p.id] = true; }); s.msView = 'home'; s.msLoaded = false; }
  if (n === 7 && !s.sent) { s.sent = derive(s).approvedPlans().map((p) => p.id); s.oa = s.oa || {}; }
  if (n === 7) { s.msView = 'chat'; s.msLoaded = true; s.msCanvas = true; }
  if (n >= 5) s.t = 999;
  if (n >= 8 && !s.pub) { s.oa = s.oa || {}; derive(s).approvedPlans().forEach((p) => { if (s.oa[p.id] === undefined) s.oa[p.id] = p.own; }); }
  if (n === 4 && s.t >= 999 && s.approved && s.step < 4) s.t = 0;
  s.step = n; s.hi = Math.max(s.hi || 1, n); s.vis[n] = 1;
  if (n === 5) s.snd = 0;
}

const BKI = {
  aa: ['Show the Markdown-aware plans', 'Work top-down. Harbor and Ridge are clean, Atlas needs its capacity call first. The stores added carry the lowest confidence, so check those inside each style-color before you approve.'],
  std: ['Show the no-change plans', 'No money decision here. The only style-color here is Slate Merino Polo: its margin gain after cost is below your minimum, so Iris leaves it on standard allocation and re-checks it in the next run.'],
};
function bkInsight(b) {
  if (b === 's2s') {
    const ps = s2sRows(), top = ps.slice().sort((x, y) => (y.net * u3(y)) / y.units - (x.net * u3(x)) / x.units)[0];
    return ['Show the S2S transfers', `Cost is low next to benefit, and the stock is already in stores, so it lands faster than a new allocation. ${top.n1} is the largest. Approve these after the plans so source positions are final. Each style-color can be unticked.`];
  }
  return BKI[b];
}

export function AppProvider({ children }) {
  const [S, setS] = useState(fresh);
  const [toast, setToast] = useState(null);
  const [celebrate, setCelebrate] = useState(null);
  const [appSwitch, setAppSwitch] = useState(null);
  const [demo, setDemo] = useState({ on: true, open: false });
  const [xf, setXf] = useState(null);
  const [agent, setAgent] = useState(null);
  const [agentAuto, setAgentAuto] = useState(false);
  const ref = useRef(S); ref.current = S;
  const D = useMemo(() => derive(S), [S]);

  const upd = useCallback((fn) => setS((s) => { const n = clone(s); fn(n); return n; }), []);

  const say = useCallback((msg, tone = 'ok') => {
    const id = uid++; setToast({ id, msg, tone });
    setTimeout(() => setToast((t) => (t && t.id === id ? null : t)), 2800);
  }, []);

  /* chat entries: question lands at once, answer after a short "typing" beat */
  const pushQA = useCallback((step, q, a, o) => {
    const opt = o === true ? { instant: true } : o || {};
    const id = uid++;
    upd((s) => {
      const arr = (s.extra[step] = s.extra[step] || []);
      if (opt.key) { const i = arr.findIndex((e) => e.key === opt.key); if (i >= 0) arr.splice(i, 1); }
      arr.push({ id, q, a, card: opt.card, key: opt.key, load: opt.load, pending: !opt.instant });
    });
    if (!opt.instant) setTimeout(() => upd((s) => { const e = (s.extra[step] || []).find((x) => x.id === id); if (e) e.pending = false; }), opt.ms || 1100);
  }, [upd]);

  const flashQ = (id) => setTimeout(() => {
    const el = document.querySelector(`[data-qid="${id}"]`); if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('qflash'); void el.offsetWidth; el.classList.add('qflash');
  }, 60);

  const GN = { noExt: 'the existing-store plans', withExt: 'the store-expansion plans', s2s: 'the store transfers' };
  const actionReply = (type, S2) => {
    const sm = cartSummary(S2), hg = heldGroups(S2);
    const kf2 = (x) => '+$' + x.toFixed(1) + 'K';
    const a = sm.any ? `That puts <b>${sm.unique} of 12 style-colors</b> in play for <b>${kf2(sm.net)}</b> of ${kf2(sm.max)}, taking pre-markdown sell-through from 54.0% to <b>${sm.st.toFixed(1)}%</b>.` : 'Nothing is staged right now, so nothing will move. Switch on at least one group when you are ready.';
    const b = hg.length ? ` Still on standard allocation: ${hg.map((g) => `${GN[g.t]} (+$${g.val.toFixed(1)}K)`).join(', ')}. They stay in the queue until the 6 PM cutoff.` : ' All three groups are in, so nothing is left behind.';
    return `${ACTION_LEAD[type] || 'Done.'} ${a}${b}`;
  };

  const A = useMemo(() => {
    const go = (n) => upd((s) => doGo(s, n));
    const act = {
      go,
      cart: (type, arg, o = {}) => {
        const cur = ref.current, nx = clone(cur); applyCart(nx, type, arg);
        const track = type.split(':')[0], what = type.split(':')[1], step = cur.step === 3 ? 3 : 2;
        upd((n) => { applyCart(n, type, arg); n.scrollTo = { i: (TR[track] || [0, 0])[1], nonce: uid++, scroll: !o.silent && step === 2 && S_WS(cur) && TR[track] && what !== 'row' && what !== 'mode' }; });
        if (!o.silent && what !== 'row' && what !== 'mode' && ACTION_Q[type]) pushQA(step, ACTION_Q[type], null, { key: 'act:' + type, load: 'Recalculating margin and sell-through for your selection…', card: buildCard(nx, 'SELECTION UPDATED', ACTION_Q[type], ACTION_LEAD[type] || 'Done.', heldGroups(nx).length ? 'Anything held stays in the queue until the 6 PM cutoff.' : 'All three groups are in, so nothing is left behind.') });
      },
      release: (force) => {
        const s = ref.current, sm = cartSummary(s); if (!sm.any) { say('0 workstreams staged — select at least 1 track to release', 'warn'); return; }
        if (force !== true && heldGroups(s).length) { upd((n) => { n.manifest = true; }); return; }
        upd((n) => { commit(n); });
        setCelebrate({ id: uid++, n: sm.batchIds.length, s2s: sm.transfers });
        setTimeout(() => { upd((n) => { doGo(n, 4); }); }, 1250);
        setTimeout(() => setCelebrate(null), 2000);
      },
      closeManifest: () => upd((n) => { n.manifest = false; }),
      reviewRemaining: () => upd((n) => {
        n.approved = false; n.ids = []; n.t = 0; n.oa = null; n.snd = undefined; n.eff = {}; n.pass += 1; n.step = 2; n.vis[2] = 1; n.hi = Math.max(n.hi, 4); n.wsOpen = true; n.entryLoaded = true; n.entryInit = true; n.rep = 'idle'; n.msView = 'home'; n.msLoaded = false; n.msCanvas = false; n.msSel = null; n.sent = null; n.affOpen = false; n.strat = {}; n.pub = null; n.msx = [];
      }),
      openMS: () => {
        const n = derive(ref.current).approvedPlans().length;
        setAppSwitch({ to: 'MarkSmart', sub: `Carrying over ${n} style-colors with updated average sell-through` });
        setTimeout(() => upd((x) => { x.msCanvas = false; doGo(x, 6); x.msView = 'home'; x.msLoaded = false; }), 1500);
        setTimeout(() => setAppSwitch(null), 1950);
      },
      backToIris: () => {
        setAppSwitch({ to: 'Iris', sub: 'Strategies are updated. Iris reads the new versions in the next run' });
        setTimeout(() => upd((x) => { doGo(x, 8); }), 1300);
        setTimeout(() => setAppSwitch(null), 1750);
      },
      msOpenChat: () => upd((n) => { n.msView = 'chat'; n.msLoaded = false; n.msCanvas = false; n.msNonce += 1; n.msx = []; }),
      msCanvas: (v) => upd((n) => { n.msCanvas = v; }),
      msToggle: (id) => upd((n) => { n.msSel = n.msSel || {}; n.msSel[id] = !n.msSel[id]; }),
      msSelect: (mode) => upd((n) => { const agree = (p) => p.dec === (p.rec === 'Delay markdown' ? 'delay' : 'depth'); n.msSel = {}; derive(n).approvedPlans().forEach((p) => { n.msSel[p.id] = mode === 'all' || (mode === 'agree' && agree(p)); }); }),
      msSend: () => upd((n) => { n.sent = derive(n).approvedPlans().filter((p) => n.msSel && n.msSel[p.id]).map((p) => p.id); n.oa = {}; n.affOpen = false; n.pub = null; doGo(n, 7); }),
      msAffected: (v) => upd((n) => { n.affOpen = v; }),
      msStrat: (id, c) => upd((n) => { n.strat[id] = c; }),
      msStratAll: (c) => upd((n) => { Object.keys(n.oa || {}).forEach((id) => { if (n.oa[id] === true) n.strat[id] = c; }); }),
      msPublish: (o) => {
        upd((n) => {
          const ap = derive(n).approvedPlans().filter((p) => n.oa && n.oa[p.id] === true);
          const items = ap.map((p) => { const choice = n.strat[p.id] || 'new', idx = PLANS.findIndex((x) => x.id === p.id) + 1; return { id: p.id, name: p.n1 + ' · ' + p.n2, choice, oldId: 'MS-' + (2000 + idx), newId: choice === 'new' ? 'MS-' + (3000 + idx) : choice === 'update' ? 'MS-' + (2000 + idx) : null, orig: p.orig, rev: p.rev }; });
          items.forEach((x) => { if (x.choice === 'keep') n.oa[x.id] = false; });
          n.pub = { at: '30 Nov, 4:12 PM', items }; n.affOpen = false;
        });
        if (!(o && o.quiet)) { setCelebrate({ id: uid++, n: 0, publish: true }); setTimeout(() => setCelebrate(null), 1700); }
      },
      /* unified agent chat: execute what the user confirmed, using the same state the guided flow uses */
      /* spec: the cart to commit, the per-style outcome to show MarkSmart, and the total from the style-level model */
      agentCommit: (spec) => { if (ref.current.approved) return; upd((n) => { n.cart.noExt = {}; n.cart.withExt = {}; n.cart.s2s = {}; spec.cart.noExt.forEach((id) => { n.cart.noExt[id] = true; n.cart.extMode[id] = 'without'; }); spec.cart.withExt.forEach((id) => { n.cart.withExt[id] = true; n.cart.extMode[id] = 'with'; }); spec.cart.s2s.forEach((id) => { n.cart.s2s[id] = true; }); doGo(n, 4); n.t = 999; Object.keys(spec.eff).forEach((id) => { n.eff[id] = { ...(n.eff[id] || {}), ...spec.eff[id] }; }); n.ids = spec.ids; n.batch = spec.batch; n.batchLabel = spec.label; if (n.final) { n.final.st = spec.st; n.final.net = spec.net; n.final.unique = spec.ids.length; n.final.items = spec.items; n.final.held = spec.held; } n.mdReq = spec.req; }); },
      agentMdReq: (req) => upd((n) => { n.mdReq = req; }),
      agentMsRun: (ids) => upd((n) => { n.msSel = {}; ids.forEach((id) => { n.msSel[id] = true; }); n.sent = ids; n.oa = {}; ids.forEach((id) => { n.oa[id] = true; }); n.affOpen = false; n.pub = null; doGo(n, 7); n.msView = 'chat'; n.msCanvas = false; }),
      msAsk: (q) => upd((n) => { if (n.msView === 'home') { n.msView = 'chat'; n.msLoaded = true; } n.msx.push({ id: uid++, q: q.replace(/</g, '&lt;'), a: MSA[q] || 'In this prototype I answer the suggested prompts. Pick one from the list.' }); }),
      replay: () => { setS(fresh()); setCelebrate(null); setXf(null); setAgent(null); },
      approve: () => act.release(),
      approvePassing: () => { upd((n) => { NOEXT.forEach((id) => { n.cart.noExt[id] = id !== 'alpine'; }); WITHEXT.forEach((id) => { n.cart.withExt[id] = id !== 'atlas'; }); }); act.release(); },
      reject: () => upd((n) => { NOEXT.forEach((id) => { n.cart.noExt[id] = false; }); WITHEXT.forEach((id) => { n.cart.withExt[id] = false; }); }),
      toggle: (id, c) => act.cart(NOEXT.includes(id) ? 'noExt:row' : 'withExt:row', { id, v: c }, { silent: true }),
      aaSel: (name, c) => upd((n) => { AAS.forEach((a) => { if (a[0] === name) a[1].forEach((id) => { (NOEXT.includes(id) ? n.cart.noExt : n.cart.withExt)[id] = c; }); }); }),
      inc: (b, id, c) => { if (b === 'ext') upd((n) => { n.cart.extMode[id] = c ? 'with' : 'without'; }); else act.cart('s2s:row', { id, v: c }, { silent: true }); },
      expand: (id) => upd((n) => { n.open = n.open === id ? null : id; }),
      aaOpen: (name) => upd((n) => { n.aaOpen[name] = !n.aaOpen[name]; }),
      warn: (id, v) => upd((n) => { n.warn[id] = n.warn[id] === v ? null : v; }),
      delay: (id) => upd((n) => { n.delay[id] = !n.delay[id]; }),
      skip: () => upd((n) => { n.t = 999; }),
      oa: (id, v) => upd((n) => { n.oa = n.oa || {}; n.oa[id] = n.oa[id] === v ? undefined : v; }),
      oaAll: (v) => upd((n) => { n.oa = n.oa || {}; derive(n).approvedPlans().filter((p) => !n.sent || n.sent.includes(p.id)).forEach((p) => { n.oa[p.id] = v === 'x' ? undefined : v === '1'; }); }),
      snooze: () => upd((n) => { n.snz = !n.snz; }),
      dismiss: () => upd((n) => { n.disOpen = !n.disOpen; }),
      disR: (r) => upd((n) => { n.dis = r; n.disOpen = false; }),
      restore: () => upd((n) => { n.dis = null; }),
      door: (b) => {
        const x = ref.current.step === 2 && !ref.current.bkSeen[b] ? bkInsight(b) : null;
        upd((n) => { n.bk = b; if (x) n.bkSeen[b] = 1; doGo(n, 3); });
        if (x) pushQA(3, x[0], x[1], true);
      },
      doorAa: (mode) => upd((n) => { n.bk = 'aa'; n.aaMode = mode; AAS.forEach((a) => { n.aaOpen[a[0]] = true; }); doGo(n, 3); }),
      bk: (b) => {
        const x = !ref.current.bkSeen[b] ? bkInsight(b) : null;
        upd((n) => { n.bkSeen[b] = 1; n.bk = b; });
        if (x) pushQA(3, x[0], x[1]);
      },
      s2sApprove: () => act.cart('s2s:all', null, { label: 'Approve all S2S transfers' }),
      s2sReject: () => act.cart('s2s:skip', null, { label: 'Reject transfers' }),
      chip: (q) => {
        const st = ref.current.step;
        const sc = SCEN.find((x) => x.q === q);
        if (sc) {
          const nx = clone(ref.current); applyCart(nx, sc.type);
          upd((n) => { applyCart(n, sc.type); });
          pushQA(st, q, null, { key: 'scn:' + sc.type, load: 'Re-running the numbers for that combination…', card: buildCard(nx, 'SCENARIO STAGED', sc.title, 'Done, I staged ' + sc.lead + '.', sc.tradeoff) });
          return;
        }
        const had = (ref.current.extra[st] || []).find((e) => e.q === q);
        if (had) { flashQ(had.id); return; }
        if (q === FULL_Q) {
          const nx = clone(ref.current); applyCart(nx, 'preset:full');
          upd((n) => { n.entry = 'all'; applyCart(n, 'preset:full'); });
          pushQA(st, q, null, { key: 'full', load: 'Pulling the full picture together…', card: buildCard(nx, 'SCENARIO STAGED', 'All three groups together', 'Here is the full picture: all three groups are staged.', 'Nothing is left in the queue, and nothing is finalized until you confirm.') });
          return;
        }
        pushQA(st, q, answer(q, derive(ref.current)), { load: 'Looking at today’s run…' });
      },
      openEntry: (c) => upd((n) => {
        n.entry = c; n.entryLoaded = false; n.entryNonce += 1; n.wsOpen = false; n.entryInit = true; n.extra[2] = [];
        applyCart(n, c === 'all' ? 'preset:full' : 'solo:' + c);
        doGo(n, 2);
      }),
      openWorkspace: () => {
        const s = ref.current;
        if (s.wsOpen) return;
        upd((n) => { n.wsOpen = true; });
        if (s.step === 2 && !(s.extra[2] || []).some((e) => e.key === 'open')) pushQA(2, OPEN_Q, OPEN_A, { key: 'open', load: 'Opening the decision workspace…', ms: 900 });
      },
      closeWorkspace: () => upd((n) => { n.wsOpen = false; }),
      ask: (text) => {
        const v = text.trim(); if (!v) return; const st = ref.current.step === 1 ? 2 : ref.current.step;
        pushQA(st, v.replace(/</g, '&lt;'), answer(v, derive(ref.current)));
        if (ref.current.step === 1) go(2);
      },
      /* step 2 guided decisions */
      ovPlans: () => {
        const s = ref.current, ok = PLANS.filter((p) => !p.warn);
        upd((n) => { PLANS.forEach((p) => { n.sel[p.id] = p.warn ? 0 : 1; }); doApprove(n, ok.map((p) => p.id), true); n.focus = null; });
        pushQA(s.step === 3 ? 3 : 2, 'Approve all passing plans', `Approved ${ok.length} plans, ${k(sum(ok, (p) => derive(s).pnet(p)))} projected. Atlas and Alpine are held for your review. Nothing is released until you finalize.`);
        say(`${ok.length} plans approved`);
        act.nextFocus();
      },
      ovS2s: (v) => {
        const s = ref.current;
        if (v === 'ok') { upd((n) => { n.s2sOk = true; n.focus = null; }); pushQA(s.step === 3 ? 3 : 2, 'Approve transfers', `Approved. ${s2sCount()} transfers will become transfer orders when you finalize. They run separately from the allocation plans, so the plan review is unaffected.`); say('Transfers approved'); }
        else { upd((n) => { n.s2sOk = false; n.focus = null; }); pushQA(s.step === 3 ? 3 : 2, 'Reject transfers', 'Rejected. Stock stays where it is and the sources keep their markdown. The plans are unaffected. You can still reopen the transfers from the review screen.'); say('Transfers rejected', 'warn'); }
        act.nextFocus();
      },
      ovStd: () => { const s = ref.current; upd((n) => { n.stdOk = true; n.focus = null; }); pushQA(s.step === 3 ? 3 : 2, 'Approve as is', 'Confirmed. Slate Merino Polo stays on standard allocation and is re-checked in the next run.'); say('No-change plans confirmed'); act.nextFocus(); },
      nextFocus: () => { setTimeout(() => { const s = ref.current; if (s.step !== 2) return; const nx = ORD.indexOf(derive(s).stage()); if (nx >= 0) act.focus(nx, true); }, 320); },
      focus: (i, scroll) => upd((n) => { const id = ORD[i]; if (!id) return; n.focus = id; if (scroll) n.scrollTo = { i, nonce: uid++ }; }),
      focusQuiet: (i) => upd((n) => { const id = ORD[i]; if (id && (n.focus || derive(n).stage()) !== id) n.focus = id; }),
      finalize: () => {
        if (!derive(ref.current).finalNums().ready) return;
        setCelebrate({ id: uid++, n: derive(ref.current).finalNums().sel.length });
        setTimeout(() => { upd((n) => { n.focus = null; doGo(n, 4); }); }, 1250);
        setTimeout(() => setCelebrate(null), 2000);
      },
      sendAlert: () => { go(5); say('Alert sent to MarkSmart'); },
      publish: () => { go(8); setCelebrate({ id: uid++, n: 0, publish: true }); setTimeout(() => setCelebrate(null), 1700); },
    };
    return act;
  }, [upd, pushQA, say]);

  /* release tracker advances on its own */
  const relDone = D.relState().done;
  useEffect(() => {
    if (S.step !== 4 || relDone) return undefined;
    const id = setInterval(() => upd((n) => { n.t += 1; }), 700);
    return () => clearInterval(id);
  }, [S.step, relDone, upd]);

  /* the opening review loads for a moment before Iris answers */
  useEffect(() => {
    if (S.step !== 2 || S.entryLoaded) return undefined;
    const id = setTimeout(() => upd((n) => { n.entryLoaded = true; }), 1600);
    return () => clearTimeout(id);
  }, [S.step, S.entryLoaded, S.entryNonce, upd]);

  /* once ST% is recomputed, the finalization report is generated */
  useEffect(() => {
    if (S.step < 4 || !S.approved || !relDone || S.rep !== 'idle') return;
    upd((n) => { n.rep = 'gen'; });
  }, [S.step, S.approved, relDone, S.rep, upd]);
  useEffect(() => {
    if (S.rep !== 'gen') return undefined;
    const id = setTimeout(() => upd((n) => { n.rep = 'ready'; }), 1900);
    return () => clearTimeout(id);
  }, [S.rep, upd]);

  /* MarkSmart reads the alert for a moment before it answers */
  useEffect(() => {
    if (S.step !== 6 || S.msView !== 'chat' || S.msLoaded) return undefined;
    const id = setTimeout(() => upd((n) => { n.msLoaded = true; }), 1700);
    return () => clearTimeout(id);
  }, [S.step, S.msView, S.msLoaded, S.msNonce, upd]);

  /* delivery stages to MarkSmart */
  useEffect(() => {
    if (S.step !== 5 || S.snd === undefined || S.snd >= 3) return undefined;
    const id = setTimeout(() => upd((n) => { n.snd += 1; }), 1200);
    return () => clearTimeout(id);
  }, [S.step, S.snd, upd]);

  const value = useMemo(() => ({ S, D, A, toast, celebrate, appSwitch, demo, setDemo, xf, setXf, agent, setAgent, agentAuto, setAgentAuto, setAppSwitch, nameOf, byId, fmt }), [S, D, A, toast, celebrate, appSwitch, demo, xf, agent, agentAuto]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
