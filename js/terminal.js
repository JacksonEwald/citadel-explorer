// Simulated terminal. A fixed table of commands; input is never evaluated or sent anywhere.
import * as E from './engine.js';
import { COMPONENTS, DIVISIONS, LENSES, DECISIONS, BUILD, LAYERS } from './data.js';
import { SCENARIOS, PHASES, runAll } from './scenarios.js';

// Output rows: a string, or an array of [className, text] parts.
const pad = (s, n) => String(s).padEnd(n);
const ST = { operational: 'ok', working: 'ok', idle: 'muted', active: 'warn', warn: 'warn', alert: 'bad', down: 'bad', paused: 'warn', contained: 'bad', flagged: 'warn', retired: 'muted' };
const badge = (s) => [ST[s] || 'muted', pad(s, 12)];
const head = (t) => [['head', t]];
const rule = () => [['rule', '─'.repeat(58)]];

const ALIASES = { sysinfo: 'system info', 'net status': 'network status', audit: 'security audit', services: 'service list', ps: 'service list', '?': 'help', cls: 'clear' };

const COMMANDS = {
  help: { args: '', d: 'List commands', run: help },
  status: { d: 'Simulated environment state', run: status },
  'system info': { d: 'About this (simulated) environment', run: sysinfo },
  'network status': { d: 'Zones and allowed paths', run: network },
  'security audit': { d: 'Run the Watcher’s audit now', run: () => auditOut(E.audit(), true) },
  'storage report': { d: 'Depot, event log and workspaces', run: storage },
  'service list': { d: 'Every component and its state', run: services },
  'watchtower status': { d: 'Watcher, Nightwatch, Warden', run: () => division('watchtower') },
  'coalmine status': { d: 'Manager, Foreman, miners, Broker, Depot', run: () => division('coalmine') },
  logs: { args: '[n]', d: 'Your activity in this session', run: logs },
  events: { args: '[n] [component]', d: 'Event stream', run: events },
  alerts: { d: 'Security alerts', run: alerts },
  miners: { d: 'Coal Miners and their tasks', run: miners },
  inspect: { args: '<component>', d: 'Details of one component', run: inspect },
  lens: { args: '<observe|coordinate|execute|protect>', d: 'Read the architecture by one duty', run: lens },
  'scenario list': { d: 'Available scenarios', run: scenarioList },
  'scenario run': { args: '<id>', d: 'Run a scenario end to end', run: scenarioRun },
  decisions: { args: '[D-00x]', d: 'Architecture decision records', run: decisions },
  whoami: { d: 'Who you are here', run: () => ['visitor (read-only simulation). Authority: none. Like every component, you cannot grant yourself more.'] },
  history: { d: 'Commands you typed', run: (_, t) => t.history.map((h, i) => `${pad(i + 1, 4)}${h}`) },
  clear: { d: 'Clear the screen', run: (_, t) => (t.clear(), null) },
  reset: { d: 'Restore the simulation to its start', run: () => (E.reset(), ['Simulation reset. Clock back to 14:12:00, no alerts, no containments.']) },
  about: { d: 'What this is', run: () => ['The Citadel Explorer: an interactive simulation of The Citadel’s architecture.', 'Commands and system operations are simulated and do not interact with live infrastructure.', 'Open the About tab for what is built and what is designed.'] },
};

const REFUSE = {
  sudo: 'Permission denied. No component (and no visitor) grants itself authority. That is rule one here.',
  ssh: 'No SSH. This page has no connection to any real machine.',
  rm: 'Nothing to delete. This is a simulation, and the event log is append-only anyway.',
  ls: 'There is no filesystem here. Try: service list',
  cd: 'There is no filesystem here. Try the tabs above, or: inspect broker',
  cat: 'There is no filesystem here. Try: inspect <component>',
  exit: 'Nowhere to exit to. Type clear, or switch tabs.',
  curl: 'No network from here, the same rule miners live under: no direct route out.',
  ping: 'No network from here. Try: network status',
};

function help() {
  const rows = [head('Commands'), rule()];
  for (const [k, v] of Object.entries(COMMANDS)) rows.push([['cmd', pad(`${k} ${v.args || ''}`.trim(), 34)], ['muted', v.d]]);
  rows.push(rule(), [['muted', 'Tab completes. ↑/↓ walk history. Ctrl+L clears. Everything is simulated.']]);
  return rows;
}

function status() {
  const S = E.state(), o = E.overall();
  const working = S.miners.filter((m) => m.state === 'working').length;
  return [
    head(`CITADEL  sim ${E.clock()}`), rule(),
    [['muted', pad('Overall', 22)], [o.level === 'ok' ? 'ok' : o.level === 'warn' ? 'warn' : 'bad', o.label]],
    [['muted', pad('Objective', 22)], ['', `${S.objective.id}  ${S.objective.title}`]],
    [['muted', pad('Miners working', 22)], ['', `${working}  (retired today ${S.retiredToday})`]],
    [['muted', pad('Open alerts', 22)], [E.openAlerts().length ? 'bad' : 'ok', String(E.openAlerts().length)]],
    [['muted', pad('Contained', 22)], [E.activeContained().length ? 'warn' : 'ok', E.activeContained().map((c) => c.target).join(', ') || 'none']],
    [['muted', pad('Waiting for review', 22)], ['', `${S.depot.waiting} result(s) in the Depot`]],
    [['muted', pad('Broker', 22)], [S.status.broker === 'down' ? 'bad' : 'ok', S.status.broker === 'down' ? 'DOWN: all tool access stopped' : `deny by default  ${S.broker.requests} requests, ${S.broker.denied} denied`]],
  ];
}

function sysinfo() {
  return [
    head('System info'), rule(),
    'Environment      citadel-sim (simulated; the real one is a dedicated environment, D-009)',
    'Mode             read-only simulation, runs entirely in your browser',
    'Divisions        Watchtower (oversight), Coalmine (execution), Other Systems',
    `Components       ${Object.keys(COMPONENTS).length} (incl. operator and 2 Other Systems)`,
    `Sim clock        ${E.clock()}  (moves only when you act, so runs repeat exactly)`,
    'AI in oversight  none: Nightwatch, Warden, Foreman, Broker are rule-based (D-006)',
    rule(),
    head('Security layers'),
    ...LAYERS.map(([n, d], i) => `${i + 1}. ${pad(n, 13)}${d}`),
  ];
}

function network() {
  const down = E.state().status.broker === 'down';
  return [
    head('Network zones (simulated)'), rule(),
    [['muted', pad('ZONE', 18)], ['muted', pad('MAY REACH', 30)], ['muted', 'POLICY']],
    `${pad('operator', 18)}${pad('interface, Gate', 30)}signed fixed orders only`,
    `${pad('watchtower', 18)}${pad('event stream (read)', 30)}observe; Warden can contain`,
    `${pad('coalmine/mine', 18)}${pad('broker only', 30)}no direct egress, default deny`,
    [['', pad('coalmine/broker', 18)], ['', pad('approved tools', 30)], [down ? 'bad' : 'ok', down ? 'DOWN: nothing passes (fail safe)' : 'per-task allow list']],
    `${pad('other-systems', 18)}${pad('own Gate', 30)}defined interfaces only`,
    rule(),
    [['muted', 'Blocked egress attempts this session: '], ['', String(E.state().events.filter((e) => e.type === 'egress.blocked').length)]],
  ];
}

function storage() {
  const S = E.state();
  const ws = S.miners.filter((m) => m.state !== 'retired').length;
  return [
    head('Storage report (simulated)'), rule(),
    `Depot            ${S.depot.waiting} waiting review, ${S.depot.released} released, ${S.depot.rejected} rejected today`,
    `Event log        ${S.events.length} events, append-only (never edited or deleted)`,
    `Workspaces       ${ws} open; each is removed when its miner retires`,
    `Preserved state  ${E.activeContained().length} contained workspace(s) kept for review`,
    `Credentials      0 in miner workspaces (the Broker adds them on the way out)`,
  ];
}

function services() {
  const S = E.state();
  const rows = [[['muted', pad('COMPONENT', 18)], ['muted', pad('DIVISION', 15)], ['muted', pad('SIM STATE', 12)], ['muted', 'REAL BUILD']]];
  for (const [id, c] of Object.entries(COMPONENTS)) rows.push([['', pad(id, 18)], ['muted', pad(DIVISIONS[c.division].name, 15)], badge(S.status[id]), [c.build === 'built' ? 'ok' : c.build === 'progress' ? 'warn' : 'muted', BUILD[c.build].label]]);
  rows.push(rule(), [['muted', 'SIM STATE is this simulation. REAL BUILD is the actual project.']]);
  return rows;
}

function division(div) {
  const S = E.state();
  const rows = [head(`${DIVISIONS[div].name}: ${DIVISIONS[div].tag}`), [['muted', DIVISIONS[div].blurb]], rule()];
  for (const [id, c] of Object.entries(COMPONENTS)) if (c.division === div) rows.push([['', pad(c.name, 16)], badge(S.status[id]), ['muted', c.role]]);
  if (div === 'watchtower') rows.push(rule(), `Open alerts ${E.openAlerts().length}   Containments ${E.activeContained().length}`);
  if (div === 'coalmine') rows.push(rule(), `Objective ${S.objective.id}   Miners working ${S.miners.filter((m) => m.state === 'working').length}   Depot waiting ${S.depot.waiting}`);
  return rows;
}

function logs(args) {
  const n = parseInt(args[0], 10) || 15;
  const a = E.state().activity.slice(-n);
  if (!a.length) return ['No activity yet.'];
  return a.map((x) => [['muted', `${x.t}  `], [x.status === 'alert' ? 'bad' : x.status === 'warn' ? 'warn' : x.status === 'ok' ? 'ok' : '', pad(x.status.toUpperCase(), 6)], ['', `${pad(x.comp, 11)}${x.action}`]]);
}

function events(args) {
  let n = 15, comp;
  for (const a of args) if (/^\d+$/.test(a)) n = +a; else comp = a;
  let ev = E.state().events;
  if (comp) ev = ev.filter((e) => e.comp === comp);
  return ev.slice(-n).map((e) => [['muted', `${e.t}  `], [/denied|alert.raised|contained|blocked|unavailable/.test(e.type) ? 'bad' : 'cmd', pad(e.type, 22)], ['', e.text]]);
}

function alerts() {
  const a = E.state().alerts;
  if (!a.length) return [[['ok', 'No alerts.']], 'Try: scenario run suspicious'];
  return a.map((x) => [['muted', `${x.t}  `], [x.open ? 'bad' : 'muted', pad(x.open ? 'OPEN' : 'cleared', 9)], ['', `${x.id}  ${x.text}`]]);
}

function miners() {
  return E.state().miners.map((m) => [['', pad(m.id, 10)], badge(m.state), ['muted', pad(`task ${m.task}`, 12)], ['', `${m.job}  [${m.tools.join(', ')}]`]]);
}

export function inspectRows(id) {
  const c = COMPONENTS[id];
  const rows = [head(`${c.name}  ·  ${DIVISIONS[c.division].name}`), [['muted', 'Build: '], [c.build === 'built' ? 'ok' : c.build === 'progress' ? 'warn' : 'muted', `${BUILD[c.build].label}. ${BUILD[c.build].note}`]], rule(), c.role];
  rows.push('', head('Responsibilities'), ...c.responsibilities.map((r) => `  • ${r}`));
  if (c.may.length) rows.push('', head('May'), ...c.may.map((r) => [['ok', '  + '], ['', r]]));
  if (c.mayNot.length) rows.push(head('May not'), ...c.mayNot.map((r) => [['bad', '  − '], ['', r]]));
  if (c.events.length) rows.push('', [['muted', 'Publishes: '], ['cmd', c.events.join('  ')]]);
  if (c.buildNote) rows.push('', [['muted', 'Real build: '], ['', c.buildNote]]);
  return rows;
}
function inspect(args) {
  const id = (args[0] || '').toLowerCase().replace(/^the-?/, '');
  if (!COMPONENTS[id]) return [[['bad', `inspect: unknown component "${args[0] || ''}"`]], `Known: ${Object.keys(COMPONENTS).join(', ')}`];
  E.activity(`Inspected ${COMPONENTS[id].name}`, id, 'Viewed in terminal', 'info');
  return inspectRows(id);
}

function lens(args) {
  const l = LENSES[(args[0] || '').toLowerCase()];
  if (!l) return [[['bad', 'lens: pick one of observe, coordinate, execute, protect']]];
  return [head(l.name), l.text, '', `Components: ${l.ids.map((i) => COMPONENTS[i].name).join(', ')}`, [['muted', '"Observe. Coordinate. Execute. Protect." is a way of reading the design, not four extra components.']]];
}

function scenarioList() {
  return [head('Scenarios'), ...Object.entries(SCENARIOS).map(([id, s]) => [['cmd', pad(id, 12)], ['', pad(s.name, 22)], ['muted', s.summary]]), rule(), 'Run one: scenario run <id>   (or step through it in the Scenarios tab)'];
}

function scenarioRun(args) {
  const id = (args[0] || '').toLowerCase();
  if (!SCENARIOS[id]) return [[['bad', `scenario: unknown "${args[0] || ''}"`]], `Known: ${Object.keys(SCENARIOS).join(', ')}`];
  const rows = [head(`Scenario: ${SCENARIOS[id].name}  [designed behaviour, simulated]`), rule()];
  for (const r of runAll(id)) {
    rows.push([['cmd', `[${E.clock()}] ${r.phase}`], ['muted', `  (${r.comps.join(', ')})`]], `  ${r.text}`);
    if (r.report) rows.push(...auditOut(r.report, false));
  }
  return rows;
}

function auditOut(r, log) {
  if (log) { E.event('report.written', 'watcher', `${r.id}: ${r.pass} pass, ${r.warn} warn, ${r.info} info`); E.activity('Security audit', 'watcher', `${r.id}: ${r.pass} pass, ${r.warn} warn, ${r.info} info`, r.warn ? 'warn' : 'ok'); E.notify(); }
  return [head(`Audit ${r.id}  sim ${r.t}`), rule(),
    ...r.checks.map((c) => [[c.result === 'PASS' ? 'ok' : c.result === 'WARN' ? 'warn' : 'cmd', pad(c.result, 6)], ['', pad(c.name, 46)], ['muted', c.detail]]),
    rule(), `${r.pass} pass  ${r.warn} warn  ${r.info} info. Report only: the Watcher changes nothing.`];
}

function decisions(args) {
  const k = (args[0] || '').toUpperCase();
  if (k) return DECISIONS[k] ? [[['cmd', k + '  '], ['', DECISIONS[k]]]] : [[['bad', `No decision ${k} in the public set.`]]];
  return Object.entries(DECISIONS).map(([id, d]) => [['cmd', pad(id, 8)], ['', d]]);
}

// Resolve input to a command: longest matching command name wins.
export function resolve(input) {
  let line = input.trim().replace(/\s+/g, ' ');
  const low = line.toLowerCase();
  for (const [a, to] of Object.entries(ALIASES)) if (low === a || low.startsWith(a + ' ')) line = to + line.slice(a.length);
  const words = line.split(' ');
  for (let n = Math.min(3, words.length); n > 0; n--) {
    const name = words.slice(0, n).join(' ').toLowerCase();
    if (COMMANDS[name]) return { name, args: words.slice(n) };
  }
  return { name: null, word: words[0].toLowerCase() };
}

export function execute(input, term) {
  const { name, args, word } = resolve(input);
  if (!name) {
    const msg = REFUSE[word];
    E.activity(`Command: ${input}`, 'terminal', msg ? 'Refused (simulated)' : 'Unknown command', 'warn');
    E.notify();
    if (msg) return [[['warn', `${word}: `], ['', msg]]];
    const near = Object.keys(COMMANDS).filter((k) => k.startsWith(word.slice(0, 3)));
    return [[['bad', `command not found: ${input.trim()}`]], near.length ? `Did you mean: ${near.join(', ')}?` : 'Type help for the list.'];
  }
  const out = COMMANDS[name].run(args, term);
  if (!['clear', 'reset', 'security audit', 'inspect', 'scenario run'].includes(name)) {
    E.activity(`Command: ${input.trim()}`, 'terminal', 'Simulated response', 'ok');
    E.notify();
  }
  return out;
}

export function complete(prefix) {
  const p = prefix.toLowerCase();
  const words = p.split(' ');
  const pool = [...Object.keys(COMMANDS),
    ...Object.keys(COMPONENTS).map((c) => `inspect ${c}`),
    ...Object.keys(SCENARIOS).map((s) => `scenario run ${s}`),
    ...Object.keys(LENSES).map((l) => `lens ${l}`)];
  const hits = pool.filter((c) => c.startsWith(p));
  if (hits.length <= 1) return hits;
  let common = hits[0];
  for (const h of hits) while (!h.startsWith(common)) common = common.slice(0, -1);
  return common.length > p.length && words.length ? [common] : hits;
}

export { COMMANDS, PHASES };
