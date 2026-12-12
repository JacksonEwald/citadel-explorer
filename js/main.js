import { h, clear } from './dom.js';
import * as E from './engine.js';
import * as V from './views.js';
import { execute, complete } from './terminal.js';
import { openTown, closeTown, updateTown } from './town.js';

const TABS = ['command-centre', 'architecture', 'terminal', 'scenarios', 'activity', 'about'];
let tab = 'command-centre';
let pick = null;

function render() {
  const S = E.state(), o = E.overall();
  document.getElementById('clock').textContent = E.clock();
  const pill = document.getElementById('overall');
  pill.textContent = o.label;
  pill.className = `pill ${o.level}`;
  for (const t of TABS) document.getElementById(`v-${t}`).hidden = t !== tab;
  document.querySelectorAll('.tabs a').forEach((a) => a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'));
  const root = document.getElementById(`v-${tab}`);
  if (tab === 'command-centre') V.commandCentre(root);
  if (tab === 'architecture') V.architecture(root, pick);
  if (tab === 'scenarios') V.scenarios(root, pick);
  if (tab === 'activity') V.activity(root);
  pick = null;
  updateTown();
  return S;
}

// go(tab, arg): arg picks a component (architecture), a scenario, or a command to run (terminal).
const townRoot = document.getElementById('town');
function go(t, arg) {
  if (t === 'town') {
    townRoot.dataset.back = tab;
    if (location.hash !== '#town') history.replaceState(null, '', '#town');
    openTown(townRoot, arg);
    return;
  }
  closeTown(townRoot);
  if (!TABS.includes(t)) t = 'command-centre';
  if (location.hash !== `#${t}`) history.replaceState(null, '', `#${t}`);
  tab = t;
  pick = arg || null;
  if (t === 'terminal') {
    render();
    if (arg) run(arg);
    document.getElementById('term-input').focus({ preventScroll: true });
    return;
  }
  render();
  window.scrollTo({ top: 0 });
}
V.setNavigator(go);
E.subscribe(render);

/* ---------- terminal ---------- */
const term = {
  el: document.getElementById('term'),
  history: [],
  pos: 0,
  clear() { clear(this.el); },
  print(rows) {
    for (const r of rows) {
      const line = h('div', { class: 'tl' });
      if (typeof r === 'string') line.textContent = r || ' ';
      else for (const [cls, txt] of r) line.append(h('span', { class: cls || null, text: txt }));
      this.el.append(line);
    }
    this.el.scrollTop = this.el.scrollHeight;
  },
};
function run(cmd) {
  const input = cmd.trim();
  if (!input) return;
  term.history.push(input);
  term.pos = term.history.length;
  term.print([[['prompt', 'visitor@citadel-sim:~$ '], ['', input]]]);
  const out = execute(input, term);
  if (out) term.print(out);
  term.print(['']);
}
const input = document.getElementById('term-input');
document.getElementById('term-form').addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; run(v); });
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' && term.history.length) { e.preventDefault(); term.pos = Math.max(0, term.pos - 1); input.value = term.history[term.pos] || ''; }
  else if (e.key === 'ArrowDown') { e.preventDefault(); term.pos = Math.min(term.history.length, term.pos + 1); input.value = term.history[term.pos] || ''; }
  else if (e.key === 'Tab') {
    e.preventDefault();
    const hits = complete(input.value);
    if (hits.length === 1) input.value = hits[0] + (hits[0].endsWith(' ') ? '' : ' ');
    else if (hits.length > 1) term.print([[['muted', hits.join('   ')]]]);
  } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); term.clear(); }
});
document.getElementById('term').addEventListener('click', () => { if (!getSelection().toString()) input.focus({ preventScroll: true }); });
const CHIPS = ['help', 'status', 'service list', 'security audit', 'network status', 'storage report', 'watchtower status', 'coalmine status', 'scenario run suspicious', 'logs', 'clear'];
document.getElementById('term-chips').append(...CHIPS.map((c) => h('button', { class: 'chip cmdchip', type: 'button', onclick: () => run(c), text: c })));
term.print([
  [['head', 'citadel-sim']], [['muted', 'Simulated terminal for The Citadel. Predefined commands only. Nothing here touches a real machine.']],
  [['muted', 'Type '], ['cmd', 'help'], ['muted', ' to begin, or try '], ['cmd', 'status'], ['muted', '.']], '',
]);

/* ---------- shell ---------- */
document.getElementById('town-btn').addEventListener('click', () => go('town'));
townRoot.addEventListener('back', () => go(townRoot.dataset.back || 'command-centre'));
document.getElementById('reset').addEventListener('click', () => {
  E.reset();
  term.clear();
  term.print([[['ok', 'Simulation reset to its initial state.']], '']);
});
document.querySelectorAll('.tabs a').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.tab); }));
window.addEventListener('hashchange', () => go(location.hash.slice(1)));
go(location.hash.slice(1) || 'command-centre');
