import { h } from '../lib/h.js';
import { bare, external } from '../lib/links.js';

const section = (id, title, ...body) =>
  h('section', { 'aria-labelledby': `plain-${id}` }, h('h2', { id: `plain-${id}` }, title), ...body);

const entry = ({ title, meta, dates, body }) =>
  h('article', null,
    h('div', { class: 'entry-head' }, h('h3', null, title), h('p', { class: 'dates' }, dates)),
    meta ? h('p', { class: 'meta' }, meta) : null,
    body);

const bullets = (items) => (items.length ? h('ul', null, items.map((i) => h('li', null, i))) : null);

// The recruiter view. Rendered to static HTML at build time, so it is also the
// no-JS fallback and what prints. Controls marked js-only are wired in main.js.
export function plainView({ profile, missions, quests, arsenal, badges, config }) {
  const { ui, plain } = config;
  const printed = (l) => (l.url.startsWith('/') ? `${profile.site}${l.url}` : bare(l.url));
  return h('main', { id: 'plain', class: 'plain', tabindex: '-1' },
    h('div', { class: 'plain-tools js-only' },
      h('button', { type: 'button', id: 'print' }, ui.print),
      h('button', { type: 'button', id: 'open-console' }, ui.console)),
    h('header', null,
      h('h1', null, profile.fullName),
      h('p', { class: 'headline' }, profile.headline),
      h('ul', { class: 'contact-line' },
        h('li', null, profile.location),
        h('li', null, h('a', { href: `mailto:${profile.email}` }, profile.email)),
        profile.links.map((l) =>
          h('li', null, h('a', { href: l.url, ...external(l.url) },
            h('span', { class: 'screen-only' }, l.label), h('span', { class: 'print-only' }, printed(l))))))),
    section('summary', plain.summary, h('p', null, profile.summary)),
    section('experience', plain.experience, missions.map((m) =>
      entry({ title: m.title, meta: [m.url ? h('a', { href: m.url, ...external(m.url) }, m.company) : m.company, `, ${m.location}`], dates: m.dates, body: bullets(m.points) }))),
    section('projects', plain.projects, quests.map((q) =>
      entry({
        title: q.title,
        dates: q.dates,
        body: [
          h('p', null, q.text),
          bullets(q.points),
          q.stack.length ? h('p', { class: 'meta' }, `${plain.stack}: ${q.stack.join(', ')}`) : null,
        ],
      }))),
    section('education', plain.education, profile.education.map((e) =>
      entry({ title: e.degree, meta: e.school, dates: e.dates }))),
    section('skills', plain.skills,
      h('dl', { class: 'skill-lines' }, arsenal.map((g) =>
        h('div', null, h('dt', null, g.group), h('dd', null, g.items.map((i) => i.name).join(', ')))))),
    section('certifications', plain.certifications,
      h('ul', null, badges.map((b) => h('li', null, `${b.name}, ${b.issuer}, ${b.date}`)))),
    section('languages', plain.languages, h('p', null, profile.languages)),
    section('testimonial', plain.testimonial,
      h('figure', null,
        h('blockquote', null, h('p', null, `“${config.report.quote}”`)),
        h('figcaption', { class: 'meta' },
          h('a', { href: config.report.url, 'data-confirm': config.report.confirm, ...external(config.report.url) }, config.report.source)))));
}
