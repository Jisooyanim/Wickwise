# Platform: Electron, storage, packaging and tools

| Field | Value |
|---|---|
| Verified on | 2026-12-17 (UTC times in the output files) on the owner's Windows 10 PC, by the P0a S3 spikes (tasks P0a-05.1 to 08.1; DEC-35, DEC-49, DEC-52), rerun after the S3 review. After DEC-53 was applied, the package build, the packaged harness run (HP) and the fuse attacks (FU) were run again; the unpackaged (HU), control (FC) and trial (FV) results are from before it. Recorded 2026-12-18; PL23 and PL24 were read from the installed packages that day |
| Rule | Facts marked [S] are unverified until a verify task proves them |
| Evidence | Output files are in `scripts/verify/out/`, which git ignores, so this page is the committed record. "Observed in session" means seen in a shell during the build session, with no file holding it |

## Commands

| Id | Command | Output |
|---|---|---|
| HB | Build the spike harness (`scripts/verify/harness/`, DEC-49): `npx electron-vite build --config scripts/verify/harness/electron.vite.config.ts` | `harness-build.log` |
| HU | Run it unpackaged: `node_modules/electron/dist/electron.exe scripts/verify/harness/out/main/index.js`, with `WICKWISE_SPIKE=sqlite,safestorage,charts,websocket` | `harness-unpackaged-sqlite-safestorage-charts-websocket.json` |
| HPK | Package it: `npx electron-builder --config scripts/verify/harness/electron-builder.yml --dir --publish never` | `dist/spike/win-unpacked` |
| HP | Run it packaged: `"dist/spike/win-unpacked/Wickwise Spike.exe"`, same `WICKWISE_SPIKE` | `harness-packaged-sqlite-safestorage-charts-websocket.json` |
| FU | `node scripts/verify/fuses.mjs` (throwaway copies of the packaged harness, which has the app's fuses, DEC-35 and DEC-53) | `fuses.json` |
| FC | The same script, given the control build (`dist/spike-control/win-unpacked`), made before DEC-53: RunAsNode, NODE_OPTIONS and inspect arguments on, ASAR integrity off, and the two DEC-53 switches not set. It shows what the attacks do without the fuses. Override flags: header of `scripts/verify/harness/main.ts`; they do not name the DEC-53 switches, so a control built now would inherit them from `electron-builder.yml` | `fuses-control.json` |
| FV | The same script, given the earlier trial build that led to DEC-53 (`dist/spike-variant/win-unpacked`). Override flags: header of `scripts/verify/harness/main.ts` | `fuses-variant.json` |
| PKG | `npm run package` | `package.log` |
| RB | `getCurrentFuseWire` (`@electron/fuses` 2.1.3) on a built exe | observed in session |

## Electron and storage

| # | Fact | Version | Command | Observed | Status |
|---|---|---|---|---|---|
| PL1 | Pinned Electron | Electron 45.8.1, Node 24.24.0, Chrome 156.0.8078.157 | HU, HP | The same three versions in both reports | verified (local) |
| PL2 | `node:sqlite`, unpackaged: loads without a runtime flag; WAL; rollback; millisecond INTEGER round trip; `VACUUM INTO` | SQLite 3.54.1 | HU | `journalMode` wal, 1 row after rollback, 1 row in the copy, no warnings. The check also requires the stored value `1765929600123` back with type `integer` | pass |
| PL3 | The same, packaged | SQLite 3.54.1 | HP | The same values | pass |
| PL4 | **SQLite driver: `node:sqlite`.** `better-sqlite3` is not needed | Electron 45.8.1 | HU, HP | PL2 and PL3 pass | decided by the pass rule (P0a questionnaire Q7) |
| PL5 | `safeStorage` async API, unpackaged, with a made-up value only | Electron 45.8.1 | HU | available, 59 sealed bytes, round trip true, `shouldReEncrypt` false | pass |
| PL6 | The same, packaged | Electron 45.8.1 | HP | The same values | pass |
| PL7 | Node's global `WebSocket` in the main process holds `wss://data-stream.binance.vision/ws/btcusdt@kline_1m` for 90 s and delivers at least one closed candle, unpackaged | Node 24.24.0 | HU | opened after 275 ms, 90 s held, 45 messages, 2 closed candles, not closed early | pass |
| PL8 | The same, packaged | Node 24.24.0 | HP | opened after 276 ms, 90 s held, 42 messages, 1 closed candle, not closed early | pass |

## Charts and the app page

The chart check passes only if the app's policy is on the page, canvases are drawn, there are 2 panes and 1 marker, the logo is present and styled, and there is no violation.

| # | Fact | Version | Command | Observed | Status |
|---|---|---|---|---|---|
| PL9 | `lightweight-charts` under the app's CSP (read from `src/renderer/index.html`), unpackaged and packaged | `lightweight-charts` 5.4.0 | HU, HP | Policy on the page starts `default-src 'none'; script-src 'self'; style-src 'self'`; 2 panes, 1 marker, 11 canvases, logo present but unstyled; two `style-src-elem inline` violations (the logo injects a style that `style-src 'self'` blocks) | **FAIL** |
| PL10 | The same page with `'sha256-3pRED1tOXas1FXFoPb9TGCjmYe9XQsmO9OV23khV2nY='` added to `style-src` | `lightweight-charts` 5.4.0 | HU, HP | Hash on the page's policy; 2 panes, 1 marker, 11 canvases, logo styled, no violations, no console errors. DEC-54 (Accepted) allows this hash; it is applied in P1, so the app's CSP is unchanged and PL9 stays a fail until then | pass (harness page only) |
| PL11 | The app page served from `app://wickwise/` works from inside `app.asar` (DEC-52) | Electron 45.8.1 | HP | Both harness pages loaded and drew their charts from the packaged build | pass |

## Window settings and single instance

| # | Fact | Version | Command | Observed | Status |
|---|---|---|---|---|---|
| PL32 | The real window from the app's own factory (`src/main/window.ts`, loading `about:blank`): a page in it sees no Node, and DevTools open when unpackaged but not when packaged (the part DEC-56 requires). The sandbox flag itself is **not** read back by this check: the page-side test is true with context isolation whether or not the window is sandboxed, and Electron 45.8.1 has no typed way to read it. It is set in the window factory and covered by the unit test and the end-to-end window-settings test | Electron 45.8.1 | HU, HP with `WICKWISE_SPIKE=window` (`windowSettings` in `scripts/verify/harness/main.ts`); output `harness-unpackaged-window.json`, `harness-packaged-window.json` (2026-12-18T09:03Z, 09:04Z) | Both runs: `typeof require` and `typeof process` both `undefined` in the page. Unpackaged: `devToolsOpened` true. Packaged: `devToolsOpened` false after `openDevTools` and a 1.5 s wait | pass (no Node, DevTools); sandbox flag not shown here |
| PL33 | Single instance on the unpackaged build: a second launch exits with code 0 and the first window is restored if it was minimised | Electron 45.8.1 | `npm run test:e2e`, test "a second launch exits and restores the first window if it was minimised" in `tests/e2e/security.spec.ts` | The test minimises the real first window, starts a second copy, requires exit code 0 and requires the first window to be no longer minimised; one window remains. 11 of 11 end-to-end tests passed. A mutation making the handler minimise instead of restore turned it red (observed in session, no file). Whether Windows then puts the window in front is not asserted (the system's foreground lock). The handler also logs `second instance: focusing the first window` for diagnostics; the test does not rely on it. The installed build's single instance is PL28 | pass |

## Fuses and tampering

Each attack is shown on the fused harness (FU, with the DEC-53 switches) beside the control build (FC, from before DEC-53). Status is about the fused build.

| # | Fact or attack | Command | Fused build (FU) | Control build (FC) | Status |
|---|---|---|---|---|---|
| PL12 | An untouched copy runs, so the rows below mean something | FU, FC | exit 0, ran, maximum HTTP header size 16384 | exit 0, ran, 16384 | pass |
| PL13 | Fuses read back from the built exes (`@electron/fuses` 2.1.3) | RB | `dist/win-unpacked/Wickwise.exe` and `dist/spike/win-unpacked/Wickwise Spike.exe`: RunAsNode=0, NodeOptions=0, InspectArguments=0, AsarIntegrity=1, OnlyLoadAppFromAsar=1, GrantFileProtocolExtraPrivileges=0 (observed in session after DEC-53; before it the last two read 0 and 1) | RunAsNode=1, NodeOptions=1, InspectArguments=1, AsarIntegrity=0, OnlyLoadAppFromAsar=0, GrantFileProtocolExtraPrivileges=1 (observed in session) | verified (local) |
| PL14 | `NODE_OPTIONS=--max-http-header-size=12345` is ignored. Packaged apps refuse `--require` by themselves, so testing `--require` says nothing about the fuse | FU, FC | not honoured: size stayed 16384; the app ran | honoured: size 12345 | pass |
| PL27 | Run as plain Node (`ELECTRON_RUN_AS_NODE=1` with a script) | FU, FC | the script did not run | the script ran | pass |
| PL15 | A changed byte inside `app.asar` is refused | FU, FC | exit 1, app did not run, `Integrity Violation: got a hash mismatch` | exit 0, the changed app ran | pass |
| PL16 | A `resources/app` folder planted beside `app.asar` is ignored while `app.asar` exists | FU, FC | planted code did not run; the sealed app ran | the same, although the control has none of these fuses set, so no fuse is behind it | pass |
| PL17 | `app.asar` removed and a `resources/app` folder put in its place | FU, FC | planted code did not run. **With OnlyLoadAppFromAsar off and the DEC-35 fuses set, the planted code ran** although ASAR integrity was on (the `fuses.json` from before DEC-53, since overwritten); that is why DEC-53 (Accepted) turns the switch on | the planted code ran | pass (since DEC-53) |
| PL18 | Playwright `_electron` (`@playwright/test` 1.66.0) drives the packaged build | FU, FC | did not drive it: `Timeout 20000ms exceeded.` End-to-end tests therefore use the unpackaged build (`playwright.config.ts`) | drove it, so the fuses are the cause (taken to be the inspect argument fuse; the control differs in all six, so it was not isolated) | **FAIL** |

## Earlier trial that led to DEC-53

These two rows are the trial build tried before the switches went into `electron-builder.yml`. The current build's results are in the tables above.

| # | Fact | Version | Command | Observed | Status |
|---|---|---|---|---|---|
| PL19 | Trial build: OnlyLoadAppFromAsar=1, GrantFileProtocolExtraPrivileges=0, other four fuses as DEC-35 | Electron 45.8.1 | RB (observed in session), FV | PL12, PL14, PL27, PL15, PL16 give the same results as on the fused build; in the PL17 attack the planted code did **not** run; Playwright did not drive it | pass (trial) |
| PL20 | The trial build passes SQLite, `safeStorage` and the `app://` page (rerun after the S3 review). WebSocket was not run on it | Electron 45.8.1 | `variant/harness-packaged-sqlite-safestorage-charts.json` | SQLite and `safeStorage` pass; both pages loaded with the app policy and 11 canvases; logo unstyled under the app policy and styled with the hash, as PL9 and PL10 | pass (trial) |

## Packaging and tools

| # | Fact | Version | Command | Observed | Status |
|---|---|---|---|---|---|
| PL21 | `npm run package` builds an NSIS installer (`oneClick`, per user), unsigned, with the default Electron icon | `electron-builder` 26.18.0 | PKG | Exit 0 observed in session, before and after DEC-53; the log does not hold exit codes. The log on disk is the rebuild after DEC-53: `dist\Wickwise Setup 0.0.1.exe` and its block map built; "signing is skipped"; "default Electron icon is used"; the log shows no error | pass |
| PL22 | Packaging needs no administrator rights and no Developer Mode | Windows 10 | PKG; `whoami /groups`; registry query of `AllowDevelopmentWithoutDevLicense` | The log shows no rights or link error. On 2026-12-18 an agent shell on this PC ran at Medium (not elevated) integrity and the Developer Mode value was absent (observed in session). The rights of the shell that ran PKG were not recorded | pass (machine state read after the build) |
| PL23 | Install scripts: only `electron-winstaller` declares one among the installed packages, and it was not run | `electron-winstaller` 5.4.0 (npm 11.19.1) | scan of `node_modules/**/package.json` for `preinstall`, `install`, `postinstall` | 446 packages scanned; one hit, `install: node ./script/select-7z-arch.js`; its outputs `vendor/7z.exe` and `vendor/7z.dll` are absent. The lockfile also flags `fsevents` 2.3.3 (macOS only, not installed) | verified (local) |
| PL24 | TypeScript is pinned at 6.0.3 | `typescript-eslint` 8.76.0 | read its `peerDependencies` | requires `typescript >=4.8.4 <6.1.0` | verified (local) |
| PL25 | Electron's program is downloaded by hand with `node node_modules/electron/install.js` | Electron 45.8.1 | recorded in task P0a-02.1 | Electron declares no install script (PL23 scan) | verified (local) |

## Dependabot alerts and the npm overrides

Dependabot raised 21 security alerts on 2026-12-18 (18 `tar`, 2 `minimatch`, 1 `glob`). All 21 are in development-only build tools that `electron-builder` pulls in; none is in the shipped app, and `npm audit --omit=dev` reports 0. `electron-builder` 26.18.0 and 26.18.1 still ask for the old versions and the only newer line is the 27 alpha, so the fix is an `overrides` block in `package.json`, not a version bump. It is housekeeping, not a design decision: the owner chose to record it here and not as a DEC row (2026-12-19).

| Override | Why | Safe because |
|---|---|---|
| `tar` 8.0.2 | the 18 `tar` alerts; fixed in 8.0.0 and 8.0.2 | needs Node 22 or newer; the project requires 22.18 |
| `minimatch@>=7.0.0 <11.0.0` to 11.0.10 | the two copies under `app-builder-lib` and `@electron/universal`; 11.0.10 also clears GHSA-3924-r96c-gp9w | keyed on the requested range, so the 3.x and 5.x copies other packages need are left alone |
| `@electron/asar` 4.3.2 | moves it to `glob` 14; asar 3 uses the callback style `glob` 14 dropped, so `glob` cannot be forced alone | `app-builder-lib` loads asar through a dynamic import, which an ESM-only asar 4 needs; `npm run package` and the installer check pass |
| `temp` then `rimraf` 6.1.4 | the last `glob` 7.2.3, used only by the Squirrel chain (`electron-winstaller`) | the project builds NSIS, not Squirrel; checked against the installed `temp` 0.9.4: its sync and exit-time cleanup work with rimraf 6.1.4, but its async `temp.cleanup()` throws `rimraf is not a function` (rimraf 6 is no longer a plain function). Nothing in `electron-winstaller` or `electron-builder-squirrel-windows` calls `cleanup`; they only use `temp.track` and `temp.mkdir`. Squirrel itself was not run [S] |
| `semver@7.7.4` to 7.8.6 | GHSA-rfgr-cjwv-66j6 (affects 7.0.0 to 7.8.5): `app-builder-lib` asks for `~7.7.3`, which resolved to 7.7.4, and no copy inside that range is fixed; with the override `npm audit` reports 0 | keyed on the requested range: npm applies it to every 7.x request whose range contains 7.7.4 (`~7.7.3`, `^7.7.3`, `^7.6.3`, `^7.5.3`, `^7.3.5`, `^7.3.2`), and all of those already accept 7.8.6; the `^5` and `^6` requests do not contain 7.7.4, so those copies are left alone; 7.8.6 is outside the requested `~7.7.3` on purpose; the build tool is dev-only; `npm ls semver` shows `app-builder-lib` on 7.8.6 (overridden) |

When to look at them again: every time `electron-builder` is bumped, remove an override once the new release asks for a fixed version itself (`npm ls tar minimatch glob rimraf @electron/asar semver`; npm matches the `semver@7.7.4` key against the range each package asks for, not the version it installs, so it stays active while `app-builder-lib` asks for a range that contains 7.7.4 and stops matching once that request leaves 7.7.4 out, for example `~7.7.5`, which is still unfixed: re-key or drop it then), then run `npm ci`, `npm audit`, `npm run package` and the installer check. Do not use `npm audit fix --force`: it proposes downgrading `electron-builder`.

## Installer

Run by the owner in their own PowerShell on 2026-12-18T04:07:57Z (`installer.json`), on the build made after DEC-53. Command (IN): `node scripts/verify/installer.mjs` (task P0a-07.2). The script refuses to start if Wickwise is installed or its data folder exists.

| # | Fact | Version | Command | Observed | Status |
|---|---|---|---|---|---|
| PL26 | Silent install of the unsigned NSIS installer, and the fuses of the installed exe | Wickwise 0.0.1 | IN | Install exit 0, into `C:\Users\USER\AppData\Local\Programs\wickwise`. Fuses read back from the installed exe: RunAsNode=0, NodeOptions=0, InspectArguments=0, AsarIntegrity=1, OnlyLoadAppFromAsar=1, GrantFileProtocolExtraPrivileges=0 | pass |
| PL28 | Launch, then a second launch | Wickwise 0.0.1 | IN | The first launch created `C:\Users\USER\AppData\Roaming\Wickwise`. The second launch exited with code 0 while the first kept running: single instance works when installed | pass |
| PL29 | Closing the installed app | Wickwise 0.0.1 | IN | **Needed force.** The script's polite `taskkill /PID` (no `/F`, on a detached process) did not close the app within 20 s, so it was forced. This is a limit of that method, not shown to be a fault of the app. Observed in session (no file): closing the unpackaged app's window the way the X button does (`BrowserWindow.close()` through Playwright) ended the process with exit code 0. The installed app's X button was not tested | pass (forced) |
| PL30 | Silent uninstall keeps the user's data | Wickwise 0.0.1 | IN | The uninstall finished; the install folder and the uninstall registry entry were gone; the marker `spike-marker.txt` in `Roaming\Wickwise` survived; the owner saw it in Explorer; the script's cleanup removed the folder and left nothing behind. Observed in session afterwards: no Wickwise process, install folder, registry entry or data folder | pass |
| PL31 | Windows SmartScreen on the unsigned installer | Windows 10 | IN | Not recorded either way: the script cannot see it and no output mentions it | [S] |
