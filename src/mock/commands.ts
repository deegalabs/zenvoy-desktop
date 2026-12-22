// Display strings only. No command here is executable by the app.
export const commands = {
  unlock: "sudo zenvoyd unlock-service",
  resume: "zenvoyd resume",
  backup: "zenvoyd backup",
  doctor: "zenvoyd doctor",
} as const;
