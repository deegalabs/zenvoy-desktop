import { icon } from "./icons.ts";
import { commands, doctorAdvice, resumeAdvice, signalAdvice, type Command } from "./mock/commands.ts";
import {
  budgetCharge, left, policy, requests, segmentSize, setupSteps, spent, topicIds, topics, walletBalance, zats, type Topic,
} from "./mock/model.ts";
import { apiErrors, diagnostics, exampleRequest, exampleResponse, refusals, states } from "./mock/states.ts";
import { panel, type Session } from "./shell.ts";
import { command, div, h, heading, label, link, p, span, wire } from "./ui.ts";

const price = zats(requests[1].amount);
const charge = zats(budgetCharge(requests[1]));
const fee = zats(policy.feeCeiling);
const cap = zats(policy.daily);
const perCall = zats(policy.perCall);
const terminalOnly = "Only the owner can resume spending, change the rules, start the service, back up the wallet or send funds manually. These actions happen in the terminal. The app never asks for your passphrase or recovery words.";

function example(key: Command) {
  return command(commands[key], "cmd");
}

function step(name: string, detail: string, ...body: Node[]) {
  return h("li", "", heading(name), p(detail), ...body);
}

function topic(when: string, result: string, ...steps: Node[]) {
  return {
    when,
    steps: h("ol", "guide-steps", ...steps),
    result: div("guide-result", heading("What to expect"), p(result)),
  };
}

function purchase() {
  const arrow = (from: string, to: string, text: string, side: string, reverse = false) =>
    div("transfer " + side + (reverse ? " reverse" : ""), span("sr-only", from + " to " + to + ". "), span("transfer-label", text),
      div("row arrow", icon(reverse ? "back" : "forward", 16)));
  return h("figure", "purchase",
    h("figcaption", "label", "One report from " + policy.site),
    div("sequence",
      h("b", "", "Agent"), h("b", "", "Service"), h("b", "", "Site"),
      arrow("Agent", "Service", "Start · Ask for report", "left"),
      arrow("Service", "Site", "Request page", "right"),
      arrow("Site", "Service", "402 · " + price, "right", true),
      arrow("Service", "Site", "Pay and show proof", "right"),
      arrow("Site", "Service", "Return report", "right", true),
      arrow("Service", "Agent", "End · Deliver report", "left", true)));
}

function introduction() {
  return topic("Start here to see how an agent buys a report and when the service says no.",
    `The agent gets the report and a transaction ID. The ledger counts ${price} plus the ${fee} fee ceiling, or ${charge} in all. A refused request counts zero.`,
    step("Follow a purchase",
      "Zenvoy402 is a local service that pays for web pages with shielded Zcash on testnet. You set the rules as owner, and the service checks each request without giving the agent the spending key.",
      purchase()),
    step("Ask for the report",
      `The agent asks for ${exampleRequest.params.url}. The service checks that you allow ${policy.site}, then calls the site. The site replies with HTTP 402, a request for ${price} and a payment address.`),
    step("Check the rules and pay",
      `The address matches the one you saved. The price fits your ${perCall} limit per payment. The price plus the full fee ceiling of ${fee} fits within your ${cap} limit for the last 24 hours. The service pays, then asks again with proof. The site sends the report back through the service to the agent.`),
    step("See what would stop the purchase",
      "The service refuses unlisted sites, changed addresses and prices above your cap. It also refuses fees above the ceiling and purchases that would exceed the budget. In the sample refusal the address changed. The service signed nothing and sent nothing."),
    step("Know what this version can do",
      "Testnet only. Test coins have no value. This offline preview uses sample data. It never reads a wallet, runs a command or moves funds. The pause button simulates a pause.",
      p(terminalOnly), p("ZenvoyPay is a separate product.")));
}

function firstPayment() {
  return topic("Use this guide for a first testnet purchase after installing the service.",
    "A successful demo returns HTTP 200, the page and a transaction ID (txid). The changed address returns payee_mismatch without a payment.",
    ...setupSteps.map(item => step(item.name, item.detail, ...item.commands.map(example),
      ...(item.request ? [json("Sample request", exampleRequest)] : []))));
}

function rules() {
  function rule(name: string, detail: string, pass: string, refusal: string) {
    return step(name, detail,
      h("p", "verdict", h("b", "", "Passes. "), pass),
      h("p", "verdict", h("b", "", "Refused. "), refusal));
  }
  return topic("Use these checks to decide which sites the agent may pay and how much it may spend.",
    "The service starts with the accepted rules. It refuses to start with unaccepted changes. The agent can spend the whole allowance, so choose limits you can afford.",
    rule("Choose allowed sites", "The list starts empty. Allow a domain and narrow access by path or method if needed.",
      `A GET for /report on the allowed site ${policy.site}.`, "The same request on a site outside the list."),
    rule("Save the payee address", "Confirm the full shielded address through a separate channel. Save it as pay_to. This is the pin.",
      "The seller’s payTo matches the pin exactly.", "The site is allowed but asks for a different address. Keep the pin."),
    rule("Limit each payment", `Set the price cap for a seller with max_price_zats. The overall limit per payment is max_per_call_zats, here ${perCall}.`,
      `A ${price} report within both caps.`, `A price above ${perCall}, even with room in the daily budget.`),
    rule("Limit the last 24 hours", `daily_budget_zats covers a rolling 24 hours across sellers. Each purchase counts its price plus the full fee ceiling. Splitting notes also uses this budget.`,
      `With ${zats(left)} left under the ${cap} cap, the ${charge} charge fits.`, `The same purchase with less than ${charge} left.`),
    rule("Set the fee ceiling", "max_fee_zats limits the network fee on one transaction.",
      `A fee at or below ${fee}.`, `A fee above ${fee}, even for a cheap page.`),
    step("Check the change", "Stop the service. Edit policy.toml in the owner terminal and check the summary.", example("policy")),
    step("Accept and restart", "If the summary is right, substitute the printed hash. Enter your passphrase when asked. Start it one way: in the foreground with run, or as the installed systemd service with unlock-service. Both ask for your passphrase.",
      example("accept"), example("run"), example("unlock")));
}

function readPanel() {
  return topic("Use the panel to tell how much the agent can still spend and whether it can pay now.",
    `Two purchases count ${zats(spent)} in total. The refused request leaves ${zats(left)} available under the rolling limit.`,
    step("Read the service bar",
      "Active means a request can be paid if it passes every check. Paused blocks new requests, though earlier approvals can finish. Not reachable means the panel cannot contact the service. It might be locked, stopped or unconfigured.",
      p("Pause requested means the service has yet to confirm. Pause not confirmed means the wait timed out. Spending may continue.")),
    step("Work out what is left",
      `Available to spend is the ${cap} cap minus the amount counted in the last 24 hours. Each filled segment represents ${zats(segmentSize)}. Capacity returns as spending falls outside that window.`),
    step("Check what counted",
      `The per-call cap of ${perCall} limits the price. Each paid report counts ${price} plus the ${fee} fee ceiling. That makes ${charge} per report, even when the actual fee is lower.`),
    step("Compare the wallet balance",
      `The wallet holds ${zats(walletBalance)} in test funds. The panel shows the same amount as ${walletBalance / 100_000_000} TAZ. This is separate from the allowance. A large balance never raises a spending limit. Wait for the service to verify the ledger before reading totals.`),
    step("Read a request",
      "Time is in UTC. Requested is the seller’s price. Approved means the rules allowed payment. Paid means funds were sent. Delivered means the site returned the page. Refused means nothing was sent. If the outcome is unknown, never pay again."));
}

function pause() {
  return topic("Use a pause to block new requests while you check spending.",
    'After a confirmed pause, status shows "paused": true. A restart keeps the pause in place. After you resume, start the service, then check status again.',
    step("Pause the running service",
      "In the preview, Pause spending only simulates the request. On the host, use the terminal. " + signalAdvice, example("signal")),
    step("Check for confirmation",
      "Pause requested is not confirmation. If the preview gets no reply in five seconds, it shows Pause not confirmed. Spending may continue. Check status on the host.",
      example("status"), p("Once paused, the service refuses new pay_and_fetch calls, even for free pages. A payment approved before the pause can still go through.")),
    step("If the service is already stopped",
      "To pause it while stopped, give a reason and enter your passphrase. Skip this step if the pause is already in place.", example("pause")),
    step("Review spending before you resume",
      "Stop the foreground service with Ctrl+C. Check the ledger for unexpected spending. The service can pause itself if it sees spending it did not approve. Never pay again if an outcome is unknown.", example("export")),
    step("Resume in the owner terminal", resumeAdvice + " The agent cannot resume.", example("resume"), example("run"), example("unlock")));
}

function json(name: string, value: object) {
  return div("console", div("row console-title", icon("code"), name), h("pre", "", JSON.stringify(value)));
}

function agent() {
  return topic("Use the local API when an agent needs a page that may cost test coins.",
    "For the sample refusal, the agent receives payee_mismatch and the exact message shown above. It stops and involves the owner. No funds move.",
    step("Check the local service",
      "Use the Python or TypeScript SDK, or run the Node.js MCP adapter on the host with the service socket. Call status without parameters (zenvoy_status in MCP). Check network, synced, paused, spendable_notes and features.",
      p("For a price preview, send dry_run set to true only if features lists it. Older services could ignore the flag and pay. A supported preview contacts the seller and reserves nothing.")),
    step("Ask for a page",
      "Send one JSON object per line on the local socket. Use method, params and an optional id that comes back in the reply. Use an HTTPS domain without an explicit port. Leave the body empty for GET and HEAD. This request can pay.",
      json("Request", exampleRequest)),
    step("Read the result",
      "When ok is true, result includes status, content_type, body_base64 and payment. Decode the page and keep the payment reference. A payment includes txid, amount_zats and settlement_success. If no payment was needed, payment is null."),
    step("Stop on a refusal",
      "When ok is false, read error. Forward the code and message unchanged. Never guess or expose a rule. If owner_action is true or the code is unfamiliar, ask the owner.",
      json("Refused response", exampleResponse)),
    step("Avoid a second payment",
      "If the reply is lost or the outcome is unknown, never pay again. A missing txid does not prove that no payment went through. Ask the owner to check.",
      p("Retry only when retryable is true. A pending payment can be reused before expiry for the same method, URL, payee and body bytes. After expiry another request could pay again."),
      ...apiErrors.map(([code, detail]) => div("api-row rule", h("code", "", code), p(detail, "small")))));
}

function problems() {
  return topic("Match the symptom to what happened before you decide whether to try again.",
    "A refusal leaves the budget unchanged. A payment without a page still counts. If the outcome is unknown, stop and have the owner check the original payment.",
    ...states.map(({ symptom, advice, command }) => step(symptom, advice, ...(command ? [example(command)] : []))),
    step("Identify the cause of a refusal",
      "Only the owner should see the rule details. If the ledger check failed, stop the service and verify the original record in the terminal.",
      example("ledger"),
      ...diagnostics.map(([name, detail]) => div("diagnosis rule", h("b", "", name), p(detail)))),
    step("Keep the agent’s reply intact",
      "Forward the exact code and message. A pause can block the request before the service contacts the seller. Never infer the code from the owner’s diagnosis.",
      ...refusals.map(item => wire(item))));
}

function terms() {
  return topic("Use these words to read a price, a spending rule or a payment record.",
    "In the sample purchase, the service checks the payee against the pin and records the price and fee allowance in the ledger.",
    step("Zats", "Small units of Zcash. One ZEC equals 100,000,000 zats. The sample report costs " + price + "."),
    step("Payee", "The recipient of a payment. The seller supplies the address where it wants to be paid."),
    step("Pin", "The payee address you verified independently and saved for the site. The address in the payment request must match it exactly."),
    step("Ledger", "The service’s spending record. It includes funds set aside for payments in progress."),
    step("Testnet", "The Zcash network used here for testing. Its coins have no value."));
}

function reference() {
  function entry(key: Command, name: string, detail: string) {
    return div("entry", h("h3", "", name), p(detail), example(key));
  }
  return topic("Choose a command for the state of your testnet service and run it in the owner terminal.",
    "Copy takes the whole example. Replace placeholders before running it. The preview runs nothing and shows no live results.",
    step("Service running", "Use the service host. The zenvoy account owns the testnet directory.",
      entry("signal", "Pause new requests", signalAdvice + " Earlier approvals can still complete. Check status for confirmation."),
      entry("doctor", "Check the installation", doctorAdvice + " Check every unverified condition yourself. WSL is outside the isolation claim.")),
    step("Service stopped", "Use these setup commands before starting the service. Choose only the operation you need. Pause by reason, resume, manual sends and ledger commands need a stopped service because the running service holds the ledger.",
      entry("init", "Create the wallet", "Initialize a new testnet wallet under the service account before funding it."),
      entry("backup", "Back up the wallet", "Record the recovery words offline before funding. Keep them out of agent logs and prompts."),
      entry("policy", "Check the rules", "After editing policy.toml, review the printed summary and hash. Checking alone leaves changes unaccepted."),
      entry("accept", "Accept the rules", "If the summary matches your intent, substitute the printed hash and enter your passphrase. Unaccepted changes prevent startup."),
      entry("address", "Print the funding address", "Use the wallet’s utest1 address to receive test ZEC. Wait for confirmed, spendable notes."),
      entry("run", "Start in the foreground", "Start the service with the accepted rules. Leave the terminal open. Ctrl+C stops it."),
      entry("unlock", "Start the installed service", "Starts the systemd service and hands it your passphrase once. Use it instead of run when the service is installed on the host. Run it in an administrator terminal."),
      entry("pause", "Pause with a reason", "Replace the reason and enter your passphrase. The pause survives a restart."),
      entry("export", "Review spending", "Read the ledger for this wallet before resuming. Check for spending you did not approve."),
      entry("ledger", "Verify the ledger", "Check the original spending record. A failed check blocks new sends. Preserve the ledger."),
      entry("resume", "Resume spending", resumeAdvice),
      entry("send", "Send test funds manually", "Owner only. Supply the allowed HTTPS URL, pinned testnet address, amount in zats and memo. Never repeat a payment with an unknown outcome.")),
    step("Any time", "Status works whether the service is running or stopped.",
      entry("status", "Check status", 'No passphrase or ledger lock is required. Look for "paused": true to confirm a pause.')),
    p(terminalOnly));
}

const pages = {
  docs: introduction, "first-payment": firstPayment, rules, "read-panel": readPanel,
  pause, agent, states: problems, terms, terminal: reference,
} satisfies Record<Topic, typeof introduction>;

function contents(current: Topic) {
  const nav = h("nav", "stack");
  nav.setAttribute("aria-label", "Documentation topics");
  for (const id of topicIds) {
    const item = link(id, "", topics[id]);
    if (id === current) item.setAttribute("aria-current", "page");
    nav.append(item);
  }
  return h("details", "topics",
    h("summary", "split", "Documentation topics", icon("down")), label("Topics"), nav);
}

function neighbors(index: number) {
  const nav = h("nav", "neighbors rule");
  nav.setAttribute("aria-label", "Adjacent topics");
  const previous = topicIds[index - 1];
  const next = topicIds[index + 1];
  if (previous) nav.append(link(previous, "", span("row", icon("back"), "Previous"), topics[previous]));
  if (next) nav.append(link(next, "next", span("row", "Next", icon("forward")), topics[next]));
  return nav;
}

export function guide(current: Topic, session: Session) {
  const { when, steps, result } = pages[current]();
  const index = topicIds.indexOf(current);
  return panel(current, session, div("reader",
    contents(current),
    h("article", "",
      div("label", `Documentation  /  ${index + 1} of ${topicIds.length}`),
      h("h1", "", topics[current]), p(when, "lead"), steps, result, neighbors(index))));
}
