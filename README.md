# Zenvoy402 desktop preview

A Tauri 2 mock of the operator panel for Zenvoy402. In the product, an agent can ask a local daemon to pay an HTTP 402 challenge with shielded Zcash. The operator controls the spending key and policy.

This preview runs entirely on sample testnet data. It never contacts a daemon, reads a wallet, executes a command or moves funds. It has no credential prompt. The request URL, address, policy hash, ledger, balances, service states and terminal examples are fixtures.

The pause button, payment history and policy view are a mock of a planned operator channel. The daemon does not yet provide this channel.

## Explore the mock

- Start at **Overview**. Open **Payments** for the full list or choose **View refusal** or **View payment** in Recent requests. **Policy & checks** shows the running policy fixture and its hash.
- Use **Mock data** to browse all 14 screens, including the agent response, operator command reference and design sheets. **Not reachable** has a static badge, terminal references with Copy buttons, and navigation links.
- **Pause spending** shows **Pause requested** for 1.5 seconds before the simulated confirmation. For a request that times out after 5 seconds, open **Pause timeout example** from the screen directory, then choose **Pause spending**. The result persists across navigation for the session.
- **Menu** opens the navigation in narrow windows. First run, deployment checks and **Controls and feedback** are reference screens.

## Test offline

With Node 24, run the tests directly from the repository root. They use Node’s TypeScript support and require no installed packages.

```sh
node --test --test-isolation=none --test-timeout=5000 --test-force-exit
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

See [BUILD-NOTES.md](BUILD-NOTES.md) for the board changes, audit findings and verification limits.

## License

Dual-licensed under [MIT](LICENSE-MIT) or [Apache-2.0](LICENSE-APACHE), at your option. Two exceptions keep their own licenses: the bundled DM Sans and DM Mono fonts, whose license files the build copies to `dist/fonts/`, and the `setup` icon, which is from Feather (MIT), as noted in `src/icons.ts`.
