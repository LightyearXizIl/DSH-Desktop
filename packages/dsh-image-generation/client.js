window.__ModuleLoader__.load({
  id: 'dsh-image-generation',
  factory: require => {
    const React = require('react')
    const { IconChevronDownOutlineRegular, Menu } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'settings.imageGeneration'
    const zh = {
      previewLoading: '正在加载图片…', previewRetry: '重新加载图片', generatedImage: '生成的图片', title: '影像生成', description: '接入生图、生视频和文本生成模型，在对话、PPT 和文档中生成图片、短视频与文字', provider: '服务商', bytedance: 'Seedream', openai: 'OpenAI', grsai: 'GrsAI',
      videoModel: '视频模型', textModel: '文本模型', grsaiHint: 'GrsAI 一个 Key 同时提供生图、生视频和文本生成，三个模型列表都从 GrsAI 在线获取，保存后对话中可以直接调用。默认使用国内直连地址，海外网络可在高级设置中改为 https://grsaiapi.com。',
      credits: '积分余额', creditsUnit: '积分', creditsLoading: '正在查询…', creditsFailed: '暂时无法查询', creditsRefresh: '刷新余额',
      creditsCheck: '查询余额', creditsNeedKey: '填写 API Key 后可查询', creditsAuth: 'Key 无效或不存在', creditsNetwork: '无法连接 GrsAI',
      refreshModels: '刷新模型列表', catalogOnline: '已从 GrsAI 在线获取最新模型：生图 {image} 个，视频 {video} 个，文本 {text} 个。',
      catalogEndpoint: '已在线获取生图和文本模型；GrsAI 模型清单暂时打不开，视频模型使用内置列表。', catalogFallback: '暂时无法在线获取模型，正在使用内置列表，可点击「刷新模型列表」重试。',
      apiKey: 'API Key', keyPlaceholder: '输入服务商的 API Key', savedKey: '输入新 Key 可替换',
      advanced: '高级设置', model: '模型 ID', baseUrl: 'API 地址',
      save: '保存', saving: '正在校验…', saved: '已保存，连接校验通过', loading: '正在读取配置…', reload: '重新读取配置', readOnly: '当前配置由管理员管理。',
      setupHint: '尚未配置。选择服务商，填写 API Key 后保存，即可在对话和 PPT 中生图。',
      configuredHint: '已保存 API Key。更换模型将沿用当前 Key；输入新 Key 可替换。',
      LOAD_FAILED: '暂时无法确认已保存的配置状态，请点击重新读取后再修改。',
      modelSelect: '生图模型', fetchModels: '获取模型', fetchingModels: '正在获取…', customModel: '自定义模型 / 接入点', emptyModels: '此 Key 的列表未返回工具支持的生图模型，可检查权限或填写自定义模型。',
      builtInEnabled: '启用内置影像生成', builtInHint: '关闭后重启 Harness，内置插件将跳过加载，可以使用市场版本。', builtInRestart: '重启 Harness 使更改生效', builtInFailed: '无法更改内置插件状态，请重试。',
      MODEL_DISCOVERY: '当前服务商使用内置模型或自定义接入点。',
      AUTH: 'API Key 无效或已过期，请检查后重新保存。', PERMISSION: '当前 Key 无权访问，请确认模型已开通及账号已完成所需认证。',
      MODEL: '无法访问所选模型，请检查模型 ID、接入点或模型开通状态。', KEY_REQUIRED: '请填写 API Key；更换服务地址后需要重新填写。',
      QUOTA: '服务商额度不足或请求受限，请检查账户后重试。', ENDPOINT: '请填写有效的 HTTPS API 地址，例如以 /v1 或 /api/v3 结尾；GrsAI 填写主机地址即可。',
      TIMEOUT: '连接超时，请检查网络后重新保存。', CONFLICT: '配置已在其他窗口更新，请重新打开此卡片后保存。',
      READ_ONLY: '当前凭据存储为只读，请联系管理员。', RESPONSE: '服务商返回了无法识别的结果，请检查 API 地址。',
      PARAMETERS: '服务商未通过连接检查，请确认 API 地址、模型 ID 及接入点配置。',
      UNAVAILABLE: '连接失败，请检查网络和 API 地址后重新保存。', CANCELLED: '校验已取消，可以重新保存。', PROVIDER_ERROR: '服务商暂时不可用，请稍后重新保存。',
      agnes: 'Agnes AI', compatible: 'OpenAI 兼容',
      agnesHint: 'Agnes AI 一个 Key 同时提供生图和生视频。默认使用中国站地址 https://api.agnes-ai.cn/v1，国际站账号可在高级设置中改为 https://apihub.agnes-ai.com/v1。',
      compatibleHint: '接入任何兼容 OpenAI Images API（POST /images/generations）的服务。填写服务的 API 地址（通常以 /v1 结尾）、API Key 和模型名。',
      imageOptions: '图片参数', videoOptions: '视频参数', ratio: '默认比例', resolution: '分辨率', quality: '质量',
      optionsHint: '对话、PPT 或文档调用时指定了比例，以调用为准；否则使用这里的默认比例。可选值按当前模型实际支持的取值列出。',
      optionsLoading: '正在读取当前模型支持的参数…', optionsFailed: '暂时无法读取当前模型支持的参数，保存时沿用已保存的参数。',
      quality_default: '默认（不指定）', quality_auto: '自动', quality_low: '低', quality_medium: '中', quality_high: '高', quality_xhigh: '超高', quality_max: '最高', quality_standard: '标准', quality_hd: '高清',
      resolution_gpt: 'GPT Image 画布（1024 / 1536）', resolution_dalle3: 'DALL·E 3 画布（1024 / 1792）', resolution_omit: '不指定尺寸',
      creditsKey: 'Key 额度', creditsAccount: '账户余额', creditsUnlimited: '不限额', creditsToken: '账户 Token 无效', creditsResponse: 'GrsAI 返回的数据里没有积分',
      creditsQuota: '余额或额度不足', creditsReason: 'GrsAI：{detail}',
      creditsZeroHint: '这里显示的是该 Key 自己的额度：不限额 Key 不单独计额度，所以是 0；限额 Key 为 0 表示额度已用完。填写下方的账户 Token 可查询账户积分余额。',
      accountToken: '账户 Token（可选，用于查询账户余额）', accountTokenPlaceholder: '在 GrsAI 控制台「用户信息」中复制', accountTokenSaved: '已保存，输入新 Token 可替换',
      accountTokenClear: '保存时清除已保存的 Token', accountTokenHint: '只用于查询账户积分余额，不参与生成。这个 Token 能管理账户下的 API Key，只保存在本机凭据存储中，不会显示或回传。',
      TOKEN: 'GrsAI 账户 Token 无效，请到控制台「用户信息」重新复制。', OPTION: '所选参数不适用于当前模型，请重新选择后保存。',
      NOT_CONFIGURED: '尚未保存 Key。', savedUnverified: '已保存。该服务没有模型列表接口，Key 会在第一次生成时确认。',
    }
    const en = {
      previewLoading: 'Loading image…', previewRetry: 'Reload image', generatedImage: 'Generated image', title: 'Image & video generation', description: 'Connect image, video and text generation models to create pictures, short clips and copy in chat, presentations and documents.', provider: 'Provider', bytedance: 'Seedream', openai: 'OpenAI', grsai: 'GrsAI',
      videoModel: 'Video model', textModel: 'Text model', grsaiHint: 'One GrsAI key covers images, video and text generation, and all three model lists load from GrsAI online; once saved, chat can call them directly. The default is the mainland direct host; outside mainland China, switch to https://grsaiapi.com under Advanced settings.',
      credits: 'Credit balance', creditsUnit: 'credits', creditsLoading: 'Checking…', creditsFailed: 'Unavailable right now', creditsRefresh: 'Refresh balance',
      creditsCheck: 'Check balance', creditsNeedKey: 'Enter an API key to check', creditsAuth: 'The key is invalid or unknown', creditsNetwork: 'Cannot reach GrsAI',
      refreshModels: 'Refresh model list', catalogOnline: 'Latest models loaded from GrsAI: {image} image, {video} video, {text} text.',
      catalogEndpoint: 'Image and text models loaded online; the GrsAI catalog is unreachable, so video uses the built-in list.', catalogFallback: 'Models could not be loaded online, so the built-in list is in use. Refresh the model list to retry.',
      apiKey: 'API Key', keyPlaceholder: 'Enter your provider API key', savedKey: 'Enter a new key to replace it',
      advanced: 'Advanced settings', model: 'Model ID', baseUrl: 'API URL',
      save: 'Save', saving: 'Validating…', saved: 'Saved. Connection validated.', loading: 'Loading settings…', reload: 'Reload settings', readOnly: 'These settings are managed by your administrator.',
      setupHint: 'Not configured yet. Choose a provider, enter an API key, and save to enable image generation in chat and presentations.',
      configuredHint: 'An API key is already saved. Changing the model reuses it; enter a new key only if you want to replace it.',
      LOAD_FAILED: 'Could not confirm the saved settings. Reload before making changes.',
      modelSelect: 'Image model', fetchModels: 'Fetch models', fetchingModels: 'Fetching…', customModel: 'Custom model / endpoint', emptyModels: 'No supported image models were returned. Check access or enter a custom model.',
      builtInEnabled: 'Enable built-in image & video generation', builtInHint: 'Restart Harness after turning this off to skip the built-in plugin and use the market version.', builtInRestart: 'Restart Harness to apply', builtInFailed: 'Could not change the built-in plugin state. Try again.',
      MODEL_DISCOVERY: 'Use a built-in model or a custom endpoint for this provider.',
      AUTH: 'The API key is invalid or expired.', PERMISSION: 'Check model access and account verification.', MODEL: 'Check the model ID, inference endpoint and model access.',
      KEY_REQUIRED: 'Enter an API key. A new API origin requires you to enter the key again.', QUOTA: 'Check provider quota and rate limits.',
      ENDPOINT: 'Enter an HTTPS API base URL, normally ending in /v1 or /api/v3; for GrsAI the host alone.', TIMEOUT: 'The connection timed out. Check your network and save again.',
      CONFLICT: 'Settings changed in another window. Reopen this card before saving.', READ_ONLY: 'The credential store is read-only.',
      RESPONSE: 'The provider returned an invalid response. Check the API URL.', UNAVAILABLE: 'Connection failed. Check your network and API URL.',
      PARAMETERS: 'The provider did not confirm the connection check. Verify the API URL and model ID.',
      CANCELLED: 'Validation was cancelled. Save again to retry.', PROVIDER_ERROR: 'The provider is temporarily unavailable. Save again later.',
      agnes: 'Agnes AI', compatible: 'OpenAI-compatible',
      agnesHint: 'One Agnes AI key covers image and video generation. The default is the China site, https://api.agnes-ai.cn/v1; for an international account, switch to https://apihub.agnes-ai.com/v1 under Advanced settings.',
      compatibleHint: 'Connect any service that implements the OpenAI Images API (POST /images/generations). Enter its API URL (usually ending in /v1), an API key and the model name.',
      imageOptions: 'Image options', videoOptions: 'Video options', ratio: 'Default ratio', resolution: 'Resolution', quality: 'Quality',
      optionsHint: 'A ratio named by the chat, presentation or document wins; otherwise the default ratio here applies. Each list shows what the selected model supports.',
      optionsLoading: 'Reading the options this model supports…', optionsFailed: 'The options for this model could not be read; saving keeps the saved options.',
      quality_default: 'Default (not sent)', quality_auto: 'Auto', quality_low: 'Low', quality_medium: 'Medium', quality_high: 'High', quality_xhigh: 'Extra high', quality_max: 'Maximum', quality_standard: 'Standard', quality_hd: 'HD',
      resolution_gpt: 'GPT Image canvases (1024 / 1536)', resolution_dalle3: 'DALL·E 3 canvases (1024 / 1792)', resolution_omit: 'No size sent',
      creditsKey: 'Key quota', creditsAccount: 'Account balance', creditsUnlimited: 'Unlimited', creditsToken: 'The account token is invalid', creditsResponse: 'GrsAI returned no credit count',
      creditsQuota: 'Balance or quota is insufficient', creditsReason: 'GrsAI: {detail}',
      creditsZeroHint: 'This is the key\'s own quota: an unlimited key has no quota of its own, so it reads 0; a limited key at 0 has used up its quota. Enter the account token below to see the account balance.',
      accountToken: 'Account token (optional, for the account balance)', accountTokenPlaceholder: 'Copy it from User info in the GrsAI console', accountTokenSaved: 'Saved. Enter a new token to replace it',
      accountTokenClear: 'Remove the saved token when saving', accountTokenHint: 'Used only to read the account balance, never for generation. This token can manage the account\'s API keys, so it stays in this computer\'s credential store and is never shown or returned.',
      TOKEN: 'The GrsAI account token is invalid. Copy it again from User info in the console.', OPTION: 'The selected options do not apply to this model. Choose again and save.',
      NOT_CONFIGURED: 'No key is saved yet.', savedUnverified: 'Saved. This service has no Models API, so the key is confirmed by the first generation.',
    }
    const css = `
      /* Match the Host PluginCard design contract; its component is internal. */
      .dshImageCard{list-style:none;border:.5px solid var(--dsw-alias-border-l4);background:var(--dsw-alias-bg-layer-3);border-radius:16px;transition:border-color .16s,background .16s}
      .dshImageCard:hover{border-color:var(--dsw-alias-label-dimmed)}.dshImageCardOpen{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-label-dimmed)}
      .dshImageHeader{appearance:none;display:flex;align-items:center;gap:12px;width:100%;padding:14px 16px;background:transparent;border:0;border-radius:12px;text-align:left;color:inherit;font:inherit;cursor:pointer}
      .dshImageHeading{display:flex;flex:1;flex-direction:column;gap:4px;min-width:0}.dshImageTitle{color:var(--dsw-alias-label-primary);font-size:15px;font-weight:600;line-height:1.4}
      .dshImageDescription{color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:1.5}
      .dshImageChevron{color:var(--dsw-alias-label-tertiary);flex:none;transition:transform .16s}.dshImageHeader[aria-expanded=true] .dshImageChevron{transform:rotate(180deg)}
      .dshImageBody{border-top:.5px solid var(--dsw-alias-border-l2);margin:0 16px;padding-bottom:8px;display:flex;flex-direction:column;gap:12px}.dshImageFields{border:0;margin:0;padding:0;display:flex;flex-direction:column;min-width:0}
      .dshImageField{display:flex;flex-direction:column;gap:6px;padding:12px 0;font-size:13px;font-weight:500;line-height:1.5;color:var(--dsw-alias-label-primary)}.dshImageField+.dshImageField{border-top:.5px solid var(--dsw-alias-border-l2)}.dshImageField input,.dshImageSelectTrigger{box-sizing:border-box;width:100%;min-width:0;height:34px;padding:0 12px;border:.5px solid var(--dsw-alias-border-l4);border-radius:8px;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font:inherit;font-weight:400}
      .dshImageSelect{width:100%;min-width:0}.dshImageSelectTrigger{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;text-align:left}.dshImageSelectValue{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.dshImageSelectTrigger:disabled{opacity:.4;cursor:default}
      .dshImageField input::placeholder{color:var(--dsw-alias-label-tertiary)}
      .dshImageAdvanced{margin-top:12px}.dshImageAdvanced summary{cursor:pointer;font-size:13px;color:var(--dsw-alias-label-secondary)}.dshImageAdvanced[open]{display:flex;flex-direction:column}
      .dshImageHint{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary);margin:0}.dshImageActions{border-top:.5px solid var(--dsw-alias-border-l2);display:flex;justify-content:flex-end;align-items:center;gap:8px;padding:12px 0 4px;flex-wrap:wrap}
      .dshImageSave{appearance:none;font:inherit;font-size:13px;line-height:1.5;border:1px solid transparent;border-radius:8px;padding:5px 14px;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-3);cursor:pointer}.dshImageSave:disabled{opacity:.4;cursor:default}
      .dshImageStatus{margin:0;font-size:12px;line-height:1.5}.dshImageError{color:var(--dsw-alias-state-error-primary)}
      .dshImageCard :focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
      .dshImageHeader:focus-visible{outline-offset:-2px}.dshImageSave:focus-visible{outline-offset:1px}
      .dshImageFetch{appearance:none;align-self:flex-start;font:inherit;font-size:13px;line-height:1.5;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:5px 14px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}.dshImageFetch:disabled{opacity:.4;cursor:default}
      .dshImageCredits{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l4);border-radius:10px;background:var(--dsw-alias-bg-layer-3);font-size:13px;line-height:1.5}
      .dshImageCreditsRow{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .dshImageCreditsLabel{color:var(--dsw-alias-label-secondary)}.dshImageCreditsValue{margin-left:auto;color:var(--dsw-alias-label-primary);font-weight:600;font-variant-numeric:tabular-nums;text-align:right}.dshImageCreditsValue[data-state=failed]{color:var(--dsw-alias-state-error-primary);font-weight:400}
      .dshImageOptions{display:flex;flex-direction:column}.dshImageOptionsTitle{margin:12px 0 0;font-size:13px;font-weight:600;color:var(--dsw-alias-label-secondary)}
      .dshImageCheck{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer}.dshImageCheck input{width:auto;height:auto;accent-color:var(--dsw-alias-brand-primary)}
      .dshImageHostControl{border-bottom:.5px solid var(--dsw-alias-border-l2);padding:12px 0;display:flex;flex-direction:column;gap:8px}.dshImageHostControl label{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary);cursor:pointer}.dshImageHostControl input{accent-color:var(--dsw-alias-brand-primary)}
    `
    const emptyDrafts = {
      bytedance: { baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', model: 'doubao-seedream-4-5-251128', configured: false, validation: null, apiKey: '' },
      openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-image-1.5', configured: false, validation: null, apiKey: '' },
      grsai: { baseUrl: 'https://grsai.dakka.com.cn', model: 'nano-banana-fast', videoModel: 'minimax-h3', textModel: 'gemini-3.1-pro', configured: false, validation: null, apiKey: '', accountToken: '' },
      agnes: { baseUrl: 'https://api.agnes-ai.cn/v1', model: 'agnes-image-2.5-flash', videoModel: 'agnes-video-2.5', configured: false, validation: null, apiKey: '' },
      compatible: { baseUrl: '', model: '', configured: false, validation: null, apiKey: '' },
    }
    const emptyCatalogs = {
      openai: { source: 'builtin', canFetch: true, models: [emptyDrafts.openai.model] },
      bytedance: { source: 'builtin', canFetch: false, models: [emptyDrafts.bytedance.model] },
      grsai: { source: 'builtin', canFetch: true, models: [emptyDrafts.grsai.model], videoModels: [emptyDrafts.grsai.videoModel], textModels: [emptyDrafts.grsai.textModel] },
      agnes: { source: 'builtin', canFetch: true, models: [emptyDrafts.agnes.model], videoModels: [emptyDrafts.agnes.videoModel] },
      compatible: { source: 'builtin', canFetch: true, models: [] },
    }
    const PROVIDERS = ['bytedance', 'openai', 'grsai', 'agnes', 'compatible']
    const OPTION_NAMES = ['imageRatio', 'imageResolution', 'imageQuality', 'videoRatio', 'videoResolution']
    /** The option lists behind each saved option name. */
    const optionList = (caps, name) => ({
      imageRatio: caps?.image?.ratios, imageResolution: caps?.image?.resolutions, imageQuality: caps?.image?.qualities,
      videoRatio: caps?.video?.ratios, videoResolution: caps?.video?.resolutions,
    })[name] || []
    function ImageSelect({ name, label, value, options, onChange, disabled }) {
      const [open, setOpen] = React.useState(false)
      const trigger = React.useRef(null)
      const labels = React.useRef(new Map())
      const id = React.useId()
      const close = restoreFocus => { setOpen(false); if (restoreFocus) trigger.current?.focus() }
      React.useEffect(() => { if (disabled) setOpen(false) }, [disabled])
      React.useEffect(() => {
        if (!open) return
        // The shared portaled Menu completes its measurement before focus moves.
        const frame = requestAnimationFrame(() => (labels.current.get(value) || labels.current.get(options[0]?.id))?.closest('button')?.focus())
        return () => cancelAnimationFrame(frame)
      }, [open])
      const keyDown = event => {
        if (disabled) return
        if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); close(true); return }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
        event.preventDefault(); event.stopPropagation()
        if (!open) { setOpen(true); return }
        const buttons = options.map(option => labels.current.get(option.id)?.closest('button')).filter(Boolean)
        const current = buttons.indexOf(document.activeElement)
        const index = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
        buttons[index]?.focus()
      }
      return h('div', { className: 'dshImageField', onKeyDown: keyDown }, h('span', { id: `${id}-label` }, label),
        h(Menu, { open: open && !disabled, onClose: () => close(false), selectedId: value, portal: true, dense: true, className: 'dshImageSelect',
          items: options.map(option => ({ ...option, disabled, label: h('span', { ref: node => { if (node) labels.current.set(option.id, node); else labels.current.delete(option.id) } }, option.label) })),
          onSelect: selected => { if (!disabled) { close(true); onChange(selected) } },
          anchor: h('button', { ref: trigger, name, type: 'button', disabled, className: 'dshImageSelectTrigger', 'aria-labelledby': `${id}-label ${id}-value`,
            'aria-haspopup': 'menu', 'aria-expanded': open && !disabled, onClick: () => setOpen(previous => !previous) },
            h('span', { id: `${id}-value`, className: 'dshImageSelectValue' }, options.find(option => option.id === value)?.label || value), h(IconChevronDownOutlineRegular)) }))
    }
    /**
     * The saved GrsAI key's balance, next to the key it belongs to. It is read
     * when the section opens and after every save, never on a timer: each read
     * is a request to GrsAI.
     */
    /** Why a balance read failed: the code's text, GrsAI's short reason and the HTTP status. */
    function creditFailure(t, error) {
      const code = error?.code
      const text = t(code === 'AUTH' ? 'creditsAuth' : code === 'KEY_REQUIRED' ? 'creditsNeedKey' : code === 'TOKEN' ? 'creditsToken' : code === 'QUOTA' ? 'creditsQuota'
        : code === 'RESPONSE' ? 'creditsResponse' : code === 'UNAVAILABLE' || code === 'TIMEOUT' ? 'creditsNetwork' : 'creditsFailed')
      return [text, typeof error?.detail === 'string' && t('creditsReason').replace('{detail}', error.detail),
        Number.isInteger(error?.providerStatus) && `HTTP ${error.providerStatus}`].filter(Boolean).join(' · ')
    }
    /**
     * The GrsAI key's own quota and, with an account token, the account balance,
     * next to the key they belong to. They are read when the section opens and
     * after every save, never on a timer: each read is a request to GrsAI. A
     * failed read shows its reason, never 0.
     */
    function GrsaiCredits({ t, callApi, revision, configured, draftKey, draftToken, baseUrl }) {
      const [state, setState] = React.useState({ kind: configured ? 'loading' : 'idle' })
      const [attempt, setAttempt] = React.useState(0)
      const request = React.useRef(null)
      const check = React.useCallback(useTyped => {
        request.current?.abort()
        const controller = new AbortController(); request.current = controller
        setState({ kind: 'loading' })
        // A typed key or token is used once and never stored; otherwise the saved ones answer.
        callApi('credits', useTyped ? { apiKey: draftKey, accountToken: draftToken, baseUrl } : undefined, controller.signal).then(
          result => {
            if (controller.signal.aborted) return
            setState(Number.isFinite(result?.key?.credits) ? { kind: 'ready', key: result.key, account: result.account ?? null } : { kind: 'failed', error: { code: 'RESPONSE' } })
          },
          error => { if (!controller.signal.aborted) setState({ kind: 'failed', error }) })
      }, [callApi, draftKey, draftToken, baseUrl])
      React.useEffect(() => {
        if (!configured) { setState({ kind: 'idle' }); return }
        check(false)
        return () => request.current?.abort()
      }, [configured, revision, attempt])
      React.useEffect(() => () => request.current?.abort(), [])
      const amount = credits => `${credits.toLocaleString()} ${t('creditsUnit')}`
      const keyValue = state.kind === 'ready' ? (state.key.unlimited ? t('creditsUnlimited') : amount(state.key.credits))
        : state.kind === 'loading' ? t('creditsLoading') : state.kind === 'failed' ? creditFailure(t, state.error) : t('creditsNeedKey')
      const account = state.kind === 'ready' ? state.account : null
      const typed = Boolean(draftKey || draftToken)
      const row = (label, value, kind, action) => h('div', { className: 'dshImageCreditsRow' },
        h('span', { className: 'dshImageCreditsLabel' }, t(label)),
        h('span', { className: 'dshImageCreditsValue', 'data-state': kind, role: 'status', 'aria-live': 'polite' }, value), action)
      return h('div', { className: 'dshImageCredits', 'data-testid': 'grsai-credits' },
        row('creditsKey', keyValue, state.kind, h('button', { className: 'dshImageFetch', type: 'button', disabled: state.kind === 'loading' || (!configured && !typed),
          onClick: () => (typed ? check(true) : setAttempt(value => value + 1)) }, t(configured && !typed ? 'creditsRefresh' : 'creditsCheck'))),
        account && row('creditsAccount', account.error ? creditFailure(t, account.error) : amount(account.credits), account.error ? 'failed' : 'ready'),
        // 0 from the key route is the key's own quota, not the account balance.
        state.kind === 'ready' && state.key.credits === 0 && !state.key.unlimited && !(account && !account.error)
          && h('p', { className: 'dshImageHint' }, t('creditsZeroHint')))
    }
    /** Ratio, resolution and quality menus listing exactly what the selected models support. */
    function GenerationOptions({ t, caps, provider, draft, disabled, onChange }) {
      if (!caps) return h('p', { className: 'dshImageHint', role: 'status' }, t('optionsLoading'))
      if (caps.error) return h('p', { className: 'dshImageHint', role: 'status' }, t('optionsFailed'))
      const label = (name, id) => (name.endsWith('Quality') ? t(`quality_${id}`) : name === 'imageResolution' && provider === 'compatible' ? t(`resolution_${id}`) : id)
      const menu = (name, title) => {
        const list = optionList(caps, name)
        if (list.length === 0) return null
        // A saved value the model does not offer shows (and saves) as the model's default.
        return h(ImageSelect, { key: name, name, label: t(title), value: list.includes(draft[name]) ? draft[name] : list[0], disabled: disabled || list.length < 2,
          options: list.map(id => ({ id, label: label(name, id) })), onChange: value => onChange(name, value) })
      }
      return h('div', { className: 'dshImageOptions', 'data-testid': 'generation-options' },
        h('p', { className: 'dshImageOptionsTitle' }, t('imageOptions')),
        menu('imageRatio', 'ratio'), menu('imageResolution', 'resolution'), menu('imageQuality', 'quality'),
        caps.video && h(React.Fragment, null, h('p', { className: 'dshImageOptionsTitle' }, t('videoOptions')), menu('videoRatio', 'ratio'), menu('videoResolution', 'resolution')),
        h('p', { className: 'dshImageHint' }, t('optionsHint')))
    }
    function ImageCard({ t, callApi }) {
      const [expanded, setExpanded] = React.useState(false)
      const [saved, setSaved] = React.useState(null)
      const [drafts, setDrafts] = React.useState({})
      const [provider, setProvider] = React.useState('bytedance')
      const [status, setStatus] = React.useState('')
      const [error, setError] = React.useState('')
      const [loading, setLoading] = React.useState(true)
      const [busy, setBusy] = React.useState(false)
      const [fetching, setFetching] = React.useState(false)
      const [catalogs, setCatalogs] = React.useState({})
      const [customModels, setCustomModels] = React.useState({})
      const [loadFailed, setLoadFailed] = React.useState(false)
      const [hostEnabled, setHostEnabled] = React.useState(null)
      const [hostPending, setHostPending] = React.useState(false)
      const [hostBusy, setHostBusy] = React.useState(false)
      const [hostError, setHostError] = React.useState(false)
      const inFlight = React.useRef(false)
      const lifetime = React.useRef(null)
      const lastGood = React.useRef(null)
      const id = React.useId()
      const applySettings = result => {
        lastGood.current = result
        setSaved(result); setProvider(result.provider)
        setCatalogs({}); setCustomModels(Object.fromEntries(Object.entries(result.profiles).map(([key, value]) => [key, !result.catalogs[key].models.includes(value.model)])))
        setDrafts(Object.fromEntries(Object.entries(result.profiles).map(([key, value]) => [key, { ...value, apiKey: '', ...(key === 'grsai' ? { accountToken: '', clearAccountToken: false } : {}) }])))
      }
      const seedDrafts = () => {
        setSaved(null)
        setCatalogs({})
        setCustomModels({})
        setDrafts(Object.fromEntries(Object.entries(emptyDrafts).map(([key, value]) => [key, { ...value }])))
      }
      const load = React.useCallback(async signal => {
        setLoading(true); setError('')
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            applySettings(await callApi('settings', {}, signal))
            if (!signal.aborted) {
              setLoadFailed(false)
              setLoading(false)
            }
            return
          } catch {
            if (signal.aborted) return
            if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 200 * (attempt + 1)))
          }
        }
        if (signal.aborted) return
        if (lastGood.current) applySettings(lastGood.current)
        else seedDrafts()
        setLoadFailed(true)
        setError('LOAD_FAILED')
        setLoading(false)
      }, [callApi])
      React.useEffect(() => {
        const controller = new AbortController(); lifetime.current = controller
        void load(controller.signal)
        return () => controller.abort()
      }, [load])
      React.useEffect(() => {
        const desktop = globalThis.dshDesktop
        if (!desktop?.getBuiltInImageGenerationStatus) return
        let active = true
        void desktop.getBuiltInImageGenerationStatus().then(result => {
          if (active) setHostEnabled(result.enabled)
        }, () => { if (active) setHostError(true) })
        return () => { active = false }
      }, [])
      const toggleHost = async event => {
        const enabled = event.target.checked
        setHostBusy(true); setHostError(false)
        try {
          const result = await globalThis.dshDesktop.setBuiltInImageGenerationEnabled(enabled)
          if (!result.ok) throw new Error(result.reason)
          setHostEnabled(enabled); setHostPending(result.restartRequired === true)
          if (result.restartRequired === true) window.dispatchEvent(new CustomEvent('dsh-desktop-restart-required', { detail: { source: 'image', restartRequired: true } }))
        } catch { setHostError(true) }
        finally { setHostBusy(false) }
      }
      const restartHost = async () => {
        setHostBusy(true); setHostError(false)
        try {
          const result = await globalThis.dshDesktop.restartHarness()
          if (!result.ok) setHostError(true)
        } catch { setHostError(true) }
        finally { setHostBusy(false) }
      }
      const draft = drafts[provider]
      const catalog = catalogs[provider] || saved?.catalogs[provider] || emptyCatalogs[provider]
      const writable = saved?.writable !== false && Boolean(saved) && !loadFailed
      const edit = (key, value) => {
        setDrafts(previous => ({ ...previous, [provider]: { ...previous[provider], [key]: value } }))
        if (key === 'apiKey' || key === 'baseUrl') setCatalogs(previous => ({ ...previous, [provider]: undefined }))
        setStatus(''); setError('')
      }
      const fetchModels = async ({ quiet = false } = {}) => {
        if (inFlight.current || !saved || loadFailed) return
        inFlight.current = true; setFetching(true); setError(''); setStatus('')
        try {
          const result = await callApi('models', { revision: saved.revision, provider, model: draft.model || undefined, baseUrl: draft.baseUrl, apiKey: draft.apiKey }, lifetime.current.signal)
          // Only a well-formed catalog replaces the menus the card renders from.
          const lists = ['models', ...(provider === 'grsai' ? ['videoModels', 'textModels'] : provider === 'agnes' ? ['videoModels'] : [])]
          if (!lists.every(list => Array.isArray(result?.[list]) && result[list].every(model => typeof model === 'string'))) throw { code: 'RESPONSE' }
          setCatalogs(previous => ({ ...previous, [provider]: result }))
          setCustomModels(previous => ({ ...previous, [provider]: !result.models.includes(draft.model) }))
          if (provider === 'grsai' && !draft.configured) {
            // Before the first save, start from models the catalog actually sells.
            const pick = (list, current) => (Array.isArray(list) && list.length > 0 && !list.includes(current) ? list[0] : current)
            setDrafts(previous => ({ ...previous, grsai: { ...previous.grsai,
              model: pick(result.models, previous.grsai.model), videoModel: pick(result.videoModels, previous.grsai.videoModel), textModel: pick(result.textModels, previous.grsai.textModel) } }))
            setCustomModels(previous => ({ ...previous, grsai: false }))
          }
        } catch (error) {
          if (lifetime.current.signal.aborted) return
          if (quiet) setCatalogs(previous => ({ ...previous, [provider]: { ...(saved.catalogs[provider] || emptyCatalogs[provider]), origin: 'builtin' } }))
          else setError(error.code || 'UNAVAILABLE')
        }
        finally { inFlight.current = false; if (!lifetime.current.signal.aborted) setFetching(false) }
      }
      const autoFetched = React.useRef(new Set())
      React.useEffect(() => {
        if (!expanded || provider !== 'grsai' || !saved || loadFailed || !draft?.baseUrl || autoFetched.current.has(draft.baseUrl)) return
        autoFetched.current.add(draft.baseUrl)
        void fetchModels({ quiet: true })
      }, [expanded, provider, saved, loadFailed, draft?.baseUrl])
      // The option menus follow the selected models; the Host answers from its
      // capability table (lib/options.js), debounced while a custom model is typed.
      const [optionCaps, setOptionCaps] = React.useState({})
      const capsKey = draft ? `${provider}|${(draft.model || '').trim()}|${(draft.videoModel || '').trim()}` : ''
      React.useEffect(() => {
        if (!expanded || !saved || !draft || optionCaps[capsKey]) return
        const controller = new AbortController()
        const timer = setTimeout(() => {
          callApi('options', { provider, model: (draft.model || '').trim(), videoModel: draft.videoModel }, controller.signal).then(
            result => { if (!controller.signal.aborted) setOptionCaps(previous => ({ ...previous, [capsKey]: result?.image ? result : { error: true } })) },
            // The card says the options could not be read; saving then keeps the saved values.
            () => { if (!controller.signal.aborted) setOptionCaps(previous => ({ ...previous, [capsKey]: { error: true } })) })
        }, 250)
        return () => { clearTimeout(timer); controller.abort() }
      }, [expanded, saved, capsKey])
      const caps = optionCaps[capsKey]
      const editOption = (name, value) => {
        setDrafts(previous => ({ ...previous, [provider]: { ...previous[provider], [name]: value } }))
        setStatus(''); setError('')
      }
      /** Saved options, limited to what the selected models offer once their lists are known. */
      const optionPayload = () => Object.fromEntries(OPTION_NAMES.flatMap(name => {
        const value = draft[name]
        if (!value) return []
        if (!caps || caps.error) return [[name, value]]
        const list = optionList(caps, name)
        return list.includes(value) ? [[name, value]] : []
      }))
      const catalogNote = current => {
        if (current.origin === 'catalog') return t('catalogOnline').replace('{image}', current.models.length).replace('{video}', current.videoModels.length).replace('{text}', current.textModels.length)
        return t(current.origin === 'models-endpoint' ? 'catalogEndpoint' : 'catalogFallback')
      }
      const save = async event => {
        event.preventDefault()
        if (inFlight.current) return
        if (!saved || loadFailed) { setError('LOAD_FAILED'); return }
        const nextKey = (draft.apiKey || '').trim()
        const reuseKey = Boolean(draft.configured || saved.profiles?.[provider]?.configured)
        if (!nextKey && !reuseKey) { setError('KEY_REQUIRED'); return }
        inFlight.current = true; setBusy(true); setError(''); setStatus('')
        try {
          const result = await callApi('save', { revision: saved.revision, provider, model: draft.model, baseUrl: draft.baseUrl, apiKey: nextKey, ...optionPayload(),
            ...(provider === 'grsai' ? { videoModel: draft.videoModel, textModel: draft.textModel, accountToken: (draft.accountToken || '').trim(), clearAccountToken: Boolean(draft.clearAccountToken) } : {}),
            ...(provider === 'agnes' ? { videoModel: draft.videoModel } : {}) }, lifetime.current.signal)
          applySettings(result)
          setStatus(result.profiles?.[provider]?.validation === 'unverified' ? 'savedUnverified' : 'saved')
        } catch (error) { if (!lifetime.current.signal.aborted) setError(error.code || 'UNAVAILABLE') }
        finally { inFlight.current = false; if (!lifetime.current.signal.aborted) setBusy(false) }
      }
      const field = (key, label, type = 'text', placeholder) => h('label', { className: 'dshImageField', key },
        t(label), h('input', { name: key, type, value: draft[key], placeholder, autoComplete: 'off', spellCheck: false, onChange: event => edit(key, event.target.value) }))
      return h('section', { className: `dshImageCard${expanded ? ' dshImageCardOpen' : ''}`, 'data-testid': 'image-generation-card' },
        h('button', { className: 'dshImageHeader', type: 'button', 'aria-expanded': expanded, 'aria-controls': `${id}-body`, onClick: () => setExpanded(value => !value) },
          h('span', { className: 'dshImageHeading' }, h('span', { className: 'dshImageTitle' }, t('title')), h('span', { className: 'dshImageDescription' }, t('description'))),
          h(IconChevronDownOutlineRegular, { className: 'dshImageChevron' })),
        expanded && h('form', { id: `${id}-body`, className: 'dshImageBody', onSubmit: save, 'aria-busy': busy || fetching || loading },
          hostEnabled !== null && h('div', { className: 'dshImageHostControl' },
            h('label', null, h('input', { type: 'checkbox', role: 'switch', checked: hostEnabled, disabled: hostBusy, onChange: toggleHost }), t('builtInEnabled')),
            h('p', { className: 'dshImageHint' }, t('builtInHint')),
            hostPending && h('button', { className: 'dshImageFetch', type: 'button', disabled: hostBusy, onClick: restartHost }, t('builtInRestart'))),
          hostError && h('p', { className: 'dshImageStatus dshImageError', role: 'alert' }, t('builtInFailed')),
          loading ? h('p', { className: 'dshImageHint' }, t('loading')) : draft && h(React.Fragment, null,
            !loadFailed && h('p', { className: 'dshImageHint' }, t(draft.configured ? 'configuredHint' : 'setupHint')),
            h('fieldset', { className: 'dshImageFields', disabled: busy || fetching || !writable },
              h(ImageSelect, { name: 'provider', label: t('provider'), value: provider, disabled: busy || fetching || !writable,
                options: PROVIDERS.map(id => ({ id, label: t(id) })),
                onChange: value => { setProvider(value); setStatus(''); setError('') } }),
              ['grsai', 'agnes', 'compatible'].includes(provider) && h('p', { className: 'dshImageHint' }, t(`${provider}Hint`)),
              // A compatible service has no default address, so it is asked for up front.
              provider === 'compatible' && field('baseUrl', 'baseUrl', 'url', 'https://example.com/v1'),
              field('apiKey', 'apiKey', 'password', t(draft.configured ? 'savedKey' : 'keyPlaceholder')),
              provider === 'grsai' && h(GrsaiCredits, { t, callApi, revision: saved?.revision, configured: Boolean(saved?.profiles?.grsai?.configured),
                draftKey: (draft.apiKey || '').trim(), draftToken: (draft.accountToken || '').trim(), baseUrl: draft.baseUrl }),
              provider === 'grsai' && field('accountToken', 'accountToken', 'password', t(draft.accountTokenConfigured ? 'accountTokenSaved' : 'accountTokenPlaceholder')),
              provider === 'grsai' && h('p', { className: 'dshImageHint' }, t('accountTokenHint')),
              provider === 'grsai' && draft.accountTokenConfigured && h('label', { className: 'dshImageCheck' },
                h('input', { type: 'checkbox', name: 'clearAccountToken', checked: Boolean(draft.clearAccountToken), onChange: event => edit('clearAccountToken', event.target.checked) }), t('accountTokenClear')),
              h(ImageSelect, { name: 'model', label: t('modelSelect'), value: customModels[provider] || !catalog.models.includes(draft.model) ? '__custom__' : draft.model, disabled: busy || fetching || !writable,
                options: [...catalog.models.map(model => ({ id: model, label: model })), { id: '__custom__', label: t('customModel') }],
                onChange: value => { const custom = value === '__custom__'; setCustomModels(previous => ({ ...previous, [provider]: custom })); if (!custom) edit('model', value) } }),
              (customModels[provider] || !catalog.models.includes(draft.model)) && field('model', 'model'),
              Array.isArray(catalog.videoModels) && h(ImageSelect, { name: 'videoModel', label: t('videoModel'), value: draft.videoModel, disabled: busy || fetching || !writable,
                options: [...new Set([...catalog.videoModels, draft.videoModel].filter(Boolean))].map(model => ({ id: model, label: model })),
                onChange: value => edit('videoModel', value) }),
              Array.isArray(catalog.textModels) && h(ImageSelect, { name: 'textModel', label: t('textModel'), value: draft.textModel, disabled: busy || fetching || !writable,
                // A model saved by an older list stays selectable.
                options: [...new Set([...catalog.textModels, draft.textModel].filter(Boolean))].map(model => ({ id: model, label: model })),
                onChange: value => edit('textModel', value) }),
              // GrsAI lists its catalog without a key; OpenAI needs one.
              catalog.canFetch && h('button', { className: 'dshImageFetch', type: 'button', disabled: provider !== 'grsai' && !(draft.apiKey || '').trim() && !draft.configured, onClick: () => fetchModels() },
                t(fetching ? 'fetchingModels' : provider === 'grsai' ? 'refreshModels' : 'fetchModels')),
              provider === 'grsai' && catalogs.grsai && h('p', { className: 'dshImageHint', role: 'status' }, catalogNote(catalogs.grsai)),
              catalog.source === 'provider' && catalog.models.length === 0 && h('p', { className: 'dshImageHint', role: 'status' }, t('emptyModels')),
              h(GenerationOptions, { t, caps, provider, draft, disabled: busy || fetching || !writable, onChange: editOption }),
              provider !== 'compatible' && h('details', { className: 'dshImageAdvanced' }, h('summary', null, t('advanced')), field('baseUrl', 'baseUrl'))),
            h('div', { className: 'dshImageActions' },
              h('button', { className: 'dshImageSave', type: 'submit', disabled: busy || fetching || !writable || !(draft.model || '').trim() }, t(busy ? 'saving' : 'save')),
              error === 'LOAD_FAILED' && h('button', { className: 'dshImageFetch', type: 'button', onClick: () => load(lifetime.current.signal) }, t('reload')),
              status && h('p', { className: 'dshImageStatus', role: 'status' }, t(status))),
            saved && !saved.writable && h('p', { className: 'dshImageHint' }, t('readOnly'))),
          error && h('p', { className: 'dshImageStatus dshImageError', role: 'alert' }, t(Object.hasOwn(en, error) ? error : 'UNAVAILABLE'))))
    }
    function generatedResult(event) {
      const native = event.type === 'tool/result' && event.surfaceOp === 'append'
      const dispatched = event.type === 'tool/code-dispatch' && event.data.name === 'image_generate'
      if (!native && !dispatched) return
      const result = native ? event.data.message?.content?.[0] : event.data
      const id = native ? event.data.message?.source?.callId : event.data.subCallId
      if (!id || result?.isError || !Array.isArray(result?.content)) return
      for (const block of result.content) {
        if (block?.type !== 'text' || typeof block.text !== 'string' || block.text.length > 16384) continue
        let image
        try { image = JSON.parse(block.text) } catch { continue }
        if (image && /^[a-f0-9]{64}$/.test(image.sha256) && image.asset_id === `sha256:${image.sha256}`
          && image.workspace_path === `.workbuddy/generated-images/${image.sha256}.png` && image.media_type === 'image/png'
          && Number.isInteger(image.width) && image.width > 0 && Number.isInteger(image.height) && image.height > 0
          && Number.isInteger(image.bytes) && image.bytes > 0) return { id: `${native ? 'call' : 'dispatch'}:${id}`, image }
      }
    }
    const imageDefinition = {
      kind: 'generated-image', target: 'chat',
      match(event) { const value = generatedResult(event); return value ? { id: value.id, role: 'start' } : null },
      start(_context, match) { return generatedResult(match.event).image },
      update(context) { return context.state },
      buildViewNode(context) {
        if (!context.start || !context.state) return null
        const location = context.start.location
        // Completed images belong beside the answer, after the folded process.
        const turn = location.kind === 'turn' || location.kind === 'step' ? location.turn : undefined
        const closing = turn?.data.get('turn-tail')?.closing
        const anchorSeq = closing ? closing.finalNode.seq + 0.025 : turn?.end ? turn.end.seq - 0.25 : context.start.event.seq
        return { key: context.key, id: context.id, kind: 'generated-image', target: 'chat',
          anchorSeq, location, visibility: 'visible', data: context.state }
      },
    }
    function GeneratedImage({ node, loadImage, renderMessageImages, t }) {
      const image = node.data
      const [url, setUrl] = React.useState(null)
      const [error, setError] = React.useState(false)
      const [attempt, setAttempt] = React.useState(0)
      React.useEffect(() => {
        const controller = new AbortController()
        let objectUrl
        setUrl(null); setError(false)
        void loadImage(image.sha256, controller.signal).then(blob => {
          if (controller.signal.aborted) return
          objectUrl = URL.createObjectURL(blob); setUrl(objectUrl)
        }, () => { if (!controller.signal.aborted) setError(true) })
        return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl) }
      }, [loadImage, image.sha256, attempt])
      if (error) return h('button', { type: 'button', className: 'dshImageFetch', onClick: () => setAttempt(value => value + 1) }, t('previewRetry'))
      if (!url) return h('p', { className: 'dshImageHint', role: 'status' }, t('previewLoading'))
      return renderMessageImages({ images: [{ preview: { url, width: image.width, height: image.height, name: t('generatedImage') } }], align: 'start' })
    }
    function previewLoader(sessionId) {
      return async (sha, signal) => {
        if (!/^[a-f0-9]{64}$/.test(sha)) throw new Error('Invalid image reference')
        const response = await fetch(`/api/image-generation.preview?session=${encodeURIComponent(sessionId)}&asset=${sha}`,
          { cache: 'no-store', signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]) })
        if (!response.ok || response.headers.get('content-type') !== 'image/png') throw new Error('Image preview unavailable')
        return response.blob()
      }
    }
    return {
      inject: ['slots', 'locale', 'uiConversation'],
      apply(ctx) {
        const callApi = async (endpoint, payload, signal) => {
          const settings = endpoint === 'settings' || (endpoint === 'credits' && payload === undefined)
          const response = await fetch(`/api/image-generation.${endpoint}`, {
            method: settings ? 'GET' : 'POST', credentials: 'same-origin', cache: 'no-store', signal,
            ...(settings ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload ?? {}) }),
          })
          const text = await response.text()
          let data
          try { data = text ? JSON.parse(text) : {} } catch {
            throw { code: endpoint === 'settings' ? 'LOAD_FAILED' : 'UNAVAILABLE' }
          }
          if (!response.ok) throw data.code ? data : { code: endpoint === 'settings' ? 'LOAD_FAILED' : 'UNAVAILABLE' }
          return data
        }
        ctx.uiConversation.events.register(imageDefinition)
        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
          name: 'conversation.chat.node', key: 'generated-image', locale: NS,
          inject: sessionId => ({ loadImage: previewLoader(sessionId) }),
        }, GeneratedImage))
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'image-generation locale')
        ctx.effect(() => {
          const style = document.createElement('style'); style.dataset.pluginCss = 'dsh-image-generation'; style.textContent = css
          document.head.appendChild(style)
          return () => style.remove()
        }, 'image-generation styles')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('settings.plugins.tab', () => ctx.slots.register({
          name: 'settings.plugins.tab', id: 'image-generation', order: -100, locale: NS,
          label: () => t('title'),
          inject: () => ({ callApi }),
        }, ImageCard))
      },
    }
  },
})
