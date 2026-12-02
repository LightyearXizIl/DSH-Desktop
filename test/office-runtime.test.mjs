import { DesktopHostProcess } from '../src/main/shell/backend/host-process'
import { writeDesktopProductPatch } from '../src/main/shell/product-patch'
import { SAFE_MODE_PROFILE, ensureSafeModeProfile } from '../src/main/recovery/safe-mode-profile'
import { ensureHostBundle, hostBundle } from './host/host-bundle-helper'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { officeTarget, officeRuntimeIdentity, downloadAsset, unpackWheel, prepareOfficeRuntime } from '../scripts/office-runtime/prepare.mjs'
import { officeCliAttempts, officeCliCommand, officeCliTimedOut, officeCliTimeoutMs, officePreviewFontArgs, officePreviewFontFallbacks, runOfficeCli } from '../scripts/office-runtime/prepare-templates.mjs'
import { zipSync, unzipSync, strToU8 } from 'fflate'
import { electronExecutable } from '../scripts/verify/electron-node-loader.mjs'

const root = resolve(import.meta.dirname, '..')
const exec = promisify(execFile)
const scratch = []
const temporary = async () => {
  const path = await mkdtemp(join(tmpdir(), 'dsh-office-test-'))
  scratch.push(path)
  return path
}
afterEach(async () => {
  await Promise.all(scratch.splice(0).map(path => rm(path, { recursive: true, force: true })))
})

describe('Office template preview limits', () => {
  const kitTimeout = stderr => Object.assign(new Error('Command failed'), {
    stderr, code: 1, killed: false, signal: null,
  })

  it('bounds each LibreOffice call to 30 seconds and retries a hang in a new process', async () => {
    expect(officeCliTimeoutMs).toBe(30_000)
    expect(officeCliAttempts).toBe(3)
    const command = officeCliCommand('electron', 'office-cli.mjs', ['render', '--input', 'book.xlsx', '--dpi', '100'])
    expect(command.args).toEqual(['office-cli.mjs', 'render', '--input', 'book.xlsx', '--dpi', '100', '--timeout-ms', '30000'])
    expect(command.timeout).toBe(90_000)
    const hung = kitTimeout('{"code":"timeout","error":"LibreOffice conversion timed out."}\n')
    expect(officeCliTimedOut(hung)).toBe(true)
    expect(officeCliTimedOut(kitTimeout(Buffer.from(hung.stderr)))).toBe(true)
    expect(officeCliTimedOut(Object.assign(new Error('killed'), { killed: true, signal: 'SIGTERM' }))).toBe(true)
    expect(officeCliTimedOut(kitTimeout('{"code":"invalid-document","error":"bad workbook"}'))).toBe(false)

    let calls = 0
    await expect(runOfficeCli('recalculate', async () => {
      calls += 1
      if (calls < 3) throw hung
      return { ok: true }
    })).resolves.toEqual({ ok: true })
    expect(calls).toBe(3)

    await expect(runOfficeCli('recalculate', async () => { throw hung })).rejects.toBe(hung)
    const invalid = kitTimeout('{"code":"invalid-document","error":"bad workbook"}')
    let invalidCalls = 0
    await expect(runOfficeCli('render', async () => {
      invalidCalls += 1
      throw invalid
    })).rejects.toBe(invalid)
    expect(invalidCalls).toBe(1)
  })

  it('substitutes the meeting title face with a simplified Chinese family before Latin fallbacks', () => {
    const meeting = officePreviewFontFallbacks.find(group => group[0] === 'Hiragino Sans GB W3')
    const sans = officePreviewFontFallbacks.find(group => group[0] === 'sans-serif')
    expect(meeting?.slice(0, 4)).toEqual(['Hiragino Sans GB W3', 'Microsoft YaHei', 'Microsoft YaHei UI', '微软雅黑'])
    expect(meeting).not.toContain('Hiragino Sans GB')
    expect(officePreviewFontFallbacks.indexOf(meeting)).toBeLessThan(officePreviewFontFallbacks.indexOf(sans))
    const args = officePreviewFontArgs()
    expect(args[0]).toBe('--font-fallbacks')
    expect(JSON.parse(args[1])[0][0]).toBe('Hiragino Sans GB W3')
  })
})

describe('Office runtime assembly', () => {
  it('runs the full packaging gate against the current Office skills and physical resources', async () => {
    const resources = await temporary()
    await symlink(join(root, '.build/office-runtime'), join(resources, 'office-runtime'), process.platform === 'win32' ? 'junction' : 'dir')
    await symlink(root, join(resources, 'app.asar'), process.platform === 'win32' ? 'junction' : 'dir')
    await copyFile(join(root, 'build/office-cli.mjs'), join(resources, 'office-cli.mjs'))
    await copyFile(join(root, 'build/office-engine-resolution.mjs'), join(resources, 'office-engine-resolution.mjs'))
    const { stdout } = await exec(process.execPath, [join(root, 'scripts/verify/verify-office-runtime.cjs'), resources, electronExecutable(root)], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, timeout: 180_000
    })
    expect(stdout).toContain('Packaged Office authoring, structure checks and DOCX/PPTX/XLSX PDF conversion passed')
  }, 190_000)

  it('selects all supported native targets and rejects cross-platform substitutions', () => {
    expect(officeTarget('linux', 'x64')).toBe('linux-x64')
    expect(officeRuntimeIdentity('linux-x64')).toEqual({ platform: 'linux', arch: 'x64' })
    expect(officeRuntimeIdentity('mac-arm64')).toEqual({ platform: 'darwin', arch: 'arm64' })
    expect(officeRuntimeIdentity('win-x64')).toEqual({ platform: 'win32', arch: 'x64' })
    expect(() => officeRuntimeIdentity('linux-arm64')).toThrow('unknown target')
    expect(() => officeTarget('linux', 'arm64')).toThrow('unsupported native target')
    expect(officeTarget('win32', 'x64')).toBe('win-x64')
    expect(officeTarget('darwin', 'arm64')).toBe('mac-arm64')
    expect(officeTarget('darwin', 'x64')).toBe('mac-x64')
    expect(() => officeTarget('win32', 'arm64')).toThrow('unsupported native target')
  })

  it('locks Linux CPython and native wheels compatible with glibc 2.28', async () => {
    const lock = JSON.parse(await readFile(join(root, 'scripts/office-runtime/lock.json'), 'utf8'))
    const linux = lock.targets['linux-x64']
    expect(linux.pythonTarget).toBe('x86_64-unknown-linux-gnu')
    expect(linux.pythonSha256).toMatch(/^[a-f0-9]{64}$/)
    expect(linux.wheels).toHaveLength(4)
    for (const wheel of linux.wheels) {
      const url = new URL(wheel.url)
      expect(url.hostname).toBe('files.pythonhosted.org')
      expect(url.pathname).toContain('-cp312-cp312-manylinux')
      expect(url.pathname).toMatch(/manylinux_2_(?:17|24|27|28)_x86_64/)
      expect(wheel.sha256).toMatch(/^[a-f0-9]{64}$/)
    }
  })

  it('rejects corrupt cached input and removes stale payload when preparation fails', async () => {
    const cache = await temporary()
    const digest = createHash('sha256').update('good').digest('hex')
    await writeFile(join(cache, digest), 'bad')
    await expect(downloadAsset('https://invalid.example/archive', digest, cache)).rejects.toThrow('checksum mismatch')
    const target = officeTarget()
    const lock = JSON.parse(await readFile(join(root, 'scripts/office-runtime/lock.json'), 'utf8'))
    await writeFile(join(cache, lock.targets[target].pythonSha256), 'corrupt Python')
    const output = await temporary()
    await writeFile(join(output, 'runtime.json'), 'stale build')
    await expect(prepareOfficeRuntime({ target, cache, output })).rejects.toThrow('checksum mismatch')
    await expect(readFile(join(output, 'runtime.json'))).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('rejects wheel paths that escape site-packages or use unsupported installation schemes', async () => {
    const output = await temporary()
    for (const entry of ['../escaped', 'C:/escaped', 'lib\\bad.py', 'package.data/purelib/extra.py']) {
      const wheel = join(output, 'bad.whl')
      await writeFile(wheel, zipSync({ [entry]: strToU8('bad') }))
      await expect(unpackWheel(wheel, join(output, 'site-packages'))).rejects.toThrow(/unsafe wheel|unsupported wheel/)
    }
  })

  it('creates valid Office packages with the prepared Python and checks their document contents', async () => {
    const output = await temporary()
    const runtime = join(root, '.build/office-runtime/primary-runtime')
    const manifest = JSON.parse(await readFile(join(runtime, 'runtime.json'), 'utf8'))
    expect(manifest.node).toBeUndefined()
    const python = join(runtime, 'dependencies/python', ...(process.platform === 'win32' ? ['python.exe'] : ['bin/python3']))
    await exec(python, ['-I', '-B', join(root, 'scripts/office-runtime/smoke.py'), output, join(runtime, 'runtime.json')])
    // The current Office skills expose native tools rather than check_office.py.
    for (const [extension, entry] of [['docx', 'word/document.xml'], ['pptx', 'ppt/slides/slide1.xml'], ['xlsx', 'xl/worksheets/sheet1.xml']]) {
      const entries = unzipSync(await readFile(join(output, `sample.${extension}`)))
      expect(entries['[Content_Types].xml']).toBeDefined()
      expect(new TextDecoder().decode(entries[entry])).toContain('Office runtime smoke')
    }
    // ZipInfo's constructor normalizes os.sep on Windows. Set filename after
    // construction so this is truly the malformed Compress-Archive shape.
    await exec(python, ['-I', '-B', '-c', `
import zipfile
from pathlib import Path
p = Path(${JSON.stringify(output)})
with zipfile.ZipFile(p / 'sample.docx') as source, zipfile.ZipFile(p / 'broken.docx', 'w') as bad:
    for name in source.namelist():
        info = zipfile.ZipInfo()
        info.filename = name.replace('/', chr(92))
        bad.writestr(info, source.read(name))
`])
    const malformed = unzipSync(await readFile(join(output, 'broken.docx')))
    expect(Object.keys(malformed)).toContain('word\\document.xml')
    expect(Object.keys(malformed)).not.toContain('word/document.xml')
    // Python's reader also normalizes separators on Windows; the strict
    // preview engine is the portable negative control for this fixture.
    await expect(exec(electronExecutable(root), [join(root, 'build/office-cli.mjs'), 'convert', '--input', join(output, 'broken.docx'), '--output', join(output, 'broken.pdf')], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, timeout: 30_000
    })).rejects.toMatchObject({ code: 1 })
  })
})

async function officeHost(home, patch, resources, { safe = false, launchRoot = home, onOutput } = {}) {
  await ensureHostBundle()
  const profile = safe ? SAFE_MODE_PROFILE : 'desktop'
  const projectDir = safe ? await ensureSafeModeProfile(home, 'desktop') : join(home, 'profiles', profile)
  if (!safe) {
    await mkdir(projectDir, { recursive: true })
    await writeFile(join(projectDir, 'package.json'), JSON.stringify({
      name: 'dsh-profile-desktop', private: true, dependencies: {},
      dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app'] } }
    }))
    await writeFile(join(projectDir, 'cordis.yml'), '[]\n')
    await writeFile(join(projectDir, 'cordis.patch.yml'), '[]\n')
  }
  return new DesktopHostProcess({
    node: electronExecutable(root), entry: hostBundle, runtimeDir: root, projectDir, launchRoot,
    dshHome: home, profile, primaryRuntime: join(resources, 'primary-runtime'), onOutput,
    environment: { DSH_DESKTOP_PATCH_FILE: patch, DSH_DESKTOP_OFFICE_RESOURCES: resources, DSH_DESKTOP_OFFICE_CLI: join(root, 'build/office-cli.mjs') }
  })
}

it('mounts Office skills and queries the immutable runtime in a real Harness subprocess from a neutral cwd', async () => {
  const home = await temporary()
  const neutral = await temporary()
  const diagnostic = join(home, 'office-probe.mjs')
  await writeFile(diagnostic, `
export const name = 'office-probe'
export const inject = ['skills', 'tools', 'connection', 'officeModes', 'sessionController', 'workingDirectory', 'webServer']
export async function apply(ctx) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const skills = await ctx.skills.list()
    const tool = ctx.tools.get('load_workspace_dependencies')
    if (tool && skills.some(skill => skill.name === 'office-docx')) {
      const deps = await tool.execute({})
      const loaded = await ctx.skills.get('office-docx')
      console.log('OFFICE_PROBE:' + JSON.stringify({ names: skills.map(skill => skill.name), deps, content: loaded.content }))
      ctx.connection.fetch.register({ path: '/api/office-probe', methods: ['POST'], requestBody: 'buffered', async fetch(request) {
        const { payload } = await request.json(); const signal = request.signal; const endpoint = payload.endpoint
        const resolved = await ctx.sessionController.resolveAgent(payload.sessionId)
        if (resolved.error) throw new Error(JSON.stringify(resolved.error))
        if (endpoint === 'native-tools') {
          const names = ['office_render', 'office_recalculate', 'office_convert'].filter(name => ctx.tools.get(name, resolved.agent))
          return Response.json({ type: 'server-response', rpcId: 'native-tools', result: { ok: true, value: names } })
        }
        if (endpoint !== 'prepare') throw new Error('Unknown probe')
        const { setSandboxMode } = await import(${JSON.stringify(pathToFileURL(join(root, 'node_modules/@deepseek-ai/dsh-sandbox-policy/lib/index.js')).href)})
        setSandboxMode(resolved.agent.session, 'workspace-write')
        if (payload.cwd) await ctx.workingDirectory.set(resolved.agent, payload.cwd, signal)
        const tool = ctx.tools.get('office_template')
        if (!tool) throw new Error('Template tool unavailable')
        try {
          return Response.json({ type: 'server-response', rpcId: 'office-prepare', result: { ok: true, value: await tool.execute({ template_id: payload.templateId }, { agent: resolved.agent, signal }) } })
        } catch (error) {
          return Response.json({ type: 'server-response', rpcId: 'office-prepare', result: { ok: false, error: { message: error instanceof Error ? error.message : String(error) } } })
        }
      } })
      return
    }
    await new Promise(resolve => setTimeout(resolve, 50))
  }
  throw new Error('Office skills and dependency tool were not activated')
}
`)
  const normal = await writeDesktopProductPatch(home)
  const patch = join(home, 'probe.patch.yml')
  await writeFile(patch, `${await readFile(normal, 'utf8')}\n- insert:\n    - id: office-probe\n      name: ${JSON.stringify(pathToFileURL(diagnostic).href)}\n`)
  let output = ''
  const runtime = await officeHost(home, patch, join(root, '.build/office-runtime'), {
    launchRoot: neutral, onOutput(_stream, chunk) { output += chunk }
  })
  try {
    const snapshot = await runtime.start()
    const marker = output.split(/\r?\n/).find(line => line.includes('OFFICE_PROBE:'))
    expect(marker, output).toBeDefined()
    const probe = JSON.parse(marker.slice(marker.indexOf('OFFICE_PROBE:') + 'OFFICE_PROBE:'.length))
    expect(probe.names).toEqual(expect.arrayContaining(['office-docx', 'office-pptx', 'office-xlsx']))
    expect(probe.deps.python).toContain(join(root, '.build/office-runtime'))
    expect(probe.content).toContain('Compress-Archive')
    expect(probe.content).toContain('office_render')
    const login = await fetch(snapshot.url, { redirect: 'manual' })
    const cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
    const rpc = async (method, request) => {
      const response = await fetch(new URL(`/api/${method}`, snapshot.url), {
        method: 'POST',
        headers: { Cookie: cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId: method, method, payload: { args: { request } } })
      })
      const envelope = await response.json()
      expect(envelope.result?.ok, JSON.stringify(envelope)).toBe(true)
      return envelope.result.value
    }
    const session = await rpc('session/create', {})
    const catalog = await rpc('skills/list', { sessionId: session.sessionId })
    expect(catalog.skills.filter(skill => skill.modelInvocable).map(skill => skill.name)).toEqual(expect.arrayContaining(['office-docx', 'office-pptx', 'office-xlsx']))
    const ordinary = await rpc('session/create', {})
    const togglePpt = async active => {
      const response = await fetch(new URL('/dsh-ppt/presentation/mode', snapshot.url), {
        method: 'POST', headers: { Cookie: cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ payload: { sessionId: session.sessionId, mode: active ? 'ppt' : null } })
      })
      const envelope = await response.json()
      expect(envelope.result?.value?.status, JSON.stringify(envelope)).toBe('ok')
    }
    await togglePpt(true)
    const [templateCatalog, ordinaryCatalog] = await Promise.all([
      rpc('skills/list', { sessionId: session.sessionId }), rpc('skills/list', { sessionId: ordinary.sessionId })
    ])
    expect(templateCatalog.skills.find(skill => skill.name === 'office-pptx')?.modelInvocable).toBe(false)
    expect(templateCatalog.skills.filter(skill => skill.modelInvocable).map(skill => skill.name)).toEqual(expect.arrayContaining(['office-docx', 'office-xlsx']))
    expect(ordinaryCatalog.skills.find(skill => skill.name === 'office-pptx')?.modelInvocable).toBe(true)
    await togglePpt(false)
    const restored = await rpc('skills/list', { sessionId: session.sessionId })
    expect(restored.skills.find(skill => skill.name === 'office-pptx')?.modelInvocable).toBe(true)
    const officeRpc = async (endpoint, payload, method = 'office-templates') => {
      const response = await fetch(new URL('/api/' + method, snapshot.url), {
        method: 'POST', headers: { Cookie: cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId: 'office-' + endpoint, method, payload: { endpoint, ...payload } })
      })
      const envelope = await response.json()
      expect(envelope.result?.ok, JSON.stringify(envelope)).toBe(true)
      return envelope.result.value
    }
    const officeCatalog = await officeRpc('catalog', {})
    expect(officeCatalog.templates).toHaveLength(7)
    const officeSession = await rpc('session/create', { cwd: neutral })
    expect(await officeRpc('native-tools', { sessionId: officeSession.sessionId }, 'office-probe')).toEqual(['office_render', 'office_recalculate', 'office_convert'])
    const changedDirectory = join(neutral, 'worktree')
    await mkdir(changedDirectory)
    await officeRpc('mode', { sessionId: officeSession.sessionId, mode: 'word' })
    for (const id of ['government-notice', 'meeting-minutes']) {
      const template = officeCatalog.templates.find(item => item.id === id)
      await officeRpc('select', { sessionId: officeSession.sessionId, templateId: id, revision: template.revision })
      const currentDirectory = id === 'meeting-minutes' ? changedDirectory : neutral
      const copied = await officeRpc('prepare', { sessionId: officeSession.sessionId, templateId: id, cwd: currentDirectory }, 'office-probe')
      expect(copied.workspace_path).toMatch(new RegExp(`^office-templates/${id}-[a-f0-9-]+/example\\.docx$`))
      const bytes = await readFile(join(currentDirectory, copied.workspace_path))
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(copied.files.find(file => file.workspace_path === copied.workspace_path).sha256)
      if (id === 'meeting-minutes') {
        await expect(readFile(join(neutral, copied.workspace_path))).rejects.toMatchObject({ code: 'ENOENT' })
        expect(bytes).toEqual(await readFile(join(root, 'packages/dsh-desktop-office/sources/curated/meeting-minutes/example.docx')))
        const preview = await officeRpc('preview', { templateId: id, revision: template.revision, page: 3 })
        expect(preview).toMatchObject({ page: 3, pages: 3 })
        expect(preview.image).toMatch(/^data:image\/webp;base64,/)
      }
    }
    expect(probe.names).toEqual(expect.arrayContaining(['gov-doc-writing', 'meeting-recap', 'research-writer', 'saas-metrics-coach', 'dataset-health-audit', 'data-viz-gen']))
    await officeRpc('mode', { sessionId: officeSession.sessionId, mode: 'excel' })
    expect((await officeRpc('state', { sessionId: officeSession.sessionId })).selectedTemplateId).toBeNull()
    await exec(electronExecutable(root), [join(root, 'build/office-cli.mjs'), 'capabilities', '--json'], { cwd: neutral, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, timeout: 30_000 })
  } finally {
    await runtime.stop()
  }
}, 60_000)

it('reports a missing Office payload during activation and keeps Safe Mode usable', async () => {
  const home = await temporary()
  const missing = join(home, 'missing-office-payload')
  let output = ''
  const runtime = await officeHost(home, await writeDesktopProductPatch(home), missing, {
    onOutput(_stream, chunk) { output += chunk }
  })
  try {
    const ready = await runtime.start()
    expect(ready.enabledPlugins).toContain('include:dsh-desktop-office')
    expect(output).toContain('desktop-office')
    expect(output).toContain(missing)
  } finally {
    await runtime.stop()
  }
  const safe = await officeHost(home, await writeDesktopProductPatch(home, 'safe'), missing, { safe: true })
  try {
    expect((await safe.start()).enabledPlugins).not.toContain('include:dsh-desktop-office')
  } finally {
    await safe.stop()
  }
}, 60_000)
