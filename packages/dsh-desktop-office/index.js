import { isAbsolute, join } from 'node:path'
import * as officeSkills from '@deepseek-ai/dsh-skill-office'
import * as workspaceDependencies from '@deepseek-ai/dsh-tool-workspace-dependencies'
import { createTemplateLibrary } from './lib/templates.js'
import { registerBusinessSkills } from './lib/business-skills.js'
import { registerOfficeContext, registerOfficeRoutes } from './lib/modes.js'
import { templateTool } from './lib/template-tool.js'
import { createDocxWorkflow, docxWriteTool, registerDocxDelivery } from './lib/docx-workflow.js'

export const name = 'desktop-office'
export const inject = ['skills']

/** Installation-owned resources; neither Profile paths nor cwd are anchors. */
export async function apply(ctx, config) {
  if (!config || typeof config.resources !== 'string' || !isAbsolute(config.resources)) {
    throw new Error('desktop-office: an absolute resources path is required')
  }
  // Validate the immutable payload at activation; tool calls still use upstream
  // validation and retry behavior. Safe Mode omits this optional composition.
  await workspaceDependencies.resolvePrimaryRuntime(join(config.resources, 'primary-runtime'))
  await ctx.plugin(workspaceDependencies, { source: join(config.resources, 'primary-runtime') })
  await ctx.plugin(officeSkills, {
    assetRoot: join(config.resources, 'office-skills'),
    pythonEnvironment: 'workspace-dependencies'
  })
  registerBusinessSkills(ctx, join(config.resources, 'business-skills'))
  const library = await createTemplateLibrary(join(config.resources, 'templates'))
  ctx.inject(['officeModes', 'tools', 'skills', 'workingDirectory', 'sandboxPolicy', 'sandbox', 'subprocess'], scoped => {
    registerOfficeContext(scoped, library, scoped.officeModes)
    const docx = createDocxWorkflow(scoped, library, scoped.officeModes, config.resources)
    scoped.tools.register(templateTool(scoped, library, scoped.officeModes, docx))
    scoped.tools.register(docxWriteTool(docx))
    registerDocxDelivery(scoped, library, scoped.officeModes, docx)
    scoped.inject(['connection'], routes => registerOfficeRoutes(routes, library, scoped.officeModes))
  })
}
