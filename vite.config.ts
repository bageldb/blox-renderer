import { defineConfig } from 'vite'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { bloxPlugin } from '@bagelink/blox/vite'
import { bagelink } from '@bagelink/workspace/vite'
import workspace from './bgl.config'

export default defineConfig(({ isSsrBuild }) => ({
	plugins: [
		...bloxPlugin({
			ssr: true,
			emitManifest: true,
			// CMS-authored raw blocks live outside components/blocks; the
			// manifest must describe them too so agents can use them.
			manifestGlob: './src/{components,components/blocks,generated/custom}/*.vue',
		}),
		{
			// Shared spacing is applied by the block wrapper, so declare it on
			// every published block rather than in each component schema.
			name: 'blox-spacing-manifest',
			apply: 'build' as const,
			closeBundle() {
				if (isSsrBuild) return
				const file = resolve(process.cwd(), 'dist/.blox-manifest.json')
				if (!existsSync(file)) return
				const manifest = JSON.parse(readFileSync(file, 'utf8'))
				for (const block of manifest.blocks ?? []) {
					const properties = block.propsSchema?.properties
					if (!properties) continue
					for (const [name, title] of [
						['space_before', 'Space above (rem)'],
						['space_after', 'Space below (rem)'],
					] as const) {
						properties[name] = {
							type: 'number',
							title,
							description: 'rem units — 1 = 16px. Negative values overlap the neighbouring block.',
							default: 0,
							multipleOf: 0.25,
							'x-number-step': 0.25,
						}
					}
				}
				writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`)
			},
		},
		vue(),
		bagelink({ workspace }),
	],
	// Render the Bagel packages from source in the SSR bundle, as every Blox
	// site does — externalising them breaks resolution at prerender time.
	ssr: {
		noExternal: ['@bagelink/blox', '@bagelink/vue', 'vue', 'vue-router', 'pinia'],
	},
	build: {
		// The prerender pass emits the bundle blox-ssg imports at build time. It
		// goes in its own directory so the client build's dist/index.html — the
		// shell every prerendered route is rendered from — is left intact.
		...(isSsrBuild
			? {
				ssr: true,
				rollupOptions: { input: 'src/main.server.ts' },
				outDir: 'dist/server',
			}
			: {}),
	},
}))
