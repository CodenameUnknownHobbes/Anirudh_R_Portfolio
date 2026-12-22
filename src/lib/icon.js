import { h } from './h.js';
import icons from '../data/icons.json';

export const icon = (name) =>
  h('svg', { class: 'icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' },
    (icons[name] ?? []).map(([tag, attrs]) => h(tag, attrs)));
