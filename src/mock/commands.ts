// Display strings only. No command here is executable by the app.
const daemon = "zenvoyd --dir /var/lib/zenvoy/testnet";
const service = `sudo -u zenvoy ${daemon}`;

export const commands = {
  init: `${service} init`,
  run: `${service} run`,
  backup: `${service} backup`,
  policy: `${service} policy-check`,
  address: `${service} address`,
  signal: "kill -USR1 <zenvoyd pid>",
  pause: `${service} pause --reason "<why>"`,
  resume: `${service} resume`,
  status: `${service} status`,
  ledger: `${service} ledger verify`,
  unlock: `sudo ${daemon} unlock-service`,
  doctor: `sudo /usr/local/bin/${daemon} doctor`,
  send: `${service} send --url https://<allowlisted-host>/<path> --to <pinned utest1…> --zats <n> --memo "<text>"`,
} as const;

export const signalAdvice = "The USR1 signal must be sent by the daemon's OS user or root.";
export const doctorAdvice = "Run as root from the operator’s login, never through the agent. Use the absolute path of the installed binary. The path shown is an example. Unless the exit code is 0, isolation is not proven.";
export const resumeAdvice = "Stop the daemon first. Run the resume command with your passphrase in the terminal, then start and unlock the daemon.";

export const walletSetup = [
  "# Testnet · Service account · native Linux",
  commands.init,
  commands.backup,
  "# Edit the service’s policy.toml, then check it",
  commands.policy,
  commands.address,
  "# Start in the foreground",
  commands.run,
];

export const operations = [
  "# Stop new payments · Daemon running",
  commands.signal,
  "# Daemon running or stopped · No ledger lock or passphrase required",
  commands.status,
  "# Daemon stopped only · Choose one operation",
  commands.pause,
  commands.resume,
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
