/**
 * Prerender entry — used by blox-ssg at build time only.
 */
import process from 'node:process'
import { createBloxSSREntry } from '@bagelink/blox/ssg'
import { setupSiteApp } from './setup'
import type { BlockModules } from './blocks'
import { resolveBloxApiEnv } from './env'
import { BagelVue, RouterWrapper } from '@bagelink/vue'
import App from './App.vue'
import { createRouter } from './router'

import '@bagelink/vue/styles/core.css'
import '@bagelink/blox/style.css'
import '@bagelink/blox/animation.css'
import '@/styles/main.css'
import '@/styles/blocks.css'

const blocks = import.meta.glob('./components/blocks/*.vue', { eager: true }) as BlockModules

const websiteName = process.env.BLOX_WEBSITE_NAME ?? process.env.WEBSITE_NAME ?? 'blox'

export const { render, prefetchResolve, configureBuildData } = createBloxSSREntry({
	rootComponent: App,
	createRouter,
	modules: blocks as Record<string, any>,
	websiteName,
	store: websiteName,
	locale: 'en',
	supportedLocales: ['en'],
	apiBase: resolveBloxApiEnv(process.env).serverApiBase,
	plugins: [[BagelVue, {}]],
	globalComponents: { RouterWrapper },
	setup: (app) => {
		setupSiteApp(app, blocks)
	},
})
