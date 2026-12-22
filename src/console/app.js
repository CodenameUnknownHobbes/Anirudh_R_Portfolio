import { fill, h, mount, toDOM } from '../lib/h.js';
import { scrollTo } from '../lib/motion.js';
import { createHud, createToasts } from '../game/hud.js';
import { createScreens } from '../views/screens.js';
import { createParser } from './parser.js';
import { runBoot } from './boot.js';
import { createTerminal } from './terminal.js';

export function createConsole({ data, progress, showPlain }) {
  const { config, profile, alerts } = data;
  const { ui } = config;
  const parse = createParser(config);
  const toasts = createToasts();
  const chips = new Map();
  let finishBoot = () => {};
  let current = null;
  let heading, body, view;

  const terminal = createTerminal({
    config,
    onSkip: () => finishBoot(),
    onCommand: (raw) => run(raw),
  });
  const screens = createScreens({ data, progress, go: (id) => go(id, { focus: true }), run: (id) => run(id, { focus: true }) });

  const render = (id, title) => {
    current = id;
    heading.textContent = title;
    view.dataset.view = id;
    mount(body, ...screens.build(id));
    for (const [name, chip] of chips) {
      if (name === id) chip.setAttribute('aria-current', 'page');
      else chip.removeAttribute('aria-current');
    }
  };

  const reveal = (target, focus) => {
    const { top } = target.getBoundingClientRect();
    if (focus) target.focus({ preventScroll: true });
    if (top < 0 || top > window.innerHeight * 0.6) scrollTo(target);
  };

  const go = (id, { focus = false } = {}) => {
    render(id, config.headings[id]);
    history.replaceState(null, '', `#${id}`);
    terminal.print({ text: fill(ui.loaded, { id }), status: 'ok' });
    progress.award(`visit:${id}`, config.xp.visit);
    reveal(heading, focus);
  };

  const egg = (focus) => {
    config.egg.log.forEach((text) => terminal.print({ text, status: 'warn' }));
    if (!progress.has('egg')) screens.feed.push(alerts.eggAlert);
    render('egg', config.egg.title);
    progress.award('egg', config.egg.xp);
    reveal(heading, focus);
  };

  const utilities = {
    triage() {
      if (current !== 'soc-lab') go('soc-lab');
      screens.triage.focus();
      scrollTo(document.getElementById('triage'));
    },
    plain: () => showPlain(),
    clear() {
      terminal.clear();
      terminal.print({ text: ui.cleared });
    },
    reset() {
      progress.reset();
      terminal.print({ text: ui.resetDone, status: 'ok' });
      if (current === 'badges') render('badges', config.headings.badges);
    },
  };

  const run = (raw, { focus = false } = {}) => {
    finishBoot();
    const action = parse(raw);
    if (action.type === 'empty') return;
    terminal.print({ text: raw.trim(), status: 'cmd' });
    if (action.type === 'view') go(action.id, { focus });
    else if (action.type === 'utility') utilities[action.id]();
    else if (action.type === 'egg') egg(focus);
    else terminal.print({ text: fill(ui.notFound, { cmd: action.input }), status: 'err' });
  };

  progress.onChange(({ gained, unlocked, rankUp }) => {
    if (gained) terminal.print({ text: fill(ui.gained, { xp: gained }), status: 'xp' });
    for (const a of unlocked) {
      const text = fill(ui.unlocked, { label: a.label });
      terminal.print({ text, status: 'xp' });
      toasts.show(text);
    }
    if (rankUp) {
      const text = fill(ui.rankUp, { title: rankUp.title });
      terminal.print({ text, status: 'xp' });
      toasts.show(text);
    }
    if (unlocked.length && current === 'badges') render('badges', config.headings.badges);
  });

  const el = toDOM(
    h('div', { class: 'console', id: 'console' },
      h('a', { class: 'skip-link', href: '#view' }, ui.skipToView),
      h('header', { class: 'topbar' },
        h('p', { class: 'brand' }, config.title),
        createHud({ config, progress }),
        h('button', { type: 'button', class: 'button', on: { click: () => showPlain() } }, ui.plainOn)),
      h('main', null,
        h('section', { class: 'hero' },
          h('h1', null, profile.name),
          h('p', { class: 'headline' }, profile.headline),
          h('p', { class: 'intro' }, config.intro),
          h('div', { class: 'row' },
            h('button', { type: 'button', class: 'button primary', on: { click: () => run('triage') } }, ui.startTriage),
            h('span', { class: 'muted' }, profile.location))),
        h('div', { class: 'workspace' },
          h('div', { class: 'side' },
            h('nav', { 'aria-label': ui.commandsNav },
              h('ul', { class: 'commands' }, config.commands.map((c) =>
                h('li', null, h('button', {
                  type: 'button', class: 'button', on: { click: () => run(c.id) }, ref: (e) => chips.set(c.id, e),
                }, c.id))))),
            terminal.el),
          h('section', { class: 'view', id: 'view', tabindex: '-1', 'aria-labelledby': 'view-title', ref: (e) => (view = e) },
            h('h2', { id: 'view-title', tabindex: '-1', ref: (e) => (heading = e) }),
            h('div', { class: 'view-body', ref: (e) => (body = e) })))),
      h('footer', { class: 'footer' }, h('p', null, ui.footer)),
      toasts.el));

  return {
    el,
    start(initial) {
      const id = config.commands.some((c) => c.id === initial) ? initial : parse(initial).id;
      const first = config.headings[id] ? id : config.defaultView;
      render(first, config.headings[first]);
      const queue = alerts.triage.filter((a) => !progress.has(`triage:${a.id}`)).length;
      finishBoot = runBoot({ lines: config.boot, values: { queue }, print: terminal.print, onDone: terminal.ready });
    },
  };
}
