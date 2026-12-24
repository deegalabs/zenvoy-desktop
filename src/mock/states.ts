import { signalAdvice, type Command } from "./commands.ts";
import { pauseTimeout, policy } from "./model.ts";

export const states: { symptom: string; advice: string; command?: Command }[] = [
  { symptom: "The service is still loading", advice: "The service is checking the ledger. Wait for verification before relying on totals." },
  { symptom: "The payments list is empty", advice: "There are no requests yet. Use test coins for the first paid page." },
  { symptom: "The panel cannot reach the service", advice: "The service may be stopped, locked or unconfigured. Check the host. Start a stopped service in the terminal, or create a wallet if none exists.", command: "status" },
  { symptom: "The panel lost its connection", advice: "The panel lost contact. Spending may continue. If you need to stop it, signal the running service as described below." },
  { symptom: "The panel says “Pause not confirmed”", advice: `No reply arrived within ${pauseTimeout / 1000} seconds. Spending may continue. ${signalAdvice}`, command: "signal" },
  { symptom: "Spending is paused", advice: "New requests are blocked. Earlier approvals may still complete. Check why spending stopped and review the ledger before resuming in the terminal." },
  { symptom: "A payment is still pending", advice: "The service is waiting for the seller. Wait for this request to finish. Do not start another payment." },
  { symptom: "You cannot tell whether the payment went through", advice: "A lost reply can hide a payment, even without a transaction ID. Never pay again. Ask the owner to check the wallet and spending record." },
  { symptom: "You paid but the page never arrived", advice: "The payment went through but the page did not arrive. It still counts against the limit. Check the transaction ID with the seller." },
  { symptom: "The service refused the request", advice: "The service stopped before signing. Nothing was sent. Check the rule that blocked the request." },
];

export const diagnostics = [
  ["Site outside allowlist", "Keep the site blocked unless you independently approve the seller."],
  ["Payee mismatch", "Keep the pin. Verify the full address directly with the seller."],
  ["Price above cap", "No funds sent. Check the seller’s price before changing a rule."],
  ["Daily budget exhausted", "Wait for spending capacity to return. Preserve the ledger."],
  ["Spending paused", "Check why the operator paused payments. Resume only in the terminal."],
  ["Ledger check failed", "New sends stay blocked. Verify the original ledger in the operator terminal."],
] as const;

// The agent only sees these fixtures. Never derive its response from diagnostics.
const message = "payment refused by the operator's spending policy";
export const refusals = [
  { code: "payee_mismatch", message },
  { code: "budget_exhausted", message },
  { code: "paused", message: "the request was refused by the operator's policy" },
] as const;

export const exampleRequest = {
  id: 7,
  method: "pay_and_fetch",
  params: { url: `https://${policy.site}/report`, method: "GET" },
} as const;

export const exampleResponse = {
  id: exampleRequest.id,
  ok: false,
  error: { ...refusals[0], retryable: false, owner_action: true },
} as const;

export const apiErrors = [
  ["not_accepted", "Retry the same request before the payment expires if retryable is true. Otherwise, ask the operator to check delivery."],
  ["fetch_failed", "A payment may already have been sent. Check the original request first."],
  ["busy", "Wait. Keep one request in flight."],
  ["too_many_requests", "Back off. Avoid a retry loop."],
  ["invalid_request", "Check the method and parameters before sending a corrected request."],
] as const;
