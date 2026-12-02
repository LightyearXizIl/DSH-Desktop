# Host 入口约束

继承根目录规则。这个目录是 Harness 子进程入口，不是 Electron 主进程。

- 不得导入 `electron`、`src/main` 或 `src/preload`。
- `DSH_HOME` 只使用父进程传入的环境变量。不调用会落到 `~/.dsh` 的默认解析。
- 对版本敏感的上游调用集中到 `upstream-api.ts`。插件操作事件的订阅和卸载、会话文件地址的解析在这个文件。
- 启动失败通过 IPC 的 `fatal` 带回消息和诊断，不在这里弹窗。
- 普通 Profile 先从插件物理路径解析，仅在缺少 `@deepseek-ai/*` 宿主 peer 时通过安装锚点重试。保留插件私有依赖和 exports 边界，诊断保留原始父模块。Safe Mode 只用上游安装锚点，不注册 fallback，也不创建 `profiles/node_modules`。
- 安装包里的文档预览在 `runProfile` 之前调用 `registerOfficeEngineResolution`，把 LibreOffice 引擎解析到 `app.asar.unpacked`。传入路径要有 `dsh/lib/bin.js` 这一层深度，这个文件本身不执行。开发目录里这次注册没有效果。不要改到插件加载之后。
