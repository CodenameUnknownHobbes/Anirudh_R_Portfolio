// Shows what would change in the Cloudflare zone, and applies it with --apply.
// Needs CLOUDFLARE_ZONE_ID and CLOUDFLARE_API_TOKEN (Zone WAF: Edit, Zone Settings: Edit).
import { customRules, rateLimitRules, settings } from './waf.js';

const { CLOUDFLARE_ZONE_ID: zone, CLOUDFLARE_API_TOKEN: token } = process.env;
const apply = process.argv.includes('--apply');

async function api(method, path, body) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/zones/${zone}/${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (res.status === 404 && method === 'GET') return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(`${method} ${path}: HTTP ${res.status} ${JSON.stringify(data.errors ?? [])}`);
  }
  return data.result;
}

async function syncRules(phase, wanted) {
  const path = `rulesets/phases/${phase}/entrypoint`;
  const current = (await api('GET', path))?.rules ?? [];
  // The update replaces the whole list, so never drop a rule that was added by hand.
  const foreign = current.filter((rule) => !rule.ref?.startsWith('portfolio_'));
  if (foreign.length) {
    const names = foreign.map((rule) => rule.description || rule.id).join(', ');
    throw new Error(`${phase} has rules this file does not manage: ${names}. Move them into waf.js or delete them first.`);
  }
  console.log(`${phase}: ${current.length} rule(s) now, ${wanted.length} wanted`);
  for (const rule of wanted) console.log(`  ${rule.action}: ${rule.description}`);
  if (apply) await api('PUT', path, { rules: wanted });
}

async function syncSettings() {
  for (const [name, value] of Object.entries(settings)) {
    const current = (await api('GET', `settings/${name}`))?.value;
    if (current === value) continue;
    console.log(`setting ${name}: ${current} -> ${value}`);
    if (apply) await api('PATCH', `settings/${name}`, { value });
  }
}

try {
  if (!zone || !token) throw new Error('Set CLOUDFLARE_ZONE_ID and CLOUDFLARE_API_TOKEN first.');
  await syncRules('http_request_firewall_custom', customRules);
  await syncRules('http_ratelimit', rateLimitRules);
  await syncSettings();
  console.log(apply ? 'Applied.' : 'Dry run: nothing changed. Run again with --apply.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
