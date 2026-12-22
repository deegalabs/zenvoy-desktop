# Build notes

## Implemented

All 12 supplied V5 boards are reachable from the preview. The default view is the testnet spending overview. The ledger counts two payments of 50,000 zats and excludes the refusal, leaving 200,000 of the 300,000-zat rolling cap.

The only simulated change to service state is a pause with the fixed reason `Owner action`. A local timer confirms it after 1.5 seconds. Switching views during the delay preserves the pending state. The directory also lets reviewers visit individual example states without changing the service.

The app uses native DOM elements and TypeScript. Tauri is pinned to 2.11.6 with one window, no granted permissions, no plugins and no custom commands. The content security policy limits assets to the bundle and blocks connections. The app has no runtime npm dependencies. Fontsource is a build dependency. No product package, daemon transport, file picker, credential handling or command runner is included.

## Changes from the boards

The 2026-12-22 architecture decisions take precedence throughout. The boards use gold. The brief specifies purple, so the preview keeps the earlier mock’s `#B59AFF` accent, including the logo and illustration. Every screen adds **Mock data**. The badge opens a local screen directory except on the unreachable screen. Links to the unavailable V5Docs board lead to included references or the directory. Fixed board canvases adapt to the desktop window with wrapping and scrolling.

| Board | Changes |
| --- | --- |
| V5AppFirstRun | **Setup instructions** replaces progress. Five numbered instructions have no completion marks, current step, next step or progress count. Account setup, backup and funding use imperative wording. Both guide links open Owner CLI. |
| V5AppLocked | **Not reachable** replaces the specific diagnosis. The panel cannot distinguish a stopped, locked or unconfigured service. Removed the restart and refusal claims, status action, prompts, fields and buttons. The instruction reads “Unlock from the terminal: sudo zenvoyd unlock-service”. The rail links to Request states. |
| V5AppHome | The pause control waits for mock confirmation instead of linking directly to the paused example. The overview description and service bar follow the session state, including on return from another screen. |
| V5AppPayment | Only the past agent payment is shown. Removed the separate owner transfer, amount, review and confirmation flow. Decision history shows one guard decision with ledger values and a link back to recent requests. |
| V5AppPolicyChecks | **Running policy** includes the full testnet pin and a mock hash. The hash is SHA-256 of `JSON.stringify(policy)` for this fixture. No product serialization is implied. Verification guidance replaces observations, all four rows read **Not checked**, and constant doctor command text replaces the last-run claim. |
| V5AppDenied | The guard refusal, code and ledger values replace inferred internal checks. The owner guidance stays separate from the exact agent message. |
| V5AppPaused | Added **Terminal only** to the resume command. A pending visit shows **Pause requested** until confirmation. Check status opens the local states gallery. |
| V5AppStates | The locked example uses **Not reachable** and links to the status screen. The Agent API reference is a local link. The three policy refusal codes and shared message are unchanged. |
| V5Agent | The operator guide opens First run. “Forward” replaces “Pass through” in the handling advice. Request and response JSON are inert text. |
| V5Terminal | Removed the simulated hidden input line. Added a **Terminal only** command list. The deployment link goes to Policy & checks. |
| V5Brand | Purple replaces Gold in the palette, direction text, mark and artwork. DM Sans and DM Mono are packaged locally instead of loaded from a font service. |
| V5Components | The ambiguous service state uses **Not reachable**. The real-funds network appears only as an opt-in label. The numeric example validates locally and has no policy binding or submit action. |

## Command references to verify

The boards specify `zenvoyd resume`, `sudo zenvoyd unlock-service` and `zenvoyd backup`. They do not give the exact policy-edit, send, mnemonic or doctor syntax. The preview uses `zenvoyd policy-edit`, `zenvoyd send`, `zenvoyd mnemonic` and `zenvoyd doctor` as provisional display strings in `src/mock/commands.ts`. Their spelling and any required arguments remain unverified. No command was executed.

## Verification

- Node 24 ran `node --test` without installed packages. The 16 tests cover the model, rendered screens, agent JSON, mock pause, source restrictions and host configuration. The unreachable-screen test renders the full shell and rejects editable content, inputs, textareas and buttons.
- `npm run typecheck` and TypeScript emission passed with the cached 5.9.3 compiler. Rust formatting and offline Cargo manifest metadata checks passed. The npm lockfile graph was checked locally. Cargo registry checksums match the cached index, including Tauri 2.11.6.
- Headless Firefox opened the emitted frontend from local files at 800×600, 980×800, 1151×870 and 1320×1000. Checks covered all routes, overflow, screen navigation, the unreachable screen, validation and pause transitions. Font packages were unavailable, so visual checks used fallback fonts.
- The offline run skipped dependency installation and native compilation. Package downloads, bundled font rendering and the native executable remain unverified. The build targets an executable only. Installer packaging, signing, live service operations and persistent storage are outside this mock.
