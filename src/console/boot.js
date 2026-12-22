import { h } from '../lib/h.js';

// The lines fade in one after another with CSS. Nothing waits for them, so the
// console is usable straight away.
export const bootLog = ({ boot, ui }) =>
  h('section', { class: 'boot', 'aria-label': ui.bootLabel },
    boot.map((line) => h('p', { class: line.highlight ? 'ok' : null }, line.text)));
