import { h, toDOM } from '../lib/h.js';

const MAX_LINES = 120;

export function createTerminal({ config, onCommand, onSkip }) {
  const { ui, prompt, title } = config;
  const history = [];
  let cursor = 0;
  let log, input, skip;

  const submit = (event) => {
    event.preventDefault();
    const value = input.value;
    input.value = '';
    if (value.trim()) {
      history.push(value);
      cursor = history.length;
    }
    onCommand(value);
  };

  const recall = (event) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    if (!history.length) return;
    event.preventDefault();
    cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[cursor] ?? '';
  };

  const el = toDOM(
    h('section', { class: 'terminal', 'aria-label': ui.terminal },
      h('div', { class: 'terminal-bar' },
        h('span', null, title),
        h('button', { type: 'button', class: 'link-button', on: { click: () => onSkip() }, ref: (e) => (skip = e) }, ui.skipBoot)),
      h('div', {
        class: 'log', role: 'log', tabindex: '0', 'aria-label': ui.output, 'aria-busy': 'true',
        ref: (e) => (log = e),
      }),
      h('form', { class: 'prompt', on: { submit } },
        h('label', { for: 'cmd' }, h('span', { 'aria-hidden': 'true' }, prompt), h('span', { class: 'sr-only' }, ui.commandLabel)),
        h('input', {
          id: 'cmd', type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false',
          maxlength: '80', enterkeyhint: 'go', placeholder: ui.commandPlaceholder,
          on: { keydown: recall }, ref: (e) => (input = e),
        }),
        h('button', { type: 'submit', class: 'button primary' }, ui.run))),
  );

  const print = ({ text, status = '' }) => {
    log.append(toDOM(
      h('p', { class: `line ${status}` },
        status && status !== 'cmd' ? h('span', { class: 'tag' }, `[${status}]`) : null,
        status === 'cmd' ? h('span', { class: 'tag' }, prompt) : null,
        ' ', text)));
    while (log.childElementCount > MAX_LINES) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  };

  return {
    el,
    print,
    clear: () => log.replaceChildren(),
    ready() {
      log.setAttribute('aria-busy', 'false');
      if (document.activeElement === skip) input.focus();
      skip.remove();
    },
  };
}
