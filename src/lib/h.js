// Tiny element tree with two renderers: toDOM for the browser, toHTML for the
// build. Data only ever becomes text nodes or checked attributes, so neither
// renderer needs innerHTML.

const SVG_NS = 'http://www.w3.org/2000/svg';
const VOID = new Set(['br', 'hr', 'img', 'input', 'link', 'meta']);
const SAFE_URL = /^(https:\/\/|mailto:|#|\/(?!\/))/i;

// Lets views write `condition ? node : null` anywhere a child can go.
const present = (nodes) => nodes.flat(Infinity).filter((n) => n != null && n !== false && n !== '');

export const h = (tag, attrs, ...children) => ({ tag, attrs: attrs ?? {}, children: present(children) });

function checkAttr(name, value) {
  if (/^on/i.test(name) || name === 'style' || name === 'srcdoc') {
    throw new Error(`Attribute not allowed: ${name}`);
  }
  if ((name === 'href' || name === 'src') && !SAFE_URL.test(value)) {
    throw new Error(`URL not allowed: ${value}`);
  }
}

const entries = (attrs) =>
  Object.entries(attrs).filter(([k, v]) => k !== 'on' && k !== 'ref' && v != null && v !== false);

export function toDOM(node, ns = null) {
  if (typeof node !== 'object') return document.createTextNode(String(node));
  if (node instanceof Node) return node;
  const space = node.tag === 'svg' ? SVG_NS : ns;
  const el = space ? document.createElementNS(space, node.tag) : document.createElement(node.tag);
  for (const [name, value] of entries(node.attrs)) {
    checkAttr(name, value);
    el.setAttribute(name, value === true ? '' : String(value));
  }
  for (const [type, handler] of Object.entries(node.attrs.on ?? {})) {
    el.addEventListener(type, handler);
  }
  el.append(...node.children.map((c) => toDOM(c, space)));
  node.attrs.ref?.(el);
  return el;
}

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function toHTML(node) {
  if (typeof node !== 'object') return escape(node);
  const attrs = entries(node.attrs)
    .map(([name, value]) => {
      checkAttr(name, value);
      return value === true ? ` ${name}` : ` ${name}="${escape(value)}"`;
    })
    .join('');
  if (VOID.has(node.tag)) return `<${node.tag}${attrs}>`;
  return `<${node.tag}${attrs}>${node.children.map(toHTML).join('')}</${node.tag}>`;
}

export const mount = (parent, ...nodes) => parent.replaceChildren(...present(nodes).map((n) => toDOM(n)));

export const fill = (template, values) =>
  template.replace(/\{(\w+)\}/g, (whole, key) => (key in values ? String(values[key]) : whole));
