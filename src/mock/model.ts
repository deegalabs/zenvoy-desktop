// Each route is an independent snapshot of the same testnet demonstration.
export const screens = {
  overview: "Spending overview",
  payment: "Paid and delivered",
  denied: "Payee mismatch",
  policy: "Policy & checks",
  setup: "Prepare your first payment",
  locked: "Not reachable",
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
// SHA-256 of JSON.stringify(policy), for comparison in this preview only.
export const policyHash = "bec5e43e6f98640956ef66b68587da3704880854e48d6c630142bb0bea240b5e";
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

export const pauseReason = "Owner action";
export const confirmationDelay = 1500;

export class MockService {
  #status: "Active" | "Pause requested" | "Paused" = "Active";

  get status() {
    return this.#status;
  }

  get reason() {
    return this.#status === "Active" ? null : pauseReason;
  }

  async pause() {
    if (this.#status !== "Active") return;
    this.#status = "Pause requested";
    await new Promise(resolve => setTimeout(resolve, confirmationDelay));
    this.#status = "Paused";
  }
}
