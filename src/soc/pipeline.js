import { h, toDOM } from '../lib/h.js';
import { icon } from '../lib/icon.js';

export function createPipeline({ nodes, ui, onOpen }) {
  const buttons = new Map();
  let detail;

  const select = (node) => {
    for (const [id, button] of buttons) button.setAttribute('aria-pressed', String(id === node.id));
    detail.replaceChildren(
      toDOM(h('strong', null, node.label)),
      toDOM(h('span', null, node.explain)));
    onOpen(node.id);
  };

  return toDOM(
    h('div', { class: 'pipeline' },
      h('ol', { class: 'nodes' },
        nodes.map((node) =>
          h('li', null,
            h('button', {
              type: 'button', class: 'node', 'aria-pressed': 'false', 'aria-controls': 'node-detail',
              on: { click: () => select(node) }, ref: (e) => buttons.set(node.id, e),
            }, icon(node.icon), h('span', null, node.label))))),
      h('p', { id: 'node-detail', class: 'node-detail', role: 'status', ref: (e) => (detail = e) }, ui.pipelineHint)));
}
