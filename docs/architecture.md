# DSH Desktop architecture

DSH Desktop is an Electron host for the existing DeepSeek Harness runtime and Web UI. It does not maintain a second agent runtime or reimplement the Harness frontend. This document is part of the [documentation index](README.md).

## Runtime topology

```mermaid
flowchart TD
  MAIN["Electron Main"] --> RUNTIME["Isolated Node-capable Harness process"]
  RUNTIME --> WEB["Harness Web UI on 127.0.0.1 random port"]
  MAIN --> WINDOW["Sandboxed BrowserWindow"]
  WINDOW --> APP["dsh-app://app/"]
  APP -->|"authenticated backend requests"| WEB
  PRELOAD["Preload IPC seams"] --> MAIN
  WINDOW --> PRELOAD
  MAIN --> PROFILE["Electron userData / harness"]
  MAIN --> MOBILE["Paired mobile bridge"]
  MOBILE --> WEB
  MOBILE -. optional .-> TUNNEL["Temporary Cloudflare tunnel"]
  MAIN --> UPDATE["Installed-build update manager"]
```

The official package is the transplanted shell. `electron.vite.config.ts` bundles `src/main/shell/app.ts` to `out/main/index.js` and `src/host/index.ts` to `out/main/host.js`. Main spawns that Host with the packaged Electron executable in Node mode (`ELECTRON_RUN_AS_NODE=1`): the app Helper on macOS, the main executable on Windows. Package commands outside Harness use the same runtime, and neither platform carries a standalone Node. Both paths reach Node internals through Harness's `node-addon-require-builtin`, which accepts only the Electron builds it was compiled for, so `scripts/verify/verify-target.mjs` runs the same loader calls under the packaging Electron before every package build. Cordis HMR's `--expose-internals` permission is granted to that isolated process and never to the web renderer. The application page is `dsh-app://app/`. On macOS the window uses `hiddenInset` so the traffic lights sit on the sidebar row. On Windows and Linux the window uses a hidden title bar: Harness draws the 40 DIP caption row, and Desktop adds the "应用" / "编辑" caption menubar beside the sidebar toggle, whose native popups carry the Desktop commands.

## Startup flow

1. Configure a stable production or development application identity and user-data directory.
2. Acquire the single-instance lock.
3. Create the application-owned `launch-root` directory.
4. Show `build/splash.html`, copy `profiles/web` to `profiles/desktop` when that migration is due, then start Host. The application page is `dsh-app://app/`. Static files come from the packaged web frontend; other requests wait until Host has authenticated.
5. Pin the profile's pnpm store and repair incomplete package state when needed.
6. Host runs the desktop profile on `127.0.0.1` with the product patch layer and reports readiness over IPC.
7. After the endpoint is ready, authenticate in main, obtain the current structured boot injections and resolve the prepared shell through narrow IPC. Reuse the document; API requests are authenticated proxies and native WebSockets receive credentials only for the owned backend authority and main window. See [parallel page boot](parallel-page-boot.md) for ordering and recovery boundaries.
8. Start the paired mobile bridge and, in installed builds, the update manager.

Harness restarts reuse the same application-owned data. Safe Mode starts a separate profile containing official core bundles while leaving normal-profile plugins blocked.

## Persistent data

```text
Electron userData/
├── launch-root/                 Neutral Harness process working directory
├── harness/                     DSH_HOME
│   ├── profiles/                Normal and Safe Mode profiles
│   ├── sessions/                Conversation state
│   ├── settings.yaml            Harness-backed settings
│   └── plugins and package data
├── bin/                         Cached desktop helper binaries
├── desktop-service/             Crash-report outbox, and release-notes.json:
│                                the About page's offline copy of the running
│                                version's notes (updates and fixes only)
└── update-skip.json             Remembered update choice, when present

Electron logs/
└── harness.log                  Desktop and Harness startup diagnostics
```

The shell appends Host stdout, stderr and desktop notes to `harness.log`. An official packaged build, after the user agrees, POSTs the same JSON report as 0.13.2. Its `lines` field is the tail of that file. The local `crash-*.log` stays on disk for the short dialog.

Production and development builds use separate user-data roots. Application upgrades do not replace profile, plugin, workspace, session, or model configuration data.

## Window and IPC security

The main Harness window uses:

- `contextIsolation: true`
- `nodeIntegration: false`
- Electron renderer sandboxing
- web security enabled
- lease-scoped sidebar webviews with isolated workspace sessions; other webview attachments remain blocked
- navigation and new-window restrictions
- a narrow permission allowlist

Only local Harness, packaged file, and desktop recovery URLs are trusted inside the app. Ordinary HTTP and HTTPS links are opened externally. IPC handlers validate the sending window and main frame before performing privileged actions such as opening the native directory picker, restarting Harness, managing Safe Mode, or installing an update.

### Native sidebar browser trial

The sidebar uses the upstream ui-sidebar-browser Electron provider through the narrow `dshDesktop.protocolVersion = 1` and `browser` bridge. The interface contains only `acquire(workspace)`, `release(lease)` and lease-scoped popup subscriptions. Main validates the owning primary window, main frame, and active shell/runtime origin before issuing one-use reservations. The renderer attaches an inert `about:blank#lease` guest using exactly the approved partition. All guest preferences are overwritten in main: no Node, no application preload, context isolation, Chromium sandbox, web security, no nested webviews. Permissions, devices, downloads and requests to the reserved application-backend port (including subresources/WebSockets and DNS/hosts aliases) are denied in the separate guest session. Website X-Frame-Options/CSP headers are retained. Website popups can only become approved sidebar tabs, never arbitrary native application windows.

Workspace guest partitions are ephemeral for the process lifetime, matching upstream behavior. Closing a tab destroys its guest; reloading, losing or destroying its owner releases the owner's reservations. The local trial uses a separate development Profile and does not replace the installed production app. This is host browser integration, with no custom frontend or generic renderer IPC. The upstream source is [Desktop browser guests at f3803c9](https://github.com/deepseek-ai/deepseek-harness/blob/f3803c96974ad4a94195fb97e5c637e9c2a3afe3/apps/desktop/src/browser-guests.ts).

Run `node scripts/verify/smoke-sidebar-browser.mjs` on a native desktop to exercise a real sandboxed WebView against a page with both X-Frame-Options DENY and frame-ancestors none, verify the absence of Node/application globals and verify guest destruction. This does not replace full sidebar UI acceptance: open Baidu and another website, test search/address entry, Back/Forward/reload, target-blank links, hide/show and tab close/reopen, then check the installed app and its Profile were not changed. Windows must be qualified on Windows before merging.

## Profiles and plugin recovery

The normal web profile may contain community plugins and their transitive packages. Startup performs bounded consistency checks and can repair incomplete package operations before launching Harness.

When a plugin prevents startup or frontend rendering, the recovery path collects log and renderer evidence, resolves ownership through the profile manifest, lockfile, bundles, loader entry IDs, slot conflicts, dependencies, and Cordis patch rows, then offers a targeted action. Destructive profile changes require an explicit user action.

`main-window-recovery.ts` owns main-window renderer recovery per window and requested navigation; the superseded reload-policy helper is removed. Paired renderer-loss/load-failure signals share a pending attempt; a splash or page load awaits actual replacement success rather than treating a reload request as success. Before registering a replacement load promise, a shared typed adapter drains an older loading navigation through did-stop-loading (at most 5 seconds). This prevents a delayed abort from the old navigation from poisoning the new promise, observed in Windows native CI. An attempt-scoped cancellation check prevents a late drain from starting navigation after timeout or supersession. Each load, including drain time, is bounded to 30 seconds, with at most three replacements spaced by a 5-second backoff. Only 20 uninterrupted healthy seconds reset the budget. Closing or superseding the owner cancels its waits and timers and suppresses stale terminal reports. Pending URL checks reject old-navigation failures; settled-window recovery uses the current route. Missing resources still reject, and exhausted attempts retain the existing native error path. This does not diagnose or relax Windows renderer sandbox/account policy, change GPU fallback classification, or fix RID-500/exit-18 startup causes. Direct manual reloads without any failure event remain outside pending-load timeout ownership.

Renderer recovery writes a timestamped, structured timeline to the existing `harness.log`: load starts/failures/completions, scheduled retries, timeout codes, budget exhaustion and healthy resets. A per-window recovery UUID, navigation/load sequence IDs and elapsed time correlate those records across paired events and retries. Each event identifies startup versus running, application uptime and Harness phase. The environment record includes Desktop/Electron/Chromium/Node versions, OS release and architecture; renderer loss also records reason/exit code, last successfully loaded renderer PID, GPU feature status and system free/total memory (a point-in-time observation, not proof of an OOM cause). Native loss context survives internal retries; a new navigation or healthy reset clears it. Diagnostic URL copies strip credentials, queries and fragments and shorten local paths. Exhaustion delegates only the final native action to `window-restart-prompt.ts`, which shows a brief restart instruction with a single Restart button; technical details remain in `harness.log`. Its heading, description and action use the typed `application-locale.ts` catalog and the application-selected locale, without depending on the running Harness locale service. Electron maps Esc/native cancellation to the sole Restart action through cancelId 0; a platform response without a selected button is ignored. Log flushing waits at most one second before displaying the dialog and is best effort, without power-loss durability guarantees. Concurrent reports are coalesced and cancellation suppresses stale actions. No Recovery-page UI or plugin/configuration recovery action is added for renderer failure. These diagnostics do not capture Windows token/API errors or native crash dumps and do not establish their root cause.

Safe Mode is non-destructive: it starts an isolated official-core profile, keeps the Agent and user data available, and allows the user to remove selected third-party plugins before returning to the normal profile.

Whether a profile plugin loads has one authority: the package switch in `profiles/web/.dsh-market/state.json#disabled`, read and written through `dsh-desktop-market-installer/plugin-state`. Harness boot skips a switched-off package before resolving it, and dsh-market, the official Plugin Manager (through the `profileBundlePackageBackend` `switched`/`removed` hooks), the workbench page, Recovery and Safe Mode all record their toggles there. `dsh.profile.bundles` is derived composability: launch projection and bundle healing may re-list an installed bundle without re-enabling it, except that a plugin with a pending removal is never re-listed and stays switched off until its removal commits. Every uninstall path forgets the switch so a reinstall starts enabled. Package ownership is separate: the generation registry owns plugins installed as generations; dshmarket is a recommended optional plugin using that same registry, not a core/shared-tree exception. Its settings shortcut uses the authenticated Plugin Manager remote API; the old market-specific status/install/uninstall HTTP routes are retired. New generation installs publish immediately; updates and replacements of Profile-owned directories are verified from the staged package directory and report restart-required, preserving the running package and manifest until launch projection. The legacy streaming market protocol still requires an immediately visible version; it may update generation links but must reject a real-directory replacement rather than claim success before restart. A pending update blocks mutation of other packages until restart, so publishing or rolling back another install cannot implicitly apply it. Replacing or removing the pending package itself remains available. If an independent caller stages a pending update during an install that later rolls back, rollback must not project that other update live; it reports any remaining validation link as requiring restart cleanup.

A generation supplies missing required, non-optional third-party peers as ordinary private dependencies during staging, using the exact selected plugin manifest rather than the host's transitive packages or latest registry metadata. This does not widen the host fallback namespace or turn on blanket peer auto-installation: React, React DOM and `@deepseek-ai/*` remain host-owned, optional-only peers may stay absent, and plugin-declared ordinary dependencies remain authoritative. Any peer-install phase preserves the selected plugin identity/version and completes dependency validation before immutable promotion; failure discards staging rather than repairing a published generation or the active Profile.

Desktop does not automatically install or enforce a baseline version of dshmarket at startup. Existing installations are retained until an explicit ordinary plugin operation updates or removes them. Market failures are eligible for the same third-party plugin recovery as other optional plugins. A disabled generation remains installed and visible in Plugin Manager, with its desired pointer and dependency ownership retained; only activation is disabled. Cold projection retains all previous package entries until manifest publication commits and restores them if a link or manifest switch fails, so a legacy real-directory upgrade does not destroy its previous copy on publication failure. Generation garbage collection runs only after successful projection and preserves other Profiles' recorded generation references and actual generation links, including an older link retained for a disabled damaged update. Unreadable Profile references conservatively postpone collection rather than deleting possibly referenced bytes.

For reused or deferred legacy trees, startup reads bundle manifests and YAML layers through Harness's own profile loader before launching. A bundle that is declared but no longer installed has its declaration removed once and the check retried, since disabling a plugin writes a patch row and cannot clear a manifest-level fault; this removes third-party declarations only, never core bundles, package files, user patch rows or plugin data. Inputs that are still invalid enter Safe Mode with plugin repair controls enabled, and the failing bundle is listed there. An incomplete migration/restore transaction still locks those controls; a newly rebuilt tree retains the existing real-launch/rollback verification. This preflight does not execute plugin code or prove successful activation. The native recovery manager is also opened if the recovery Harness fails, since shared settings can still affect both profiles.

A baseline market that cannot be installed — an offline or restricted network reports this as a pnpm fetch, 404 or EPERM failure — only blocks startup when the market already in the profile is absent, unreadable or still owned by a generation. Otherwise the boot continues on the installed market and the pending marker retries the repair on the next launch.

Safe Mode uses the installation anchor for both host plugin imports and client bundle discovery, without requiring `profiles/node_modules`. The paired `dsh-app-boot` / `dsh-client-modules` patches target the pinned Harness baseline (`0.2.2-rc.5`): `mountRootInclude` publishes the explicit host anchor on the loader using `Symbol.for("dsh.desktop.host-module-base-url")`, and client discovery consumes it for bare package names only. Configuration-relative paths and ordinary profiles keep their existing resolution. This loader handoff is needed because client discovery otherwise re-resolves from the Profile tree; remove both hunks when upstream propagates an equivalent resolution anchor. Regression coverage includes the actual recovery subprocess's authenticated HTML and executable bootstrap, plus path-resolution behavior tests.

Normal-profile Desktop patch insertions resolve from the actual bundled Harness entry, then use the same absolute source URLs for backend loading and client discovery. The patch file's directory is not a package anchor: installed patches live directly in `resources`, while runtime packages live in `resources/app.asar.unpacked/node_modules`. Missing host sources retain the package name, anchor and original resolution cause, and leave the previous generated patch intact.

Plugin switch reconciliation treats `cordis.patch.yml` as structured user configuration, not generated two-line text. It matches only direct top-level row IDs and boolean `disabled` overrides that contradict the requested package switch. Custom mapping fields and their ownership are retained; ambiguous YAML is rejected rather than repaired or partially deleted. The shared parser is declared in the installer package so installed runtime resolution does not depend on the development root.

Plugin Manager calls the optional, side-effect-free `profileBundlePackageBackend.validateSwitch` hook after its bundle/protected-manager checks and before saving selection, including unchanged selections. Existing backends without this hook retain their behavior. The normal `switched` callback still commits afterward and revalidates current input; preflight is not a cross-process transaction or proof of recovery from every I/O interruption. This preserves user configuration on explicit toggles; it does not establish the cause of a reported bulk bundle reset or repair already-corrupted rows. Remove the matching Plugin Manager patch hunks when upstream supplies this preflight boundary.

Plugin Manager `0.2.2-rc.5` also needs a compatibility patch for deferred package publication. The host backend returns `bundleDirectory` for identity, version, compatibility and patch validation; `restartRequired` leaves the running package in place. The manager persists selection using that candidate, returns `application: restart-required`, and does not HMR an older loaded copy or unload the operation's caller. The package directory stays host-side; only the restart outcome crosses the remote result codec. Verification or selection failure rolls back the backend and Profile snapshots. Remove these patch hunks when upstream provides an equivalent candidate-directory and deferred-publication contract.

## Mobile access boundary

Harness itself stays on a random loopback port. Phone access is provided by a separate bridge:

- The bridge listens on a dedicated LAN port.
- Pairing uses a short-lived random token. Wi-Fi scanning creates a session immediately. An internet tunnel also requires a 6-digit pairing password shown only on the desktop pairing window.
- The password is temporary (5 minutes, in memory) unless the user opts into a durable password stored in `mobile-pairing-pin.json`.
- Mobile API access requires an authorized session. Tunnel sessions are cookie-only; LAN sessions may also match a private remote address.
- Requests are restricted by origin, address, and connection state.
- Cloudflare Quick Tunnel is the usual remote path. Free Pinggy is the fallback when Cloudflare is unavailable and is expected to expire after about 60 minutes.

The public tunnel is optional and forwards only the paired mobile surface; it does not rebind the Harness service to a public interface.

## Updates

Installed builds use `electron-updater`. The app checks shortly after startup, every six hours, and after a long system resume. A newly available version is offered before download. Download begins only after user consent, and installation begins only when the user chooses to restart and install. Users can skip one version without suppressing later releases.

The update source is the public GitHub Releases API of `LightyearXizIl/DSH-Desktop` (`src/main/update/version-catalog.ts`). The client picks the newest non-draft release whose assets include the platform metadata (`latest.yml` on Windows), points the feed at that release's download directory, and offers that release's notes with the update. A stable installation ignores prereleases. Installing an older version from the history list temporarily enables downgrade for that one check and download.

Release notes reach the app filtered. `src/shared/release-notes.ts` keeps a release body's title line and its `## 更新内容` / `## 问题修复` sections (English equivalents too) and drops the rest — upgrade notes, known limitations, verification records, diagnostic paths — which stay on the GitHub Release page. The main process applies it before any renderer sees the text: in `reduceUpdateStatus` for every offered or downloaded update, and in `src/main/update/current-release-notes.ts` for the running version. The latter serves `desktop:release-notes` (preload `getReleaseNotes`) for Settings → About: it reads the GitHub Release by tag at most once per session, keeps a filtered copy in `<userData>/desktop-service/release-notes.json` and falls back to that copy offline; an unpublished development version has no notes rather than an error.

Two renderers lay the notes out. The preload update window parses the Markdown subset release notes use (headings, nested lists, paragraphs, bold, inline code) with the same shared module and builds the result from text nodes only; the compact notification shows the release's theme from the title line. The About section in `dsh-desktop-client-ui` shows a persistent, collapsed-by-default card for the running version — plus one for a newer version found by "Check for updates" — rendered with the upstream `MarkdownText` primitive. The release-notes section titles are therefore a contract with `RELEASE_NOTES.md`.

Windows installers are unsigned personal builds. `package.json` sets `win.verifyUpdateCodeSignature: false` and declares no `signtoolOptions.publisherName`, so packaged builds write no publisher into `resources/app-update.yml` and electron-updater skips the Authenticode check. Update integrity relies on the `sha512` in `latest.yml` and the HTTPS GitHub download.

The update and About dialogs are preload-owned surfaces mounted under
`document.body`, not `document.documentElement`, so they inherit Harness design
tokens. Mica mode renders them as glass cards with the official panel radius
and theme blur; compatibility mode and the disabled theme keep the official
solid card. `updatePercent()` is the single integer source for progress copy,
`aria-valuenow`, `aria-valuetext` and the visual fill width.

## Crash reporting

Packaged builds start `src/main/desktop-service` after the single-instance lock. Failures (`startup-failure`, `harness-crash`, `renderer-crash`, `gpu-crash`, `main-crash`) are queued under `<userData>/desktop-service/outbox` with the version, platform, failure kind and at most the last 100 redacted log lines; at most 50 reports are kept. Every report needs explicit consent in a native dialog before its single upload attempt, refusal discards it, and nothing is retried. A leftover session marker alone is not reported. The upload address in the current code is still the inherited `https://…/crash` endpoint (`SERVICE_URL` in `service.ts`), which this project does not operate; see the [known issues](README.md#已知遗留问题).

How this host differs from upstream `apps/desktop` and from anywhere-labs/dsh-desktop, and the plan to migrate onto the upstream `apps/desktop` and `apps/desktop-host` sources, are in [三套 Desktop 架构对照与迁移方案](three-desktop-architecture.zh.md).

## Desktop customization boundary

Most of the product UI remains upstream Harness. DSH Desktop adds native host surfaces through Electron Main and preload code, uses Harness extension slots where available, and tracks unavoidable upstream package changes as reproducible `patch-package` files. This keeps the desktop layer reviewable while making upstream upgrades an explicit compatibility exercise.

The bundled `dsh-desktop-theme` plugin owns the glass appearance and its
settings page. Its source is split by lifecycle and effect ownership under
`packages/dsh-desktop-theme/src/client/`; `npm run theme:build` emits the single
ModuleLoader bundle consumed by both normal and Safe Mode profiles. The host
entry remains in `packages/dsh-desktop-theme/index.js`, and the generated
`lib/` output is not a second source tree. The theme's settings stylesheet
follows the plugin lifetime, while appearance styles, ambient layers, tokens,
wallpapers, and effect loops follow the enabled state. Spotlight decoration
must not change the active composer seat's upstream `sticky` positioning.
The glass wrapper must preserve the upstream sidebar width, padding, margin and
collapse position. Brand and New Session controls use explicit upstream marks
instead of a generic labelled-button seam. On Windows, the collapse toggle is
seated in the brand row ahead of the logo so it does not overlap the brand mark;
when collapsed, the zero-width sidebar column clears its card background and
filter so the fixed caption rail button remains unclipped.

Floating panes (sidebar column, active conversation header, composer card,
trajectory card) paint their glass on a `::before` plate, so no pane carries a
`backdrop-filter` of its own. The hover tilt writes an inline `transform` on the
whole pane so its text tilts with the card. Because a transform makes the pane
the containing block for its `position: fixed` descendants, the spotlight snaps
the pane flat as soon as a tooltip, menu, listbox or dialog mounts inside it and
does not tilt it again until that overlay is gone. The sidebar tilts with the
other panes, rests while the settings overlay is open over it, and never tilts
as the collapsed rail.

Liquid Glass publishes its material (tint, opacity floor, stroke, shadow, bubble,
switch colours) as theme override tokens with light and dark values, so panes
follow the active scheme without hand-written dark selectors. Pane opacity
starts at a legibility floor and frost only adds to it;
`test/desktop-theme-contrast.test.ts` checks text contrast over every fluid
bloom. Over the fluid the floor is fitted live to the chosen palette
(`glass-floor.ts`), and while a conversation is open a reading wash brightens
(light) or darkens (dark) the backdrop just enough for its bare text; image
wallpapers are sampled to size their veil and floor the same way
(`wallpaper-legibility.ts`). In mica mode pages float on one content pane. An active conversation's
transcript has no pane and reads on the backdrop under its floating header; the
trajectory view is its own glass card that ends above the composer. The hero
stays on the bare backdrop. Compatibility mode keeps the native columns and
gives the sidebar and center full-bleed glass.

The glass card is applied to the layout-owned sidebar column (`pI_x6G_sidebarCol`),
using `paintBox` to unwrap `display: contents` slot wrappers; the inner sidebar
root fills it and owns content padding. The center column itself stays
transparent so the fluid backdrop is continuous between the panes. The layout patch
renders `data-dsh-desktop-center` on `CenterColumn`; theme unmount must never
strip this attribute because React owns it and would not re-render it on
subsequent theme toggles.

Deep surfaces also expose the fluid backdrop: the trajectory view
(`data-dsh-desktop-trajectory` in `dsh-client-ui-trajectory`) and right sidebar
(`data-sidebar-right-session` in `dsh-client-ui-sidebar-right`) have their
`--dsw-alias-bg-layer-1` and base backgrounds re-pointed to transparent. The
Chat section heading is built from the Workspace section header itself (its
label, inline search and action classes), so the two match in size, colour
and alignment. The fold chevron follows the "聊天" label, which toggles the
list; search and new session sit on the right. Its search expands in place
and filters chat sessions only, by the title each row shows.

Collapsing the sidebar is timed by `src/preload/sidebar-collapse-state.ts`:
`data-dsh-sidebar-collapsing` stays on `<html>` from the first frame until
AppFrame's column transition ends (rightbar transitions while collapsed do
not count). Until then the Windows caption menubar keeps its expanded seat
and the rail's new-session button stays hidden, and Liquid Glass keeps the
sidebar card so it narrows with the column. The Conversation patch publishes
its column width once the transition settles rather than every frame.

The bundled `dsh-startup-screen` plugin defaults to author credentials:
identity `NullPointer`, identity ID `007`, and access level `01`, configured
identically across host defaults, client fallback, and preview documents.

The shared `src/shared/assistant-speed.ts` module owns decode-speed derivation
and formatting. Harness patches use its unique formatter name for the
completed-answer action, and the composer statistics template appends the unit
exactly once.

Desktop-wide scrollbar hiding is a host UI policy, not a theme effect: the
client UI stylesheet hides visible scrollbars and clips page-level horizontal
overflow without disabling wheel or touchpad scrolling. Scrollable content
must remain reachable through normal scrolling.

Harness 0.1.7 introduced Profile composition entries in place of directory based `dsh-agent-presets`, and the pinned baseline retains that model. Before launching the normal web Profile, Desktop converts valid user directories into those entries, backs up the original tree and Profile patch, and leaves the original directories untouched. Safe Mode continues to resolve its bundled preset and client packages from the installation anchor; the recovery subprocess regression creates a default-preset session through the authenticated RPC with `profiles/node_modules` absent.
