# Zenvoy402 desktop preview

A Tauri 2 mock of the operator panel for Zenvoy402. In the product, an agent can ask a local service to pay an HTTP 402 challenge with shielded Zcash. The operator controls the spending key and policy.

**Status: offline mock, sample data only. The native app has never been compiled.** What was checked is the frontend: its tests, its type check, its build and a manual pass in Firefox ([BUILD-NOTES.md](BUILD-NOTES.md)).

This preview runs entirely on sample testnet data. It never contacts a service, reads a wallet, executes a command or moves funds. It has no credential prompt. The request URL, address, policy hash, ledger, balances, service states and terminal examples are fixtures.

The Zenvoy402 wordmark, artwork and app icons use brand gold (`#F4B728`), replacing the earlier purple accent.

The pause button, payment history and policy view are a mock of a planned operator channel. The service does not yet provide this channel.

## Explore the mock

- Start at **Overview**. Open **Payments** for the full list or choose **View refusal** or **View payment** in Recent requests. **Policy & checks** shows the running policy fixture and its hash.
- Open **Documentation** for a sample purchase, first setup, spending rules, agent requests, troubleshooting and the command reference. In narrow windows, expand **Documentation topics**.
- Use **Mock data** to open **Preview states** for sample screens, problems, pauses and design sheets. **Not reachable** has a static badge.
- On **Not reachable**, **Open in terminal** simulates a terminal with the command typed but never run, and **Copy** copies the command. Opening a real terminal would require its own security review.
- **Pause spending** shows **Pause requested** for 1.5 seconds before the simulated confirmation. For a request that times out after 5 seconds, open **Pause timeout example** from the screen directory, then choose **Pause spending**. The result persists across navigation for the session.
- **Menu** opens the navigation in narrow windows. First run, deployment checks and **Controls and feedback** are reference screens.

## Checks

There is no CI workflow, so run these by hand before a pull request:

```sh
npm ci
npm test
npm run typecheck
npm run build
```

The tests alone need no installed packages and no network. With Node 24, run them directly from the repository root. They use Node’s TypeScript support.

```sh
node --test --test-isolation=none --test-timeout=5000 --test-force-exit
```

## Build and run

The native build has not been tried on any platform. It should need Node 24, npm, Rust with Cargo and the Tauri 2 system prerequisites for your platform (on Linux, WebKit2GTK 4.1), and then:

```sh
npm ci
npm run tauri build
```

If it succeeds, the executable is `src-tauri/target/release/zenvoy-desktop`, or `zenvoy-desktop.exe` on Windows, with the assets embedded. Installer generation is disabled.

`npm run build` compiles TypeScript and copies the styles, artwork, fonts and font licenses to `dist/`. The application uses native DOM elements, local assets and fragment navigation. It has no runtime npm dependencies.

See [BUILD-NOTES.md](BUILD-NOTES.md) for the board changes, audit findings and verification limits.

## Contributing and security

The commit rules, the pull request checklist and how AI use is disclosed: [CONTRIBUTING.md](CONTRIBUTING.md). To report a vulnerability: [SECURITY.md](SECURITY.md).

## Updates

News about Zenvoy402: [@Zenvoy402 on X](https://x.com/Zenvoy402).

## License

Dual-licensed under [MIT](LICENSE-MIT) or [Apache-2.0](LICENSE-APACHE), at your option. Two exceptions keep their own licenses: the bundled DM Sans and DM Mono fonts, whose license files the build copies to `dist/fonts/`, and the `setup` icon, which is from Feather (MIT), as noted in `src/icons.ts`.
