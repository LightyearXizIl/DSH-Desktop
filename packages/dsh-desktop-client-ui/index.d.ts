export declare const name: 'desktop-client-ui'
export declare const inject: ['agentPresets']

export interface DesktopClientUiHostContext {
  inject(services: string[], callback: (scope: DesktopClientUiHostContext) => void): unknown
  agentPresets: { register(preset: unknown): Promise<() => void> }
  effect(setup: () => () => void): unknown
  connection: {
    fetch: {
      register(route: {
        path: string
        methods: string[]
        requestBody: 'buffered'
        fetch: () => Promise<Response>
      }): unknown
    }
  }
}

export declare function apply(ctx: DesktopClientUiHostContext): Promise<void>
