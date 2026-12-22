import { fill, h } from '../lib/h.js';
import { icon } from '../lib/icon.js';
import { achievementList } from '../game/hud.js';
import { createFeed } from '../soc/feed.js';
import { createPipeline } from '../soc/pipeline.js';
import { createTriage } from '../game/triage.js';

// One builder per console command. Each returns the nodes shown under the heading.
export function createScreens({ data, progress, go, run }) {
  const { profile, experience, projects, skills, certifications, alerts, config } = data;
  const { ui } = config;
  const lab = projects.find((p) => p.flagship);

  const stack = (items) => (items.length
    ? h('ul', { class: 'stack', 'aria-label': ui.stack }, items.map((s) => h('li', null, s)))
    : null);
  const list = (items) => h('ul', { class: 'bullets' }, items.map((i) => h('li', null, i)));

  const project = (p) =>
    h('article', { class: p.flagship ? 'project flagship' : 'project' },
      h('p', { class: 'eyebrow' }, [p.flagship && ui.flagship, p.dates].filter(Boolean).join(' · ')),
      h('h3', null, p.name),
      h('p', null, p.summary),
      list(p.points),
      p.status ? h('p', { class: 'status-line' }, p.status) : null,
      stack(p.stack),
      p.flagship
        ? h('button', { type: 'button', class: 'button primary', on: { click: () => go('soc-lab') } }, ui.openLab)
        : null);

  // Built once, so the feed and the triage queue keep their place between visits.
  const feed = createFeed({ alerts, ui });
  const triage = createTriage({ config, alerts, progress, go });
  const pipeline = createPipeline({
    nodes: lab.pipeline, ui, onOpen: (id) => progress.award(`node:${id}`, config.xp.node),
  });

  const commandRows = (items) =>
    h('ul', { class: 'command-list' },
      items.map((c) => h('li', null,
        h('button', { type: 'button', class: 'button', on: { click: () => run(c.id) } }, c.id),
        h('span', null, c.desc))));

  const screens = {
    whoami: () => [
      h('p', { class: 'lead' }, profile.summary),
      h('div', { class: 'split' },
        h('section', null,
          h('h3', null, ui.education),
          h('ul', { class: 'timeline' }, profile.education.map((e) =>
            h('li', null,
              h('p', { class: 'item-title' }, e.degree),
              h('p', { class: 'muted' }, `${e.school}, ${e.dates}`))))),
        h('section', null,
          h('h3', null, ui.languages),
          h('ul', { class: 'plain-list' }, profile.languages.map((l) =>
            h('li', null, l.name, ' ', h('span', { class: 'muted' }, l.level)))))),
    ],
    missions: () => [
      h('ol', { class: 'timeline' }, experience.map((job, i) =>
        h('li', null,
          h('p', { class: 'eyebrow' }, `${fill(ui.mission, { n: experience.length - i })} · ${job.codename}`),
          h('h3', null, job.title),
          h('p', { class: 'muted' }, [job.company, job.location, job.dates].filter(Boolean).join(' · ')),
          list(job.points)))),
    ],
    projects: () => projects.map(project),
    'soc-lab': () => [
      h('p', { class: 'lead' }, lab.summary),
      h('section', { 'aria-labelledby': 'pipeline-title' }, h('h3', { id: 'pipeline-title' }, ui.pipelineTitle), pipeline),
      h('div', { class: 'split wide-left' },
        h('section', { id: 'triage', 'aria-labelledby': 'triage-title' },
          h('h3', { id: 'triage-title' }, ui.triageTitle, ' ', h('span', { class: 'badge' }, ui.simulated)),
          h('p', { class: 'muted small' }, fill(ui.triageIntro, { right: config.xp.triageRight, other: config.xp.triageOther })),
          triage.el),
        feed.el),
      h('section', null, h('h3', null, ui.buildTitle), list([...lab.points, lab.status]), stack(lab.stack)),
    ],
    arsenal: () => [
      h('div', { class: 'capabilities' }, skills.capabilities.map((g) =>
        h('section', null,
          h('h3', null, g.group),
          h('ul', { class: 'chips' }, g.items.map((s) => h('li', null, icon(s.icon), s.name)))))),
    ],
    badges: () => {
      const all = progress.achievements();
      return [
        h('section', null,
          h('h3', null, ui.certifications),
          h('ul', { class: 'certs' }, certifications.map((c) =>
            h('li', null, icon('star'),
              h('div', null,
                h('p', { class: 'item-title' }, c.name),
                h('p', { class: 'muted' }, [c.issuer, c.date].filter(Boolean).join(' · '))))))),
        h('section', null,
          h('h3', null, ui.achievements),
          h('p', { class: 'muted' }, fill(ui.achievementsCount, { n: all.filter((a) => a.earned).length, total: all.length })),
          achievementList({ config, progress })),
      ];
    },
    contact: () => [
      h('p', { class: 'lead' }, ui.contactText),
      h('ul', { class: 'contact' },
        h('li', null, h('a', { class: 'button primary', href: `mailto:${profile.email}` }, icon('mail'), profile.email)),
        profile.links.map((l) =>
          h('li', null, h('a', { class: 'button', href: l.url, target: '_blank', rel: 'noopener noreferrer' }, icon(l.icon), l.label)))),
      h('p', { class: 'muted' }, profile.location),
    ],
    help: () => [
      commandRows(config.commands),
      h('h3', null, ui.utilities),
      commandRows(config.utilities),
      h('p', { class: 'muted' }, config.egg.hint),
    ],
    egg: () => [
      h('p', { class: 'lead' }, config.egg.text),
      h('button', { type: 'button', class: 'button primary', on: { click: () => go('soc-lab') } }, ui.openLab),
    ],
  };

  return { build: (id) => screens[id](), feed, triage };
}
