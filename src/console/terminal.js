import { h, toDOM } from '../lib/h.js';

// The command panel: clickable commands, the typed prompt and one status line.
export function createTerminal({ config, onCommand, onRun }) {
  const { ui, commands } = config;
  const buttons = new Map();
  const history = [];
  let cursor = 0;
  let input;
  let status;

  const recall = (event) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    if (!history.length) return;
    event.preventDefault();
    cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[cursor] ?? '';
  };

  const submit = (event) => {
    event.preventDefault();
    const raw = input.value;
    if (raw.trim()) history.push(raw.trim());
    cursor = history.length;
    input.value = '';
    onRun(raw);
  };

  const el = toDOM(
    h('section', { class: 'panel terminal', 'aria-label': ui.consoleLabel },
      h('nav', { 'aria-label': ui.commandsLabel },
        h('ul', { class: 'commands' }, commands.map(({ id, name }) =>
          h('li', null,
            h('button', { type: 'button', class: 'command', on: { click: () => onCommand(id) }, ref: (b) => buttons.set(id, b) },
              h('span', { class: 'tick', 'aria-hidden': 'true' }, '✓ '),
              name,
              h('span', { class: 'sr-only visited' }, ` (${ui.visited})`)))))),
      h('form', { class: 'prompt', on: { submit } },
        h('label', { for: 'cmd' }, config.prompt),
        h('input', {
          id: 'cmd', type: 'text', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off',
          spellcheck: 'false', enterkeyhint: 'go', maxlength: '120', placeholder: ui.placeholder,
          on: { keydown: recall }, ref: (i) => { input = i; },
        }),
        h('button', { type: 'submit', class: 'run' }, ui.run)),
      h('p', { class: 'status', role: 'status', ref: (p) => { status = p; } }, config.messages.start)),
  );

  return {
    el,
    say: (text) => { status.textContent = text; },
    focus: () => input.focus({ preventScroll: true }),
    update({ current, visited }) {
      for (const [id, button] of buttons) {
        button.classList.toggle('is-visited', visited.has(id));
        if (id === current) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      }
    },
  };
}
