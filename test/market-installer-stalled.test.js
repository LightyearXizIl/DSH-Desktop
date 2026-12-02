import { expect, it } from 'vitest'
import { setup, ok, bundle, changed, flush, text, button } from './market-client-fixture.mjs'

it('offers repair from the settings home when inventory reports missing files', async () => {
  const app = setup({ bundles: [bundle({ availability: 'missing' })] })
  await flush()
  expect(app.slots.get('market').name).toBe('settings.section')
  expect(app.controller.getSnapshot().status.phase).toBe('incomplete')
  await app.controller.install()
  expect(app.manager.installBundle).toHaveBeenCalledOnce()
  expect(app.controller.getSnapshot().error).toBeUndefined()
  app.dispose()
})

it('shows a failed removal in management and permits another attempt', async () => {
  const app = setup({ composed: true, bundles: [bundle()] })
  await flush()
  app.manager.removeBundle.mockResolvedValueOnce({ ok: false, error: { diagnostic: 'package is busy' } })
  const page = app.mount('desktop-market-management')
  await app.controller.uninstall()
  expect(text(page.render())).toContain('package is busy')
  expect(button(page.render(), 'Uninstall plugin market').props.disabled).toBe(false)
  await app.controller.uninstall()
  expect(app.manager.removeBundle).toHaveBeenCalledTimes(2)
  app.dispose()
})

it('retains the restart prompt after installing from the settings home', async () => {
  const app = setup()
  await flush()
  app.manager.installBundle.mockResolvedValueOnce(changed({ application: 'applied', restartRequired: true }))
  app.manager.listBundles.mockResolvedValue(ok([bundle()]))
  await app.controller.install()
  await app.events.get('plugin-manager/changed')()
  const page = app.mount('market')
  expect(text(page.render())).toContain('Restart Harness once')
  expect(app.manager.installBundle).toHaveBeenCalledOnce()
  app.dispose()
})
