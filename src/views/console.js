import { bootLog } from '../console/boot.js';
import { createParser } from '../console/parser.js';
import { createTerminal } from '../console/terminal.js';
import { eggBanner } from '../game/egg.js';
import { createHud } from '../game/hud.js';
import { fill, h, mount, toDOM } from '../lib/h.js';
import { reducedMotion } from '../lib/motion.js';
import { renderScreen } from './screens.js';

export function createConsole({ data, progress, showPlain }) {
  const { config, profile, game } = data;
  const { ui, messages, commands } = config;
  const parse = createParser({ commands, utilities: config.utilities, eggTriggers: game.egg.triggers });
  const hud = createHud({ progress, game, ui });
  const terminal = createTerminal({ config, onCommand: open, onRun: run });
  let current = commands[0].id;
  let eggSlot;
  let output;

  const el = toDOM(
    h('div', { id: 'console', class: 'console' },
      h('a', { class: 'skip-link', href: '#cmd', on: { click: (e) => { e.preventDefault(); terminal.focus(); terminal.el.scrollIntoView({ block: 'center' }); } } }, ui.skip),
      h('header', { class: 'panel topbar' },
        h('p', { class: 'session' },
          h('span', { class: 'lamp', 'aria-hidden': 'true' }),
          h('span', null, config.host),
          h('span', { class: 'divider', 'aria-hidden': 'true' }, '|'),
          h('span', null, config.session)),
        h('div', { class: 'topbar-end' },
          hud.meter,
          h('button', { type: 'button', class: 'command', id: 'open-plain', on: { click: showPlain } }, ui.plain))),
      h('main', null,
        bootLog(config),
        h('section', { class: 'hero', 'aria-labelledby': 'hero-title' },
          h('p', { class: 'operator' }, ui.operator),
          h('h1', { id: 'hero-title' }, profile.name, h('span', { class: 'cursor', 'aria-hidden': 'true' }, '_')),
          h('p', { class: 'headline' }, `${profile.headline} · ${profile.location}`),
          h('p', { class: 'hint' }, ui.hint)),
        terminal.el,
        h('div', { class: 'slot', ref: (n) => { eggSlot = n; } }),
        h('div', { class: 'slot', ref: (n) => { output = n; } }),
        hud.achievements),
      h('footer', null, h('p', null, ui.footer)),
      hud.toast),
  );

  function refresh() {
    hud.update();
    terminal.update({ current, visited: progress.visited() });
  }

  function show(id) {
    current = id;
    mount(output, renderScreen(id, data));
  }

  // On short screens the result can land below the fold, so bring it into view.
  function reveal() {
    const { top } = output.getBoundingClientRect();
    if (top < 0 || top > window.innerHeight * 0.75) {
      output.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function open(id) {
    const { name } = commands.find((c) => c.id === id);
    const unlocked = progress.earn(id);
    show(id);
    refresh();
    terminal.say(unlocked === undefined
      ? fill(messages.loaded, { name })
      : fill(messages.loadedNew, { name, xp: game.xp.visit }));
    if (unlocked) hud.celebrate(unlocked);
    window.history.replaceState(null, '', `#${id}`);
    reveal();
  }

  const utilities = {
    help: () => terminal.say(fill(messages.help, { commands: commands.map((c) => c.name).join(', ') })),
    clear: () => terminal.say(''),
    plain: showPlain,
    reset() {
      progress.reset();
      progress.earn(commands[0].id);
      mount(eggSlot);
      show(commands[0].id);
      refresh();
      window.history.replaceState(null, '', window.location.pathname);
      terminal.say(messages.reset);
    },
  };

  function run(raw) {
    const action = parse(raw);
    if (action.type === 'view') open(action.id);
    else if (action.type === 'utility') utilities[action.id]();
    else if (action.type === 'egg') {
      const fresh = progress.earn('egg') !== undefined;
      mount(eggSlot, eggBanner({ egg: game.egg, email: profile.email }));
      refresh();
      terminal.say(fresh ? fill(game.egg.message, { xp: game.xp.egg }) : game.egg.again);
    } else if (action.type === 'unknown') {
      terminal.say(fill(action.suggestion ? messages.suggest : messages.unknown, { cmd: action.cmd, name: action.suggestion }));
    }
  }

  // Opening the page already counts as running the first command.
  function start(id) {
    const first = commands.some((c) => c.id === id) ? id : commands[0].id;
    progress.earn(first);
    show(first);
    refresh();
  }

  return { el, start, open, has: (id) => commands.some((c) => c.id === id) };
}
