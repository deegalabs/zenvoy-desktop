# Build notes — the native binary has never been compiled

## Implemented

All 12 supplied V5 boards are reachable. The payments list and pause timeout example bring the directory to 14 screens. The overview counts two paid requests of 50,000 zats each, plus a 25,000-zat fee ceiling per payment. The refused request counts zero. The fixture leaves 150,000 zats of the 300,000-zat rolling cap.

The mock reports **Pause requested** immediately. It confirms after 1.5 seconds in the normal flow. On **Pause timeout example**, the same button leads to **Pause not confirmed** after 5 seconds and displays the running-daemon signal. Navigation preserves the session state. The service bar and live status region update in place. The focus moves from the pending control to the result when the control still has focus.

The app uses native DOM elements, TypeScript and a single Tauri 2.11.6 window. Linux and macOS grant only the webview zoom permission to the preview window. The app has no plugins, custom commands or runtime npm dependencies. The content security policy allows bundled assets and blocks connections. Fontsource supplies local fonts at build time. The preview has no daemon transport, credential handling or command runner.

## Changes from the boards

The 2026-12-22 architecture decisions take precedence. The desktop now uses brand gold (`#F4B728`) for the accent, Zenvoy402 wordmark, artwork and app icons. Each screen shows **Mock data**. The badge opens the local directory on screens with a picker. Links to V5Docs lead to included references or the directory. At narrow widths, the rail becomes a collapsible **Menu** and the ledger rows reflow into labelled entries.

| Board | Changes |
| --- | --- |
| V5AppFirstRun | **Setup instructions** gives five terminal steps. Both guide links open Operator CLI. |
| V5AppLocked | **Not reachable** covers a stopped, locked or unconfigured service. Each command pairs **Copy** with a simulated **Open in terminal** dialog that shows the command without running it or accepting input. A real terminal launch requires its own security review. |
| V5AppHome | The description and service bar follow the mock state. The budget includes fee ceilings and shows the per-call cap with the budget. |
| V5AppPayment | The payment detail shows a past agent payment, its guard decision and its budget charge. The separate Payments list opens from the rail and the payment detail. There is no manual-payment flow. |
| V5AppPolicyChecks | **Running policy** shows the full testnet pin and a mock hash computed as SHA-256 of `JSON.stringify(policy)`. All four check results read **Not checked**. Doctor guidance shows the example absolute path and the condition for establishing isolation. |
| V5AppDenied | The guard decision and ledger figures replace inferred internal checks. Operator advice and the agent’s exact message appear separately. |
| V5AppPaused | The heading follows the service state. **Check status** opens Overview. Resume instructions require a stopped daemon and appear after confirmation. |
| V5AppStates | The reference gallery links to the interactive timeout example and includes the signal for a running daemon. The paused request has its own refusal message. |
| V5Agent | The operator guide opens First run. The inert response JSON includes `retryable` and `owner_action`. |
| V5Terminal | Terminal references distinguish running and stopped operations. Policy editing is described as a file edit followed by the check. Recovery words are available through the backup command in the terminal. The manual-send syntax is shown as code. Copy controls only copy displayed text. |
| V5Brand | The artwork and palette use Gold (`#F4B728`). DM Sans and DM Mono are packaged locally. |
| V5Components | The gallery shows action and focus examples without an editable field or simulated focus ring. Mainnet appears only as an opt-in label. |

## Desktop audit findings

### Security

| Finding | Result |
| --- | --- |
| B-1 | fixed. Running-daemon instructions use `kill -USR1 <zenvoyd pid>`. Status works whether the daemon is running or stopped. Pause by reason, resume and ledger verification require a stopped daemon. |
| B-2 | fixed. Service commands use `sudo -u zenvoy` for the account that owns the testnet directory. Only `unlock-service` and `doctor` use root. Examples include `policy-check` for `policy.toml` and `backup` for recovery words. Doctor uses an example absolute path. Manual send shows the full syntax as reference text. |
| B-3 | fixed. Regenerated `package-lock.json` from `https://registry.npmjs.org/`. All 15 resolved entries have SHA-512 integrity hashes. A clean `npm ci` passed. |
| B-4 | fixed. The pause route shows **Spending active** before any request and only reports **Paused** after confirmation. |
| B-5 | fixed. Removed the editable cap demonstration. |
| B-6 | fixed. The Tauri product name is **Zenvoy402 Preview**. |
| B-7 | fixed. Unlock guidance is conditional on the testnet service being locked. |
| B-8 | fixed. **Check status** opens Overview and the claim about reading the service was removed. |

### Code

| Finding | Result |
| --- | --- |
| B.1 | fixed. Pinned `@tauri-apps/cli` to `2.11.5` alongside the existing `tauri = "=2.11.6"` crate. After `npm ci`, `node_modules/.bin/tauri --version` reported `tauri-cli 2.11.5`. |
| B.2 | fixed. Rust `main` returns `tauri::Result<()>`. |
| B.3 | not fixed: informational finding. Zero runtime npm dependencies already satisfies the brief. |
| B.4 | not fixed: informational finding. The hash test checks fixture drift and the preview labels its scope. |
| B.5 | fixed. Replaced provisional command text with the operator CLI references. |
| B.6 | The recording DOM covers structure and text. A manual Firefox check covered browser focus and layout. Automated browser coverage remains open. |
| B.7 | Informational. The build copies fonts and licenses from the pinned Fontsource packages. |
| B.8 | Informational. The lockfile records exact versions and integrity hashes for every resolved package. See Security B-3. |
| B.9 | fixed. Confirmation updates the mounted screen without jumping to the pause route. |
| B.10 | not fixed: wording and installer settings already met the brief. |
| Pending state duplicated in DOM | fixed. The service model drives the pending control and guards repeated activation. |

### Design critique

| Finding | Result |
| --- | --- |
| B1 | fixed. Documented policy editing and backup through supported commands. |
| B2 | fixed. Separated running-daemon and stopped-daemon operations. |
| B3 | fixed. Added conditional unlock, foreground startup and wallet initialization references. |
| B4 | fixed. Doctor guidance specifies root, the operator’s login, an example absolute path and exit code zero. |
| B5 | fixed. **Check status** goes to Overview. |
| B6 | fixed. **Payments** opens the ledger list. |
| B7 | fixed. Pause updates the persistent live region, preserves focus while pending and focuses the result when appropriate. |
| B8 | fixed. Added the interactive timeout and its running-daemon instruction. |
| B9 | fixed. UI copy uses **operator** for the human role. |
| B10 | fixed. Agent response JSON includes `retryable` and `owner_action`. |
| B11 | fixed. The rolling budget includes fee ceilings and the per-call cap appears with the budget. |
| B12 | fixed. The overview and detail use **Payee mismatch**. |
| B13 | fixed. Removed the **Planned** tag from the rail. |
| Shared accent (A13 / B13 in the overview) | fixed. The desktop originally matched the pay page at `#BD9AFF`. Brand gold (`#F4B728`) has since replaced that accent. |

### Accessibility

| Finding | Result |
| --- | --- |
| B1 | fixed. The live region announces **Pause requested**, **Paused** or **Pause not confirmed**. The service bar stays mounted and focus follows the result when still on the pause control. |
| B2 | fixed. Enabled Tauri zoom hotkeys. Native hotkey behavior remains unverified. |
| B3 | fixed. A keyboard-operable Menu replaces the rail at narrow widths. Cards, controls and ledger entries reflow. |
| B4 | fixed. A resize observer measures the sticky header for focus offsets. At narrow widths or low heights, the header scrolls with the content. |
| B5 | fixed. Commands, the pin and the policy hash have keyboard-operable Copy buttons with live feedback. |
| B6 | fixed. Exact navigation destinations use `aria-current="page"`. Related views use `aria-current="location"`. |
| B7 | fixed. The status link opens Overview. |
| B8 | fixed. The gallery demonstrates focus through real keyboard focus and explanatory copy. |
| B9 | fixed. Static cards no longer carry live roles. |
| B10 | fixed. Removed the editable validation example. |
| B11 | fixed. Hash navigation focuses the screen heading. |
| B12 | fixed. Added a reduced-motion media rule. |

## Round 5

| Item | Status and evidence |
| --- | --- |
| 1 | Fixed. The control allowlist in `tests/screens.test.mjs` covers all 14 routes across active, pending, confirmed and timed-out states. A temporary **Raise cap** button failed the test. |
| 2 | Fixed. `tests/model.test.mjs` checks `--dir /var/lib/zenvoy/testnet` on every `zenvoyd` command, including `run`, `send` and `doctor`. |
| 3 | Fixed. The README identifies the pause button, payment history and policy view as a mock of a planned operator channel that the daemon does not yet provide. |
| 4 | Fixed. Model and screen tests check the separate `paused` message from the daemon’s pre-request check in `flow.rs`. |
| 5 | Fixed. The operations test places `status` before the stopped-only group and checks that it needs no ledger lock or passphrase. |
| 6 | Fixed. Screen tests check that all nine views with USR1 instructions say the signal must be sent by the daemon's OS user or root. |
| 7 | Fixed. The agent screen test checks that `not_accepted` recommends retrying the same request before expiry when `retryable` is true. |
| 8 | Fixed. Tests check all nine instruction rows and whole result labels. The source scan rejected bracket access to each of the five network APIs. A deliberate hang failed after five seconds. |
| 9 | Verified. `cargo metadata --offline --locked --no-deps --format-version 1` passed in `src-tauri`. Native Tauri compilation was not run because `pkg-config` could not find WebKit2GTK 4.1. |

## Verification

### Gold update

- All 30 tests passed. Type checking and the frontend build passed. The original artwork and command examples failed the new checks. In a temporary copy, restoring the old icons, inserting an input on click and calling a stubbed native bridge each failed their respective tests.
- Offline Firefox 153 loaded all six local font faces. Screenshot review covered all 14 screens at 1280 px, Overview, Not reachable and Operator CLI at 390 px, and the terminal preview at both widths. Close and Escape returned focus to the launcher. Gold text measured at least 8.51:1 against its backgrounds. Ink on gold measured 10.79:1.
- Native behavior remains unverified. All operator commands stayed display text.

### Earlier checks

- After deleting `node_modules`, `npm ci` with Node.js 24.21.0 and npm 11.19.0 reported `added 5 packages, and audited 6 packages in 908ms` and `found 0 vulnerabilities`. The lockfile includes optional CLI binaries for other platforms, including Linux RISC-V in 2.11.5.
- `npm test` passed all 25 tests, including the Tauri CLI and crate version check. `npm run typecheck` and `npm run build` passed. All six WOFF2 files and both licenses in `dist/fonts` matched the installed Fontsource files byte for byte.
- Earlier Rust formatting checks passed. The Cargo check above covered manifest metadata only (`--no-deps`).
- A manual Firefox check covered the emitted frontend at five viewport sizes from 320 to 1,320 CSS pixels wide, including 400×300 for the effective area of the minimum window at 200% zoom. Checks covered route overflow, badge visibility, keyboard navigation and copy, measured header offsets and in-place pause confirmation and timeout. The browser used fallback fonts.
- Native zoom, clipboard behavior, screen reader announcements and browser rendering with the bundled fonts were unverified in that pass. Operator CLI strings were checked as display text. No operator command or live daemon operation was exercised.
