# How the Citadel Explorer works

My notes on how I built the portfolio explorer for The Citadel, and the rules it follows.

## Why it exists

I wanted something I can link from my IT resume that lets a recruiter or engineer spend a few
minutes inside The Citadel without touching any real infrastructure. It's a separate showcase, not a
second implementation: it never talks to the real project and the real project doesn't know it exists.

## Rules I held it to

1. **Only what the docs say.** Every component, responsibility, may/may-not, event name and decision
   comes from The Citadel's public-level docs (README, ARCHITECTURE, security model, permissions,
   event catalogue, decision log D-001 to D-022).
2. **Built vs designed is always visible.** Each component shows its real build status separately
   from the simulated state. Scenarios are labelled "Designed behaviour · simulated".
3. **The tagline isn't architecture.** "Observe. Coordinate. Execute. Protect." is shown as four
   *lenses* over the real components, not as four extra components.
4. **Public level only** (SECURITY.md in the Citadel repo): no IPs, hostnames, ports, paths, keys,
   real detection rules or incident detail. The one address in the network scenario, 203.0.113.7,
   is from a documentation-only range (RFC 5737).
5. **Nothing real can happen.** No shell, no SSH, no network, no AI. The terminal looks commands up
   in a fixed table; `sudo`, `rm`, `ssh`, `curl` and friends get a polite refusal that explains the
   matching Citadel principle.

## The engine

- `js/engine.js` holds one state object built from `INITIAL` in `js/data.js`.
- The **simulated clock** starts at 14:12:00 and only moves when the visitor acts (each action adds a
  fixed number of seconds). No `Date`, no `Math.random`, no timers, so the same clicks always give
  the same result.
- `event()` appends to the append-only event stream (names from the Citadel event catalogue, plus a
  few demo-only ones like `egress.blocked`, `signal.sent`, `report.written`).
- `activity()` records every visitor interaction: time, action, component, result, status.
- `audit()` checks the current state against 13 documented rules. It's a pure function of state, so
  the same state always gives the same report, and it changes nothing (the Watcher can't act).
- `reset()` rebuilds the state from `INITIAL`.

## The scenarios

Each one walks the same five phases: initial conditions, detection, component involved, response,
outcome. They're written so they chain:

| Scenario | What it shows | Ends with |
|---|---|---|
| Suspicious activity | Broker denies an off-list tool → Nightwatch alert → Warden contains the miner | Miner contained, waiting on me |
| Network anomaly | A direct outbound connection never leaves the Mine → alert → containment | Miner contained, task re-queued |
| System recovery | I review the preserved state, retire the miner, a fresh one takes the task | Back to nominal |
| Service failure | Broker goes down → fail safe: no tool access at all, Foreman pauses miners → I restart it | Back to nominal, zero requests allowed while down |
| Security audit | The Watcher's report on whatever state you're in | Report only |

If a scenario needs something that isn't there (e.g. recovery with nothing contained), its first
phase sets up the starting point and says so.

## Security of the page itself

- Content Security Policy in a meta tag: `default-src 'self'`, `connect-src 'none'`,
  `form-action 'none'`, `base-uri 'none'`. No inline scripts or styles.
- All text goes into the page through `textContent` (helper in `js/dom.js`), never `innerHTML`, so
  whatever a visitor types is only ever text.
- `frame-ancestors` can't be set from a meta tag, and GitHub Pages doesn't let me set headers. That's
  acceptable for a read-only demo with nothing to click-jack.

## Testing

`tests/smoke.mjs` drives headless Chromium at desktop (1440×900) and phone (390×844) sizes: every
tab, all documented commands, refusal and unknown-command errors, tab completion, history, every
scenario, the audit's 13 checks, the activity log, reset, no horizontal page scroll, no outside
network requests and no page errors. 21 checks per size, 42 in total.

## Hosting

GitHub Pages from this repo's `main` branch. Static files only, nothing on my lab is exposed.
