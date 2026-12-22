# Anirudh Rebbapragada: portfolio

A portfolio you explore as a gamified ops console: click or type commands, earn XP and unlock six achievements, one of them hidden. There is also a plain view for reading and printing.

**Live site:** [anirudhrebbapragada.com](https://anirudhrebbapragada.com/) · **Plain view:** [anirudhrebbapragada.com/#plain](https://anirudhrebbapragada.com/#plain)

Built with [Vite](https://vite.dev/) and vanilla JavaScript modules. No framework and no runtime dependencies.

## Run it

Needs Node 22.12 or later.

```bash
npm ci
npm run dev      # development server
npm test         # unit tests
npm run build    # build to dist/, then check the output
npm run preview  # serve the built site
```

## Where things are

| Path | What it holds |
| --- | --- |
| `src/data/*.json` | All content and interface text. Edit these to change what the site says. |
| `src/console/` | Terminal, command parser and boot log |
| `src/game/` | XP, levels, achievements and the easter egg |
| `src/views/` | Console layout, its screens and the plain view |
| `src/styles/` | Tokens, base, console, plain view and print styles |
| `build/` | Plain view prerendering and the check that runs on `dist/` |
| `public/` | Files copied as they are: `CNAME`, `robots.txt`, `sitemap.xml`, `security.txt`, `resume.pdf`, images |

To change the accent colours, edit `--accent` and `--accent-2` (and their tints) in `src/styles/tokens.css`.

`public/resume.pdf` is the published résumé, with phone numbers removed. The build check cannot read text inside a PDF, so remove them again before replacing the file.

## Security choices

- **Strict Content Security Policy.** Everything defaults to `'none'`. Scripts, styles, fonts and images load only from this site, and the page can make no network requests from code. There are no inline scripts or styles and no `eval`.
- **Safe rendering.** Data reaches the page as text nodes or checked attributes, never through `innerHTML`. Event handler attributes, inline styles and URLs outside `https:`, `mailto:` and same-site paths are refused. Trusted Types enforces this in browsers that support it.
- **No third parties.** Fonts and icons are self-hosted. There is no CDN, analytics or tracking.
- **Local progress only.** XP and achievements stay in `localStorage`. Saved data is validated when it is read, and `reset` erases it.
- **Works without JavaScript.** The plain view is static HTML generated from the same JSON. It is also what appears if the script fails to load.
- **Checked on every build.** `build/verify-dist.js` fails the build if the policy is relaxed, or if inline scripts, unsafe DOM calls, external assets or phone numbers appear in the output.
- **Contact for reports.** See [`/.well-known/security.txt`](https://anirudhrebbapragada.com/.well-known/security.txt). It expires on 21 December 2027 and needs renewing before then.

**Known limit:** GitHub Pages cannot set response headers, so the policy is delivered in a `<meta>` tag. Directives that only work as headers, such as `frame-ancestors`, are not available.

## Deployment

Every push to `main` runs `.github/workflows/pages.yml`, which builds the site and deploys `dist/` to GitHub Pages.

Fonts: JetBrains Mono and IBM Plex Sans, both under the SIL Open Font License. Licence texts are in `public/licenses/`.

Icons: [Tabler Icons](https://tabler.io/icons) (MIT). Product logos in `public/images/logos/` belong to their owners and only identify the tools. They come from each vendor's own site, [SVG Logos](https://github.com/gilbarbara/logos) and [Simple Icons](https://simpleicons.org/).
