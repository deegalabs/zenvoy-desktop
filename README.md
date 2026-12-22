# Zenvoy402 desktop preview

A Tauri 2 mock of the operator panel for Zenvoy402. In the product, an agent can ask a local daemon to pay an HTTP 402 challenge with shielded Zcash. The owner controls the spending key and policy.

This preview runs entirely on sample testnet data. It never contacts a daemon, reads a wallet, executes a command or moves funds. It has no credential prompt. The request URL, address, policy hash, ledger, balances, service states and terminal examples are fixtures.

## Explore the mock

- Start at **Overview**. Open **View refusal** or **View payment** in Recent requests to compare guard decisions. **Policy & checks** shows the running policy fixture and its hash.
- Use **Mock data** to browse all 12 screens, including the agent response, owner command reference and design sheets. **Not reachable** has a static badge and navigation links only.
- **Pause spending** shows **Pause requested** for 1.5 seconds before the simulated confirmation. The pause persists across navigation for this session. Reopening the app starts a fresh session.
- First run and deployment checks are instructions. The cap field in **Controls and feedback** is an isolated validation example. It never changes the policy.

## Test offline

With Node 24, run the tests directly from the repository root. They use Node’s TypeScript support and require no installed packages.

```sh
node --test
```

## Build and run

Use Node 24, npm, Rust with Cargo and the Tauri 2 system prerequisites for your platform. Once dependencies can be fetched, run the following from the repository root.

```sh
npm ci
npm run typecheck
npm run tauri build
```

Launch `src-tauri/target/release/zenvoy-desktop` or `zenvoy-desktop.exe` on Windows. The build produces a desktop executable with embedded assets. Installer generation is disabled.

For frontend work, `npm run build` compiles TypeScript and copies the styles, artwork, fonts and font licenses to `dist/`. The application uses native DOM elements, local assets and fragment navigation. It has no runtime npm dependencies.

See [BUILD-NOTES.md](BUILD-NOTES.md) for the board changes, command assumptions and offline verification limits.
