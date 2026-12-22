import profile from './data/profile.json';
import missions from './data/missions.json';
import quests from './data/quests.json';
import arsenal from './data/arsenal.json';
import badges from './data/badges.json';
import game from './data/achievements.json';
import config from './data/console.json';
import { createProgress } from './game/progress.js';
import { fill } from './lib/h.js';
import { bare } from './lib/links.js';
import { createConsole } from './views/console.js';

const root = document.documentElement;
const plain = document.getElementById('plain');

const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem() {}, removeItem() {} };
  }
})();

const progress = createProgress({ config: game, ids: config.commands.map((c) => c.id), storage });
const app = createConsole({
  data: { profile, missions, quests, arsenal, badges, game, config },
  progress,
  showPlain: () => setView('plain'),
});
plain.before(app.el);

const hash = () => window.location.hash.slice(1);
let started = false;

function setView(view, { focus = true } = {}) {
  const toPlain = view === 'plain';
  root.dataset.view = view;
  if (toPlain) window.history.replaceState(null, '', '#plain');
  else if (hash() === 'plain') window.history.replaceState(null, '', window.location.pathname);
  if (!toPlain && !started) {
    started = true;
    app.start(hash());
  }
  if (!focus) return;
  window.scrollTo(0, 0);
  (toPlain ? plain : document.getElementById('open-plain')).focus({ preventScroll: true });
}

document.getElementById('open-console').addEventListener('click', () => setView('console'));
document.getElementById('print').addEventListener('click', () => window.print());
// Ask before any link leaves the site. A link can bring its own wording in data-confirm.
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[target="_blank"]');
  if (!link) return;
  const question = link.dataset.confirm ?? fill(config.messages.leave, { site: bare(link.origin) });
  if (!window.confirm(question)) event.preventDefault();
});
window.addEventListener('hashchange', () => {
  if (hash() === 'plain') setView('plain');
  else if (app.has(hash())) {
    setView('console', { focus: false });
    app.open(hash());
  }
});

setView(root.dataset.view === 'plain' ? 'plain' : 'console', { focus: false });
root.dataset.ready = '';
