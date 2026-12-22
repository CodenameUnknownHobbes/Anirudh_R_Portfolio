import profile from './data/profile.json';
import experience from './data/experience.json';
import projects from './data/projects.json';
import skills from './data/skills.json';
import certifications from './data/certifications.json';
import alerts from './data/alerts.json';
import config from './data/console.json';
import { createConsole } from './console/app.js';
import { createProgress } from './game/progress.js';

const root = document.documentElement;
const plain = document.getElementById('plain');

const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem() {}, removeItem() {} };
  }
})();

const progress = createProgress({
  config,
  ids: {
    visit: config.commands.map((c) => c.id),
    node: projects.find((p) => p.flagship).pipeline.map((n) => n.id),
    triage: alerts.triage.map((a) => a.id),
    right: alerts.triage.map((a) => a.id),
  },
  storage,
});

const app = createConsole({
  data: { profile, experience, projects, skills, certifications, alerts, config },
  progress,
  showPlain: () => setView('plain'),
});
plain.before(app.el);

let started = false;
function setView(view, { focus = true } = {}) {
  root.dataset.view = view;
  const onPlain = view === 'plain';
  const hash = window.location.hash.slice(1);
  if (onPlain) {
    window.history.replaceState(null, '', '#plain');
  } else if (hash === 'plain') {
    window.history.replaceState(null, '', window.location.pathname);
  }
  if (!onPlain && !started) {
    started = true;
    app.start(hash);
  }
  if (!focus) return;
  window.scrollTo(0, 0);
  (onPlain ? plain : app.el.querySelector('#cmd')).focus({ preventScroll: true });
}

document.getElementById('open-console').addEventListener('click', () => setView('console'));
document.getElementById('print').addEventListener('click', () => window.print());
window.addEventListener('hashchange', () => {
  if (window.location.hash === '#plain') setView('plain');
});

setView(root.dataset.view === 'plain' ? 'plain' : 'console', { focus: false });
root.dataset.ready = '';
