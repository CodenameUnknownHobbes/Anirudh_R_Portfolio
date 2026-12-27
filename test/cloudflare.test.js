import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { customRules, rateLimitRules } from '../cloudflare/waf.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the CSP header matches the meta tag, plus frame-ancestors', () => {
  const meta = read('index.html').match(/Content-Security-Policy" content="([^"]+)"/)[1];
  const header = read('public/_headers').match(/Content-Security-Policy: (.+)/)[1];
  assert.equal(header, `${meta}; frame-ancestors 'none'`);
});

test('WAF rules fit the Free plan', () => {
  assert.ok(customRules.length <= 5);
  assert.equal(rateLimitRules.length, 1);
  assert.equal(rateLimitRules[0].ratelimit.period, 10);
  assert.equal(rateLimitRules[0].ratelimit.mitigation_timeout, 10);
  for (const rule of [...customRules, ...rateLimitRules]) {
    assert.match(rule.ref, /^portfolio_/);
    assert.doesNotMatch(rule.expression, /\bmatches\b|~/);
  }
});
