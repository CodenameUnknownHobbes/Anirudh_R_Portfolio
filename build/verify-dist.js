// Fails the build if the output breaks a promise the README makes.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const DIST = 'dist';
const TEXT = new Set(['.html', '.js', '.css', '.txt', '.xml', '.svg', '']);
const problems = [];
const check = (ok, message) => { if (!ok) problems.push(message); };

for (const file of ['index.html', 'CNAME', 'robots.txt', 'sitemap.xml', '.well-known/security.txt', 'images/PlaygroundImage.jpg']) {
  check(existsSync(join(DIST, file)), `missing ${file}`);
}

const files = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => join(e.parentPath, e.name));

for (const file of files) {
  check(extname(file) !== '.pdf', `${file}: PDFs are not published from this build`);
  if (!TEXT.has(extname(file)) || file.includes('licenses')) continue;
  const text = readFileSync(file, 'utf8');
  check(!/\+\d{1,3}[\s-]?\(?\d[\d\s()-]{7,}\d/.test(text) && !/tel:/.test(text), `${file}: looks like it contains a phone number`);
  if (extname(file) === '.js') {
    check(!/\beval\(|new Function\(|\.innerHTML|\.outerHTML|insertAdjacentHTML|document\.write/.test(text), `${file}: unsafe DOM or eval`);
  }
  if (extname(file) === '.css') check(!/url\(["']?(https?:|data:|\/\/)/.test(text), `${file}: external or data: URL`);
}

const html = readFileSync(join(DIST, 'index.html'), 'utf8');
check(/http-equiv="Content-Security-Policy"[^>]*script-src 'self';/.test(html), 'strict CSP missing');
check(!/unsafe-(inline|eval)/.test(html), 'CSP was relaxed');
check(!/<style|\sstyle=|\son\w+=/i.test(html), 'inline style or handler');
for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
  check(/src="\/(?!\/)/.test(attrs) && !body.trim(), 'inline or third-party script');
}
check(/<main id="plain"/.test(html) && html.includes('Home SOC Lab'), 'static plain view missing');

if (problems.length) {
  console.error(`dist check failed:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`dist check passed (${files.length} files)`);
