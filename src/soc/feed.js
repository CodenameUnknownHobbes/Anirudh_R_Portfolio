import { fill, h, toDOM } from '../lib/h.js';
import { onMotionChange, reducedMotion } from '../lib/motion.js';

const INTERVAL_MS = 4000;
const VISIBLE = 5;

const clock = () => new Date().toLocaleTimeString('en-GB');

// Cycles through the example alerts. Starts paused under reduced motion.
export function createFeed({ alerts, ui }) {
  let next = 0;
  let timer = null;
  let playing = false;
  let list, toggle;

  const push = (alert) => {
    list.prepend(toDOM(
      h('li', { class: alert.level >= 9 ? 'alert high' : 'alert' },
        h('p', { class: 'alert-meta' },
          h('time', null, clock()),
          h('span', { class: 'alert-kind' }, alert.kind),
          h('span', { class: 'alert-level' }, fill(ui.level, { n: alert.level }))),
        h('p', { class: 'alert-text' }, alert.text),
        h('p', { class: 'alert-source' },
          [alert.source, alert.host, alert.rule && fill(ui.rule, { id: alert.rule })].filter(Boolean).join(' · ')))));
    while (list.childElementCount > VISIBLE) list.lastElementChild.remove();
  };
  const advance = () => {
    push(alerts.feed[next]);
    next = (next + 1) % alerts.feed.length;
  };
  const setPlaying = (on) => {
    playing = on;
    clearInterval(timer);
    if (on) timer = setInterval(() => { if (!document.hidden && el.isConnected) advance(); }, INTERVAL_MS);
    toggle.textContent = on ? ui.pause : ui.resume;
  };

  const el = toDOM(
    h('section', { class: 'feed', 'aria-labelledby': 'feed-title' },
      h('div', { class: 'panel-head' },
        h('h3', { id: 'feed-title' }, ui.feedTitle, ' ', h('span', { class: 'badge' }, ui.simulated)),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'link-button', on: { click: () => setPlaying(!playing) }, ref: (e) => (toggle = e) }, ui.pause),
          h('button', { type: 'button', class: 'link-button', on: { click: () => advance() } }, ui.nextAlert))),
      h('ol', { class: 'alerts', ref: (e) => (list = e) }),
      h('p', { class: 'muted small' }, alerts.notice)));

  for (let i = 0; i < 3; i += 1) advance();
  setPlaying(!reducedMotion());
  onMotionChange(() => { if (reducedMotion()) setPlaying(false); });

  return { el, push };
}
