const normalise = (raw) => raw.trim().toLowerCase().replace(/\s+/g, ' ');

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

// Turns typed text into an action. Returns one of:
// { type: 'empty' | 'egg' }, { type: 'view' | 'utility', id },
// { type: 'unknown', cmd, suggestion? }
export function createParser({ commands, utilities, eggTriggers }) {
  const known = new Map();
  for (const { id, name, aliases } of commands) {
    [name, ...aliases].forEach((word) => known.set(word, { type: 'view', id }));
  }
  for (const { id, aliases } of utilities) {
    aliases.forEach((word) => known.set(word, { type: 'utility', id }));
  }
  const nameOf = new Map(commands.flatMap(({ name, aliases }) => [name, ...aliases].map((word) => [word, name])));

  return (raw) => {
    const cmd = normalise(raw);
    if (!cmd) return { type: 'empty' };
    if (eggTriggers.includes(cmd.split(' ')[0])) return { type: 'egg' };
    const match = known.get(cmd) ?? known.get(cmd.replace(/^\.\//, ''));
    if (match) return match;
    const [closest] = [...known.keys()]
      .filter((word) => word.length > 3)
      .map((word) => ({ word, d: distance(cmd, word) }))
      .filter(({ d }) => d <= 2)
      .sort((a, b) => a.d - b.d);
    return { type: 'unknown', cmd: cmd.slice(0, 60), suggestion: closest && (nameOf.get(closest.word) ?? closest.word) };
  };
}
