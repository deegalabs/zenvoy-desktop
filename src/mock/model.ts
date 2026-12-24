import type { Command } from "./commands.ts";

// In reading order. Keep the original agent, states and terminal fragments.
export const topics = {
  docs: "What Zenvoy402 does",
  "first-payment": "Set up for the first time",
  rules: "Decide what can be spent",
  "read-panel": "Read the panel",
  pause: "Pause and resume",
  agent: "Connect an agent",
  states: "When something goes wrong",
  terms: "Words used here",
  terminal: "All commands",
} as const;

export type Topic = keyof typeof topics;
export const topicIds = Object.keys(topics) as Topic[];

export const screens = {
  overview: "Spending overview",
  payments: "Payments",
  payment: "Paid and delivered",
  denied: "Payee mismatch",
  policy: "Policy & checks",
  setup: "Prepare your first payment",
  locked: "Not reachable",
  paused: "Pause status",
  timeout: "Pause timeout example",
  ...topics,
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
  feeCeiling: 25_000,
} as const;

export const walletBalance = 9_850_000;
// SHA-256 of JSON.stringify(policy), for comparison in this preview only.
export const policyHash = "6aa333909bf3ebccb693c937307e1232deb98ec9ae6cd6dcc3747dc8e88cdb45";
export const requests = [
  { time: "17:03", amount: 50_000, decision: "Refused", details: "denied" },
  { time: "16:55", amount: 50_000, decision: "Paid", details: "payment" },
  { time: "15:28", amount: 50_000, decision: "Paid", details: null },
] as const;

export function budgetCharge(row: typeof requests[number]) {
  return row.decision === "Paid" ? row.amount + policy.feeCeiling : 0;
}

export const spent = requests.reduce((sum, row) => sum + budgetCharge(row), 0);
export const left = policy.daily - spent;
export const segmentSize = 10_000;

export function number(value: number) {
  return value.toLocaleString("en-US");
}

export function zats(value: number) {
  return number(value) + " zats";
}

export const deploymentChecks = [
  ["Native Linux host", "Exclude WSL."],
  ["Separate OS accounts", "Use different agent and service users."],
  ["No path to root", "Review privileges and Docker access."],
  ["Service files", "Prevent the agent from modifying the policy or ledger."],
] as const;

export const setupSteps: { name: string; detail: string; commands: Command[]; request?: boolean }[] = [
  {
    name: "Separate the accounts",
    detail: "Use native Linux. Give the agent its own account, separate from yours and the service’s. Block access to root, Docker, service logs and wallet files. WSL is outside the isolation claim.",
    commands: [],
  },
  {
    name: "Create the wallet",
    detail: "Use the owner terminal on the service host. Create a testnet wallet under the zenvoy account. Keep the passphrase out of agent prompts and logs.",
    commands: ["init"],
  },
  {
    name: "Back up the wallet",
    detail: "Write down the recovery words offline before adding funds. The app never asks for your passphrase or recovery words.",
    commands: ["backup"],
  },
  {
    name: "Set the first rule",
    detail: `Stop the service. Edit policy.toml in the terminal. Allow one site, such as ${policy.site}. Confirm the seller’s shielded address separately and save it as pay_to. The sample allows ${zats(policy.perCall)} per payment and ${zats(policy.daily)} per 24 hours, with a ${zats(policy.feeCeiling)} fee ceiling. Check the file.`,
    commands: ["policy"],
  },
  {
    name: "Accept the rule",
    detail: "Read the summary. If it matches your intent, replace the placeholder with the printed hash and enter your passphrase when asked. The service will refuse unaccepted changes.",
    commands: ["accept"],
  },
  {
    name: "Get your wallet address",
    detail: "Print your own testnet address. Keep the address beginning with utest1 for funding.",
    commands: ["address"],
  },
  {
    name: "Start the service",
    detail: "Start it one way: in the foreground with run, or as the installed systemd service with unlock-service. Both ask for your passphrase. Leave it running.",
    commands: ["run", "unlock"],
  },
  {
    name: "Fund with test coins",
    detail: "Request test ZEC from a testnet faucet using your wallet address. Wait for the wallet to sync and for spendable_notes to rise above zero.",
    commands: ["status"],
  },
  {
    name: "Try a paid request",
    detail: `Have the agent send a pay_and_fetch request to your local service for the allowed seller’s page. The example uses a ${zats(requests[1].amount)} report. In the demo, also test a changed payee address.`,
    request: true,
    commands: [],
  },
];

export const pauseReason = "Operator action";
export const confirmationDelay = 1500;
export const pauseTimeout = 5000;
export type ServiceStatus = "Active" | "Pause requested" | "Paused" | "Pause not confirmed";

export class MockService extends EventTarget {
  #status: ServiceStatus = "Active";

  get status() {
    return this.#status;
  }

  get reason() {
    return this.#status === "Active" ? null : pauseReason;
  }

  #update(status: ServiceStatus) {
    this.#status = status;
    this.dispatchEvent(new Event("change"));
  }

  async pause(outcome: "confirm" | "timeout" = "confirm") {
    if (this.#status !== "Active") return;
    this.#update("Pause requested");
    const delay = outcome === "confirm" ? confirmationDelay : pauseTimeout;
    await new Promise(resolve => setTimeout(resolve, delay));
    this.#update(outcome === "confirm" ? "Paused" : "Pause not confirmed");
  }
}
