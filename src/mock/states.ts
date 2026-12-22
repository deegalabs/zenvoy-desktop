import { signalAdvice } from "./commands.ts";
import { pauseTimeout, policy, type Screen } from "./model.ts";

export const states = [
  ["Loading service", "Checking the ledger", "Waiting for zenvoyd to verify the spending record. Totals are unavailable.", "View setup steps", "setup"],
  ["Empty", "No requests yet", "The service is ready. Use test coins for the first paid request.", "View agent guide", "agent"],
  ["Error", "Connection lost", "The daemon may still be spending. Pause on the service host if needed.", "Open pause guide", "terminal"],
  ["Pause not confirmed", "The daemon may still be spending", `No confirmation after ${pauseTimeout / 1000} seconds. ${signalAdvice}`, "View timeout example", "timeout"],
  ["Paused", "New payments blocked", "Approved payments can still complete. Resume in the operator terminal.", "Review pause", "paused"],
  ["Not reachable", "Service unavailable", "The service may be stopped, locked or not configured.", "View service state", "locked"],
  ["Pending", "Waiting for the seller", "50,000 zats were sent. Wait for the response. Do not pay again.", "View delivery guidance", "agent"],
  ["Unknown outcome", "Send status unknown", "The service stopped responding. Check whether 50,000 zats left the wallet. Do not resend.", "Review ledger commands", "terminal"],
  ["No content", "Paid without delivery", "The payment counts against your budget. Contact the seller before trying again.", "Review payment history", "payments"],
  ["Refused", "No funds sent", "The daemon stopped the request before signing. Review the operator diagnostics.", "Inspect refusal", "denied"],
] as const satisfies readonly [string, string, string, string, Screen][];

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
