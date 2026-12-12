// Deterministic simulation engine. No randomness, no network, no real time:
// the simulated clock moves only when the visitor does something, so a run replays exactly.
import { INITIAL, COMPONENTS } from './data.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const listeners = new Set();
let S;

export function reset(silent) {
  S = clone(INITIAL);
  S.seconds = toSec(S.clock);
  S.events = S.events.map(([t, type, comp, text]) => ({ t, type, comp, text }));
  S.activity = [];
  S.alerts = [];
  S.contained = [];
  S.nextMiner = 10;
  S.scenario = null;
  S.audits = 0;
  if (!silent) activity('Environment reset', 'operator', 'Simulation restored to its initial state', 'info');
  notify();
}

export const state = () => S;
export const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export function notify() { listeners.forEach((fn) => fn(S)); }

function toSec(hms) { const [h, m, s] = hms.split(':').map(Number); return h * 3600 + m * 60 + s; }
function fmt(sec) { const p = (n) => String(n).padStart(2, '0'); return `${p(Math.floor(sec / 3600) % 24)}:${p(Math.floor(sec / 60) % 60)}:${p(sec % 60)}`; }
export const clock = () => fmt(S.seconds);
export function tick(sec = 1) { S.seconds += sec; return clock(); }

export function event(type, comp, text) {
  const e = { t: clock(), type, comp, text };
  S.events.push(e);
  return e;
}

export function activity(action, comp, result, status = 'ok') {
  tick(2);
  S.activity.push({ t: clock(), action, comp, result, status });
}

export function setStatus(id, status) { S.status[id] = status; }

export function raiseAlert(comp, text) {
  const id = `ALR-${String(S.alerts.length + 1).padStart(3, '0')}`;
  S.alerts.push({ id, comp, text, t: clock(), open: true });
  event('alert.raised', 'nightwatch', `${id}: ${text}`);
  setStatus('nightwatch', 'alert');
  return id;
}
export function clearAlerts(match) {
  S.alerts.filter((a) => a.open && (!match || match(a))).forEach((a) => {
    a.open = false;
    event('alert.cleared', 'nightwatch', `${a.id} cleared`);
  });
  if (!S.alerts.some((a) => a.open)) setStatus('nightwatch', 'operational');
}

export function contain(target, reason) {
  S.contained.push({ target, reason, t: clock() });
  event('component.contained', 'warden', `${target} isolated, state preserved for review (${reason})`);
  setStatus('warden', 'active');
}

export const miner = (id) => S.miners.find((m) => m.id === id);
// Make sure a working miner exists for a task; if not, the Foreman starts a fresh one.
export function ensureMiner(task, job, tools) {
  const m = S.miners.find((x) => x.task === task && x.state === 'working');
  if (m) return m.id;
  const id = `miner-${S.nextMiner++}`;
  S.miners.push({ id, task, job, tools, state: 'working', budget: `0 of 15 min` });
  event('task.assigned', 'foreman', `${id} → task ${task} (${job})`);
  event('miner.started', 'mine', `${id} workspace opened`);
  return id;
}
export function retireMiner(id, why) {
  const m = miner(id);
  if (!m) return;
  m.state = 'retired';
  S.retiredToday++;
  event('miner.retired', 'mine', `${id} retired, workspace removed${why ? ` (${why})` : ''}`);
}

export const openAlerts = () => S.alerts.filter((a) => a.open);
export const activeContained = () => S.contained.filter((c) => !c.restored);
export function overall() {
  if (openAlerts().length) return { level: 'alert', label: 'Alert' };
  if (Object.values(S.status).some((s) => s === 'down') || activeContained().length) return { level: 'warn', label: 'Degraded' };
  return { level: 'ok', label: 'Nominal' };
}

// A fixed audit of the simulated environment against the documented rules. Results depend
// only on the current state, so the same state always gives the same report.
export function audit() {
  S.audits++;
  const c = [];
  const add = (name, result, detail, ref) => c.push({ name, result, detail, ref });
  const ids = Object.keys(COMPONENTS);
  add('Every component has its own identity', 'PASS', `${ids.length} of ${ids.length} identities registered`, 'Identity layer');
  add('No component can grant itself permissions', 'PASS', '0 self-grant paths in the permission table', 'No self-authority');
  add('Broker default policy is deny', 'PASS',
    S.status.broker === 'down' ? 'Broker unavailable: all tool access stopped (fail safe)' : `Policy: deny; ${S.broker.tools.length} tools on task lists`, 'D-004');
  add('Miners hold no long-lived credentials', 'PASS', 'Credentials are added by the Broker on the way out', 'Credential protection');
  add('Mine workspaces have no direct outbound route', 'PASS', 'All egress goes through the Broker', 'Mediation layer');
  add('Detection and enforcement are separate', 'PASS', 'Nightwatch detects, Warden contains', 'D-005');
  add('Oversight and access components use no AI', 'PASS', 'Nightwatch, Warden, Foreman, Broker: rule-based', 'D-006');
  add('Containment can only remove permissions', 'PASS', 'Warden holds no grant action', 'Permissions');
  add('Event log is append-only', 'PASS', `${S.events.length} events, 0 edits, 0 deletions`, 'Event system');
  add('Results wait for human review', S.depot.waiting ? 'INFO' : 'PASS', `${S.depot.waiting} result(s) waiting in the Depot`, 'D-007');
  const oa = openAlerts().length;
  add('Open security alerts', oa ? 'WARN' : 'PASS', oa ? `${oa} open: ${openAlerts().map((a) => a.id).join(', ')}` : 'None', 'Nightwatch');
  const ac = activeContained().length;
  add('Contained components waiting on the operator', ac ? 'WARN' : 'PASS', ac ? activeContained().map((x) => x.target).join(', ') : 'None', 'Human recovery');
  add('Controlling components available', S.status.broker === 'down' ? 'WARN' : 'PASS', S.status.broker === 'down' ? 'Broker down' : 'All up', 'Fail safe');
  const count = (r) => c.filter((x) => x.result === r).length;
  return { id: `AUD-${String(S.audits).padStart(3, '0')}`, t: clock(), checks: c, pass: count('PASS'), warn: count('WARN'), info: count('INFO') };
}

reset(true);
