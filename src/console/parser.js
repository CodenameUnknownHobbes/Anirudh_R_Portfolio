// Turns what the visitor typed into an action. Pure, so it can be tested.
export function createParser({ commands, utilities, egg }) {
  const lookup = new Map();
  for (const c of commands) {
    for (const name of [c.id, ...c.aliases]) lookup.set(name, { type: 'view', id: c.id });
  }
  for (const u of utilities) lookup.set(u.id, { type: 'utility', id: u.id });
  for (const name of egg.triggers) lookup.set(name, { type: 'egg' });

  return function parse(raw) {
    const input = raw.trim().slice(0, 80);
    if (!input) return { type: 'empty' };
    const word = input.toLowerCase().replace(/^\.\//, '').split(/\s+/)[0];
    return lookup.get(word) ?? { type: 'unknown', input };
  };
}
