// Fetch the site's CMS-stored source — Vue blocks AND site files — and write it
// into the build tree BEFORE Vite compiles. This keeps components as real SFCs
// (SSR, type-checking, manifest metadata) and turns the site's stylesheets into
// one bundled CSS file, all without a git push per edit.
//
// Two channels, one trust boundary: `custom_blocks` is the legacy per-site SFC
// set, `files` is the newer path-based store (`theme.css`, `components/*.vue`).
// Both end up in the same registry, so a component written as a file behaves
// exactly like one written through set_custom_block.
import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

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
  .filter((file) => file.path.endsWith('.css'))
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
