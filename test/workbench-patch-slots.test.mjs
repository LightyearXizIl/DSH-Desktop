import { jsFragment } from './bundle-source.ts'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { JSDOM } from 'jsdom'
import React from 'react'
import * as jsxRuntime from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { auditStartupEntries, StartupError } from '@deepseek-ai/dsh-app-boot'

const sidebarPath = new URL('../node_modules/@deepseek-ai/dsh-client-ui-sidebar/lib/client.js', import.meta.url)
const conversationPath = new URL('../node_modules/@deepseek-ai/dsh-client-ui-conversation/lib/client.js', import.meta.url)

function loadSidebar() {
  let exports
  const document = {
    documentElement: { hasAttribute: (name) => name === 'data-platform' },
    querySelector: () => null,
    createElement: () => ({ dataset: {} }),
    head: { appendChild: () => {} }
  }
  const window = {
    setTimeout,
    clearTimeout,
    __ModuleLoader__: { load: ({ factory }) => {
      exports = factory(name => {
        if (name === 'react') return React
        if (name === 'react/jsx-runtime') return jsxRuntime
        if (name === '@deepseek-ai/dsh-client-store') return { createSnapshotStore: initial => ({ getSnapshot: () => initial, set: () => {} }) }
        if (name === '@deepseek-ai/dsh-client-ui-slots') return { resolveSlotLabel: value => value }
        if (name === '@deepseek-ai/dsh-client-ui-primitives') return new Proxy({ isDarwinDesktop: () => false, Tooltip: ({ children }) => children, Menu: ({ anchor, children }) => React.createElement(React.Fragment, null, anchor, children) }, { get: (target, key) => target[key] ?? (() => null) })
        throw new Error(`Unexpected module ${name}`)
      })
    } }
  }
  return readFile(sidebarPath, 'utf8').then(code => {
    vm.runInNewContext(code, { window, document })
    return exports
  })
}

describe('0.2.2 workbench patch slots', () => {
  it('gives the workbench switcher its own sidebar grid row', async () => {
    const source = await readFile(sidebarPath, 'utf8')
    expect(source).toContain('grid-template-rows:8px max-content max-content 2px max-content')
    expect(source).toContain('.hHd-Xa_quickSwitcher{grid-area:2/2;min-width:0}')
    expect(source).toContain('.hHd-Xa_panelList{flex-direction:column;flex:none;grid-area:3/2;')
    expect(source).toContain('.hHd-Xa_scrollArea:after{grid-row:4}')
    expect(source).toContain('.hHd-Xa_regionArea{flex-direction:column;grid-area:5/2;')
  })

  it.each([
    { panels: [], unpinned: [], hasActions: false, collapsed: true },
    { panels: [], unpinned: [], hasActions: false, collapsed: false },
    { panels: [{ id: 'plugins', label: 'Plugins' }], unpinned: [], hasActions: false },
    { panels: [{ id: 'plugins', label: 'Plugins' }, { id: 'schedules', label: 'Schedules' }, { id: 'custom', label: 'Custom panel' }], unpinned: ['plugins', 'schedules'], hasActions: true }
  ])('keeps one quick switcher and its native action alongside upstream panel pinning: $hasActions / $unpinned', async ({ panels, unpinned, hasActions, collapsed = false }) => {
    const sidebar = await loadSidebar()
    const registrations = []
    const startSession = vi.fn()
    const ctx = {
      get: () => ({ startSession }),
      effect: () => {},
      locale: { register: () => {}, subscribe: () => {} },
      slots: {
        entriesOfSlot: () => [], subscribe: () => {},
        inject: (_name, callback) => Array.from(callback() ?? []),
        registerFactory: () => {},
        register: (options, Component) => registrations.push({ options, Component })
      },
      shortcuts: { catalog: {} },
      layout: { toggleSidebar: () => {}, selectPanel: () => {} }
    }
    sidebar.apply(ctx)
    const leading = registrations.find(item => item.options.name === 'shell.leading')
    const headerMarkup = renderToStaticMarkup(React.createElement(leading.Component, {
      toggleSidebar: () => {}, startSession, trackEntryClick: () => {}, useRemoteAccess: () => true, useShortcuts: () => [], t: key => key
    }))
    expect(headerMarkup.match(/data-dsh-sidebar-new-session=""/g)).toHaveLength(1)
    const shell = registrations.find(item => item.options.name === 'sidebar')
    expect(shell.options.children['sidebar.quickSwitcher']).toEqual({ kind: 'single', scope: 'root' })
    expect(shell.options.children['sidebar.panellist.actions']).toEqual({ kind: 'list', scope: 'root' })
    expect(shell.options.children['sidebar.settings']).toEqual({ kind: 'single', scope: 'root' })
    expect(shell.options.children['sidebar.settings.action']).toEqual({ kind: 'list', scope: 'root' })
    const selectPanel = vi.fn()
    const setPinned = vi.fn()
    const trackEntryClick = vi.fn()
    const rendered = []
    const shortcutKeys = ['Ctrl', 'Alt', 'N']
    const markup = renderToStaticMarkup(React.createElement(shell.Component, {
      collapsed, width: 250, startSession, toggleSidebar: () => {}, selectPanel, setPinned, trackEntryClick,
      usePanels: () => panels, useEntryPins: () => unpinned, useEntryActions: () => hasActions,
      useRemoteAccess: () => true,
      useShortcuts: () => ({ id: 'session.new', keys: shortcutKeys, aria: 'Control+Alt+N' }), usePanelInfo: selector => selector({ activePanelId: 'schedules' }), t: key => key,
      renderSlot: (name, owner, options) => {
        rendered.push({ name, owner })
        if (name === 'sidebar.quickSwitcher') return React.createElement('span', null, 'Workbench switcher')
        if (name === 'sidebar.settings') return React.createElement('button', null, 'Settings contribution')
        if (name === 'sidebar.settings.action') return React.createElement('button', null, 'Recovery contribution')
        return options?.fallback ?? null
      }
    }))
    expect(markup.match(/data-dsh-sidebar-new-session=""/g)).toHaveLength(1)
    const workbenchCode = await readFile(new URL('../packages/dsh-desktop-workbenches/client.js', import.meta.url), 'utf8')
    const visibilityRule = workbenchCode.match(/html\[data-dsh-workbench-active\] \[data-dsh-sidebar-new-session\]\{[^}]+\}/)[0]
    const dom = new JSDOM(`<html><head><style>${visibilityRule}</style></head><body>${markup}${headerMarkup}</body></html>`)
    const buttons = dom.window.document.querySelectorAll('[data-dsh-sidebar-new-session]')
    expect(buttons).toHaveLength(2)
    for (const active of [true, false, true, false]) {
      dom.window.document.documentElement.toggleAttribute('data-dsh-workbench-active', active)
      for (const button of buttons) expect(dom.window.getComputedStyle(button).display === 'none').toBe(active)
    }
    dom.window.close()

    expect(markup).toContain('Workbench switcher')
    // The keyboard action remains, but the sidebar does not render a visible shortcut badge.
    expect(markup).toContain('aria-keyshortcuts="Control+Alt+N"')
    expect(markup).not.toContain('hHd-Xa_newSessionShortcut')
    expect(markup.indexOf('Workbench switcher')).toBeGreaterThan(markup.indexOf('class="hHd-Xa_newSession"'))
    if (panels.length) expect(markup.indexOf('Workbench switcher')).toBeLessThan(markup.indexOf('class="hHd-Xa_panelList"'))
    const switchers = rendered.filter(item => item.name === 'sidebar.quickSwitcher')
    expect(switchers).toHaveLength(1)
    expect(switchers[0].owner).toEqual({ wide: !collapsed, startSession })
    switchers[0].owner.startSession('workspace-test')
    expect(startSession).toHaveBeenCalledWith('workspace-test')
    expect(trackEntryClick).not.toHaveBeenCalled()
    const more = rendered.filter(item => item.name === 'sidebar.panellist.actions')
    expect(more).toHaveLength(hasActions && panels.length ? 1 : 0)
    if (hasActions) {
      expect(markup).toContain('aria-label="Plugins"')
      expect(markup).toContain('aria-label="Custom panel"')
      expect(markup).not.toContain('aria-label="Schedules"')
      expect(more[0].owner.entries).toEqual([
        { id: 'schedules', label: 'Schedules', pinned: false, active: true },
        { id: 'custom', label: 'Custom panel', pinned: true, active: false }
      ])
      more[0].owner.onPinnedChange('schedules', true)
      expect(setPinned).toHaveBeenCalledWith('schedules', true)
      more[0].owner.onOpen('schedules')
      expect(selectPanel).toHaveBeenCalledWith('schedules')
      expect(trackEntryClick).toHaveBeenCalledExactlyOnceWith({ menu_name: 'cron', position: 'sidebar_more' })
      more[0].owner.onOpen('custom')
      expect(selectPanel).toHaveBeenLastCalledWith('custom')
      expect(trackEntryClick).toHaveBeenCalledTimes(1)
    }
  })

  it('isolates a failed optional workbench without hiding a failed core entry', async () => {
    const makeEntry = (id, workbench) => ({
      disabled: false,
      options: { id, name: id, __dshPluginOwner: workbench ? { workbench: true } : undefined },
      lastImportError: new Error(`${id} import failed`),
      _failure: () => new Error(`${id} failed`)
    })
    const optional = makeEntry('third-party-workbench', true)
    const warnings = []
    await expect(auditStartupEntries({ loader: { entries: () => [optional] } }, 'test', line => warnings.push(line))).resolves.toBeUndefined()
    expect(warnings.join('')).toContain('third-party-workbench')
    const core = makeEntry('webserver', false)
    await expect(auditStartupEntries({ loader: { entries: () => [optional, core] } }, 'test', () => {})).rejects.toBeInstanceOf(StartupError)
  })

  it('keeps the native conversation as fallback for the workbench frame', async () => {
    const source = await readFile(conversationPath, 'utf8')
    expect(source).toMatch(jsFragment('return renderSlot("desktop.workbench.frame", { conversation }, { fallback: conversation });'))
    expect(source).toMatch(jsFragment('"desktop.workbench.frame": { kind: "single", scope: "root" }'))
  })

  it('publishes the conversation column width once a column transition settles', async () => {
    const source = await readFile(conversationPath, 'utf8')
    const start = source.indexOf('function ConversationWidthControls(')
    const body = source.slice(start, source.indexOf('const onStart', start))
    // Publishing on every frame of a sidebar toggle restyled the whole
    // transcript each frame (~13ms on a long session) and dropped frames.
    expect(body).toContain('const animating = container.closest("[data-animating]");')
    expect(body).toMatch(/if \(animating === null\) \{\s+publishWidths\(container\);\s+return;\s+\}/)
    expect(body).toContain('if (animating.hasAttribute("data-animating")) return;')
    expect(body).toMatch(jsFragment('settle.observe(animating, { attributes: true, attributeFilter: ["data-animating"] });'))
    expect(body).toContain('settle?.disconnect();')
  })

  it('renders Chat as a persistent heading below Workspaces', async () => {
    const workspacePath = new URL('../node_modules/@deepseek-ai/dsh-client-ui-workspace/lib/client.js', import.meta.url)
    const source = await readFile(workspacePath, 'utf8')
    expect(source).toContain('const label = row.workspaceId === void 0 ? t("group.chat") : row.label;')
    expect(source).toContain('"group.chat": "聊天"')
    expect(source).toContain('"group.chat": "Chat"')
    expect(source).toContain('"data-chat-group": isChat ? "true" : void 0')
    expect(source).toContain('"data-row-key": "chat-heading"')
    expect(source).toMatch(/role: "treeitem",\s+"aria-expanded": row\.expanded,/)
    expect(source).toContain('rowKeys.push(group.workspaceId === void 0 ? "chat-heading" : `workspace:${group.key}`);')
    expect(source).toContain('if (g.sessions.length === 0 && g.key !== "") continue;')
    expect(source).toContain('this.openChatSession(prepareDraft')
    expect(source).toContain('async startChatSession(prompt)')
    expect(source).toContain('this.view.markChatSession(sessionId)')
    expect(source).toContain('const chat = new Set(list.chatSessionIds ?? []);')
    // Harness 0.2.2 split the row by resource (ungrouped bucket / Workspace) over one
    // shared ProjectRow, which is where the chat heading and its search now arrive.
    expect(source).toMatch(jsFragment('function ProjectRow({ group, containsCurrentDescendant = false, onToggle, onCreate, chatSearch, drag: offeredDrag, home, newShortcut, t, actions, renderFactorySlot, useContextMenuTarget, useContextMenu })'))
    expect(source).toMatch(jsFragment('(0, react_jsx_runtime.jsx)(UngroupedProjectRow, { ...props })'))
    // The chat search is the chat group's own: it no longer opens the
    // workspace section search, which spans every workspace.
    expect(source).toMatch(/\bchatSearch,\s+onToggle: \(\) => \{/)
    expect(source).not.toContain('onSearch: requestSearch,')
    expect(source).toContain('actions.create();')
    expect(source).toMatch(jsFragment('create: canCreate ? () => props.onCreate(void 0) : void 0'))
    expect(source).toContain('onClick: onToggle,')
    expect(source).toMatch(jsFragment('setGroupExpanded(group.key, true); if (workspaceId === void 0) startSession(void 0, { chat: true }); else startSession(workspaceId);'))
    expect(source).toContain('"actions.chatSearch": "搜索聊天会话"')
    expect(source).toContain('"chat.search.placeholder": "搜索聊天名称"')
    expect(source).toContain('"chat.search.placeholder": "Search chat names"')
    expect(source).toContain('"actions.chatCollapse": "收起聊天列表"')
    expect(source).toContain('"actions.chatExpand": "展开聊天列表"')
    // Aligned with the workspace header's actions despite the tree's gutter.
    expect(source).toContain('.bhn1Oq_root:not(.bhn1Oq_rail) .bhn1Oq_sectionHeader.YDXeBa_chatHeader{margin-right:5px}')
    expect(source).toContain('.YDXeBa_chatFoldIconClosed{transform:rotate(-90deg)}')
    expect(source).toMatch(jsFragment('groupExpansion: { "": true }'))
    expect(source).toContain('key === "" ? groupExpansion[key] !== false : groupExpansion[key] ?? ancestorKeys.has(key)')
  })
})
