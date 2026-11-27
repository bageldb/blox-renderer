// Fetch the site's CMS-stored raw Vue blocks and write them into the build
// tree BEFORE Vite compiles. This keeps custom blocks as real SFCs (SSR,
// type-checking, manifest metadata) without a git push per edit.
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
