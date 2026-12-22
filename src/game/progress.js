// XP and achievements. State is a map of award id -> XP, so repeating an action
// never pays twice. Storage is treated as untrusted input and checked on load.
export const STORAGE_KEY = 'soc-console:v1';

const expand = (needs, ids) =>
  needs.flatMap((need) => {
    const [kind, name] = need.split(':');
    return name === '*' ? ids[kind].map((id) => `${kind}:${id}`) : [need];
  });

export function createProgress({ config, ids, storage }) {
  const { levels } = config;
  const achievements = config.achievements.map((a) => ({ ...a, needs: expand(a.needs, ids) }));
  const maxAward = Math.max(...Object.values(config.xp), config.egg.xp);
  const known = new Set([
    ...ids.visit.map((id) => `visit:${id}`),
    ...ids.node.map((id) => `node:${id}`),
    ...ids.triage.flatMap((id) => [`triage:${id}`, `right:${id}`]),
    'egg',
  ]);
  const listeners = new Set();
  let awards = {};
  let unlocked = [];

  const load = () => {
    try {
      const saved = JSON.parse(storage.getItem(STORAGE_KEY));
      for (const [id, xp] of Object.entries(saved?.awards ?? {})) {
        if (known.has(id) && Number.isInteger(xp) && xp >= 0 && xp <= maxAward) awards[id] = xp;
      }
      unlocked = achievements.map((a) => a.id).filter((id) => saved?.achievements?.includes?.(id));
    } catch {
      awards = {};
      unlocked = [];
    }
  };
  const save = () => {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify({ awards, achievements: unlocked }));
    } catch {
      // Storage can be full or blocked. The console still works for this visit.
    }
  };

  const xp = () => Object.values(awards).reduce((sum, n) => sum + n, 0);
  const level = () => {
    const total = xp();
    const index = levels.findLastIndex((l) => total >= l.at);
    return { index, number: index + 1, title: levels[index].title, from: levels[index].at, next: levels[index + 1] ?? null };
  };
  const emit = (change) => listeners.forEach((fn) => fn(change));

  load();

  return {
    xp,
    level,
    has: (id) => id in awards,
    achievements: () => achievements.map((a) => ({ ...a, earned: unlocked.includes(a.id) })),
    onChange: (fn) => listeners.add(fn),
    // Keeps the higher XP if the award already exists.
    award(id, amount) {
      const before = awards[id];
      if (before !== undefined && before >= amount) return;
      const oldLevel = level().index;
      awards[id] = amount;
      const fresh = achievements.filter((a) => !unlocked.includes(a.id) && a.needs.every((n) => n in awards));
      unlocked.push(...fresh.map((a) => a.id));
      save();
      const now = level();
      emit({ gained: amount - (before ?? 0), unlocked: fresh, rankUp: now.index > oldLevel ? now : null });
    },
    reset() {
      awards = {};
      unlocked = [];
      try {
        storage.removeItem(STORAGE_KEY);
      } catch {
        // Nothing stored, nothing to remove.
      }
      emit({ gained: 0, unlocked: [], rankUp: null, reset: true });
    },
  };
}
