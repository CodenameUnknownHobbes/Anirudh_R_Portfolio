import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderPlain } from '../build/plain-view.js';
import { createParser } from '../src/console/parser.js';
import { createProgress, STORAGE_KEY } from '../src/game/progress.js';
import { h, mount, toHTML } from '../src/lib/h.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));
const config = read('console');
const alerts = read('alerts');
const lab = read('projects').find((p) => p.flagship);
const icons = read('icons');

const triageIds = alerts.triage.map((a) => a.id);
const ids = {
  visit: config.commands.map((c) => c.id),
  node: lab.pipeline.map((n) => n.id),
  triage: triageIds,
  right: triageIds,
};
const memory = (initial = {}) => {
  const map = new Map(Object.entries(initial));
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) };
};
const start = (storage = memory()) => createProgress({ config, ids, storage });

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

test('parser handles commands, aliases, the easter egg and junk', () => {
  const parse = createParser(config);
  assert.deepEqual(parse('  WHOAMI '), { type: 'view', id: 'whoami' });
  assert.deepEqual(parse('skills'), { type: 'view', id: 'arsenal' });
  assert.deepEqual(parse('./contact'), { type: 'view', id: 'contact' });
  assert.equal(parse('sudo rm -rf /').type, 'egg');
  assert.equal(parse('constructor').type, 'unknown');
  assert.equal(parse('   ').type, 'empty');
});

test('awards pay once, can be upgraded, and persist', () => {
  const storage = memory();
  const p = start(storage);
  p.award('visit:whoami', 50);
  p.award('visit:whoami', 50);
  p.award('triage:fim', 40);
  p.award('triage:fim', 100);
  assert.equal(p.xp(), 150);
  const again = start(storage);
  assert.equal(again.xp(), 150);
  assert.ok(again.achievements().find((a) => a.id === 'recon').earned);
});

test('a perfect run unlocks everything and reaches the top rank', () => {
  const p = start();
  ids.visit.forEach((id) => p.award(`visit:${id}`, config.xp.visit));
  ids.node.forEach((id) => p.award(`node:${id}`, config.xp.node));
  triageIds.forEach((id) => { p.award(`right:${id}`, 0); p.award(`triage:${id}`, config.xp.triageRight); });
  p.award('egg', config.egg.xp);
  assert.ok(p.achievements().every((a) => a.earned));
  assert.equal(p.level().next, null);
});

test('tampered storage is ignored', () => {
  for (const saved of ['not json', 'null', '[]', '{"awards":{"egg":99999,"__proto__":5,"nope":10},"achievements":"x"}']) {
    assert.equal(start(memory({ [STORAGE_KEY]: saved })).xp(), 0);
  }
});

test('data is consistent', () => {
  const choices = alerts.choices.map((c) => c.id);
  for (const a of alerts.triage) {
    assert.ok(choices.includes(a.answer));
    assert.deepEqual(Object.keys(a.feedback).sort(), [...choices].sort());
  }
  config.commands.forEach((c) => assert.ok(config.headings[c.id]));
  const used = [...lab.pipeline, ...read('skills').capabilities.flatMap((g) => g.items), ...read('profile').links];
  used.forEach((item) => assert.ok(icons[item.icon], item.icon));
});

test('content leaves out what was ruled out', () => {
  const all = renderPlain() + ['skills', 'projects', 'experience', 'alerts', 'console', 'profile'].map((f) => JSON.stringify(read(f))).join('');
  for (const term of ['Nessus', 'Wireshark', 'Nmap', 'Azure', 'C++', 'SOC 1', 'SOC 2', 'passwordless', 'Patient Care', 'commendable']) {
    assert.ok(!all.toLowerCase().includes(term.toLowerCase()), term);
  }
});
