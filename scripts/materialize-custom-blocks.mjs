// Fetch the site's CMS-stored source — Vue blocks AND site files — and write it
// into the build tree BEFORE Vite compiles. This keeps components as real SFCs
// (SSR, type-checking, manifest metadata) and turns the site's stylesheets into
// one bundled CSS file, all without a git push per edit.
//
// The deploy artifact is "shared renderer + this site's overlay": published
// files under `src/**`, `public/**` or root `index.html` are written at their
// own path, exactly as if committed, so a site can change any source file it
// owns at runtime. Loose root files (`theme.css`, `components/*.vue`) keep the
// older pipeline — stylesheets concatenated, PascalCase components registered —
// and `custom_blocks` rows remain a legacy channel. Same trust boundary for all
// three: nothing escapes the tree, tooling files can never be overlaid.
import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'

const api = process.env.BLOX_API_URL
const websiteId = process.env.BLOX_WEBSITE_ID
const token = process.env.BLOX_BUILD_TOKEN

if (!api || !websiteId || !token) {
  console.log('[custom-blocks] no build env — using the checked-in empty registry')
  process.exit(0)
}

let bundle
try {
  const response = await fetch(
    `${api.replace(/\/+$/, '')}/blox-build/websites/${websiteId}/published`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  bundle = await response.json()
} catch (error) {
  console.error(`[custom-blocks] failed to fetch build bundle: ${error}`)
  process.exit(1)
}

const root = resolve(import.meta.dirname, '..')

// ---------------------------------------------------------------------------
// Project tree: `src/**`, `public/**`, root `index.html` land at their own
// path — the site can change any file it owns at runtime.
// ---------------------------------------------------------------------------
const SOURCE_SUFFIXES = [
  '.vue',
  '.ts',
  '.js',
  '.mjs',
  '.css',
  '.html',
  '.json',
  '.md',
  '.svg',
  '.txt',
]
const BLOCKED_SEGMENTS = new Set([
  'node_modules',
  '.git',
  '.github',
  '.netlify',
  '.vite',
  '.output',
  'dist',
])

/** Null when the path must not be written; a repo-relative path otherwise. */
function safePath(path) {
  if (typeof path !== 'string' || !path) return null
  if (path.startsWith('/') || path.includes('\\') || path.includes('\0')) return null
  const parts = path.split('/')
  if (
    parts.some(
      (part) => !part || part === '.' || part === '..' || BLOCKED_SEGMENTS.has(part),
    )
  ) {
    return null
  }
  if (!SOURCE_SUFFIXES.some((suffix) => path.endsWith(suffix))) return null
  return path
}

const bundleFiles = (Array.isArray(bundle.files) ? bundle.files : []).filter(
  (file) => typeof file?.path === 'string',
)
const dropped = []
const overlay = []
for (const file of bundleFiles) {
  const path = safePath(file.path)
  if (!path) {
    dropped.push(file.path)
    continue
  }
  if (path.startsWith('src/') || path.startsWith('public/') || path === 'index.html') {
    overlay.push({ ...file, path })
  }
}
if (dropped.length) {
  console.warn(`[site-source] ignored ${dropped.length} unsafe path(s): ${dropped.join(', ')}`)
}
for (const file of overlay) {
  const target = resolve(root, file.path)
  // Belt and braces: the resolved path must stay inside the repo.
  if (!target.startsWith(root + sep)) {
    console.warn(`[site-source] refused to write outside the tree: ${file.path}`)
    continue
  }
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, typeof file.content === 'string' ? file.content : '')
}
const overlayed = new Set(overlay.map((file) => file.path))
console.log(`[site-source] overlaid ${overlay.length} project file(s)`)

// ---------------------------------------------------------------------------
// Legacy channel: loose root files — styles to bundle, components to compile.
// ---------------------------------------------------------------------------
const dir = resolve(import.meta.dirname, '../src/generated/custom')
await mkdir(dir, { recursive: true })
for (const file of await readdir(dir)) {
  if (file.endsWith('.vue')) await unlink(resolve(dir, file))
}

const blocks = (bundle.custom_blocks ?? []).filter((block) =>
  /^[A-Z][A-Za-z0-9]{1,39}$/.test(block.name ?? ''),
)
for (const block of blocks) {
  await writeFile(resolve(dir, `${block.name}.vue`), block.source)
}

const imports = blocks
  .map((block) => `import * as ${block.name} from './${block.name}.vue'`)
  .join('\n')
const registry = blocks.map((block) => block.name).join(', ')
await writeFile(
  resolve(dir, 'index.ts'),
  `${imports ? `${imports}\n` : ''}export const customBlockModules: Record<string, Record<string, unknown>> = {${registry}}\n`,
)
console.log(`[custom-blocks] materialized ${blocks.length} block(s)`)

// ---------------------------------------------------------------------------
// Site files: styles to bundle, components to compile.
// ---------------------------------------------------------------------------
const files = (bundle.files ?? []).filter((file) => typeof file?.path === 'string')
const siteDir = resolve(import.meta.dirname, '../src/generated/site')
const componentsDir = resolve(siteDir, 'components')
await mkdir(componentsDir, { recursive: true })

const styles = files
  .filter((file) => file.path.endsWith('.css') && !overlayed.has(file.path))
  .sort((a, b) => a.path.localeCompare(b.path))
await writeFile(
  resolve(siteDir, 'site.css'),
  styles.length
    ? styles.map((file) => `/* ${file.path} */\n${file.content}`).join('\n\n')
    : '/* no site stylesheets */\n',
)

const siteComponents = files.filter(
  (file) =>
    file.path.endsWith('.vue') &&
    !overlayed.has(file.path) &&
    /^[A-Z][A-Za-z0-9]{1,39}$/.test(
      (file.path.split('/').pop() ?? '').replace(/\.vue$/, ''),
    ),
)
for (const file of siteComponents) {
  const name = file.path.split('/').pop().replace(/\.vue$/, '')
  await writeFile(resolve(componentsDir, `${name}.vue`), file.content)
}

const siteImports = siteComponents
  .map((file) => {
    const name = file.path.split('/').pop().replace(/\.vue$/, '')
    return `import * as ${name} from './components/${name}.vue'`
  })
  .join('\n')
const siteRegistry = siteComponents
  .map((file) => file.path.split('/').pop().replace(/\.vue$/, ''))
  .join(', ')
await writeFile(
  resolve(siteDir, 'index.ts'),
  `${siteImports ? `${siteImports}\n` : ''}export const siteComponentModules: Record<string, Record<string, unknown>> = {${siteRegistry}}\n`,
)
console.log(
  `[site-files] ${styles.length} stylesheet(s), ${siteComponents.length} component(s)`,
)
