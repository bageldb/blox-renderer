#!/usr/bin/env bun
/**
 * Enumerate extra prerender routes from a site-owned `src/blox.routes.json`.
 *
 * blox-ssg already renders every CMS page. This command adds the site's
 * parametric content routes (articles, program items, products, …) by reading
 * the declarative route spec the site stores alongside its source:
 *
 * {
 *   "store": "Hamikra",
 *   "locale": "he",
 *   "dynamic": [
 *     { "pattern": "/article/:slug", "collections": ["articles"], "key": "slug" },
 *     { "pattern": "/program/:collection/:id", "collections": ["bible-study"] }
 *   ]
 * }
 *
 * `:collection` is replaced per collection, `:slug`/`:id` by the item's key
 * field (falling back to its id). The build grant authorizes collection reads.
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'
import { resolveBloxBuildGrant } from '@bagelink/blox/ssg/build-grant'

type DynamicRoute = {
	pattern: string
	collections: string[]
	key?: string
	locale?: string
}
type RouteSpec = {
	store?: string
	locale?: string
	/** Exact paths to prerender, in addition to CMS pages. */
	static?: string[]
	dynamic?: DynamicRoute[]
}

const configPath = resolve(process.cwd(), 'src/blox.routes.json')
if (!existsSync(configPath)) {
	process.stderr.write('[prerender-routes] no src/blox.routes.json; CMS pages only\n')
	process.exit(0)
}

const spec = JSON.parse(readFileSync(configPath, 'utf8')) as RouteSpec
const grant = resolveBloxBuildGrant()
if (!grant) {
	process.stderr.write('[prerender-routes] no Blox build grant; cannot enumerate dynamic routes\n')
	process.exit(1)
}

const apiBase = process.env.BLOX_API_URL?.trim()
	|| process.env.BAGELINK_API_URL?.trim()
	|| 'https://api.bagel.to'
const store = spec.store?.trim()
if (!store) {
	process.stderr.write('[prerender-routes] blox.routes.json must declare a store\n')
	process.exit(1)
}

const paths = new Set<string>()
for (const path of spec.static ?? []) {
	if (typeof path === 'string' && path.startsWith('/')) paths.add(path)
}
for (const route of spec.dynamic ?? []) {
	if (!route.pattern?.startsWith('/') || !Array.isArray(route.collections)) {
		throw new Error(`[prerender-routes] invalid dynamic route: ${JSON.stringify(route)}`)
	}
	const locale = route.locale ?? spec.locale ?? 'he'
	for (const collection of route.collections) {
		for (let offset = 0; ; offset += 1000) {
			const url = `${apiBase}/blox-build/websites/${grant.websiteId}`
				+ `/collections/${encodeURIComponent(store)}/${encodeURIComponent(collection)}`
				+ `?offset=${offset}&limit=1000&locale=${encodeURIComponent(locale)}`
			const response = await fetch(url, {
				headers: { Authorization: `Bearer ${grant.grant}` },
			})
			if (!response.ok) {
				throw new Error(`[prerender-routes] ${collection}: HTTP ${response.status} ${await response.text()}`)
			}
			const { items } = await response.json() as { items?: Array<Record<string, unknown>> }
			const rows = items ?? []
			for (const item of rows) {
				const value = item[route.key ?? 'slug'] ?? item.id
				if (value == null || String(value) === '') continue
				const key = encodeURIComponent(String(value))
				paths.add(
					route.pattern
						.replaceAll(':collection', collection)
						.replaceAll(':slug', key)
						.replaceAll(':id', key),
				)
			}
			if (rows.length < 1000) break
		}
	}
}

process.stdout.write([...paths].join('\n'))
process.stderr.write(`\n[prerender-routes] ${paths.size} dynamic path(s) from ${store}\n`)
