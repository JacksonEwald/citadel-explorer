import { h, clear } from './dom.js';
import * as E from './engine.js';
import { COMPONENTS, DIVISIONS, LENSES, DECISIONS, BUILD, AUTHORITY, PRINCIPLES, LAYERS } from './data.js';
import { SCENARIOS, PHASES, step } from './scenarios.js';
import { inspectRows } from './terminal.js';

const STATE_CLASS = { operational: 'ok', working: 'ok', idle: 'idle', active: 'warn', warn: 'warn', alert: 'bad', down: 'bad', paused: 'warn' };
const dot = (s) => h('span', { class: `dot ${STATE_CLASS[s] || 'idle'}`, title: `Simulated state: ${s}` });
const buildChip = (b) => h('span', { class: `chip build-${b}`, title: BUILD[b].note, text: BUILD[b].label });
const panel = (title, extra, ...body) => h('section', { class: 'panel' }, h('header', { class: 'panel-h' }, h('h3', { text: title }), extra || null), h('div', { class: 'panel-b' }, ...body));
const evClass = (t) => (/denied|alert.raised|contained|blocked|unavailable/.test(t) ? 'bad' : /cleared|restored|resumed/.test(t) ? 'ok' : '');

let go = () => {};
export function setNavigator(fn) { go = fn; }

/* ---------------- Command Centre ---------------- */
export function commandCentre(root) {
  const S = E.state(), o = E.overall();
  const working = S.miners.filter((m) => m.state === 'working').length;
  const tile = (label, value, cls, sub) => h('div', { class: `tile ${cls || ''}` }, h('div', { class: 'tile-l', text: label }), h('div', { class: 'tile-v', text: value }), sub ? h('div', { class: 'tile-s', text: sub }) : null);

  const divCol = (div) => h('div', { class: 'divcol' },
    h('div', { class: 'divcol-h' }, h('strong', { text: DIVISIONS[div].name }), h('span', { class: 'muted', text: DIVISIONS[div].tag })),
    ...Object.entries(COMPONENTS).filter(([, c]) => c.division === div).map(([id, c]) =>
      h('button', { class: 'comp-row', onclick: () => go('architecture', id) }, dot(S.status[id]), h('span', { class: 'comp-n', text: c.name }), h('span', { class: 'comp-s muted', text: S.status[id] }), buildChip(c.build))));

  const sec = S.events.filter((e) => /broker.denied|alert|contained|blocked|unavailable|restored/.test(e.type)).slice(-6).reverse();
  const layerState = (n) => {
    if (n === 'Mediation' && S.status.broker === 'down') return ['bad', 'stopped (fail safe)'];
    if (n === 'Containment' && E.activeContained().length) return ['warn', `${E.activeContained().length} contained`];
    if (n === 'Observation' && E.openAlerts().length) return ['bad', `${E.openAlerts().length} alert(s)`];
    return ['ok', 'enforced'];
  };

  clear(root).append(
    h('div', { class: 'tiles' },
      tile('Overall (simulated)', o.label, o.level),
      tile('Open alerts', E.openAlerts().length, E.openAlerts().length ? 'bad' : ''),
      tile('Contained', E.activeContained().length, E.activeContained().length ? 'warn' : ''),
      tile('Miners working', working, '', `${S.retiredToday} retired today`),
      tile('Awaiting review', S.depot.waiting, '', 'results in the Depot'),
      tile('Broker', S.status.broker === 'down' ? 'Down' : `${S.broker.denied} denied`, S.status.broker === 'down' ? 'bad' : '', `${S.broker.requests} requests, deny by default`)),
    h('div', { class: 'grid cc' },
      panel('Components', h('span', { class: 'muted small', text: 'dot = simulated state · tag = real build' }), h('div', { class: 'divcols' }, divCol('watchtower'), divCol('coalmine'), divCol('other'))),
      panel('Security events', h('button', { class: 'link', onclick: () => go('scenarios', 'suspicious'), text: 'Trigger a scenario →' }),
        sec.length ? h('ul', { class: 'feed' }, sec.map((e) => h('li', {}, h('time', { text: e.t }), h('code', { class: evClass(e.type), text: e.type }), h('span', { text: e.text }))))
          : h('p', { class: 'muted', text: 'No security events. Everything requested so far was on its task’s list.' })),
      panel('Infrastructure (simulated)', null,
        h('table', { class: 'kv' }, h('tbody', {},
          LAYERS.map(([n, d]) => { const [c, t] = layerState(n); return h('tr', {}, h('th', { text: n }), h('td', { class: 'muted', text: d }), h('td', { class: c, text: t })); })))),
      panel(`Objective ${S.objective.id}`, null,
        h('p', { text: S.objective.title }),
        h('table', { class: 'grid-t' }, h('thead', {}, h('tr', {}, ['Miner', 'Task', 'Tools', 'State'].map((t) => h('th', { text: t })))),
          h('tbody', {}, S.miners.filter((m) => m.state !== 'retired').map((m) => h('tr', {}, h('td', { text: m.id }), h('td', { text: m.task }), h('td', { class: 'muted', text: m.tools.join(', ') }), h('td', { class: STATE_CLASS[m.state] || (m.state === 'contained' ? 'bad' : 'warn'), text: m.state })))))),
      panel('Recent activity', h('button', { class: 'link', onclick: () => go('activity'), text: 'Full history →' }),
        h('ul', { class: 'feed' }, S.events.slice(-9).reverse().map((e) => h('li', {}, h('time', { text: e.t }), h('code', { class: evClass(e.type), text: e.type }), h('span', { text: e.text }))))),
      panel('Try', null, h('div', { class: 'actions' },
        h('button', { class: 'btn', onclick: () => go('terminal', 'security audit'), text: 'Run a security audit' }),
        h('button', { class: 'btn', onclick: () => go('scenarios', 'failure'), text: 'Fail a service' }),
        h('button', { class: 'btn', onclick: () => go('architecture', 'broker'), text: 'Explore the Broker' }),
        h('button', { class: 'btn', onclick: () => go('town'), text: 'Open the town' }),
        h('button', { class: 'btn ghost', onclick: () => go('terminal'), text: 'Open the terminal' })))));
}

/* ---------------- Architecture Explorer ---------------- */
const BOX = {
  operator: [420, 16, 160, 48],
  watcher: [32, 160, 208, 60], nightwatch: [32, 330, 208, 60], warden: [32, 500, 208, 60],
  manager: [324, 160, 180, 60], foreman: [556, 160, 180, 60],
  mine: [324, 268, 180, 150], miners: [338, 330, 152, 60], broker: [556, 330, 180, 60], depot: [324, 500, 180, 60],
  town: [816, 160, 152, 60], press: [816, 290, 152, 60],
};
// [path, label, label x, label y, kinds]
const EDGES = [
  ['M470 64 V92 H414 V160', 'objective', 420, 120],
  ['M504 190 H556', 'tasks', 530, 182, 'mid'],
  ['M646 220 V246 H460 V330', 'starts', 560, 240],
  ['M490 360 H556', 'tools', 523, 352, 'mid'],
  ['M736 360 H772 V530 H800', '+ credentials', 786, 445, 'rot'],
  ['M414 390 V500', 'output', 420, 462],
  ['M324 530 H292 V50 H420', 'for review', 287, 300, 'rot'],
  ['M300 190 H240', 'events', 246, 206, 'dash'],
  ['M300 360 H240', 'events', 246, 376, 'dash'],
  ['M60 160 V36 H420', 'reports', 66, 100, 'dash'],
  ['M136 390 V500', 'signal', 142, 450, 'dash'],
  ['M240 530 H300', 'contain', 244, 522, 'contain'],
  ['M892 160 V40 H580', 'orders · status', 700, 34],
  ['M892 290 V220', 'shown in', 898, 258],
];
let selected = 'broker', activeLens = null;

export function architecture(root, pick) {
  if (pick && COMPONENTS[pick]) selected = pick;
  const S = E.state();
  const lensIds = activeLens ? LENSES[activeLens].ids : null;
  const svg = h('svg', { viewBox: '0 0 1000 620', class: 'arch', role: 'img', 'aria-label': 'Citadel architecture diagram' },
    h('defs', {}, h('marker', { id: 'ar', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto' }, h('path', { d: 'M0 0 L8 4 L0 8 z', class: 'ar' })),
      h('marker', { id: 'arc', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto' }, h('path', { d: 'M0 0 L8 4 L0 8 z', class: 'ar-c' }))),
    h('rect', { x: 16, y: 110, width: 240, height: 490, class: 'grp g-watch' }), h('text', { x: 246, y: 134, 'text-anchor': 'end', class: 'grp-l', text: 'WATCHTOWER \u00b7 oversight' }),
    h('rect', { x: 300, y: 110, width: 460, height: 490, class: 'grp g-coal' }), h('text', { x: 746, y: 134, 'text-anchor': 'end', class: 'grp-l', text: 'COALMINE \u00b7 execution' }),
    h('rect', { x: 800, y: 110, width: 184, height: 270, class: 'grp g-other' }), h('text', { x: 970, y: 134, 'text-anchor': 'end', class: 'grp-l', text: 'OTHER SYSTEMS' }),
    h('rect', { x: 800, y: 500, width: 184, height: 60, class: 'ext' }), h('text', { x: 892, y: 535, class: 'ext-l', 'text-anchor': 'middle', text: 'Tools & resources' }),
    EDGES.map(([d, label, lx, ly, kind]) => h('g', { class: `edge ${kind || ''}` },
      h('path', { d, 'marker-end': kind === 'contain' ? 'url(#arc)' : 'url(#ar)' }),
      h('text', { x: lx, y: ly, transform: kind === 'rot' ? `rotate(-90 ${lx} ${ly})` : null, 'text-anchor': kind === 'rot' || kind === 'mid' ? 'middle' : null, text: label }))),
    Object.entries(BOX).map(([id, [x, y, w, hh]]) => {
      const c = COMPONENTS[id];
      const dim = lensIds && !lensIds.includes(id);
      const isMine = id === 'mine';
      return h('g', { class: `node ${isMine ? 'mine' : ''} ${id === selected ? 'sel' : ''} ${dim ? 'dim' : ''} ${lensIds && !dim ? 'lit' : ''}`, tabindex: 0, role: 'button', 'aria-label': c.name,
        onclick: (ev) => { ev.stopPropagation(); select(id); }, onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(id); } } },
        h('title', { text: `${c.name}: ${c.role}` }),
        h('rect', { x, y, width: w, height: hh, rx: 3 }),
        isMine ? h('text', { x: x + 12, y: y + 24, class: 'n-name', text: 'The Mine' })
          : [h('text', { x: x + 12, y: y + 26, class: 'n-name', text: c.name }),
            h('text', { x: x + 12, y: y + 46, class: `n-build b-${c.build}`, text: BUILD[c.build].label.toUpperCase() })],
        h('circle', { cx: x + w - 14, cy: y + 16, r: 5, class: `n-dot ${STATE_CLASS[S.status[id]] || 'idle'}` }));
    }));

  function select(id) {
    selected = id;
    E.activity(`Inspected ${COMPONENTS[id].name}`, id, 'Viewed in Architecture Explorer', 'info');
    E.notify();
  }

  const c = COMPONENTS[selected];
  const detail = h('div', { class: 'detail' },
    h('div', { class: 'detail-h' }, h('h2', { text: c.name }), buildChip(c.build)),
    h('p', { class: 'muted', text: `${DIVISIONS[c.division].name} · ${c.role}` }),
    h('p', { class: 'small' }, 'Simulated state: ', dot(S.status[selected]), ` ${S.status[selected]}`),
    c.buildNote ? h('div', { class: 'note' }, h('strong', { text: 'Real build. ' }), c.buildNote) : null,
    selected === 'town' ? h('button', { class: 'btn', onclick: () => go('town'), text: 'Open the town (simulated data)' }) : null,
    h('h4', { text: 'Responsibilities' }), h('ul', {}, c.responsibilities.map((r) => h('li', { text: r }))),
    c.takesIn ? h('dl', { class: 'io' }, h('dt', { text: 'Takes in' }), h('dd', { text: c.takesIn }), h('dt', { text: 'Produces' }), h('dd', { text: c.produces })) : null,
    h('div', { class: 'maymay' },
      h('div', {}, h('h4', { text: 'May' }), h('ul', { class: 'may' }, c.may.map((r) => h('li', { text: r })))),
      c.mayNot.length ? h('div', {}, h('h4', { text: 'May not' }), h('ul', { class: 'maynot' }, c.mayNot.map((r) => h('li', { text: r })))) : null),
    h('h4', { text: 'Relationships' }),
    h('ul', { class: 'rel' }, c.links.map(([to, verb]) => h('li', {}, h('span', { class: 'muted', text: `${verb} ` }), h('button', { class: 'link', onclick: () => select(to), text: COMPONENTS[to].name })))),
    c.events.length ? [h('h4', { text: 'Events it publishes' }), h('p', {}, c.events.map((e) => h('code', { class: 'ev', text: e })))] : null,
    c.decisions.length ? [h('h4', { text: 'Decisions' }), h('ul', { class: 'dec' }, c.decisions.map((d) => h('li', {}, h('code', { text: d }), ` ${DECISIONS[d] || ''}`)))] : null);

  clear(root).append(
    h('div', { class: 'lensbar' },
      h('span', { class: 'muted small', text: 'Read by duty:' }),
      Object.entries(LENSES).map(([id, l]) => h('button', { class: `lens ${activeLens === id ? 'on' : ''}`, 'aria-pressed': String(activeLens === id), onclick: () => { activeLens = activeLens === id ? null : id; E.activity(`Lens: ${l.name}`, 'explorer', activeLens ? 'Highlighted' : 'Cleared', 'info'); E.notify(); }, text: l.name })),
      activeLens ? h('span', { class: 'lens-t', text: LENSES[activeLens].text }) : h('span', { class: 'lens-t muted', text: 'The tagline “Observe. Coordinate. Execute. Protect.” is a reading of the design, not extra components.' })),
    h('div', { class: 'grid arch-g' },
      h('section', { class: 'panel' }, h('div', { class: 'svgwrap' }, svg),
        h('p', { class: 'legend small muted' }, 'Solid: work and requests. Dashed: observation only. ', h('span', { class: 'contain-k', text: 'Purple' }), ': the one link that can act on Coalmine, and it can only take power away.')),
      h('section', { class: 'panel' }, detail)),
    h('div', { class: 'grid two' },
      panel('Who has authority over whom', null,
        h('div', { class: 'tscroll' }, h('table', { class: 'grid-t' }, h('thead', {}, h('tr', {}, ['From → to', 'Watchtower', 'Coalmine', 'Other Systems'].map((t) => h('th', { text: t })))),
          h('tbody', {}, AUTHORITY.map((r) => h('tr', {}, r.map((v, i) => h(i ? 'td' : 'th', { class: v === 'none' ? 'muted' : '', text: v })))))))),
      panel('Security principles', null, h('dl', { class: 'princ' }, PRINCIPLES.map(([n, d]) => [h('dt', { text: n }), h('dd', { text: d })])))));
}

/* ---------------- Scenarios ---------------- */
let scen = { id: 'suspicious', i: 0, log: [] };
export function scenarios(root, pick) {
  if (pick && SCENARIOS[pick] && pick !== scen.id) scen = { id: pick, i: 0, log: [] };
  // A reset gives the engine a fresh state object: drop the old narration with it.
  if (scen.ref && scen.ref !== E.state()) scen = { id: scen.id, i: 0, log: [] };
  const sc = SCENARIOS[scen.id];
  const advance = () => {
    const S = E.state();
    // If another scenario (e.g. from the terminal) ran in between, start this one over.
    if (scen.i > 0 && (!S.scenario || S.scenario.id !== scen.id)) scen = { id: scen.id, i: 0, log: [] };
    scen.ref = S;
    scen.log.push(step(scen.id, scen.i));
    scen.i++;
    E.notify(); // step() already re-rendered once, before this phase was recorded
  };
  const restart = () => { scen = { id: scen.id, i: 0, log: [] }; E.notify(); };

  clear(root).append(h('div', { class: 'grid scen' },
    h('section', { class: 'panel' }, h('header', { class: 'panel-h' }, h('h3', { text: 'Scenarios' })),
      h('div', { class: 'panel-b' }, h('p', { class: 'small muted', text: 'Fictional and repeatable. Each shows how the designed architecture responds; none of these mechanisms is built yet.' }),
        Object.entries(SCENARIOS).map(([id, s]) => h('button', { class: `scard ${id === scen.id ? 'on' : ''}`, onclick: () => { scen = { id, i: 0, log: [] }; E.notify(); } },
          h('strong', { text: s.name }), h('span', { class: 'small muted', text: s.summary }))))),
    h('section', { class: 'panel' },
      h('header', { class: 'panel-h' }, h('h3', { text: sc.name }), h('span', { class: 'chip build-designed', text: 'Designed behaviour · simulated' })),
      h('div', { class: 'panel-b' },
        h('p', { text: sc.summary }),
        h('ol', { class: 'phases' }, PHASES.map((p, i) => h('li', { class: i < scen.i ? 'done' : i === scen.i ? 'now' : '' }, h('span', { text: p })))),
        h('div', { class: 'actions' },
          scen.i < 5 ? h('button', { class: 'btn', onclick: advance, text: scen.i ? `Next: ${PHASES[scen.i]}` : 'Start scenario' }) : null,
          scen.i < 5 ? h('button', { class: 'btn ghost', onclick: () => { while (scen.i < 5) advance(); E.notify(); }, text: 'Run to the end' }) : null,
          scen.i ? h('button', { class: 'btn ghost', onclick: restart, text: 'Run again' }) : null),
        h('div', { class: 'narr' }, scen.log.map((r) => h('div', { class: 'narr-i' },
          h('div', { class: 'narr-h' }, h('strong', { text: r.phase }), h('span', {}, r.comps.map((id) => h('button', { class: 'chip comp', onclick: () => go('architecture', id), text: COMPONENTS[id].name })))),
          h('p', { text: r.text }),
          r.report ? auditTable(r.report) : null))),
        scen.i >= 5 ? h('p', { class: 'small muted', text: `Live effect: ${E.openAlerts().length} open alert(s), ${E.activeContained().length} contained. See the Command Centre or the Activity log.` }) : null))));
}

function auditTable(r) {
  return h('div', { class: 'tscroll' }, h('table', { class: 'grid-t audit' },
    h('thead', {}, h('tr', {}, ['Result', 'Check', 'Detail', 'Rule'].map((t) => h('th', { text: t })))),
    h('tbody', {}, r.checks.map((c) => h('tr', {}, h('td', { class: c.result === 'PASS' ? 'ok' : c.result === 'WARN' ? 'warn' : 'info', text: c.result }), h('td', { text: c.name }), h('td', { class: 'muted', text: c.detail }), h('td', { class: 'muted', text: c.ref }))))));
}

/* ---------------- Activity ---------------- */
let actView = 'activity', actComp = '', actStatus = '';
export function activity(root) {
  const S = E.state();
  const rows = actView === 'activity' ? S.activity : S.events.map((e) => ({ t: e.t, action: e.type, comp: e.comp, result: e.text, status: evClass(e.type) === 'bad' ? 'alert' : evClass(e.type) === 'ok' ? 'ok' : 'info' }));
  const comps = [...new Set(rows.map((r) => r.comp))].sort();
  const shown = rows.filter((r) => (!actComp || r.comp === actComp) && (!actStatus || r.status === actStatus)).slice().reverse();
  const sel = (val, opts, on, label) => h('label', { class: 'small' }, `${label} `, h('select', { onchange: (e) => { on(e.target.value); E.notify(); } }, h('option', { value: '', text: 'All' }), opts.map((o) => h('option', { value: o, selected: o === val, text: o }))));
  clear(root).append(h('section', { class: 'panel' },
    h('header', { class: 'panel-h' }, h('h3', { text: 'Activity history' }),
      h('div', { class: 'seg' }, ['activity', 'events'].map((v) => h('button', { class: actView === v ? 'on' : '', onclick: () => { actView = v; actComp = ''; E.notify(); }, text: v === 'activity' ? 'Your activity' : 'System events' })))),
    h('div', { class: 'panel-b' },
      h('div', { class: 'filters' }, sel(actComp, comps, (v) => (actComp = v), 'Component'), sel(actStatus, ['ok', 'info', 'warn', 'alert'], (v) => (actStatus = v), 'Status'),
        h('span', { class: 'muted small', text: `${shown.length} of ${rows.length} entries` }),
        h('button', { class: 'btn ghost', onclick: () => { E.reset(); }, text: 'Reset demonstration' })),
      shown.length ? h('div', { class: 'tscroll' }, h('table', { class: 'grid-t act' },
        h('thead', {}, h('tr', {}, ['Time (sim)', 'Action', 'Component', 'Result', 'Status'].map((t) => h('th', { text: t })))),
        h('tbody', {}, shown.map((r) => h('tr', {}, h('td', { class: 'mono', text: r.t }), h('td', { class: actView === 'events' ? 'mono' : '', text: r.action }), h('td', { text: r.comp }), h('td', { class: 'muted', text: r.result }), h('td', {}, h('span', { class: `st st-${r.status}`, text: r.status })))))))
        : h('p', { class: 'muted', text: actView === 'activity' ? 'Nothing yet. Every command, inspection and scenario step you take is recorded here.' : 'No matching events.' }))));
}

/* ---------------- Terminal panel inspect helper (used by architecture deep links) ---------------- */
export { inspectRows };
