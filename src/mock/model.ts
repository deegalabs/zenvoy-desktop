// Each route is an independent snapshot of the same testnet demonstration.
export const screens = {
  overview: "Spending overview",
  payment: "Paid and delivered",
  denied: "Payee mismatch",
  policy: "Policy & checks",
  setup: "Prepare your first payment",
  locked: "Wallet locked",
  paused: "Spending paused",
  states: "Service and payment states",
  agent: "Agent API",
  terminal: "Owner CLI",
  brand: "Brand foundations",
  components: "Controls and feedback",
} as const;

export type Screen = keyof typeof screens;

export function screenFromHash(hash: string): Screen {
  const id = hash.slice(1);
  return Object.hasOwn(screens, id) ? id as Screen : "overview";
}

export const policy = {
  site: "api.example.com",
  pin: "utest1dqfv7z0xsgy85x4849h0mkvvwfflaasa2v2yk79tqjvez6ftk7m0u7dj7g3k9kmwjtjytpghf8xu0ztn9j4q5sqkpvdmj3mt573p3yhdq583dcn0a75ltkcn95jfd9ut27ss8v7a8hm",
  perCall: 60_000,
  daily: 300_000,
} as const;

export const walletBalance = 9_850_000;
export const manualPreview = 25_000;
export const requests = [
  { time: "17:03", amount: 50_000, decision: "Refused", details: "denied" },
  { time: "16:55", amount: 50_000, decision: "Paid", details: "payment" },
  { time: "15:28", amount: 50_000, decision: "Paid", details: null },
] as const;

export const spent = requests.reduce((sum, row) =>
  row.decision === "Paid" ? sum + row.amount : sum, 0);
export const left = policy.daily - spent;
export const segmentSize = 10_000;

export function number(value: number) {
  return value.toLocaleString("en-US");
}

export function zats(value: number) {
  return number(value) + " zats";
}

export function validCap(input: string) {
  return /^[1-9][0-9]*$/.test(input);
}

export const deploymentChecks = [
  ["Native Linux host", "WSL excluded", "Pass"],
  ["Separate OS accounts", "Agent and service users differ", "Pass"],
  ["No path to root", "Review privileges and Docker access", "Not checked"],
  ["Service files", "Agent cannot modify policy or ledger", "Pass"],
] as const;

export const setupSteps = [
  ["Separate the accounts", "Native Linux, separate agent and service users. No path to root for the agent. WSL is excluded."],
  ["Back up the wallet", "Wallet created. Recovery words saved offline."],
  ["Set the first rule", "Choose a seller and pin its address."],
  ["Unlock and fund", "Enter the passphrase in the terminal and send test coins."],
  ["Try a paid request", "Check a success and a refusal."],
] as const;
export const currentStep = 3;

export const history = {
  payment: [
    ["HTTP 402 received", "The site and the pinned address matched.", "check"],
    ["Policy approved", zats(requests[1].amount) + " fit both the per-call cap and remaining daily budget.", "check"],
    ["Shielded payment sent", "The daemon signed and broadcast the payment. It cannot be recalled.", "check"],
    ["Content delivered", "The agent received the paid response.", "check"],
  ],
  denied: [
    ["HTTP 402 received", "The requested site is on the allowlist.", "check"],
    ["Address check failed", "The requested address differs from the pinned address.", "refused"],
    ["Spending checks skipped", "No amount was reserved.", "minus"],
    ["Stopped before signing", "The agent received a refusal.", "minus"],
  ],
} as const;

export const serviceExamples = {
  locked: {
    context: "Service restarted",
    description: "The daemon needs your passphrase after each restart. New requests are refused and won’t be queued.",
    action: "Unlock in the owner terminal",
    instruction: "Run the unlock command on the service host. Enter the passphrase there. The panel never asks for it.",
    command: "sudo zenvoyd unlock-service",
  },
  paused: {
    context: "Owner action",
    description: "The daemon refuses new payments. Payments approved before the pause can still complete.",
    action: "Resume in the owner terminal",
    instruction: "Use your passphrase in the terminal, then restart and unlock the daemon. Your existing rules still apply.",
    command: "zenvoyd resume",
  },
} as const;
