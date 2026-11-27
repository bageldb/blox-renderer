import { createRouter as _createRouter, createWebHistory, createMemoryHistory } from 'vue-router'
import { CmsPageView } from '@bagelink/blox'
import DesignerPreview from './components/DesignerPreview.vue'
import Layout from './components/Layout.vue'

export function createRouter(mode: 'web' | 'memory' = 'web', _initialUrl?: string) {
	const history = mode === 'memory'
		? createMemoryHistory()
		: createWebHistory(import.meta.env.BASE_URL)

	const router = _createRouter({
		history,
		routes: [
			{
				path: '/_blox_preview',
				name: 'blox:preview',
				component: DesignerPreview,
				beforeEnter: () => {
					if (typeof window === 'undefined') return true
					if (window.self !== window.top) return true
					// API-driven screenshots open the shell at top level with a
					// payload in the fragment — that is an intentional preview too.
					if (window.location?.hash?.startsWith('#blox=')) return true
					return { path: '/', replace: true }
				},
			},
			{
				path: '/',
				name: 'layout',
				component: Layout,
				children: [
					{ path: '', name: 'home', component: CmsPageView },
					{ path: ':pathMatch(.*)*', name: 'page', component: CmsPageView },
				],
			},
		],
		scrollBehavior() {
			return { top: 0 }
		},
	})

	return router
}
