import { fill, h, mount, toDOM } from '../lib/h.js';

const TOAST_MS = 5000;

// Level, XP bar, achievement list and unlock toast.
export function createHud({ progress, game, ui }) {
  const refs = {};
  const keep = (name) => (el) => { refs[name] = el; };
  let timer;

  const meter = toDOM(
    h('div', { class: 'meter' },
      h('span', { class: 'level', ref: keep('level') }),
      h('div', { class: 'bar', role: 'progressbar', 'aria-label': ui.progress, 'aria-valuemin': '0', 'aria-valuemax': '100', ref: keep('bar') },
        h('div', { ref: keep('fill') })),
      h('span', { class: 'xp', ref: keep('xp') })),
  );
  const achievements = toDOM(
    h('section', { class: 'achievements', 'aria-labelledby': 'achievements-title' },
      h('h2', { id: 'achievements-title', ref: keep('title') }),
      h('ul', { ref: keep('list') })),
  );
  const toast = toDOM(h('div', { class: 'toast-area', role: 'status' }));

  return {
    meter,
    achievements,
    toast,
    update() {
      const list = progress.achievements();
      refs.level.textContent = fill(ui.level, { n: progress.level() });
      refs.xp.textContent = fill(ui.xp, { n: progress.xp() });
      refs.bar.setAttribute('aria-valuenow', progress.percent());
      refs.bar.setAttribute('aria-valuetext', `${refs.level.textContent}, ${refs.xp.textContent}`);
      refs.fill.style.width = `${progress.percent()}%`; // CSSOM, so the CSP allows it
      refs.title.textContent = fill(game.ui.title, { n: list.filter((a) => a.earned).length, total: list.length });
      // A secret achievement stays out of the list until it is found.
      mount(refs.list, ...list.filter((a) => a.earned || !a.secret).map((a) =>
        h('li', { class: a.earned ? 'is-earned' : null },
          h('span', { 'aria-hidden': 'true' }, a.earned ? '■ ' : '□ '),
          a.label,
          h('span', { class: 'sr-only' }, `, ${a.earned ? game.ui.unlocked : game.ui.locked}`))));
    },
    celebrate(achievement) {
      clearTimeout(timer);
      mount(toast, h('p', { class: 'toast' }, h('strong', null, game.ui.toast), ` ${achievement.label}`));
      timer = setTimeout(() => mount(toast), TOAST_MS);
    },
  };
}
