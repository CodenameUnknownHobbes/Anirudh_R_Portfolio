import { readFileSync } from 'node:fs';
import { toHTML } from '../src/lib/h.js';
import { plainView } from '../src/views/plain.js';

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));

export const renderPlain = () =>
  toHTML(plainView({
    profile: read('profile'),
    experience: read('experience'),
    projects: read('projects'),
    skills: read('skills'),
    certifications: read('certifications'),
    ui: read('console').ui,
  }));

// Bakes the plain view into index.html. The dev server also gets a relaxed CSP,
// because Vite's hot reload needs a websocket and injects styles.
export function plainViewPlugin() {
  let dev = false;
  return {
    name: 'plain-view',
    configResolved(config) {
      dev = config.command === 'serve' && !config.isProduction;
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const page = html.replace('<!--plain-view-->', () => renderPlain());
        if (!dev) return page;
        return page
          .replace("connect-src 'none'", "connect-src 'self' ws:")
          .replace("style-src 'self'", "style-src 'self' 'unsafe-inline'")
          .replace(/; require-trusted-types-for[^"]*/, '');
      },
    },
  };
}
