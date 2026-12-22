import { fill, h, mount, toDOM } from '../lib/h.js';
import { icon } from '../lib/icon.js';

export function createTriage({ config, alerts, progress, go }) {
  const { ui, xp } = config;
  const queue = alerts.triage;
  const labels = Object.fromEntries(alerts.choices.map((c) => [c.id, c.label]));
  const el = toDOM(h('div', { class: 'triage-card' }));
  let index = 0;
  let right = 0;

  const show = (focus, ...nodes) => {
    mount(el, ...nodes);
    if (focus) el.querySelector('[data-focus]').focus();
  };

  const summary = (alert) => [
    h('p', { class: 'eyebrow' }, fill(ui.alertOf, { n: index + 1, total: queue.length })),
    h('h4', { tabindex: '-1', 'data-focus': true }, alert.title),
    h('dl', { class: 'facts' },
      [[ui.source, alert.source], [ui.host, alert.host], [ui.severity, fill(ui.level, { n: alert.level })]].map(
        ([term, value]) => h('div', null, h('dt', null, term), h('dd', null, value)))),
    h('p', { class: 'label' }, ui.evidence),
    h('ul', { class: 'evidence' }, alert.evidence.map((line) => h('li', null, line))),
  ];

  const ask = (focus = true) => {
    const alert = queue[index];
    show(focus,
      ...summary(alert),
      h('div', { class: 'choices', role: 'group', 'aria-label': ui.yourCall },
        alerts.choices.map((c) =>
          h('button', { type: 'button', class: 'button', on: { click: () => answer(c.id) } }, c.label))));
  };

  const answer = (choice) => {
    const alert = queue[index];
    const correct = choice === alert.answer;
    if (correct) {
      right += 1;
      progress.award(`right:${alert.id}`, 0);
    }
    progress.award(`triage:${alert.id}`, correct ? xp.triageRight : xp.triageOther);
    const last = index === queue.length - 1;
    show(true,
      h('p', { class: 'eyebrow' }, `${fill(ui.alertOf, { n: index + 1, total: queue.length })} · ${alert.title}`),
      h('h4', { tabindex: '-1', 'data-focus': true, class: correct ? 'verdict good' : 'verdict other' },
        correct ? ui.goodVerdict : ui.otherVerdict),
      correct ? null : h('p', { class: 'label' }, fill(ui.bestCall, { label: labels[alert.answer] })),
      h('p', null, alert.feedback[choice]),
      h('dl', { class: 'reveal' },
        h('div', null, h('dt', null, ui.attack),
          h('dd', null, h('strong', null, `${alert.attack.id} ${alert.attack.name}`), `: ${alert.attack.note}.`)),
        h('div', { class: 'reveal-skill' }, h('dt', null, ui.myExperience),
          h('dd', null, h('strong', null, alert.skill.name), `: ${alert.skill.text}`))),
      h('button', {
        type: 'button', class: 'button primary',
        on: { click: () => { index += 1; if (last) finish(); else ask(); } },
      }, last ? ui.finish : ui.next));
  };

  const finish = () => {
    show(true,
      h('h4', { tabindex: '-1', 'data-focus': true }, ui.doneTitle),
      h('p', null, fill(ui.doneText, { right, total: queue.length })),
      h('ul', { class: 'skill-recap' },
        queue.map((a) => h('li', null, icon('shield'), a.skill.name))),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'button primary', on: { click: () => go('contact') } }, ui.seeContact),
        h('button', { type: 'button', class: 'button', on: { click: () => go('missions') } }, ui.seeMissions),
        h('button', { type: 'button', class: 'button', on: { click: () => { index = 0; right = 0; ask(); } } }, ui.again)));
  };

  ask(false);
  return { el, focus: () => el.querySelector('[data-focus]').focus({ preventScroll: true }) };
}
