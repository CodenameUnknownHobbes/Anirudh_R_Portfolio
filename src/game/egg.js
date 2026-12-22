import { h } from '../lib/h.js';

// What a guest sees after asking for more privileges than they were given.
export const eggBanner = ({ egg, email }) =>
  h('section', { class: 'egg', 'aria-label': egg.title },
    h('div', null, h('p', { class: 'egg-title' }, egg.title), h('p', null, egg.text)),
    h('a', { href: `mailto:${email}` }, egg.action));
