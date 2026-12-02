import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { expect, vi } from 'vitest'

const code = await readFile(new URL('../packages/dsh-desktop-market-installer/client.js', import.meta.url), 'utf8')
const ok = value => ({ ok: true, value })
const bundle = (extra = {}) => ({ name: 'dshmarket', installed: true, availability: 'profile', enabled: true, removable: true, version: '1.71.1', ...extra })
const changed = (extra = {}) => ok({ changed: true, application: 'restart-required', stage: 'enable', target: 'dshmarket', enabled: true, ...extra })
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done }); return { promise, resolve } }
const flush = async () => { for (let index = 0; index < 12; index++) await Promise.resolve() }

function setup({ bundles = [], composed = false, language = 'en', desktop = {} } = {}) {
  let inventory = bundles
  let exported
  let dictionaries
  let style
  const slots = new Map()
  const disposers = []
  const events = new Map()
  const resetEvents = new Map()
  const listen = map => (name, callback) => { map.set(name, callback); return () => map.delete(name) }
  const fetch = vi.fn(() => { throw new Error('HTTP calls are forbidden, including calls without Origin') })
  const setTimeout = vi.fn(() => { throw new Error('Polling is forbidden') })
  const manager = {
    listBundles: vi.fn(async () => ok(inventory)),
    installBundle: vi.fn(async () => { inventory = [bundle()]; return changed() }),
    setBundleEnabled: vi.fn(async () => { inventory = [bundle()]; return changed() }),
    removeBundle: vi.fn(async () => { inventory = []; return changed({ stage: 'remove', enabled: false }) })
  }
  let activeRender
  const React = {
    Fragment: Symbol('Fragment'),
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useState: initial => {
      const current = activeRender
      const index = current.index++
      if (!(index in current.state)) current.state[index] = initial
      return [current.state[index], value => { current.state[index] = typeof value === 'function' ? value(current.state[index]) : value }]
    },
    useEffect: effect => { if (!activeRender.mounted) activeRender.effects.push(effect) },
    useSyncExternalStore: (_subscribe, snapshot) => snapshot()
  }
  const document = {
    querySelector: () => style,
    createElement: () => ({ dataset: {}, remove: vi.fn(() => { style = undefined }) }),
    head: { appendChild: item => { style = item } }
  }
  const sandbox = { document, fetch, setTimeout, dshDesktop: desktop,
    __DSH_BOOT__: { entries: composed ? [{ id: 'dshmarket' }] : [] },
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail } },
    window: { dispatchEvent: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), __ModuleLoader__: { load({ factory }) { exported = factory(() => React) } } }
  }
  vm.runInNewContext(code, sandbox)
  const ctx = {
    remote: { pluginManager: manager, $on: listen(events) }, on: listen(resetEvents),
    effect: effect => { const dispose = effect(); if (typeof dispose === 'function') disposers.push(dispose) },
    locale: { register: (_ns, value) => { dictionaries = value }, bind: () => key => dictionaries[language][key] },
    slots: { inject: (_name, register) => register(), register: (options, Component) => { slots.set(options.id, { name: options.name, Component, props: options.inject() }) } }
  }
  exported.apply(ctx)
  const controller = slots.get(composed ? 'desktop-market-management' : 'market').props.controller
  const mount = id => {
    const { Component, props } = slots.get(id)
    const current = { index: 0, state: [], effects: [], mounted: false }
    return { render() {
      activeRender = current; current.index = 0
      const tree = Component(props)
      if (!current.mounted) { current.mounted = true; for (const effect of current.effects) effect() }
      return tree
    } }
  }
  return { manager, controller, slots, dictionaries: () => dictionaries, mount, events, resetEvents, fetch, setTimeout,
    inject: exported.inject, getStyle: () => style,
    dispose: () => {
      for (const dispose of disposers.reverse()) dispose()
      expect(fetch).not.toHaveBeenCalled()
      expect(setTimeout).not.toHaveBeenCalled()
    } }
}
function find(node, predicate) {
  if (Array.isArray(node)) return node.flatMap(child => find(child, predicate))
  if (!node || typeof node !== 'object') return []
  return [...(predicate(node) ? [node] : []), ...find(node.props?.children, predicate)]
}
const text = node => typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : node && typeof node === 'object' ? text(node.props?.children) : ''
const button = (tree, label) => find(tree, node => node.type === 'button' && text(node) === label)[0]

export { setup, ok, bundle, changed, deferred, flush, text, find, button }
