import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import vm from 'node:vm'
import { expect, it } from 'vitest'
import { formatPublishedClient, prepareHarnessClients } from '../scripts/prepare-harness-clients.mjs'

it('preserves tagged template raw text and the directive semantics of a standalone template', () => {
  const input = 'function run(){`use strict`;return [this===globalThis,String.raw`line\\nend`,`line\\nend`]} run()'
  const expected = [true, 'line\\nend', 'line\nend']
  expect(vm.runInNewContext(input)).toEqual(expected)
  expect(vm.runInNewContext(formatPublishedClient(input))).toEqual(expected)
})

it('prepares just the pinned client and preserves applied patches on repeat installs', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-client-layout-'))
  const name = 'dsh-test-client'
  const base = join(root, 'node_modules', '@deepseek-ai', name)
  const target = join(base, 'lib', 'client.js')
  const manifest = join(base, 'package.json')
  const patches = join(root, 'patches')
  try {
    await mkdir(join(base, 'lib'), { recursive: true })
    await mkdir(patches)
    await writeFile(manifest, JSON.stringify({ version: '0.2.2-rc.5' }))
    await writeFile(target, 'window.__ModuleLoader__.load({id:`upstream`})')
    await writeFile(join(patches, `@deepseek-ai+${name}+0.2.2-rc.5.patch`),
      `+++ b/node_modules/@deepseek-ai/${name}/lib/client.js\n`)
    await prepareHarnessClients(root)
    const formatted = await readFile(target, 'utf8')
    expect(formatted).toContain('id: "upstream"')
    const patched = formatted.replace('"upstream"', '"desktop"')
    await writeFile(target, patched)
    await prepareHarnessClients(root)
    expect(await readFile(target, 'utf8')).toBe(patched)
    await writeFile(manifest, JSON.stringify({ version: '0.2.3' }))
    await expect(prepareHarnessClients(root)).rejects.toThrow('installed 0.2.3')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
