// Display strings only. No command here is executable by the app.
const binary = "zenvoyd --dir /var/lib/zenvoy/testnet";
const service = `sudo -u zenvoy ${binary}`;

export const commands = {
  init: `${service} init`,
  run: `${service} run`,
  backup: `${service} backup`,
  policy: `${service} policy-check`,
  accept: `${service} policy-accept --sha256 <the sha256 above>`,
  address: `${service} address`,
  signal: "kill -USR1 <zenvoyd pid>",
  pause: `${service} pause --reason "<why>"`,
  resume: `${service} resume`,
  status: `${service} status`,
  export: `${service} ledger export`,
  ledger: `${service} ledger verify`,
  unlock: `sudo ${binary} unlock-service`,
  doctor: `sudo /usr/local/bin/${binary} doctor`,
  send: `${service} send --url https://<allowlisted-host>/<path> --to <pinned utest1…> --zats <n> --memo "<text>"`,
} as const;

export type Command = keyof typeof commands;
export const signalAdvice = "Send USR1 as the service’s OS user or root. Replace the PID placeholder with the running service’s process ID.";
export const doctorAdvice = "Keep the service running, since some checks need its socket. Run as root from the operator’s login, never through the agent. Use the absolute path of the installed binary. The path shown is an example. Unless the exit code is 0, isolation is not proven.";
export const resumeAdvice = "Stop the service first. Review the spending record. Resuming acknowledges all spending up to now, even payments the wallet has yet to show. Enter your passphrase in the terminal, then start the service, with run or with unlock-service.";
