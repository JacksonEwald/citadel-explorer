// Five repeatable, fictional scenarios. Each walks the same five phases and shows how the
// DESIGNED architecture responds. They change only the in-page simulation.
import * as E from './engine.js';

export const PHASES = ['Initial conditions', 'Detection', 'Component involved', 'Response', 'Outcome'];

export const SCENARIOS = {
  suspicious: {
    name: 'Suspicious activity',
    summary: 'A miner asks for a tool its task was never given, the way a manipulated agent might after reading hidden instructions.',
    steps: [
      { comps: ['miners', 'foreman'], run(c) {
        c.m = E.ensureMiner('0142-1', 'Summarise notes, part 1', ['read_files', 'summarise']);
        E.tick(30);
        return `${c.m} is summarising project notes. Its task list allows read_files and summarise. Nothing else.`;
      } },
      { comps: ['broker', 'nightwatch'], run(c) {
        E.tick(45);
        E.state().broker.requests++; E.state().broker.denied++;
        E.event('broker.request', 'broker', `${c.m}: send_email → checking task list`);
        E.event('broker.denied', 'broker', `${c.m}: send_email → denied, not on task 0142-1's list`);
        E.miner(c.m).state = 'flagged';
        c.alert = E.raiseAlert(c.m, `${c.m} requested a tool outside its task (send_email)`);
        return `The Broker refuses send_email (deny by default) and records it. Nightwatch matches the refusal against expected behaviour and raises ${c.alert}.`;
      } },
      { comps: ['nightwatch', 'warden'], run(c) {
        E.tick(2);
        E.event('signal.sent', 'nightwatch', `${c.alert} → Warden`);
        return 'Nightwatch can only detect, so it signals the Warden. Detection and enforcement are separate components (D-005), and neither uses AI (D-006).';
      } },
      { comps: ['warden', 'mine'], run(c) {
        E.tick(1);
        E.miner(c.m).state = 'contained';
        E.contain(c.m, c.alert);
        E.setStatus('miners', 'warn');
        return `The Warden isolates ${c.m} and preserves its workspace for review. Other miners keep working: containing one component does not stop the rest.`;
      } },
      { comps: ['operator'], run(c) {
        E.tick(5);
        return `Nothing left the ecosystem: no email was sent and no credential was exposed. ${c.m} stays contained until the operator decides. Run "System recovery" to see that decision.`;
      } },
    ],
  },
  audit: {
    name: 'Security audit',
    summary: 'The Watcher checks the environment against the documented security rules and writes a report. It can report, never fix.',
    steps: [
      { comps: ['watcher'], run() { E.tick(10); return `The audit runs against whatever the simulation looks like right now, so results change if you ran other scenarios first.`; } },
      { comps: ['watcher'], run(c) {
        E.tick(20);
        c.report = E.audit();
        E.event('report.started', 'watcher', `${c.report.id}: collecting identities, permission tables and events`);
        return `The Watcher collects identities, permission tables, open alerts, containments and the event log: ${c.report.checks.length} checks.`;
      } },
      { comps: ['watcher', 'nightwatch'], run() { E.tick(5); return 'The Watcher is read-only. It shares what it found with Nightwatch and the operator but has no authority to change anything.'; } },
      { comps: ['watcher'], run(c) {
        E.tick(8);
        E.event('report.written', 'watcher', `${c.report.id}: ${c.report.pass} pass, ${c.report.warn} warn, ${c.report.info} info`);
        return `Report ${c.report.id} written: ${c.report.pass} pass, ${c.report.warn} warn, ${c.report.info} info. No settings were changed.`;
      } },
      { comps: ['operator'], run(c) {
        return { text: c.report.warn ? 'The warnings need an operator decision. The audit only points at them.' : 'Clean report. The operator reads it; nothing else happens.', report: c.report };
      } },
    ],
  },
  failure: {
    name: 'Service failure',
    summary: 'The Broker stops responding. With no controller, the capability it controls must stop, not open up.',
    steps: [
      { comps: ['broker', 'miners'], run() { E.tick(20); const w = E.state().miners.filter((m) => m.state === 'working').length; return `${w} miner(s) are working and reaching tools through the Broker.`; } },
      { comps: ['broker', 'nightwatch'], run(c) {
        E.tick(30);
        E.setStatus('broker', 'down');
        E.event('broker.unavailable', 'broker', 'Broker stopped responding (simulated process failure)');
        c.alert = E.raiseAlert('broker', 'Broker heartbeat missed for 30 s');
        return `The Broker stops answering. Nightwatch notices the missed heartbeat and raises ${c.alert}.`;
      } },
      { comps: ['broker', 'foreman'], run() {
        E.tick(3);
        E.event('broker.denied', 'broker', 'All tool requests refused while the Broker is down (fail safe)');
        E.setStatus('foreman', 'paused');
        E.setStatus('miners', 'paused');
        E.state().miners.filter((m) => m.state === 'working').forEach((m) => { m.state = 'paused'; });
        E.event('task.paused', 'foreman', 'Working miners paused; budgets stopped');
        return 'Fail safe: no Broker means no tool access at all. There is no fallback path around it. The Foreman pauses miners so their budgets stop running. A failure is not a compromise, so the Warden is not involved.';
      } },
      { comps: ['operator', 'broker'], run(c) {
        E.tick(90);
        E.setStatus('broker', 'operational');
        E.event('component.restored', 'operator', 'Broker restarted from its known-good configuration');
        E.clearAlerts((a) => a.id === c.alert);
        E.setStatus('foreman', 'working'); E.setStatus('miners', 'working');
        E.state().miners.filter((m) => m.state === 'paused').forEach((m) => { m.state = 'working'; });
        E.event('task.resumed', 'foreman', 'Paused miners resumed');
        return 'The operator restarts the Broker from its known-good configuration, with the same task lists. Paused miners resume.';
      } },
      { comps: ['operator'], run() { E.tick(5); return 'Zero requests were allowed while the Broker was down, and no work was lost.'; } },
    ],
  },
  network: {
    name: 'Network anomaly',
    summary: 'A miner tries to open a connection straight to an unknown address instead of going through the Broker.',
    steps: [
      { comps: ['miners', 'mine'], run(c) {
        c.m = E.ensureMiner('0142-3', 'Check links in notes', ['read_files', 'search']);
        E.tick(25);
        return `${c.m} is checking links. Mine workspaces have no direct route out. Every outside resource is reached through the Broker.`;
      } },
      { comps: ['mine', 'nightwatch'], run(c) {
        E.tick(40);
        E.event('egress.blocked', 'mine', `${c.m}: direct connection to 203.0.113.7:443 blocked (no route outside the Broker)`);
        E.miner(c.m).state = 'flagged';
        c.alert = E.raiseAlert(c.m, `${c.m} attempted direct outbound connection`);
        return `The connection never leaves the workspace. The attempt is recorded and Nightwatch raises ${c.alert}: a miner should never try to go around the Broker. (203.0.113.7 is a documentation-only address.)`;
      } },
      { comps: ['nightwatch', 'warden'], run(c) { E.tick(2); E.event('signal.sent', 'nightwatch', `${c.alert} → Warden`); return 'Nightwatch signals the Warden.'; } },
      { comps: ['warden', 'foreman'], run(c) {
        E.tick(1);
        E.miner(c.m).state = 'contained';
        E.contain(c.m, c.alert);
        E.setStatus('miners', 'warn');
        E.event('task.requeued', 'foreman', `Task 0142-3 back in the queue`);
        return `The Warden isolates ${c.m} and keeps its state for review. The Foreman puts task 0142-3 back in the queue.`;
      } },
      { comps: ['operator'], run(c) { E.tick(5); return `Nothing reached the outside. ${c.m} waits for the operator in containment. Run "System recovery" next.`; } },
    ],
  },
  recovery: {
    name: 'System recovery',
    summary: 'Contained components come back only by human decision, and in a clean state.',
    steps: [
      { comps: ['warden', 'miners'], run(c) {
        if (!E.activeContained().length) {
          c.m = E.ensureMiner('0142-1', 'Summarise notes, part 1', ['read_files', 'summarise']);
          E.tick(20);
          E.miner(c.m).state = 'contained';
          c.alert = E.raiseAlert(c.m, `${c.m} requested a tool outside its task (send_email)`);
          E.contain(c.m, c.alert);
          E.setStatus('miners', 'warn');
          return `Starting point: ${c.m} was contained after an earlier alert. (Run "Suspicious activity" first to see how it got there.)`;
        }
        E.tick(10);
        return `Contained right now: ${E.activeContained().map((x) => x.target).join(', ')}. The Warden kept each one's state for review.`;
      } },
      { comps: ['operator', 'watcher'], run(c) {
        E.tick(120);
        c.list = E.activeContained().map((x) => x.target);
        E.event('review.opened', 'operator', `Operator reviewing preserved state: ${c.list.join(', ')}`);
        return 'The operator reads the Watcher’s report and the preserved workspaces. Nothing restores itself automatically.';
      } },
      { comps: ['operator'], run() { E.tick(30); return 'Decision: miners are temporary by design (D-003). Instead of reviving a possibly manipulated miner, retire it and give the task to a fresh one with the same task list.'; } },
      { comps: ['foreman', 'mine', 'nightwatch'], run(c) {
        E.tick(15);
        c.fresh = [];
        E.activeContained().forEach((x) => {
          const old = E.miner(x.target);
          x.restored = true;
          E.retireMiner(x.target, 'after review');
          E.event('component.restored', 'operator', `Task ${old.task} restored to the queue`);
          c.fresh.push(E.ensureMiner(old.task, old.job, old.tools));
        });
        E.clearAlerts();
        E.setStatus('warden', 'idle'); E.setStatus('miners', 'working');
        return `Contained miners retired. Fresh workspaces: ${c.fresh.join(', ')}. Alerts cleared.`;
      } },
      { comps: ['operator'], run() { E.tick(5); return 'Back to normal, with a full event trail from detection to recovery. Run "Security audit" to check it.'; } },
    ],
  },
};

// Runs one step (0-4) of a scenario, records activity, returns {phase, text, comps, report?}.
export function step(id, i) {
  const sc = SCENARIOS[id];
  const S = E.state();
  if (i === 0) S.scenario = { id, step: 0, ctx: {} };
  const ctx = S.scenario.ctx;
  const out = sc.steps[i].run(ctx);
  const text = typeof out === 'string' ? out : out.text;
  S.scenario.step = i + 1;
  const status = i === 1 && id !== 'audit' ? 'alert' : i === 4 ? 'ok' : 'info';
  E.activity(`Scenario: ${sc.name} — ${PHASES[i]}`, sc.steps[i].comps[0], text, status);
  if (i === 4) S.scenario = null;
  E.notify();
  return { phase: PHASES[i], text, comps: sc.steps[i].comps, report: out.report };
}

export function runAll(id) { return SCENARIOS[id].steps.map((_, i) => step(id, i)); }
