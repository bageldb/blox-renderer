import process from 'node:process'
import { defineWorkspace } from '@bagelink/workspace'

/**
 * Per-mode API host selection for the Vite dev server (`bagelink()` plugin:
 * proxies `/api/*` to `host`, so client code can call the CMS via `/api`).
 *
 * This repo is a shared renderer — per-deployment env decides which site/API
 * it serves (see blox.template.json, netlify.toml and scripts/netlify-build.sh),
 * so no project host is hardcoded here. In production the `/api` proxy is
 * generated into `dist/_redirects` by scripts/netlify-build.sh from BLOX_API_URL;
 * these hosts only affect local `bun run dev`.
 *
 * Env overrides (set in `.env.local` or your shell):
 *  - BLOX_DEV_API_URL  → host for `development` mode (default: local backend)
 *  - BLOX_PROD_API_URL → host for `production` builds (defaults to BLOX_DEV_API_URL)
 *
 * Shape contract (@bagelink/workspace): a map keyed by Vite mode, each entry
 * `{ host: string; proxy?: string; filesHost?: string; openapi_url?: string }`.
 * `defineWorkspace` falls back to the `development` entry for unknown modes
 * (e.g. the `localhost` mode used by `bun run ssg:local`).
 */
const devHost = process.env.BLOX_DEV_API_URL ?? 'http://localhost:8000'

export default defineWorkspace({
	localhost: { host: 'http://localhost:8000', proxy: '/api' },
	development: { host: devHost, proxy: '/api' },
	production: { host: process.env.BLOX_PROD_API_URL ?? devHost },
})
