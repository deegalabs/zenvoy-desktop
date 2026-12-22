// Display strings only. No command here is executable by the app.
export const commands = {
  unlock: "sudo zenvoyd unlock-service",
  resume: "zenvoyd resume",
  backup: "zenvoyd backup",
  doctor: "zenvoyd doctor",
} as const;

export const walletSetup = [
  "# Testnet · Service account · native Linux",
  "zenvoyd init",
  commands.backup,
  "",
  "# After saving the policy",
  "zenvoyd policy-check",
  "zenvoyd address",
  "",
  "# Start in the foreground",
  "zenvoyd run",
];

export const operations = [
  "zenvoyd status",
  "zenvoyd ledger verify",
  "",
  "# Stop new payments",
  "zenvoyd pause",
];

export const terminalOnly = [
  ["Resume", commands.resume],
  ["Policy edit", "zenvoyd policy-edit"],
  ["Send", "zenvoyd send"],
  ["Unlock", commands.unlock],
  ["Backup", commands.backup],
  ["Mnemonic", "zenvoyd mnemonic"],
  ["Deployment checks", commands.doctor],
] as const;
