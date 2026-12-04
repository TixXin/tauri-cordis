# Changelog

All packages and crates share one version. Until 1.0, a minor release may contain breaking changes; they are listed under "Breaking".

## Unreleased

## 0.4.0

Exported from Fuyu again (the commit is in `.fuyu-export.json`). The vendored Cordis moves to 4.0.0-rc.14, and the host gains access records, on-demand start, a restricted second host and a UI kit for plugin windows.

### Breaking
- A scoped plugin (`@ann/x`) may only provide services named under its scope (`ann.<name>/v<n>`); the manifest check rejects other names in `cordis.provides`.
- The vendored Cordis is 4.0.0-rc.14. If your app or plugins use Cordis directly: the file-system service is `std:fs` (`ctx.std.fs`; give `baseUrl` to `ctx.use(Fs, { baseUrl })`), hot reload is `std:hmr` (`ctx.std.hmr`), and a plugin's loader entry is at `ctx[Symbol.for("cordis.entry")]` instead of `fiber.entry`.
- `@tauri-cordis/review` depends on `tauri-cordis`, for the dry run below.

### Added
- Access records: the host notes which services, hosts, paths outside a plugin's own folders and programs each plugin uses (`host.access(id)`). Nothing is blocked. Files and programs are recorded only on a Node that has `--permission-audit`.
- `cordis.activation`: start a plugin's host part only when `startup`, `service:<name>/v<n>`, `command:<id>`, `window:<name>` or `schedule:<n>m|h` happens. Without it the plugin starts with the app, as before.
- A command can ask to be listed in the app's menus with `menus: ["island", "tray"]`; the app decides where those menus are.
- `cordis.requires`: a plugin names other plugins with a version range (`"@ann/x": "^1.0.0"`) and waits until they run.
- A restricted host: start one host with `--tier main` and a second with `--tier restricted`, and plugins installed by hand (`source: "manual"`, not `trusted`) run in the second one under Node's `--permission`: their own folders only, no child processes, workers or native addons. The default tier, `all`, runs every plugin in one host as before.
- `tauri-cordis-plugin/ui` (experimental, `ui/v1`): `Button`, `ListRow`, `Switch`, `TextInput`, `Select`, `SegmentedControl`, `EmptyState` and `Spinner` for plugin windows, themed with the `--tauri-cordis-plugin-*` variables, with screen-reader labels and IME composition. The app serves it from `tauri-cordis/client/ui` and `tauri-cordis/client/ui.css`; window code that imports it gets the app's copy, and `check` asks for `ui/v1` in `cordis.experimental`.
- `@tauri-cordis/review/dry-run`: `dryRun()` runs a plugin's host part under `--permission` for a few seconds and reports what it touched and how long `apply` took, waking on-demand plugins first; the review lists hosts, paths and programs that are new since the previous version.
- `@tauri-cordis/market`: an optional try package per version in the index, and `@tauri-cordis/market/actions`.
- `@tauri-cordis/cli`: `publish` checks, signs and opens the market pull request in one command (pass `--market <owner/repo>`; the default names a repository that does not exist); `logs`, `dev --inspect` and the plugin's log printed by `dev`; `preview` runs a plugin's window page on its sample data; `tryPackage()` writes a try package.
- The crate finds Node installed by Volta and nvm-windows.

### Fixed
- A service injected with `{ required: false }` is optional again: the plugin starts without it and restarts once when it appears or goes. Upstream Cordis treats every `inject` entry as required; the vendored copy is patched.
- The host exits when the app is gone, even with a stuck window or a held pipe.
- A plugin's window code starts only after its own host connection is open.
- Development plugins reload after a rebuild.
- The host says why a plugin's `package.json` was rejected.

## 0.3.0

The source is now generated from Fuyu's repository by one export script, and CI checks that it matches (see [CONTRIBUTING.md](./CONTRIBUTING.md#where-the-code-comes-from)). This brings over everything Fuyu changed since 0.2.0, and the defaults no longer carry Fuyu's names.

### Breaking
- Manifest key `fuyu` and `engines.fuyu` → `cordis` and `engines.cordis`. The host only loads plugins written with the new key; rename the key in each plugin's `package.json` and build again.
- Official scope `@fuyu` → `@cordis`; package extension `.fuyu` and signature namespace `fuyu` → `.cordis` and `cordis`. Packages signed by 0.2 do not verify under 0.3 defaults; pack and sign them again, or pass `namespace` and `extension`.
- Signing key `~/.fuyu-plugin/signing.key` → `~/.tauri-cordis-plugin/signing.key`; `FUYU_PLUGIN_SIGNING_KEY` → `CORDIS_PLUGIN_SIGNING_KEY`. Move the key file or pass `--key`.
- Environment variables `FUYU_PLUGINS_V3_DIR`, `FUYU_NODE`, `FUYU_PLUGIN_HOST`, `FUYU_DPAPI_INPUT` → `CORDIS_*`.
- CSS variables `--fuyu-plugin-*` → `--tauri-cordis-plugin-*`; `globalThis.__FUYU_SHARED__` → `__CORDIS_SHARED__`; format ids `fuyu-plugin-review/1` and `fuyu-plugin-commit/1` → `tauri-cordis-plugin-review/1` and `tauri-cordis-plugin-commit/1`.
- The `fuyu-plugin` command is gone from `@tauri-cordis/cli`; use `tauri-cordis-plugin`.
- A third-party plugin that `replaces` a built-in service no longer switches the built-in service off when the configuration is read. The built-in one yields at run time, only while the replacement actually provides the service; if the replacement is stopped, held back by the bisect or safe mode, or fails to start, the built-in one stays on. The plugin status reports `replacedServices` and `disabledServices` as they are.

### Added
- Host extensions: `startHost({ extensions })` and `createLoader({ appServices })` let an app add its own injected services, window calls and status fields without changing the base.
- Brought over from Fuyu: plugin locale (`ctx.locale`), plugin secrets, an HTTP proxy for `ctx.http`, versioned service lookup, and in `@tauri-cordis/cli` the `icon`, `lint`, `preview` and `shots` tools; `@tauri-cordis/market` gains bundles.

### Changed
- `create-tauri-cordis-plugin` writes the `cordis` key and depends on `^0.3.0`.
- The download User-Agent is `tauri-cordis/<version>`, and the crate's error text no longer names Fuyu.

### Added
- `examples/tauri-app`: a Tauri 2 notes app with a window, a built-in plugin and a third-party plugin that can be switched off while it runs.
- Documentation: [concepts](./docs/concepts.md), [adding it to your app](./docs/getting-started.md), [writing a plugin](./docs/writing-plugins.md), [security model](./docs/security.md), [stability](./docs/stability.md).
- The [guarantees](./docs/guarantees.md) in English; the Chinese original is kept as `guarantees.zh-CN.md`.
- `README.zh-CN.md`, `CONTRIBUTING.md`, `SECURITY.md`, issue and pull request templates.
- `keywords` on every npm package.

### Changed
- The README no longer says the crate contains Job Object or process group containment, or serves plugin files. It provides the `Containment` hook; the implementation and the file protocol belong to the app (the example shows both).

## 0.2.0 (2026-11-18)

### Added
- `ctx.commands` and the `commands/v1` service: a command registry with `keybindings.json` overrides and a bridge for global hotkeys registered from Rust.
- `ctx.config` and the `plugin-config/v1` service: settings checked against a JSON Schema, defaults merged in, saved per plugin in `config.json`.
- `ctx.http.fetch`: an HTTP client that checks the hosts declared in `network`, with wildcard subdomains and rules for localhost.
- Experimental: `ctx.windows`, the `plugin-windows/v1` service and the `plugin-window.view/v1` slot.
- `@tauri-cordis/cli`: `check` reports unknown slots, invalid service names, and experimental interfaces used without being declared.

### Changed
- Releases are published through OIDC trusted publishing on npm and crates.io, with no stored tokens.

## 0.1.0 (2026-11-18)

First public release: six npm packages (`tauri-cordis`, `@tauri-cordis/manifest`, `@tauri-cordis/market`, `@tauri-cordis/review`, `@tauri-cordis/cli`, `create-tauri-cordis-plugin`) and two crates (`tauri-cordis`, `tauri-cordis-macros`).
