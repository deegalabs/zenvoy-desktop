// Each route is an independent snapshot of the same testnet demonstration.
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
  states: "Service and payment states",
  agent: "Agent API",
  terminal: "Operator CLI",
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

export const setupSteps = [
  ["Separate the accounts", "Use native Linux and separate agent and service users. Give the agent no path to root. WSL is excluded."],
  ["Back up the wallet", "Create the wallet and save the recovery words offline."],
  ["Set the first rule", "Choose a seller and pin its address."],
  ["Unlock and fund", "Unlock in the terminal and fund the wallet with test coins."],
  ["Try a paid request", "Check a success and a refusal."],
] as const;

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
