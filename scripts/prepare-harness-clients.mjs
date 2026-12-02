import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from '@babel/parser'
import { generate } from '@babel/generator'

const project = fileURLToPath(new URL('../', import.meta.url))

// Beginning with rc.2 the published client is compact. Give patch-package a
// deterministic line layout for the clients it actually patches. Backend files
// and client bundles without a Desktop patch keep their upstream bytes.
export function formatPublishedClient(source) {
  const ast = parse(source, { sourceType: 'script' })

  function visit(node, parent) {
    if (!node || typeof node.type !== 'string') return
    if (node.type === 'StringLiteral') delete node.extra
    if (node.type === 'TemplateLiteral' && node.expressions.length === 0 &&
        parent?.type !== 'TaggedTemplateExpression' && parent?.type !== 'ExpressionStatement') {
      // A plain, untagged constant template has the same value as a quoted
      // string. Tags observe raw text and a statement might become a directive.
      node.type = 'StringLiteral'
      node.value = node.quasis[0].value.cooked
      delete node.expressions
      delete node.quasis
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(child => visit(child, node))
      else if (value && typeof value === 'object') visit(value, node)
    }
  }

  visit(ast.program)
  // The published source map describes the compact, unpatched bytes.
  const options = { shouldPrintComment: text => /@license|@preserve|^!/.test(text), jsescOption: { minimal: true } }
  return generate(ast, options, source).code + '\n'
}

export async function prepareHarnessClients(root = project) {
  const patches = join(root, 'patches')
  for (const filename of await readdir(patches)) {
    const match = /^@deepseek-ai\+(dsh-[\w-]+)\+([\w.-]+)\.patch$/.exec(filename)
    if (!match) continue
    const [, name, version] = match
    const relative = `node_modules/@deepseek-ai/${name}/lib/client.js`
    const diff = await readFile(join(patches, filename), 'utf8')
    if (!diff.split(/\r?\n/).includes(`+++ b/${relative}`)) continue

    const manifest = JSON.parse(await readFile(join(root, 'node_modules', '@deepseek-ai', name, 'package.json'), 'utf8'))
    if (manifest.version !== version) throw new Error(`${name}: patch expects ${version}, installed ${manifest.version}`)
    const file = join(root, relative)
    const source = await readFile(file, 'utf8')
    // Running postinstall again must preserve a previously applied patch.
    if (source.startsWith('window.__ModuleLoader__.load({\n')) continue
    if (!source.trimStart().startsWith('window.__ModuleLoader__.load({id:')) {
      throw new Error(`${name}: unrecognized published client wrapper`)
    }
    await writeFile(file, formatPublishedClient(source))
  }
}

if (import.meta.main) await prepareHarnessClients()
