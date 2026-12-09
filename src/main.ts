/**
 * Client entry — dev + hydration after SSG.
 */
import { createBloxApp } from '@bagelink/blox'
import { setupSiteApp } from './setup'
import { sharedBlockModules } from './blocks'
import { resolveBloxApiEnv } from './env'
import { BagelVue, RouterWrapper } from '@bagelink/vue'

import '@bagelink/vue/styles/core.css'
import '@bagelink/blox/style.css'
import '@/styles/main.css'
import '@/styles/blocks.css'
import '@/generated/site/site.css'

import App from './App.vue'
import { createRouter } from './router'

const websiteName = import.meta.env.VITE_BLOX_WEBSITE_NAME ?? 'blox'

/**
 * Stable preview entry (`preview.bgl.dev`).
 *
 * A shared host carries only the library's built-in blocks, so a site with its
 * own blocks cannot render there. The editor therefore opens the stable preview
 * domain and hands over the site's own deployment in `?target=`; this frame is
 * the single preview URL the builder knows, and the site's build does the
 * rendering.
 */
const previewTarget = new URLSearchParams(window.location.search).get('target')
if (previewTarget && /^\/(_blox_preview)?\/*$/.test(window.location.pathname)) {
	try {
		const target = new URL(previewTarget)
		if (target.protocol === 'https:' || target.protocol === 'http:') {
			window.location.replace(target.toString())
		}
	} catch { /* a malformed target leaves the shared shell in place */ }
}

createBloxApp({
	rootComponent: App,
	router: createRouter(),
	modules: sharedBlockModules as Record<string, any>,
	websiteName,
	store: websiteName,
	apiBaseURL: resolveBloxApiEnv({ VITE_BLOX_API_URL: import.meta.env.VITE_BLOX_API_URL }).clientApiBase,
	plugins: [[BagelVue, {}]],
	globalComponents: { RouterWrapper },
	setup: (app) => {
		setupSiteApp(app, sharedBlockModules)
	},
})
