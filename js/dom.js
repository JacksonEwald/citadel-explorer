// Tiny DOM helper. Text always goes in through textContent, never innerHTML.
export function h(tag, attrs, ...kids) {
  const svg = ['svg', 'g', 'rect', 'text', 'path', 'circle', 'defs', 'marker', 'title', 'tspan'].includes(tag);
  const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else if (k === 'style') el.style.cssText = v; // CSSOM, allowed by the CSP (style attributes are not)
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return el;
}
export const clear = (el) => { while (el.firstChild) el.firstChild.remove(); return el; };
