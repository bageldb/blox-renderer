/**
 * Dynamic Google Fonts loading driven by SiteTheme props.
 *
 * The site theme stores full CSS font stacks (e.g. "'Fraunces', Georgia, serif"
 * or just 'Space Grotesk'). At render time we extract the literal family names
 * from the display/body stacks, skip everything that resolves locally (CSS
 * generic keywords and web-safe system fonts), and emit one Google Fonts css2
 * stylesheet link per remote family — only for the families a site actually
 * uses. Rendered into the SSR head by SiteThemeStyle.vue, so prerendered pages
 * carry the links in their initial HTML.
 */
import type { SiteThemeProps } from './theme'

/** Generic CSS font keywords — always resolved by the UA, never fetchable. */
const GENERIC_FAMILIES = new Set([
	'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui',
	'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji',
	'fangsong', 'inherit', 'initial', 'revert', 'unset', 'none',
])

/** Locally-available web-safe families (not on Google Fonts; a css2 request for these would 400). */
const WEB_SAFE_FAMILIES = new Set([
	'arial', 'helvetica', 'helvetica neue', 'times', 'times new roman', 'georgia',
	'courier', 'courier new', 'verdana', 'tahoma', 'trebuchet ms', 'impact',
	'comic sans ms', 'palatino', 'palatino linotype', 'garamond', 'book antiqua',
	'bookman', 'optima', 'geneva', 'lucida grande', 'lucida sans unicode',
	'lucida console', 'monaco', 'menlo', 'consolas', 'segoe ui', 'roboto',
	'Helvetica Neue', '-apple-system', 'blinkmacsystemfont', 'apple color emoji',
	'segoe ui emoji', 'segoe ui symbol', 'noto color emoji',
])

/** Characters a Google Fonts family name may legitimately contain. */
const FAMILY_NAME_RE = /^[\w .'&+!-]+$/

const REQUEST_WEIGHTS = [400, 500, 600, 700] as const

/**
 * Extract literal font family names from a CSS font-family stack value.
 * Returns them in declaration order, de-duplicated (case-insensitive).
 *
 * - `'Fraunces', Georgia, serif` → `['Fraunces']` (Georgia/serif resolve locally)
 * - `'Space Grotesk'` → `['Space Grotesk']`
 * - `var(--bgl-font)` or `''` → `[]` (nothing literal to load)
 */
export function extractFontFamilies(stack: string | null | undefined): string[] {
	if (typeof stack !== 'string') return []
	const trimmed = stack.trim()
	if (!trimmed || /\bvar\(/i.test(trimmed)) return []

	const seen = new Set<string>()
	const families: string[] = []
	for (const raw of trimmed.split(',')) {
		let name = raw.trim()
		const quoted = name.match(/^'([^']*)'|^"([^"]*)"$/)
		if (quoted) name = (quoted[1] ?? quoted[2] ?? '').trim()
		if (!name) continue
		if (GENERIC_FAMILIES.has(name.toLowerCase())) continue
		if (WEB_SAFE_FAMILIES.has(name.toLowerCase())) continue
		if (!FAMILY_NAME_RE.test(name)) continue
		const key = name.toLowerCase()
		if (seen.has(key)) continue
		seen.add(key)
		families.push(name)
	}
	return families
}

/** Build a Google Fonts css2 stylesheet URL for one family (weights 400–700, upright+italic, swap). */
export function googleFontsHref(family: string): string {
	const encoded = encodeURIComponent(family).replace(/%20/g, '+')
	const axes = REQUEST_WEIGHTS.flatMap((w) => [`0,${w}`, `1,${w}`]).join(';')
	return `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@${axes}&display=swap`
}

/**
 * Google Fonts stylesheet hrefs for the families a SiteTheme actually uses.
 * Empty when the theme is absent or only uses locally-resolving stacks.
 */
export function themeFontHrefs(theme: SiteThemeProps | null | undefined): string[] {
	if (!theme) return []
	const families = [
		...extractFontFamilies(theme.font_display),
		...extractFontFamilies(theme.font_body),
	]
	const seen = new Set<string>()
	const hrefs: string[] = []
	for (const family of families) {
		const key = family.toLowerCase()
		if (seen.has(key)) continue
		seen.add(key)
		hrefs.push(googleFontsHref(family))
	}
	return hrefs
}
