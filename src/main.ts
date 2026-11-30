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
import '@bagelink/blox/animation.css'
import '@/styles/main.css'
import '@/styles/blocks.css'
import '@/generated/site/site.css'

import App from './App.vue'
import { createRouter } from './router'

const websiteName = import.meta.env.VITE_BLOX_WEBSITE_NAME ?? 'blox'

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
