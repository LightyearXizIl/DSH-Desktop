import ts from 'typescript'

// Match a JS fragment in either bundle layout, including the added/context
// lines of a unified diff. Keep literal string contents and token order exact.
export function jsFragment(fragment: string): RegExp {
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const gap = '(?:[ \\t\\r]*\\n[+ ]?)*[ \\t]*'
  const tokens = fragment.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\(\s*[\w$]+\s*\)(?=\s*=>)|[\w$]+|=>|\.{3}|[^\s]/g) ?? []
  return new RegExp(tokens.map(token => {
    if (token.startsWith('(') && token.endsWith(')')) {
      const name = escape(token.slice(1, -1).trim())
      return `(?:\\(${gap}${name}${gap}\\)|${name})`
    }
    if (/^["']/.test(token) && token.length > 1) {
      const body = escape(token.slice(1, -1))
      return `(?:${escape(token)}|\x60${body}\x60)`
    }
    return escape(token)
  }).join(gap))
}

// Published bundles can change indentation and omit region comments. Extract
// the executable declaration so the fixture still runs the installed code.
export function declaration(source: string, name: string): string {
  const file = ts.createSourceFile('client.js', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  function find(node: ts.Node): string | undefined {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) return node.getText(file)
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) {
      return node.initializer?.getText(file)
    }
    return ts.forEachChild(node, find)
  }
  const result = find(file)
  if (!result) throw new Error(`Missing bundle declaration: ${name}`)
  return result
}
