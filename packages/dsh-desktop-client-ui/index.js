import { readFile } from 'node:fs/promises'
import { registerDesktopBootRoute } from './boot.js'
import { repairPresetDefinition } from './repair-preset.js'

/** The registry and tools belong to the existing Harness runtime. */
export const name = 'desktop-client-ui'
export const inject = ['agentPresets']
export async function apply(ctx) {
  ctx.inject(['connection'], registerAboutAssets)
  registerDesktopBootRoute(ctx)
  const dispose = await ctx.agentPresets.register(repairPresetDefinition())
  ctx.effect(() => dispose)
}

const ASSETS = new Map([
  ['author-avatar.png', 'image/png'],
  ['qrcode-wechat.png', 'image/png'],
  ['qrcode-alipay.png', 'image/png']
])

function registerAboutAssets(ctx) {
  for (const [name, contentType] of ASSETS) {
    ctx.connection.fetch.register({
      path: `/api/desktop-client-ui/assets/${name}`,
      methods: ['GET'],
      requestBody: 'buffered',
      async fetch() {
        try {
          const body = await readFile(new URL(`./assets/${name}`, import.meta.url))
          return new Response(body, {
            headers: {
              'content-type': contentType,
              'cache-control': 'no-cache'
            }
          })
        } catch {
          return Response.json(
            { error: `Could not read ${name}.` },
            { status: 500, headers: { 'cache-control': 'no-store' } }
          )
        }
      }
    })
  }
}
