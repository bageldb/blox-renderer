# blox-renderer

A generic, reusable **Blox site shell**: a Vue 3 + Vite SSG renderer that turns
CMS content from a [Bagel](https://bagelstudio.co.il) API into static HTML — no
site-specific config baked in. Which site/API it serves is decided entirely by
per-deployment environment variables (see `blox.template.json`,
`netlify.toml` and `scripts/netlify-build.sh`).

## Architecture

- **Client app** — `src/main.ts` builds the hydrated app with `createBloxApp`
  from `@bagelink/blox`, wiring the root `App.vue`, a vue-router instance, and
  the block modules (below). The CMS API is reached via `/api` (proxied in dev,
  redirected in prod).
- **SSR/prerender entry** — `src/main.server.ts` calls `createBloxSSREntry`
  from `@bagelink/blox/ssg`, exposing `render` / `prefetchResolve` /
  `configureBuildData` consumed by the `blox-ssg` CLI at build time only.
- **Blocks** — every component in `src/components/blocks/*.vue` is
  auto-globbed (`import.meta.glob`) in both entries. `src/blocks.ts` composes
  the shared generic subset (`sharedBlockModules`) exported from the package
  entry `src/index.ts` and provided to preview via `setupSiteApp`.
- **Routing** — `src/router.ts` maps `/` and the `:pathMatch(.*)*` catch-all to
  `CmsPageView` (from `@bagelink/blox`), plus `/_blox_preview` for the designer
  preview frame.
- **Dev proxy** — `bgl.config.ts` feeds `defineWorkspace` (from
  `@bagelink/workspace`) into the `bagelink()` Vite plugin: per-Vite-mode API
  `host` with an `/api` proxy. Hosts come from env (`BLOX_DEV_API_URL`,
  `BLOX_PROD_API_URL`) with a `localhost:8000` default; no project host is
  hardcoded.
- **Environment** — `src/env.ts` (`resolveBloxApiEnv`) is the single place API
  env vars are read, with one documented resolution order:
  `BLOX_API_URL` sets the absolute API base used by the SSR/prerender entry
  (default `https://api.bagel.to`); the browser bundle talks to the
  same-origin `/api` proxy (dev proxy or Netlify redirect), optionally
  overridden cross-origin with `VITE_BLOX_API_URL`. Everything is
  `BLOX_`-prefixed — there are no legacy env aliases.

## Build & SSG flow

`bun run build` runs four stages:

1. `vite build` — client bundle into `dist/` (its `index.html` is the shell).
2. `vite build --ssr` — prerender bundle (`src/main.server.ts`) into
   `dist/server/`.
3. `bun run ssg` — `blox-ssg /` renders each configured route to static HTML
   from the live CMS API, emitting `dist/.blox-manifest.json`.
4. `bun run assert:output` — verifies `dist/index.html` and the manifest exist.

Stages 1–2 need no credentials. Stage 3 (and `ssg:dev` / `ssg:local` variants)
talks to a live Blox API and needs a website + grant token.

## Deployment (Netlify)

Production deploys come from **Blox publish webhooks**, not git pushes:

- Netlify runs `scripts/netlify-build.sh`, which synthesizes
  `INCOMING_HOOK_BODY` (`website_id` + `grant` from `BLOX_WEBSITE_ID` /
  `BLOX_BUILD_TOKEN`) when the hook body is missing, runs `bun run build`, and
  generates `dist/_redirects`: `/api/*` → `BLOX_API_URL` (the site's own
  backend) and `/_blox_preview` → `index.html`.
- `scripts/netlify-hook-only.sh` (netlify ignore command) exits 0 to cancel
  automatic git-triggered builds while letting hook deploys through.
- Required env: `BLOX_API_URL`, `BLOX_BUILD_TOKEN`, `BLOX_WEBSITE_ID`
  (documented in `blox.template.json`).

## Blocks

Everything in `src/components/blocks/*.vue` is generic and site-agnostic:
component schemas expose CMS-editable props, and styling comes from
`src/styles/main.css` (design tokens, driven by the `SiteTheme` block's CSS
variables) plus `src/styles/blocks.css` (per-block layout). No site-specific
assets, styles or content live in the repo — publish any Blox site against
this shell by pointing its env vars at the site's API.

## Local development

```sh
bun install
bun run dev        # Vite dev server; /api proxied to the configured host
bun run ssg:local  # SSG against a local API (mode: localhost)
```

Point the dev API at a real backend with `BLOX_DEV_API_URL=https://…` in your
shell or `.env.local`.
