import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { renderPlain } from '../build/plain-view.js';
import { createParser } from '../src/console/parser.js';
import { createProgress, STORAGE_KEY } from '../src/game/progress.js';
import { h, mount, toHTML } from '../src/lib/h.js';

const DATA = new URL('../src/data/', import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(`${name}.json`, DATA), 'utf8'));
const config = read('console');
const game = read('achievements');
const ids = config.commands.map((c) => c.id);

const memory = (initial = {}) => {
  const map = new Map(Object.entries(initial));
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) };
};
const start = (storage = memory()) => createProgress({ config: game, ids, storage });
const parse = createParser({ commands: config.commands, utilities: config.utilities, eggTriggers: game.egg.triggers });

test('text and attributes are escaped', () => {
  assert.equal(toHTML(h('p', { title: '"><b>' }, '<img src=x>')), '<p title="&#34;&#62;&#60;b&#62;">&#60;img src=x&#62;</p>');
});

test('handlers, inline styles and unsafe URLs are refused', () => {
  assert.throws(() => toHTML(h('p', { onclick: 'x' })));
  assert.throws(() => toHTML(h('p', { style: 'x' })));
  assert.throws(() => toHTML(h('a', { href: 'javascript:alert(1)' })));
  assert.throws(() => toHTML(h('a', { href: '//evil.example' })));
});

test('mount skips empty optional nodes', () => {
  let count = -1;
  mount({ replaceChildren: (...nodes) => { count = nodes.length; } }, null, false, []);
  assert.equal(count, 0);
});

test('commands keep their names and order, and each one runs as typed', () => {
  assert.deepEqual(config.commands.map((c) => c.name), [
    'whoami', 'missions --log', 'side-quests', 'inventory --arsenal', 'badges', 'cat field_report.txt', './establish_channel',
  ]);
  for (const { id, name, aliases } of config.commands) {
    for (const word of [name, ...aliases]) assert.deepEqual(parse(`  ${word.toUpperCase()} `), { type: 'view', id });
  }
});

test('parser handles the easter egg, typos and junk', () => {
  assert.equal(parse('sudo rm -rf /').type, 'egg');
  assert.equal(parse('SUDO').type, 'egg');
  assert.equal(parse('sudoku').type, 'unknown');
  assert.equal(parse('mision').suggestion, 'missions --log');
  assert.equal(parse('nmap').suggestion, undefined);
  assert.equal(parse('whoam').suggestion, 'whoami');
  assert.equal(parse('side-quest').suggestion, 'side-quests');
  assert.equal(parse('constructor').type, 'unknown');
  assert.equal(parse('   ').type, 'empty');
  assert.ok(parse('x'.repeat(500)).cmd.length <= 60);
});

test('each command pays once and progress persists', () => {
  const storage = memory();
  const p = start(storage);
  assert.equal(p.earn('whoami').label, 'Recon complete');
  assert.equal(p.earn('whoami'), undefined);
  assert.equal(p.earn('badges'), null);
  assert.equal(p.earn('nope'), undefined);
  assert.equal(p.xp(), 200);
  assert.equal(start(storage).xp(), 200);
  p.reset();
  assert.equal(start(storage).xp(), 0);
});

test('a full run unlocks all six achievements', () => {
  const p = start();
  [...ids, 'egg'].forEach((id) => p.earn(id));
  assert.equal(p.achievements().length, 6);
  assert.ok(p.achievements().every((a) => a.earned));
  assert.equal(p.percent(), 100);
  assert.equal(p.level(), 4);
});

test('tampered storage cannot invent progress', () => {
  for (const saved of ['not json', 'null', '[]', '{"visited":"whoami","egg":1}', '{"visited":["__proto__","nope"],"xp":9999}']) {
    assert.equal(start(memory({ [STORAGE_KEY]: saved })).xp(), 0);
  }
});

test('every arsenal logo and icon exists', () => {
  const icons = read('icons');
  read('arsenal').flatMap((g) => g.items).forEach((i) => assert.ok(
    i.logo ? existsSync(new URL(`../public/images/logos/${i.logo}`, import.meta.url)) : icons[i.icon], i.name));
});

test('company logos exist and the testimonial links to its author', () => {
  const tally = read('missions').filter((m) => m.company === 'Tally Solutions');
  assert.equal(tally.length, 2);
  for (const m of tally) {
    assert.equal(m.url, 'https://tallysolutions.com');
    assert.ok(existsSync(`public/images/logos/${m.logo}`));
  }
  assert.match(config.report.url, /^https:\/\/www\.linkedin\.com\/in\/bharath-kodangala-/);
});

test('content leads with SOC work and leaves out what was ruled out', () => {
  assert.equal(read('quests')[0].title, 'Home SOC Lab');
  assert.equal(read('arsenal')[0].group, 'SOC & Detection');
  const all = renderPlain() + readdirSync(DATA).filter((f) => f !== 'icons.json').map((f) => readFileSync(new URL(f, DATA), 'utf8')).join('');
  for (const term of ['Nessus', 'Wireshark', 'Nmap', 'Azure', 'C++', 'SOC 1', 'SOC 2', 'passwordless', 'Patient Care', 'Mr. Robot']) {
    assert.ok(!all.toLowerCase().includes(term.toLowerCase()), term);
  }
  assert.doesNotMatch(all, /\+\d{2,3}[\s-]?\d{7,}/);
});
