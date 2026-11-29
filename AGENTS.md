# AGENTS.md

Personal portfolio for `cherrblyria.github.io`: plain static HTML/CSS/JS, no framework/bundler/tests/lint. Deployed by GitHub Pages from repo root.

## Commands

```bash
npm install                 # or: nix develop (flake.nix provides Node)
npm run dev                 # Tailwind watch + serve (repo root)
npx tailwindcss -i ./src/input.css -o ./src/output.css --minify   # one-off CSS build (same as CI)
npm run format              # Prettier --write . (whole repo)
```

- `npm run css` is **not** a one-off build: it runs `format` + `tailwindcss --watch` concurrently, never exits, and rewrites files. Use the `npx tailwindcss ...` command for CI-equivalent builds.
- Serve the repo root (`npm run serve` / `npm run dev`); opening `index.html` via `file://` breaks root-absolute `/assets/...` paths and the module script.
- No `.prettierignore`; `npm run format` rewrites the whole repo, including docs like `AGENTS.md`.
- No test/lint/typecheck. Verify by building CSS, loading the page, and checking the browser console.

## Generated CSS / Tailwind v4

- `src/output.css` is gitignored and linked by `index.html`; fresh clones look unstyled until generated. Never hand-edit it.
- `src/dust.css` styles the background dust and is imported by `src/input.css`; `src/script.js` fills the fixed `.dust` overlay with randomly timed particles. The overlay sits at `z-index: 0`, so `main` and `footer` are `relative z-10` to stay above it.
- Flaticon Uicons: `src/icons.css` holds only the icons the page uses — the `@font-face` blocks and base `i[class^=…]` rules are copied verbatim from the CDN stylesheets, and the font files still load from Flaticon's CDN. Interface icons use the regular-rounded family (`fi-rr-*`) and brand icons use the brands family (`fi-brands-*`). Adding an icon means adding its `content` codepoint here; the full CDN stylesheets are 346 KB for ~7,000 unused rules.
- Web fonts come from Google Fonts via a `<link>` in `index.html` (not an `@import` in CSS, which would serialize the request behind `output.css`). The URL requests only the faces the page actually renders; dropping an italic face or narrowing a weight range there will change rendering.
- No `tailwind.config.*` or Prettier config files. Tailwind v4 theme tokens live in `@theme` in `src/input.css`; dark mode overrides CSS variables in a `prefers-color-scheme: dark` block. Edit `src/input.css` and Tailwind classes in `index.html`, then regenerate.

## Layout / Behavior

- `index.html` is the whole page: `#home`, `#about`, `#projects`, `#stack`, `#contact` anchor sections. Only `#home` has real content; others are placeholder cards.
- `src/script.js` toggles `.scrolled` on `body > header > div` on scroll; restructuring the header breaks this selector. Scroll events are coalesced with `requestAnimationFrame`, and the dust field is paused while the tab is hidden. It is loaded as `<script type="module" src="src/script.js">`.
- `src/cursor-glow.css` paints a pointer-following radial glow in the same `z-index: 0` layer as the dust, so it stays behind the `z-10` cards. `src/script.js` writes `--glow-x`/`--glow-y` at most once per frame and disables the glow for touch pointers and reduced-motion users; keep the glow's animation limited to `transform` and `opacity`.
- Keep the navbar and `.wmu` transitions limited to cheap properties: `backdrop-filter` and `font-size` snap rather than ease, because animating them forces compositor/layout work on every frame. `src/dust.css` keeps a static glow on each particle and animates only `transform` and `opacity`; reintroducing animated `box-shadow` will repaint all 80 particles every frame.
- `assets/` uses root-absolute paths (e.g. `/assets/pfp.webp`) because Pages serves the repo root.

## Deploy

- `.github/workflows/deploy.yml`: push to `main` (or manual dispatch) runs `npm ci` on Node 22, builds CSS with `npx tailwindcss -i ./src/input.css -o ./src/output.css --minify`, stages only the runtime files (`index.html`, `assets/`, `src/output.css`, `src/script.js`, `src/icons.css`) into `_site/`, and uploads that as the Pages artifact. Only `main` deploys.
- Do not widen the artifact back to `path: .`: that ships `node_modules/` (~70 MB) to the public site. `_site/` must mirror the repo-root layout so root-absolute `/assets/...` and `./src/...` paths keep resolving.

## Conventions

- Prettier + `prettier-plugin-tailwindcss` own formatting; do not hand-reorder Tailwind classes.
- Commit messages use Conventional Commits with scope, e.g. `feat(hero): ...`, `fix(nav): ...`.
