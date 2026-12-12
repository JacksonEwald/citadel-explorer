// Static data for the explorer. Everything here comes from The Citadel's public-level docs
// (README, ARCHITECTURE, security model, permissions, event catalogue, decision log).
// Nothing here is live, and nothing here describes real hosts, addresses, paths or keys.

// Build status of the REAL project, separate from the simulated runtime state.
export const BUILD = {
  built: { label: 'Built', note: 'Implemented and running in the real project.' },
  progress: { label: 'In progress', note: 'Being written now.' },
  designed: { label: 'Designed', note: 'Specified in the architecture docs. Not implemented yet.' },
  human: { label: 'Human', note: 'A person, not software.' },
};

export const DIVISIONS = {
  watchtower: { name: 'Watchtower', tag: 'Oversight', blurb: 'Observes and governs. Reads events; the only part that can act on the workforce is the Warden, and it can only take power away.' },
  coalmine: { name: 'Coalmine', tag: 'Execution', blurb: 'Turns objectives into tasks done by temporary AI agents, each in its own workspace, with every tool reached through the Broker.' },
  other: { name: 'Other Systems', tag: 'Independent', blurb: 'Independent applications that connect through defined interfaces, or run on their own.' },
  operator: { name: 'Operator', tag: 'Human', blurb: 'The human in charge. Final authority, and the only one who restores anything.' },
};

// The tagline "Observe. Coordinate. Execute. Protect." is a way of reading the architecture,
// not four components. Each lens highlights the components that carry that duty.
export const LENSES = {
  observe: { name: 'Observe', ids: ['watcher', 'nightwatch'], text: 'See what is running, what changed and what looks wrong. The Watcher reports; Nightwatch detects. Neither can act.' },
  coordinate: { name: 'Coordinate', ids: ['manager', 'foreman'], text: 'Turn an objective into tasks, start miners, keep each task inside its time and cost budget.' },
  execute: { name: 'Execute', ids: ['miners', 'mine', 'broker', 'depot'], text: 'Temporary miners do the work in isolated workspaces, reach tools only through the Broker, and leave results in the Depot.' },
  protect: { name: 'Protect', ids: ['warden', 'broker', 'nightwatch'], text: 'Deny by default, detect separately from enforcing, contain without stopping the rest. Restoring is a human decision.' },
};

export const COMPONENTS = {
  operator: {
    name: 'Operator', division: 'operator', build: 'human',
    role: 'The human in charge of the ecosystem.',
    responsibilities: ['Sets objectives.', 'Reviews every result before it takes effect outside the ecosystem.', 'Is the only one who restores a contained component.'],
    may: ['Everything: full authority over every division.'],
    mayNot: [],
    links: [['manager', 'sends objectives to'], ['depot', 'reviews results in'], ['watcher', 'reads reports from'], ['town', 'works through']],
    events: ['component.restored'], decisions: ['D-007'],
  },
  watcher: {
    name: 'The Watcher', division: 'watchtower', build: 'progress',
    role: 'Intelligence gathering and observation.',
    responsibilities: ['Collects observations about the ecosystem: what is running, what changed, what is new.', 'Produces readable summaries and reports for the operator.', 'Feeds the visual operational interface.'],
    takesIn: 'Status and activity from components; events from connected Other Systems.',
    produces: 'Reports, summaries, and observations shared with Nightwatch.',
    may: ['Read status and events.', 'Write reports.'],
    mayNot: ['Take any action on the ecosystem.'],
    links: [['nightwatch', 'shares observations with'], ['operator', 'reports to'], ['town', 'feeds']],
    events: [], decisions: ['D-001'],
    buildNote: 'Being written by hand in Python: collectors, models, change detection, reports and a read-only API, with 13 acceptance criteria (own Linux service and identity, cannot act, security tested).',
  },
  nightwatch: {
    name: 'Nightwatch', division: 'watchtower', build: 'designed',
    role: 'Continuous monitoring and anomaly detection.',
    responsibilities: ['Watches the ecosystem around the clock.', 'Compares activity against expected behaviour and flags anomalies.', 'Raises alerts for the Warden and the operator.'],
    takesIn: 'Activity, resource usage and events across the ecosystem.',
    produces: 'Alerts and anomaly signals.',
    may: ['Read events.', 'Raise and clear alerts.', 'Signal the Warden.'],
    mayNot: ['Contain, stop or change anything. Deciding and enforcing belongs to the Warden.', 'Use AI. Detection must be predictable and resistant to persuasion.'],
    links: [['warden', 'signals'], ['operator', 'alerts'], ['watcher', 'receives observations from']],
    events: ['alert.raised', 'alert.cleared'], decisions: ['D-005', 'D-006'],
  },
  warden: {
    name: 'Warden', division: 'watchtower', build: 'designed',
    role: 'Security enforcement and containment.',
    responsibilities: ['Responds to signals raised by Nightwatch.', 'Contains compromised or malfunctioning components: pause, isolate or shut down.', 'Preserves the state of a contained component for review.'],
    takesIn: 'Signals from Nightwatch; instructions from the operator.',
    produces: 'Containment actions and an audit record of each one.',
    may: ['Pause, isolate or stop a component.', 'Preserve its state for review.'],
    mayNot: ['Grant or restore anything. Containment only takes power away.', 'Use AI.'],
    links: [['nightwatch', 'acts on signals from'], ['mine', 'can contain'], ['broker', 'can contain'], ['operator', 'hands restores to']],
    events: ['component.contained'], decisions: ['D-005', 'D-006'],
  },
  manager: {
    name: 'The Manager', division: 'coalmine', build: 'designed',
    role: 'Receives objectives and coordinates execution.',
    responsibilities: ['Accepts objectives from the operator or connected systems.', 'Breaks an objective into individual tasks.', 'Hands tasks to the Foreman and assembles the results.'],
    takesIn: 'Objectives.', produces: 'Task plans and completed results.',
    may: ['Plan tasks.', 'Request resources for a task.'],
    mayNot: ['Grant access, to itself or anyone.'],
    links: [['foreman', 'hands tasks to'], ['operator', 'takes objectives from'], ['press', 'can take requests from']],
    events: ['objective.received', 'objective.planned', 'objective.completed'], decisions: ['D-008'],
  },
  foreman: {
    name: 'The Foreman', division: 'coalmine', build: 'designed',
    role: 'Supervises task execution and worker activity.',
    responsibilities: ['Starts and stops miners for each task.', 'Tracks progress, time and cost against each task’s budget.', 'Retries or stops work that stalls or fails.'],
    takesIn: 'Tasks from the Manager.', produces: 'Task status and progress reports.',
    may: ['Start, pause and stop miners.', 'Enforce budgets and timeouts.'],
    mayNot: ['Enforce security. That belongs to Watchtower.', 'Use AI.'],
    links: [['miners', 'starts'], ['manager', 'takes tasks from']],
    events: ['task.assigned', 'task.completed', 'task.failed', 'task.budget_exceeded'], decisions: ['D-006'],
  },
  miners: {
    name: 'Coal Miners', division: 'coalmine', build: 'designed',
    role: 'Temporary AI agents, one per task.',
    responsibilities: ['Each miner is created for one task and removed when it is done.', 'Works only inside the Mine, with only the tools its task needs.', 'Writes its output to the Depot.'],
    takesIn: 'One task from the Foreman.', produces: 'Task output in the Depot.',
    may: ['Use the tools on its task’s list, through the Broker.', 'Write to its own Depot slot.'],
    mayNot: ['Hold long-lived credentials.', 'Reach another miner’s workspace.', 'Connect anywhere directly.'],
    links: [['broker', 'requests tools from'], ['depot', 'writes output to'], ['mine', 'runs inside']],
    events: ['miner.started', 'miner.retired'], decisions: ['D-003'],
  },
  mine: {
    name: 'The Mine', division: 'coalmine', build: 'designed',
    role: 'Isolated execution environment for miners.',
    responsibilities: ['Provides an isolated workspace per miner.', 'Applies limits on time and resources.', 'Keeps one miner’s work separate from another’s.'],
    takesIn: 'Miners created by the Foreman.', produces: 'Completed work, handed to the Depot.',
    may: ['Run miners inside their limits.'],
    mayNot: ['Give a workspace a direct route out. Everything goes through the Broker.'],
    links: [['miners', 'hosts'], ['depot', 'hands work to']],
    events: ['miner.started', 'miner.retired'], decisions: ['D-003'],
  },
  broker: {
    name: 'The Broker', division: 'coalmine', build: 'designed',
    role: 'The only route to tools, resources and credentials.',
    responsibilities: ['Sits between miners and every tool, service or resource they use.', 'Gives each task only what it has been permitted.', 'Records every request it handles.'],
    takesIn: 'Tool and resource requests from miners.', produces: 'Brokered results and a request log.',
    may: ['Allow requests on a task’s list; add credentials on the way out.'],
    mayNot: ['Allow anything not explicitly permitted.', 'Hand credentials to a miner.', 'Use AI.'],
    links: [['miners', 'serves'], ['warden', 'can be contained by']],
    events: ['broker.request', 'broker.denied'], decisions: ['D-004', 'D-006'],
  },
  depot: {
    name: 'The Depot', division: 'coalmine', build: 'designed',
    role: 'Stores inputs and outputs. Runs nothing.',
    responsibilities: ['Holds the inputs a task needs and the outputs it produces.', 'Keeps each task’s output separate and traceable.', 'Holds results until they are reviewed and released.'],
    takesIn: 'Resources for tasks; outputs from miners.', produces: 'Reviewed, released results.',
    may: ['Store and release reviewed results.'],
    mayNot: ['Run anything.', 'Release a result nobody reviewed.'],
    links: [['operator', 'waits for review by'], ['miners', 'receives output from']],
    events: ['artifact.stored', 'artifact.reviewed'], decisions: ['D-007'],
  },
  town: {
    name: 'Town interface', division: 'other', build: 'built',
    role: 'The operator’s visual interface: the ecosystem drawn as a frontier town.',
    responsibilities: ['Shows each component as a building with a status ledger and event wire.', 'Carries the operator’s fixed orders to a building’s Gate.', 'Sends notifications to the operator’s phone.'],
    takesIn: 'One read-only status feed per building.', produces: 'Signed operator orders.',
    may: ['Read status feeds.', 'Deliver fixed, signed orders: approve, stop, cut, answer.'],
    mayNot: ['Grant permissions. Grants stay at the terminal.', 'Reach a building except through its Gate.'],
    links: [['operator', 'is used by'], ['press', 'runs'], ['watcher', 'will be fed by']],
    events: [], decisions: ['D-012', 'D-017', 'D-018'],
    buildNote: 'Running today: TypeScript and SVG, a small Node server with a strict Content Security Policy, a hardened systemd service under its own Linux user, reachable only through a private VPN or an identity-aware access proxy, no public inbound ports, phone notifications by Web Push, automated tests.',
  },
  press: {
    name: 'The Press', division: 'other', build: 'built',
    role: 'An Other System that plans, renders and schedules short videos, with a human approving each step.',
    responsibilities: ['AI proposes and writes; code checks every output against fixed rules.', 'Renders videos in a headless browser and checks them (length, size, not blank, not frozen).', 'Waits for the operator’s approval at every step before anything is posted.'],
    takesIn: 'Fixed operator orders through its Gate.', produces: 'Reviewed videos, captions and scheduled posts.',
    may: ['Accept only a fixed list of orders, each re-checked on arrival.'],
    mayNot: ['Post anything the operator did not approve.', 'Hold the posting key. A separate no-AI user does.'],
    links: [['town', 'is shown in'], ['operator', 'is approved by']],
    events: [], decisions: ['D-015', 'D-017', 'D-022'],
    buildNote: 'Running today: Python, separate Linux users per role, a Gate that re-validates every order (fixed kinds, signed, no replays, expires after 10 minutes), more than 130 automated tests.',
  },
};

export const DECISIONS = {
  'D-001': 'Split the ecosystem into Watchtower, Coalmine and Other Systems: oversight should not be part of the workforce it oversees.',
  'D-002': 'No division has unrestricted authority over another.',
  'D-003': 'Coal Miners are temporary, one per task: nothing a miner holds carries into the next task.',
  'D-004': 'All tool and resource access goes through the Broker: one place to permit, limit and record access.',
  'D-005': 'Detection (Nightwatch) and enforcement (Warden) are separate components.',
  'D-006': 'Nightwatch, Warden, Foreman and Broker use no AI: oversight must be predictable and resistant to persuasion.',
  'D-007': 'Results wait in the Depot for human review before they take effect.',
  'D-008': 'The Manager starts as fixed rules; AI planning comes later.',
  'D-009': 'The Citadel runs in its own dedicated environment.',
  'D-012': 'The interface is a frontier town; the town is the interface.',
  'D-015': 'The Press joins as an Other System.',
  'D-017': 'The operator runs The Press from the town with fixed, signed orders through a Gate.',
  'D-018': 'Every building gets a keeper (own Linux user), a window (status feed) and a door (Gate). Town orders can stop or approve, never grant.',
  'D-022': 'A separate no-AI user holds the posting key.',
};

export const AUTHORITY = [
  ['Watchtower', '—', 'observe; Warden can contain', 'observe; Warden can contain'],
  ['Coalmine', 'none', '—', 'only through reviewed results'],
  ['Other Systems', 'none', 'request work via the Manager', 'defined interfaces only'],
  ['Operator', 'full', 'full', 'full'],
];

export const PRINCIPLES = [
  ['Separation of duties', 'Observing, detecting, enforcing, planning and executing are different components.'],
  ['Least privilege', 'Each component gets only what its job needs.'],
  ['Deny by default', 'Access that has not been explicitly permitted is refused.'],
  ['No self-authority', 'No component, and no AI, controls its own security boundaries.'],
  ['Containment over prevention alone', 'Assume something will go wrong; make sure it can be contained.'],
  ['Fail safe', 'If a controlling component is unavailable, the capability it controls stops.'],
  ['Human recovery', 'Restoring a contained component is always a human decision.'],
];

export const LAYERS = [
  ['Identity', 'Every component has its own identity.'],
  ['Permission', 'What each identity may do is explicitly defined.'],
  ['Isolation', 'Miners run in separate workspaces inside the Mine.'],
  ['Mediation', 'Tools and resources are reached only through the Broker.'],
  ['Observation', 'Watchtower sees activity across the ecosystem.'],
  ['Containment', 'The Warden can isolate a component without stopping the rest.'],
];

// Fictional starting state. Times are simulated; the clock only moves when the visitor acts,
// so every run of the demo replays the same way.
export const INITIAL = {
  clock: '14:12:00',
  objective: { id: 'obj_0142', title: 'Summarise this week’s project notes', tasks: 3, done: 1 },
  status: {
    operator: 'operational', watcher: 'operational', nightwatch: 'operational', warden: 'idle',
    manager: 'working', foreman: 'working', miners: 'working', mine: 'operational',
    broker: 'operational', depot: 'operational', town: 'operational', press: 'operational',
  },
  miners: [
    { id: 'miner-07', task: '0142-1', job: 'Summarise notes, part 1', tools: ['read_files', 'summarise'], state: 'working', budget: '6 of 15 min' },
    { id: 'miner-09', task: '0142-3', job: 'Check links in notes', tools: ['read_files', 'search'], state: 'working', budget: '3 of 10 min' },
  ],
  retiredToday: 11,
  depot: { waiting: 1, released: 4, rejected: 0 },
  broker: { requests: 58, denied: 0, tools: ['search', 'read_files', 'summarise'] },
  events: [
    ['14:00:00', 'objective.received', 'manager', 'Objective obj_0142: summarise this week’s project notes'],
    ['14:00:02', 'objective.planned', 'manager', 'Planned 3 tasks'],
    ['14:01:05', 'task.assigned', 'foreman', 'miner-07 → task 0142-1 (summarise part 1)'],
    ['14:01:06', 'task.assigned', 'foreman', 'miner-08 → task 0142-2 (summarise part 2)'],
    ['14:02:10', 'task.assigned', 'foreman', 'miner-09 → task 0142-3 (check links)'],
    ['14:03:12', 'broker.request', 'broker', 'miner-07: read_files → allowed'],
    ['14:04:40', 'broker.request', 'broker', 'miner-09: search → allowed'],
    ['14:08:15', 'task.completed', 'foreman', 'miner-08 finished task 0142-2'],
    ['14:08:16', 'miner.retired', 'mine', 'miner-08 retired, workspace removed'],
    ['14:09:02', 'artifact.stored', 'depot', 'Result 0142-2 stored, waiting for review'],
  ],
};
