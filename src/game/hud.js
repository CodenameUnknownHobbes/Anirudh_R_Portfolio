import { fill, h, mount, toDOM } from '../lib/h.js';
import { icon } from '../lib/icon.js';

export function createHud({ config, progress }) {
  const { ui } = config;
  const el = toDOM(h('div', { class: 'hud' }));
  const render = () => {
    const xp = progress.xp();
    const { number, title, from, next } = progress.level();
    const max = next ? next.at - from : 1;
    const value = next ? xp - from : 1;
    const goal = next ? fill(ui.nextRank, { xp: next.at - xp, title: next.title }) : ui.topRank;
    mount(el,
      h('p', { class: 'hud-rank' },
        h('span', { class: 'sr-only' }, `${ui.rank}: `), h('strong', null, `L${number}`), ` ${title}`),
      h('progress', { max, value, 'aria-label': goal }, goal),
      h('p', { class: 'hud-xp', title: goal }, `${xp} ${ui.xpUnit}`));
  };
  progress.onChange(render);
  render();
  return el;
}

export function achievementList({ config, progress }) {
  const { ui } = config;
  return h('ul', { class: 'achievements' },
    progress.achievements().map((a) => {
      const hidden = a.secret && !a.earned;
      return h('li', { class: a.earned ? 'earned' : null },
        icon(a.earned ? 'star' : 'lock'),
        h('div', null,
          h('p', { class: 'item-title' }, hidden ? ui.secretLabel : a.label),
          h('p', { class: 'muted' }, hidden ? ui.secretDesc : a.desc),
          h('p', { class: 'sr-only' }, a.earned ? ui.earned : ui.locked)));
    }));
}

const TOAST_MS = 3500;

// Announced by the terminal log, so the toast itself is visual only.
export function createToasts() {
  const el = toDOM(h('div', { class: 'toasts', 'aria-hidden': 'true' }));
  const queue = [];
  const showNext = () => {
    if (!queue.length) return el.replaceChildren();
    mount(el, h('p', { class: 'toast' }, icon('star'), queue.shift()));
    setTimeout(showNext, TOAST_MS);
  };
  return {
    el,
    // One at a time, so toasts never pile up over the content.
    show(text) {
      queue.push(text);
      if (!el.childElementCount) showNext();
    },
  };
}
