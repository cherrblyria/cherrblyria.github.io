# AGENTS.md

Personal portfolio for `cherrblyria.github.io`: static HTML/CSS/JS, no framework/bundler/tests/lint/typecheck. Deployed to GitHub Pages from a staged `_site/` artifact (repo-root layout).

## Commands

```bash
npm install                 # or: nix develop (flake.nix provides Node)
npm run dev                 # one-off CSS build + live-server on :3000
npm run css                 # rebuild src/output.css after CSS/Tailwind class edits
npx tailwindcss -i ./src/input.css -o ./src/output.css --minify   # CI-equivalent build
npm run format              # Prettier --write . (whole repo)
```

- `npm run dev` runs `css` then `serve` concurrently (no CSS watcher). `live-server` reloads on file changes, but CSS only updates after rerunning `npm run css`. It uses `--no-browser`; open `http://localhost:3000/`.
- Serve the repo root (`file://` breaks root-absolute `/assets/...` paths and the module script). If `src/output.css` is missing, build CSS first or the page will look unstyled.
- `.prettierrc` only enables `prettier-plugin-tailwindcss`; there is no `tailwind.config.*` or `.prettierignore`, so `npm run format` rewrites the whole repo (including docs; and `src/output.css` if present).
- No test/lint/typecheck. Verify by building CSS, loading the page, and checking the browser console.

## Generated CSS / Tailwind v4

- `src/output.css` is gitignored and linked by `index.html`; fresh clones look unstyled until generated. Never hand-edit it. Edit `src/input.css` and Tailwind classes in `index.html`, then run `npm run css`. CI minifies the output; local builds do not.
- `src/dust.css` styles the background dust and is imported by `src/input.css`; `src/script.js` fills the fixed `.dust` overlay with randomly timed particles. The overlay sits at `z-index: 0`, so `main` and `footer` are `relative z-10` to stay above it.
- `src/cursor-glow.css` paints a pointer-following radial glow in the same `z-index: 0` layer. `src/script.js` writes `--glow-x`/`--glow-y` at most once per frame and disables the glow for touch pointers and reduced-motion users.
- Flaticon Uicons: `src/icons.css` holds only the icons the page uses — the `@font-face` blocks and base `i[class^=…]` rules are copied verbatim from the CDN stylesheets, and the font files still load from Flaticon's CDN. Interface icons use the regular-rounded family (`fi-rr-*`) and brand icons use the brands family (`fi-brands-*`). Adding an icon means adding its `content` codepoint here; the full CDN stylesheets are 346 KB for ~7,000 unused rules.
- ReadAWrite has no Flaticon glyph, so `assets/readawrite.svg` (Arcticons, stroke bumped to `3` on the 48-unit grid) is painted through a CSS mask in `.ra-mark`; the element sets `background-color: currentColor`, so it tints with `text-accent` like the icon font.
- Web fonts come from Google Fonts via a `<link>` in `index.html` (not an `@import` in CSS, which would serialize the request behind `output.css`). The URL requests only the faces the page actually renders; dropping an italic face or narrowing a weight range there will change rendering.
- Tailwind v4 theme tokens live in `@theme` in `src/input.css`; dark mode overrides CSS variables in a `prefers-color-scheme: dark` block.

## Layout / Behavior

- `index.html` is the whole page: `#home`, `#about`, `#projects`, `#contribution`, `#stack`, `#profile` anchor sections.
- `src/script.js` toggles `.scrolled` on `body > header > div` on scroll; restructuring the header breaks this selector. Scroll events are coalesced with `requestAnimationFrame`, and the dust field is paused while the tab is hidden. It is loaded as `<script type="module" src="src/script.js">`.
- `.section-reveal` animations use CSS view timelines on cards, not the anchor `<section>` itself; moving the animation to the section makes the scroll landing point disagree with what is drawn.
- Haruka, AngelArch, and Midnight Bloom share a rotating featured slot in `#projects`: one card shows the large fanned screenshot deck while the other two stay compact. `src/script.js` runs a 15s `requestAnimationFrame` clock that fills the bar at the bottom of the featured card and switches cards when it reaches 100%; the bar freezes (and resumes from the same point) on hover, focus, an open lightbox, a hidden tab, and while the section is offscreen. The switch itself is a FLIP morph; the header controls step previous/next and pause/resume. Each card uses an absolute inset overlay link behind `pointer-events-none` content so the fan buttons stay clickable, and those buttons open `#screenshot-lightbox`, which closes on backdrop click.
- Keep the navbar transitions limited to cheap properties: `backdrop-filter` snaps rather than eases, because animating it forces compositor work on every frame. `.wmu` stretches into the navbar's padding when unscrolled, then eases `font-size` along with `margin-right`, `margin-top`, `margin-bottom`, and `padding` as it returns to the compact navbar, so its text and pill radius shrink smoothly (at the cost of layout work on that one button). The wordmark's `.brand-tail` folds away to reveal the `S` initial on phones (desktop keeps the full name) via a `1fr`→`0fr` grid-track transition, which is also layout work but confined to one element. `src/dust.css` keeps a static glow on each particle and animates only `transform` and `opacity`; reintroducing animated `box-shadow` will repaint all 80 particles every frame.
- On phones the section nav only appears in the condensed bar: one-letter links with the section crossing the viewport's upper quarter expanded. `.nav-ready` gates its appearance until `.brand-tail` has finished folding, the labels morph between initial and full name with the same `0fr`→`1fr` grid-track transition, and `src/script.js` keeps `aria-current="location"` on the active link. From `md` up the nav is always visible and the current section is marked by `.site-nav-underline`, a single 2px bar whose offset and width are written as `--nav-underline-x`/`--nav-underline-w` so it slides between words instead of fading.
- `assets/` uses root-absolute paths (e.g. `/assets/pfp.webp`) because Pages serves the repo root.

## Deploy

- `.github/workflows/deploy.yml` (push to `main` / manual): `npm ci` on Node 22, minified Tailwind build, then stages only runtime files into `_site/` (`index.html`, `assets/`, `src/output.css`, `src/script.js`, `src/icons.css`) and uploads that as the Pages artifact.
- Do not widen the artifact to `path: .` (ships `node_modules/`). `_site/` must keep the repo-root layout so root-absolute `/assets/...` and `./src/...` paths resolve. Only those three `src/` files are staged: `dust.css`/`cursor-glow.css` are compiled into `output.css` via `input.css` imports, while `icons.css` is served as-is. Adding a new runtime file under `src/` means updating the stage step.

## Conventions

- Prettier + `prettier-plugin-tailwindcss` own formatting; do not hand-reorder Tailwind classes.
- Commit messages use Conventional Commits with scope, e.g. `feat(hero): ...`, `fix(nav): ...`.
