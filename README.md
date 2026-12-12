# Citadel Explorer

An interactive simulation of **The Citadel**, my AI-agent ecosystem, built so someone reading my
resume can explore the architecture instead of reading claims about it.

> This is an interactive simulation of Citadel's architecture. Commands and system operations are
> simulated and do not interact with live infrastructure.

## What you can do

| Tab | What it is |
|---|---|
| **Command Centre** | Simulated health, component states, security events, the six security layers, the current objective, recent events. |
| **Architecture** | Click any component for its role, responsibilities, may / may not, relationships, events and decisions. Read the design by duty (Observe, Coordinate, Execute, Protect). Authority matrix and principles. |
| **Terminal** | A simulated terminal with predefined commands (`help`, `status`, `security audit`, `inspect broker`, `scenario run suspicious`, ...). History, tab completion, clear. |
| **Scenarios** | Five repeatable, fictional scenarios (suspicious activity, security audit, service failure, network anomaly, system recovery), each stepped through five phases. |
| **Activity** | Every interaction you make, with time, action, component, result and status, plus the system event stream. Reset restores the start. |
| **About** | What The Citadel is, why I'm building it, and exactly what is built versus designed. |
| **Town view** (button in the top bar) | My real town interface (the frontier town I built as The Citadel's console), with my own buildings, running on this explorer's simulated data. Run a scenario and the sheriff raises the alarm, the jail locks a miner up, the trading post closes. |

## Honest labels

Every component carries two separate things:

- **Simulated state** (the dot): what this demo is pretending right now.
- **Real build status** (the tag): *Built*, *In progress* or *Designed*, from the real project.

Today the town interface, its Gate and The Press are built and running; The Watcher is in progress;
Nightwatch, Warden and all of Coalmine are designed but not built. The scenarios show the **designed**
behaviour and say so.

## How it works

Plain HTML, CSS and JavaScript modules. No dependencies, no build step, no backend, no AI calls,
no network requests (the Content Security Policy blocks them). A deterministic engine: the simulated
clock only moves when you act, so every run replays exactly. Details in
[`docs/how-it-works.md`](docs/how-it-works.md).

```
index.html          shell, About text, disclaimer
css/style.css       dark theme, responsive layout
js/data.js          components, lenses, decisions, initial state (from the Citadel docs)
js/engine.js        state, simulated clock, events, activity log, audit
js/scenarios.js     the five scenarios
js/terminal.js      command table and output
js/views.js         Command Centre, Architecture, Scenarios, Activity
js/main.js          tabs, terminal input, wiring
js/town.js          the town view (ported from my real town interface)
js/town-data.js     town layout and buildings (from the real town config, trimmed)
css/town.css        the town's styles, scoped to the town view
town/sprites/       my original building and prop SVGs
town/fonts/         the town's fonts, self-hosted (SIL Open Font License)
tests/smoke.mjs     headless browser test (desktop + phone)
```

## Run it locally

```
python3 -m http.server 8490 --bind 127.0.0.1
# open http://127.0.0.1:8490/
```

Test (needs a Playwright install somewhere; the site itself needs nothing):

```
PLAYWRIGHT=/path/to/node_modules/playwright node tests/smoke.mjs http://127.0.0.1:8490/
```

## Related

- Public development log: [The-Citadel-Development](https://github.com/JacksonEwald/The-Citadel-Development)

All rights reserved. See [`LICENSE`](LICENSE).
