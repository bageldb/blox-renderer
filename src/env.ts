/**
 * Centralized API/environment resolution for the renderer.
 *
 * One documented resolution order, standardized on the BLOX_ prefix
 * (no legacy aliases are supported):
 *
 * 1. `BLOX_API_URL` — absolute URL of the site's Blox API.
 *    - Server (SSR/prerender/build): used as-is; must be absolute.
 *    - Client (dev/hydration): normally unset; the app talks to the
 *      same-origin `/api` proxy, which the host (Vite dev server /
 *      Netlify redirects) forwards to the API.
 * 2. `VITE_BLOX_API_URL` — optional client-side override, baked into the
 *    bundle at build time. Only set it when the deployed site must reach
 *    the API cross-origin (e.g. the `/api` redirect is not available).
 *
 * Defaults: the server prerenders against `https://api.bagel.to`; the
 * client falls back to the relative `/api` proxy.
 */
export interface BloxApiEnv {
	/** Absolute API base for SSR/prerender/build-time fetching. */
	serverApiBase: string
	/** API base for the browser bundle (relative `/api` proxy by default). */
	clientApiBase: string
}

export function resolveBloxApiEnv(env: {
	BLOX_API_URL?: string
	VITE_BLOX_API_URL?: string
}): BloxApiEnv {
	const serverApiBase = env.BLOX_API_URL?.trim() || 'https://api.bagel.to'
	const clientApiBase = env.VITE_BLOX_API_URL?.trim() || '/api'
	return { serverApiBase, clientApiBase }
}
