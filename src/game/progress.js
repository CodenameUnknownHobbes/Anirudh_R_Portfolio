// XP, levels and achievements. Only the visited ids and the easter egg flag are
// saved; XP is always worked out from them, so edited storage cannot invent any.
export const STORAGE_KEY = 'ops-console:v1';

export function createProgress({ config, ids, storage }) {
  const { xp: rates, items } = config;
  const max = ids.length * rates.visit + rates.egg;
  let visited = new Set();
  let egg = false;

  const has = (id) => (id === 'egg' ? egg : visited.has(id));
  const xp = () => visited.size * rates.visit + (egg ? rates.egg : 0);

  function load() {
    try {
      const saved = JSON.parse(storage.getItem(STORAGE_KEY));
      if (Array.isArray(saved?.visited)) visited = new Set(ids.filter((id) => saved.visited.includes(id)));
      egg = saved?.egg === true;
    } catch { /* unreadable progress starts from zero */ }
  }
  function save() {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify({ visited: [...visited], egg }));
    } catch { /* storage full or blocked: progress lasts for this visit only */ }
  }

  // Returns the achievement this unlocks, null if it only earns XP, and
  // undefined if it was already counted.
  function earn(id) {
    if (has(id) || (id !== 'egg' && !ids.includes(id))) return undefined;
    if (id === 'egg') egg = true;
    else visited.add(id);
    save();
    return items.find((item) => item.id === id) ?? null;
  }

  load();
  return {
    earn,
    xp,
    visited: () => visited,
    level: () => 1 + Math.floor(xp() / rates.perLevel),
    percent: () => Math.round((xp() / max) * 100),
    achievements: () => items.map((item) => ({ ...item, earned: has(item.id) })),
    reset() {
      visited = new Set();
      egg = false;
      try { storage.removeItem(STORAGE_KEY); } catch { /* nothing saved */ }
    },
  };
}
