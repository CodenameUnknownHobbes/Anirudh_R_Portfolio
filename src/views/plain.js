import { h } from '../lib/h.js';

const external = (url) => (url.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {});
const bare = (url) => url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '');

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
export function plainView({ profile, experience, projects, skills, certifications, ui }) {
  return h('main', { id: 'plain', class: 'plain', tabindex: '-1' },
    h('div', { class: 'plain-tools js-only' },
      h('button', { type: 'button', class: 'button', id: 'open-console' }, ui.plainOff),
      h('button', { type: 'button', class: 'button', id: 'print' }, ui.print)),
    h('header', null,
      h('h1', null, profile.name),
      h('p', { class: 'headline' }, profile.headline),
      h('ul', { class: 'contact-line' },
        h('li', null, profile.location),
        h('li', null, h('a', { href: `mailto:${profile.email}` }, profile.email)),
        profile.links.map((l) =>
          h('li', null, h('a', { href: l.url, ...external(l.url) }, h('span', { class: 'screen-only' }, l.label), h('span', { class: 'print-only' }, bare(l.url))))))),
    section('summary', ui.summary, h('p', null, profile.summary)),
    section('experience', ui.experience,
      experience.map((job) => entry({
        title: job.title,
        meta: [job.company, job.location].filter(Boolean).join(', '),
        dates: job.dates,
        body: bullets(job.points),
      }))),
    section('projects', ui.projects,
      projects.map((p) => entry({
        title: p.name,
        dates: p.dates,
        body: [
          h('p', null, p.summary),
          bullets([...p.points, p.status].filter(Boolean)),
          p.stack.length ? h('p', { class: 'meta' }, `${ui.stack}: ${p.stack.join(', ')}`) : null,
        ],
      }))),
    section('education', ui.education,
      profile.education.map((e) => entry({ title: e.degree, meta: e.school, dates: e.dates }))),
    section('skills', ui.skills,
      h('dl', { class: 'skill-lines' },
        skills.plain.map((g) => h('div', null, h('dt', null, g.group), h('dd', null, g.items.join(', ')))))),
    section('certifications', ui.certifications,
      h('ul', null, certifications.map((c) => h('li', null, [c.name, c.issuer, c.date].filter(Boolean).join(', '))))),
    section('languages', ui.languages,
      h('p', null, profile.languages.map((l) => `${l.name} (${l.level})`).join(', '))));
}
