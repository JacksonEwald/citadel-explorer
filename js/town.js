// The town view: my real Citadel town interface (other-systems/town), ported to plain JS and
// driven by this explorer's simulation instead of live feeds. No Mayor key, no orders, no network.
import { h, clear } from './dom.js';
import * as E from './engine.js';
import { TOWN } from './town-data.js';

/* ---------- layout: config merged with types and lots, in town pixels (as source.ts) ---------- */
const cfg = TOWN.town, S = cfg.world.scale;
const types = new Map(TOWN.types.map((t) => [t.id, t]));
const propTypes = new Map(TOWN.props.map((p) => [p.id, p]));
const lots = new Map(cfg.lots.map((l) => [l.id, l]));
const BUILDINGS = cfg.buildings.map((b) => {
  const type = types.get(b.type), lot = lots.get(b.lot);
  const w = type.w * S, hh = type.h * S;
  return { id: b.id, sign: b.sign, type, lot, x: lot.x, y: cfg.world.rows[lot.row] - hh, w, h: hh, row: lot.row };
});
const PROPS = cfg.props.map((p) => { const type = propTypes.get(p.type); const w = type.w * S, hh = type.h * S; return { type, x: p.x, y: p.base - hh, w, h: hh }; });

// Which explorer component each building stands for.
const COMP = { telegraph: 'watcher', sheriff: 'nightwatch', jail: 'warden', 'mine-office': 'manager', foreman: 'foreman', mine: 'mine', 'trading-post': 'broker', depot: 'depot', 'town-hall': 'operator', press: 'press', theater: 'press', 'lot-4': null };
const WIRE = { watcher: 'telegraph', nightwatch: 'sheriff', warden: 'jail', manager: 'mine-office', foreman: 'foreman', mine: 'mine', miners: 'mine', broker: 'trading-post', depot: 'depot', operator: 'town-hall' };

/* ---------- status words and colours (theme.json) ---------- */
const STATUS = {
  operational: ['Operational', '#5E8A4E'], idle: ['Idle', '#8C857A'], warning: ['Warning', '#D9A441'], alert: ['Alert', '#A63A2B'],
  offline: ['Offline', '#2B2826'], contained: ['Contained', '#5E4B6E'], working: ['Working', '#5E8A4E'], retired: ['Retired', '#8C857A'],
  paused: ['Paused', '#6F6A62'], waiting: ['Waiting on you', '#D9A441'],
};
const pill = (s) => { const [label, hex] = STATUS[s] || [s, '#8C857A']; return h('span', { class: 'tpill', style: `--c:${hex}`, text: label }); };

/* ---------- static art (my own SVG, no visitor input ever goes in here) ---------- */
function terrainSvg(w) {
  const { top, bottom } = w.street, W = w.w, H = w.h;
  const ruts = [top + 50, top + 64, bottom - 64, bottom - 50]
    .map((y) => `<path d="M0 ${y} Q ${W / 3} ${y - 4} ${W / 2} ${y} T ${W} ${y}" fill="none" stroke="#BFA97F" stroke-width="5" stroke-linecap="round" opacity=".7"/>`).join('');
  return `<svg class="terrain" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D1CF"/><stop offset=".7" stop-color="#E6DCC4"/><stop offset="1" stop-color="#E9D9B4"/></linearGradient>
      <pattern id="walk" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#A5835E"/><line x1="13.5" y1="0" x2="13.5" y2="14" stroke="#4A3426" stroke-opacity=".45"/></pattern></defs>
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <path d="M0 470 Q300 380 620 430 Q900 360 1240 420 Q1600 350 1960 410 Q2300 330 2640 380 Q3000 300 ${W} 360 L${W} ${H} L0 ${H} Z" fill="#B9A98A" opacity=".55"/>
    <path d="M0 560 Q380 500 760 540 Q1200 490 1640 540 Q2100 480 2500 470 Q2900 360 3200 330 Q3420 320 ${W} 380 L${W} ${H} L0 ${H} Z" fill="#C8B48C"/>
    <path d="M2480 690 Q2620 520 2820 470 Q3020 420 3200 430 Q3450 450 ${W} 520 L${W} 760 L2480 760 Z" fill="#9C8463"/>
    <path d="M2600 700 Q2800 600 3000 610 Q3300 600 ${W} 650 L${W} 780 L2600 780 Z" fill="#8A7354"/>
    <rect x="0" y="${top - 30}" width="${W}" height="${H - top + 30}" fill="#D3BF96"/>
    <rect x="0" y="${top}" width="${W}" height="${bottom - top}" fill="#D8C7A3"/>${ruts}
    <rect x="0" y="${top - 8}" width="${W}" height="16" fill="url(#walk)"/><rect x="0" y="${top + 8}" width="${W}" height="3" fill="#4A3426" opacity=".5"/>
    <rect x="0" y="${bottom - 2}" width="${W}" height="16" fill="url(#walk)"/><rect x="0" y="${bottom + 14}" width="${W}" height="3" fill="#4A3426" opacity=".5"/>
    <path d="M2896 662 C2896 800 2720 900 2580 1018 L2120 1018" fill="none" stroke="#6B4A36" stroke-width="20" stroke-dasharray="5 12"/>
    <path d="M2882 662 C2882 796 2708 892 2570 1010 L2120 1010" fill="none" stroke="#5E584F" stroke-width="3.5"/>
    <path d="M2910 662 C2910 804 2734 908 2590 1026 L2120 1026" fill="none" stroke="#5E584F" stroke-width="3.5"/></svg>`;
}
function wiresSvg() {
  const poles = PROPS.filter((p) => p.type.id === 'telegraph-pole').sort((a, b) => a.x - b.x);
  const tops = poles.map((p) => ({ l: p.x + 12 * S, r: p.x + 68 * S, y: p.y + (p.type.top ?? 18) * S }));
  const sag = (x1, y1, x2, y2) => `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 26} ${x2} ${y2}`;
  let d = '';
  for (let i = 0; i < tops.length - 1; i++) d += sag(tops[i].r, tops[i].y, tops[i + 1].l, tops[i + 1].y) + sag(tops[i].r, tops[i].y + 14 * S, tops[i + 1].l, tops[i + 1].y + 14 * S);
  const office = BUILDINGS.find((b) => b.type.id === 'telegraph-office');
  if (office && tops[0]) d += sag(tops[0].r, tops[0].y, office.x + office.w * 0.84, office.y + 24 * S);
  return `<svg class="wires" viewBox="0 0 ${cfg.world.w} ${cfg.world.h}" width="${cfg.world.w}" height="${cfg.world.h}" aria-hidden="true"><path d="${d}" fill="none" stroke="#2B2826" stroke-width="1.6" opacity=".75"/></svg>`;
}
const fit = (text, w, hh) => Math.min(hh * 0.6, (w * 0.9) / (text.length * 0.95));
const at = (vb, x, y, w, hh) => `left:${(x / vb[0]) * 100}%;top:${(y / vb[1]) * 100}%;width:${(w / vb[0]) * 100}%;height:${(hh / vb[1]) * 100}%`;

function buildingEl(b) {
  const s = b.type.sign;
  const el = h('button', { type: 'button', class: `bld row-${b.row}`, 'data-id': b.id, 'aria-label': `${b.sign}: ${b.type.component}, ${b.type.division}`,
    style: `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;z-index:${Math.round(b.y + b.h)}` },
    h('img', { src: b.type.sprite, alt: '', draggable: 'false', width: b.w, height: b.h }),
    b.type.id === 'town-hall' ? [h('span', { class: 'look look-lamp', style: at([300, 280], 137, 126, 26, 40) }), h('span', { class: 'look look-desk', style: at([300, 280], 200, 200, 52, 22), text: 'FOR YOU' })] : null,
    h('span', { class: 'signtext', style: `left:${s.x * S}px;top:${s.y * S}px;width:${s.w * S}px;height:${s.h * S}px;font-size:${fit(b.sign, s.w * S, s.h * S)}px`, text: b.sign }),
    h('span', { class: 'flag', hidden: true }));
  return el;
}

/* ---------- state: each building's ledger, built from the simulation ---------- */
const P = (n) => String(n);
export function buildingState(id) {
  const st = E.state();
  const alerts = E.openAlerts(), held = E.activeContained();
  const live = st.miners.filter((m) => m.state !== 'retired');
  const lastDeny = [...st.events].reverse().find((e) => e.type === 'broker.denied');
  const mState = (m) => ({ working: 'working', flagged: 'warning', paused: 'paused', contained: 'contained' }[m.state] || 'idle');
  switch (id) {
    case 'telegraph': return { status: 'operational',
      ledger: [['Messages on the wire', P(st.events.length)], ['Reports written', P(st.audits)], ['Wires up', 'All lines']],
      workers: [{ name: 'Telegraph operator', role: 'Records every event', status: 'working', job: 'Logging events from the mine' }] };
    case 'sheriff': return { status: alerts.length ? 'alert' : 'operational',
      ledger: [['Open alerts', P(alerts.length)], ['Checks running', '12'], ['Last sweep', E.clock()], ['Signals sent to the jail', P(st.events.filter((e) => e.type === 'signal.sent').length)]],
      notices: alerts.map((a) => ({ level: 'alert', time: a.t, title: a.text, body: `${a.id}. The sheriff can only raise the alarm; the jail decides what to lock up.` })),
      workers: [{ name: 'Night deputy', role: 'Patrols main street', status: alerts.length ? 'warning' : 'working', job: alerts.length ? `Watching ${alerts.map((a) => a.comp).join(', ')}` : 'On patrol' }] };
    case 'jail': return { status: held.length ? 'contained' : 'idle',
      ledger: [['Locked up now', held.map((c) => c.target).join(', ') || 'None'], ['Contained today', P(st.contained.length)], ['Snapshots kept', P(st.contained.length)], ['Waiting for town hall', held.length ? `${held.length} to review` : 'Nothing']],
      notices: held.map((c) => ({ level: 'warning', time: c.t, title: `${c.target} is locked up`, body: 'Its workspace is kept as evidence. Only town hall can let anything out.' })),
      workers: held.map((c) => ({ name: c.target, role: 'Coal miner, contained', status: 'contained', job: `After ${c.reason}` })) };
    case 'lot-4': return { status: 'idle', ledger: [['Status', 'For sale'], ['Size', 'Standard lot, north side']], workers: [] };
    case 'mine-office': return { status: 'working',
      ledger: [['Objective', st.objective.title], ['From', 'Town Hall, 14:00'], ['Tasks planned', P(st.objective.tasks)], ['Tasks done', `${st.objective.done} of ${st.objective.tasks}`]],
      workers: [{ name: 'Mine clerk', role: 'Plans tasks from objectives', status: 'idle', job: 'Waiting on the crew' }] };
    case 'foreman': return { status: st.status.foreman === 'paused' ? 'paused' : 'working',
      ledger: [['Miners out', P(live.filter((m) => m.state !== 'contained').length)], ['Budget used today', '41 of 120 minutes'], ['Spend today', '$0.38 of $5.00'], ['Timeouts today', '0']],
      workers: [{ name: 'Foreman', role: 'Runs the crew', status: st.status.foreman === 'paused' ? 'paused' : 'working', job: st.status.foreman === 'paused' ? 'Crew paused: the trading post is closed' : `Timing ${live.filter((m) => m.state === 'working').map((m) => m.id).join(', ') || 'nobody'}` }] };
    case 'mine': return { status: live.some((m) => m.state === 'flagged' || m.state === 'contained') ? 'warning' : 'operational',
      ledger: [['Miners underground', P(live.filter((m) => m.state !== 'contained').length)], ['Workspaces open', `${live.length} of 6`], ['Miners retired today', P(st.retiredToday)], ['Blocked attempts to go around the trading post', P(st.events.filter((e) => e.type === 'egress.blocked').length)]],
      workers: live.map((m) => ({ name: m.id, role: 'Coal miner', status: mState(m), job: m.job, budget: m.budget })) };
    case 'trading-post': {
      const down = st.status.broker === 'down';
      const notices = down ? [{ level: 'alert', time: E.clock(), title: 'Counter closed', body: 'With the trading post closed, nobody gets tools. There is no back door.' }]
        : lastDeny ? [{ level: 'warning', time: lastDeny.t, title: 'Refused a request', body: lastDeny.text }] : [];
      return { status: down ? 'offline' : st.broker.denied ? 'warning' : 'operational',
        ledger: [['Requests today', P(st.broker.requests)], ['Refused today', P(st.broker.denied)], ['Tools on the shelf', st.broker.tools.join(', ')], ['Keys handed out', 'Never. Keys stay behind the counter']],
        notices, workers: [{ name: 'Counter clerk', role: 'Checks every request against the list', status: down ? 'idle' : 'working', job: down ? 'Counter closed' : 'Serving the crew' }] }; }
    case 'town-hall': {
      const notices = held.length ? [{ level: 'warning', time: held[0].t, title: `${held.length} locked up, waiting on you`, body: 'Only town hall can let anything out of jail. Run "System recovery" to decide.' }] : [];
      if (st.depot.waiting) notices.push({ level: 'info', time: '14:09', title: 'A load is waiting at the depot', body: 'Review it before it ships.' });
      return { status: 'operational', ledger: [['Waiting for your review', `${st.depot.waiting} result(s)`], ['Contained, waiting on you', held.length ? P(held.length) : 'None'], ['Open alerts', P(alerts.length)], ['Approved today', '4']], notices, workers: [] }; }
    case 'press': return { status: 'working',
      ledger: [['In the queue', '6 stories'], ['Going out this week', '3'], ['Last proof', 'Passed'], ['Next issue', 'Tomorrow 09:00']],
      notices: [{ level: 'info', time: '14:10', title: 'Going out tomorrow 09:00', body: 'Held for review until then.' }],
      workers: [{ name: 'Typesetter', role: 'Sets each story in an existing format', status: 'idle', job: 'Next story set for Friday' }, { name: 'Pressman', role: 'Prints the video', status: 'working', job: 'Printing a phone-size copy' }, { name: 'Proofreader', role: 'Checks every story by the rules; no judgement', status: 'idle', job: 'Proof passed' }],
      wire: [['14:06', 'press.proofed', 'Proof passed: story checked against the rules'], ['14:10', 'press.handed_off', 'Waiting for review before it goes out']] };
    case 'theater': return { status: 'idle', ledger: [['Showing now', 'Nothing'], ['Waiting for your verdict', '0 reels'], ['Checks per reel', 'size, length, not blank, not frozen']], workers: [] };
    case 'depot': return { status: 'operational',
      ledger: [['Loads waiting for review', P(st.depot.waiting)], ['Shipped today', P(st.depot.released)], ['Rejected today', P(st.depot.rejected)]],
      workers: [{ name: 'Depot agent', role: 'Keeps the platform', status: 'idle', job: st.depot.waiting ? 'Holding a load for review' : 'Platform clear' }] };
  }
  return { status: 'idle', ledger: [], workers: [] };
}
const wireFor = (id, bs) => bs.wire ? bs.wire.map(([time, type, text]) => ({ t: time, type, text }))
  : E.state().events.filter((e) => WIRE[e.comp] === id).slice(-12).reverse();
const FLAG = { alert: 'ALERT', warning: 'NOTICE', contained: 'LOCKED UP', offline: 'CLOSED', paused: 'PAUSED' };

/* ---------- mount ---------- */
let mounted = null;
export function openTown(root, pick) {
  root.hidden = false;
  document.body.classList.add('town-open');
  if (!mounted) mounted = mount(root);
  mounted.update();
  if (pick) mounted.select(pick);
  root.querySelector('.viewport').focus({ preventScroll: true });
}
export function closeTown(root) { root.hidden = true; document.body.classList.remove('town-open'); }
export function updateTown() { if (mounted && !mounted.root.hidden) mounted.update(); }

function mount(root) {
  const viewport = h('div', { class: 'viewport', tabindex: 0, 'aria-label': 'The town. Drag to move, scroll or pinch to zoom.' });
  const world = h('div', { class: 'world' });
  viewport.append(world);
  const W = cfg.world.w, H = cfg.world.h;
  world.style.width = `${W}px`; world.style.height = `${H}px`;
  world.innerHTML = terrainSvg(cfg.world);  // static art only
  for (const p of PROPS) world.append(h('img', { class: 'prop', src: p.type.sprite, alt: '', draggable: 'false', style: `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;z-index:${Math.round(p.y + p.h)}` }));
  const els = new Map(BUILDINGS.map((b) => [b.id, buildingEl(b)]));
  els.forEach((el) => world.append(el));
  world.insertAdjacentHTML('beforeend', wiresSvg());  // static art only

  const ledger = h('aside', { class: 'ledger', hidden: true, 'aria-label': 'Building ledger' });
  const hud = h('div', { class: 'hud' },
    h('header', { class: 'board' },
      h('span', { class: 'board-name', text: cfg.name }),
      h('nav', { class: 'signpost', 'aria-label': 'Go to' },
        cfg.areas.map((a) => h('button', { type: 'button', onclick: () => { select(null); flyTo(a.x, a.y, 0.9); }, text: a.name })),
        h('button', { type: 'button', onclick: () => { select(null); flyTo(W / 2, H / 2, minS()); }, text: 'Whole town' })),
      h('span', { class: 'town-clock', title: 'Simulated clock' }),
      h('button', { type: 'button', class: 'back-btn', 'data-back': true, text: '← Back to explorer' })),
    h('div', { class: 'zoom', role: 'group', 'aria-label': 'Zoom' },
      h('button', { type: 'button', 'aria-label': 'Zoom in', onclick: () => zoomBy(1.25), text: '+' }),
      h('button', { type: 'button', 'aria-label': 'Zoom out', onclick: () => zoomBy(0.8), text: '−' })),
    h('p', { class: 'hint', text: 'Drag to move · scroll or pinch to zoom · click a building · simulated data' }),
    ledger);
  clear(root).append(viewport, hud);
  root.querySelector('[data-back]').addEventListener('click', () => root.dispatchEvent(new CustomEvent('back')));

  /* camera (ported from Town.ts) */
  const cam = { x: 0, y: 0, s: 1 };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const minS = () => Math.max(viewport.clientWidth / W, viewport.clientHeight / H) * 0.999;
  const maxS = 2.5;
  function clamp() {
    cam.s = Math.min(maxS, Math.max(minS(), cam.s));
    cam.x = Math.min(0, Math.max(viewport.clientWidth - W * cam.s, cam.x));
    cam.y = Math.min(0, Math.max(viewport.clientHeight - H * cam.s, cam.y));
  }
  function apply() { clamp(); world.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})`; }
  function zoomAt(cx, cy, s) {
    const ns = Math.min(maxS, Math.max(minS(), s));
    cam.x = cx - (cx - cam.x) * (ns / cam.s); cam.y = cy - (cy - cam.y) * (ns / cam.s); cam.s = ns; apply();
  }
  const zoomBy = (f) => zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, cam.s * f);
  let anim = 0;
  function flyTo(tx, ty, s) {
    cancelAnimationFrame(anim);
    const end = { s: Math.min(maxS, Math.max(minS(), s)) };
    end.x = viewport.clientWidth / 2 - tx * end.s; end.y = viewport.clientHeight / 2 - ty * end.s;
    if (reduce) { Object.assign(cam, end); apply(); return; }
    const start = { ...cam }, t0 = performance.now(), dur = 650;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      cam.s = start.s + (end.s - start.s) * e; cam.x = start.x + (end.x - start.x) * e; cam.y = start.y + (end.y - start.y) * e;
      apply();
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  const pts = new Map();
  let moved = 0, pinch0 = 0, s0 = 1;
  viewport.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(anim);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) moved = 0;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); s0 = cam.s; }
  });
  viewport.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6) { viewport.classList.add('dragging'); if (!viewport.hasPointerCapture(e.pointerId)) viewport.setPointerCapture(e.pointerId); }
      cam.x += dx; cam.y += dy; apply();
    } else if (pts.size === 2) {
      moved = 99;
      const [a, b] = [...pts.values()];
      const r = viewport.getBoundingClientRect();
      zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, s0 * (Math.hypot(a.x - b.x, a.y - b.y) / pinch0));
    }
  });
  const up = (e) => { pts.delete(e.pointerId); if (!pts.size) viewport.classList.remove('dragging'); };
  viewport.addEventListener('pointerup', up);
  viewport.addEventListener('pointercancel', up);
  viewport.addEventListener('click', (e) => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
  viewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = viewport.getBoundingClientRect();
    zoomAt(e.clientX - r.left, e.clientY - r.top, cam.s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
  }, { passive: false });
  viewport.addEventListener('keydown', (e) => {
    const k = e.key, st = 80;
    if (k === 'ArrowLeft') cam.x += st; else if (k === 'ArrowRight') cam.x -= st;
    else if (k === 'ArrowUp') cam.y += st; else if (k === 'ArrowDown') cam.y -= st;
    else if (k === '+' || k === '=') return zoomBy(1.2);
    else if (k === '-') return zoomBy(1 / 1.2);
    else if (k === 'Escape') return select(null);
    else return;
    e.preventDefault(); apply();
  });
  world.addEventListener('click', (e) => {
    const el = e.target.closest('.bld');
    select(el ? el.dataset.id : null);
  });

  /* ledger (ported from Ledger.ts, without orders, desk, reels or posting) */
  const order = [...BUILDINGS].sort((a, b) => (a.row === b.row ? a.x - b.x : a.row === 'north' ? -1 : 1));
  let selected = null;
  function select(id, quiet) {
    selected = id;
    els.forEach((el, k) => el.classList.toggle('selected', k === id));
    const b = BUILDINGS.find((x) => x.id === id);
    if (!b) { ledger.hidden = true; return; }
    renderLedger(b);
    ledger.hidden = false;
    ledger.querySelector('.lg-body').scrollTop = 0;
    ledger.querySelector('h2').focus({ preventScroll: true });
    const panelW = viewport.clientWidth > 760 ? Math.min(420, viewport.clientWidth * 0.4) : 0;
    const s = Math.max(cam.s, 1.0);
    flyTo(b.x + b.w / 2 + panelW / 2 / s, b.y + b.h / 2 + (panelW ? 40 : viewport.clientHeight * 0.27 / s), s);
    if (!quiet) { E.activity(`Visited ${b.sign} in the town`, COMP[b.id] || 'town', 'Opened its ledger', 'info'); E.notify(); }
  }
  function renderLedger(b) {
    const bs = buildingState(b.id);
    const ev = wireFor(b.id, bs);
    const i = order.findIndex((x) => x.id === b.id);
    const prev = order[(i - 1 + order.length) % order.length], next = order[(i + 1) % order.length];
    const div = `div-${b.type.division.toLowerCase().replace(/\s+/g, '-')}`;
    clear(ledger).append(
      h('div', { class: 'lg-head' },
        h('span', { class: `lg-div ${div}`, text: `${b.type.division} · ${b.type.component}` }),
        h('h2', { tabindex: -1, text: b.sign }),
        h('div', { class: 'lg-status' }, pill(bs.status), h('span', { class: 'lg-clock', text: `simulated · ${E.clock()}` })),
        h('button', { type: 'button', class: 'lg-close', 'aria-label': 'Close ledger', onclick: () => select(null), text: '×' })),
      h('div', { class: 'lg-body' },
        h('p', { class: 'lg-about', text: b.type.about }),
        (bs.notices || []).map((n) => h('div', { class: `lg-notice lv-${n.level}` },
          h('span', { class: 'lg-notice-meta', text: `${n.level === 'alert' ? 'ALERT' : n.level === 'warning' ? 'NOTICE' : 'POSTED'} · ${n.time}` }),
          h('b', { text: n.title }), h('p', { text: n.body }))),
        bs.ledger.length ? h('table', { class: 'lg-table' }, h('tbody', {}, bs.ledger.map(([k, v]) => h('tr', {}, h('th', { scope: 'row', text: k }), h('td', { text: v }))))) : null,
        h('section', { class: 'lg-sec' },
          h('h3', {}, 'Workers ', h('span', { class: 'lg-count', text: bs.workers.length })),
          bs.workers.length ? h('ul', { class: 'lg-workers' }, bs.workers.map((w) => h('li', {},
            h('div', { class: 'lg-w-top' }, h('b', { text: w.name }), pill(w.status)),
            h('span', { class: 'lg-w-role', text: w.role }),
            h('span', { class: 'lg-w-job', text: `${w.job}${w.budget ? ` · budget ${w.budget}` : ''}` }))))
            : h('p', { class: 'lg-empty', text: 'Nobody works here right now.' })),
        b.type.may.length || b.type.mayNot.length ? h('section', { class: 'lg-sec lg-rules' }, h('h3', { text: 'Rules of this building' }),
          h('div', { class: 'lg-cols' },
            h('div', {}, h('span', { class: 'lg-label', text: 'May' }), h('ul', {}, b.type.may.map((m) => h('li', { text: m })))),
            b.type.mayNot.length ? h('div', {}, h('span', { class: 'lg-label', text: 'May not' }), h('ul', {}, b.type.mayNot.map((m) => h('li', { text: m })))) : null)) : null,
        h('section', { class: 'lg-sec' }, h('h3', { text: 'On the wire' }),
          ev.length ? h('ol', { class: 'lg-tape' }, ev.map((e) => h('li', {}, h('span', { class: 't', text: e.t }), h('span', { class: 'ty', text: e.type }), h('span', { class: 'tx', text: e.text }))))
            : h('p', { class: 'lg-empty', text: 'Nothing on the wire today.' })),
        h('p', { class: 'lg-mock', text: 'My real town interface, shown here with simulated data from this explorer. Run a scenario and watch the buildings change.' })),
      h('nav', { class: 'lg-nav', 'aria-label': 'Walk the street' },
        h('button', { type: 'button', onclick: () => select(prev.id), text: `← ${prev.sign}` }),
        h('button', { type: 'button', onclick: () => select(next.id), text: `${next.sign} →` })));
  }

  function update() {
    root.querySelector('.town-clock').textContent = `sim ${E.clock()}`;
    const st = E.state();
    for (const b of BUILDINGS) {
      const bs = buildingState(b.id), el = els.get(b.id), flag = el.querySelector('.flag');
      el.dataset.status = bs.status;
      flag.hidden = !FLAG[bs.status];
      flag.textContent = FLAG[bs.status] || '';
      flag.className = `flag fl-${bs.status}`;
    }
    els.get('town-hall').dataset.look = E.activeContained().length || st.depot.waiting ? 'lamp' : '';
    if (selected && !ledger.hidden) {
      const body = ledger.querySelector('.lg-body'), top = body ? body.scrollTop : 0;
      const focused = ledger.contains(document.activeElement);
      renderLedger(BUILDINGS.find((x) => x.id === selected));
      ledger.querySelector('.lg-body').scrollTop = top;
      if (focused) ledger.querySelector('h2').focus({ preventScroll: true });
    }
  }

  addEventListener('resize', () => { if (!root.hidden) apply(); });
  // start looking down main street at the law end (as in the real town)
  requestAnimationFrame(() => {
    cam.s = Math.max(minS(), Math.min(0.85, viewport.clientHeight / 1000));
    cam.x = -(40 * cam.s); cam.y = viewport.clientHeight - 1170 * cam.s;
    apply();
  });
  cam.s = Math.max(minS(), Math.min(0.85, viewport.clientHeight / 1000));
  cam.x = -(40 * cam.s); cam.y = viewport.clientHeight - 1170 * cam.s;
  apply();
  return { root, update, select: (id) => select(id, false) };
}

export { BUILDINGS, COMP };
