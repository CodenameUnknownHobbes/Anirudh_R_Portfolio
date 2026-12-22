import { fill, h } from '../lib/h.js';
import { external } from '../lib/links.js';
import { icon } from '../lib/icon.js';

const screen = (id, command, ...body) =>
  h('section', { class: `screen screen-${id}`, 'aria-labelledby': `${id}-title` },
    h('h2', { id: `${id}-title` }, `> ${command}`),
    body);

const bullets = (items) => (items.length ? h('ul', { class: 'points' }, items.map((i) => h('li', null, i))) : null);

const whoami = ({ profile, config: { ui } }) => [
  h('div', { class: 'grid' },
    h('div', { class: 'panel card' }, h('h3', { class: 'label' }, ui.profile), h('p', null, profile.summary)),
    h('div', { class: 'panel card' },
      h('h3', { class: 'label' }, ui.origin),
      profile.education.map((e) => h('div', { class: 'education' },
        h('p', { class: 'strong' }, e.degree, e.current ? h('span', { class: 'gold' }, ` · ${ui.inProgress}`) : null),
        h('p', null, `${e.school} · ${e.dates}`))),
      h('p', { class: 'muted' }, profile.origin)),
    h('div', { class: 'panel card' },
      h('h3', { class: 'label' }, ui.status),
      h('p', { class: 'ok' }, h('span', { 'aria-hidden': 'true' }, '● '), profile.status.available),
      h('p', null, profile.status.quest),
      h('p', null, fill(ui.languages, { list: profile.languages })))),
];

const companyLogo = ({ company, url, logo }) =>
  h('a', { class: 'company-logo', href: url, ...external(url) },
    h('img', { src: `/images/logos/${logo}`, alt: `${company} website`, width: '338', height: '167' }));

const missions = ({ missions: list, config: { ui } }) => [
  h('div', { class: 'grid grid-missions' }, list.map((m) =>
    h('article', { class: 'panel card mission' },
      h('p', { class: 'card-top' },
        h('span', { class: 'gold' }, fill(ui.mission, { n: m.number, codename: m.codename.toUpperCase() })),
        h('span', { class: 'ok' }, m.state === 'active' ? ui.active : ui.complete)),
      h('div', { class: 'mission-head' },
        h('div', null,
          h('h3', null, `${m.title} · ${m.company}`),
          h('p', { class: 'small muted' }, `${m.dates} · ${m.location}`)),
        m.logo ? companyLogo(m) : null),
      bullets(m.points)))),
];

const quests = ({ quests: list }) => [
  h('div', { class: 'grid grid-quests' }, list.map((q) =>
    h('article', { class: `panel card quest${q.featured ? ' is-featured' : ''}${q.state === 'active' ? ' is-active' : ''}` },
      h('p', { class: 'tag' }, q.tag),
      h('h3', null, q.title),
      h('p', { class: 'body' }, q.text),
      bullets(q.points),
      h('p', { class: 'small muted' }, [q.dates, q.stack.join(', ')].filter(Boolean).join(' · '))))),
];

// Products carry their own logo; standards and practices get a line icon.
const mark = (item) => (item.logo
  ? h('img', { class: 'logo', src: `/images/logos/${item.logo}`, alt: '', width: '22', height: '22' })
  : icon(item.icon));

const arsenal = ({ arsenal: groups, config: { ui } }) => [
  h('div', { class: 'grid grid-missions' }, groups.map((g) =>
    h('div', { class: 'panel card arsenal' },
      h('h3', { class: 'group' }, h('span', null, g.group), h('span', { class: 'gold' }, fill(ui.items, { n: g.items.length }))),
      h('ul', { class: 'chips' }, g.items.map((i) =>
        h('li', null, h('span', { class: 'tile' }, mark(i)), i.name)))))),
];

const badges = ({ badges: list }) => [
  h('ul', { class: 'badges' }, list.map((b) =>
    h('li', null,
      h('span', { class: 'star', 'aria-hidden': 'true' }, '★'),
      h('div', null, h('p', { class: 'badge-name' }, b.name), h('p', { class: 'small muted' }, `${b.issuer} · ${b.date}`))))),
];

const report = ({ config }) => [
  h('figure', { class: 'panel report' },
    h('blockquote', null, h('p', null, `“${config.report.quote}”`)),
    h('figcaption', null,
      h('a', { href: config.report.url, 'data-confirm': config.report.confirm, ...external(config.report.url) },
        fill(config.ui.source, { name: config.report.source })))),
];

const contact = ({ profile, config }) => [
  h('p', { class: 'pitch' }, config.contact),
  h('ul', { class: 'channels' },
    h('li', null, h('a', { class: 'primary', href: `mailto:${profile.email}` }, profile.email)),
    profile.links.map((l) => h('li', null, h('a', { href: l.url, ...external(l.url) }, l.label)))),
];

const bodies = { whoami, missions, quests, arsenal, badges, report, contact };

export function renderScreen(id, data) {
  const { name } = data.config.commands.find((c) => c.id === id);
  return screen(id, name, bodies[id](data));
}
