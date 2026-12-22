// Display strings only. No command here is executable by the app.
export const commands = {
  init: "zenvoyd init",
  run: "zenvoyd run",
  backup: "zenvoyd backup",
  policy: "zenvoyd policy-check",
  address: "zenvoyd address",
  signal: "kill -USR1 <zenvoyd pid>",
  pause: 'zenvoyd pause --reason "<why>"',
  resume: "zenvoyd resume",
  status: "zenvoyd status",
  ledger: "zenvoyd ledger verify",
  unlock: "sudo zenvoyd --dir /var/lib/zenvoy/testnet unlock-service",
  doctor: "sudo /usr/local/bin/zenvoyd doctor",
  send: 'zenvoyd send --url https://<allowlisted-host>/<path> --to <pinned utest1…> --zats <n> --memo "<text>"',
} as const;

export const doctorAdvice = "Run as root from the operator’s login, never through the agent. Use the absolute path of the installed binary. The path shown is an example. Unless the exit code is 0, isolation is not proven.";
export const resumeAdvice = "Stop the daemon first. Run the resume command with your passphrase in the terminal, then start and unlock the daemon.";

export const walletSetup = [
  "# Testnet · Service account · native Linux",
  commands.init,
  commands.backup,
  "# Edit policy.toml as the service user, then check it",
  commands.policy,
  commands.address,
  "# Start in the foreground",
  commands.run,
];

export const operations = [
  "# Stop new payments · Daemon running",
  commands.signal,
  "# Daemon stopped only · Choose one operation",
  commands.pause,
  commands.resume,
  commands.status,
  commands.ledger,
];

export const terminalOnly = [
  ["Resume · daemon stopped only", commands.resume],
  ["Check policy.toml after editing", commands.policy],
  ["Recovery words", commands.backup],
  ["Unlock the testnet service", commands.unlock],
  ["Deployment checks · example path", commands.doctor],
  ["Manual send · reference only", commands.send],
] as const;
