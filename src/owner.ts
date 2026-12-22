import { dial, icon, type Icon } from "./icons.ts";
import { commands, doctorAdvice, resumeAdvice } from "./mock/commands.ts";
import {
  budgetCharge, deploymentChecks, left, number, pauseReason, policy, policyHash, requests,
  screens, setupSteps, spent, walletBalance, zats,
} from "./mock/model.ts";
import { exampleResponse } from "./mock/states.ts";
import { panel, type Session } from "./shell.ts";
import {
  address, div, h, heading, label, link, meta, meter, more, p, span, table,
  tag, tile, title, track, wire,
} from "./ui.ts";

function hint(symbol: Icon, name: string, message: string, ...actions: Node[]) {
  return div("row hint", icon(symbol, 24),
    div("", h("h2", "", name), p(message, "small")), ...actions);
}

function requestLedger() {
  return table("Recent requests", ["Time · UTC", "Site", "Requested", "Decision", "Details"],
    requests.map(({ time, amount, decision, details }) => [
      span("mono small", time), policy.site, span("mono small", zats(amount)), tag(decision),
      details ? link(details, "", details === "denied" ? "View refusal" : "View payment", icon("chevron", 16))
        : span("small muted", "Delivered"),
    ]));
}

export function payments(session: Session) {
  return panel("payments", session,
    title(screens.payments, "Agent requests and guard decisions on testnet.", more("states", "Request states")),
    requestLedger());
}

export function overview(session: Session) {
  const description = {
    Active: "New requests can be paid if every policy check passes.",
    "Pause requested": "Waiting for the daemon to confirm the pause.",
    Paused: "The daemon refuses new payments. Approved payments can still complete.",
  }[session.service.status];
  const budget = h("section", "panel stack budget",
    div("split", div("label kicker", "Available to spend"), span("muted small", "Rolling 24 hours")),
    div("amt", number(left) + " ", h("small", "", "zats left")), meter(),
    div("split small muted", span("", zats(spent) + " counted"), span("", zats(policy.daily) + " cap")),
    div("split rule small", span("", "Per-call cap"), span("mono", zats(policy.perCall))),
    p("Each payment counts its price plus a " + zats(policy.feeCeiling) + " fee ceiling.", "small muted"));
  const wallet = h("section", "panel stack wallet",
    div("split", label("Wallet balance"), icon("wallet", 24)),
    div("", div("cap", zats(walletBalance)), p(walletBalance / 100_000_000 + " TAZ", "mono small muted")));
  return panel("overview", session,
    title(screens.overview, description, span("muted mono small", "Updated " + requests[0].time + " UTC")),
    div("grid balances", budget, wallet),
    hint("refused", "Payment refused · Payee mismatch",
      "The address from " + policy.site + " differs from the pin. Nothing was sent.",
      link("denied", "btn", "Review", icon("forward"))),
    div("split recent", heading("Recent requests"), more("states", "Request states")),
    requestLedger(), p("Pause blocks new requests. Approved payments can still complete. Resume in the operator terminal.", "small muted"));
}

export function setup(session: Session) {
  const instructions = h("section", "panel",
    h("h2", "label kicker", "Setup instructions"),
    div("steps", ...setupSteps.map(([name, detail], i) => track(String(i + 1), name, detail))));
  const example = h("section", "panel stack gap-20 example",
    tile("policy"), heading("Choose who can be paid"),
    p("Start with one allowlisted site. Ask the seller for the shielded address through a separate channel before you save the pin."),
    div("small", meta("Example site", policy.site), meta("Maximum per call", zats(policy.perCall)),
      meta("Rolling 24-hour cap", zats(policy.daily))),
    div("push", link("terminal", "btn primary", icon("terminal"), "Review operator commands")));
  return panel("setup", session,
    title(screens.setup, "Start with test coins. Complete each step in the operator terminal.", more("terminal", "Open setup guide")),
    div("grid instructions", instructions, example),
    hint("lock", "Keep secrets in the terminal",
      "The panel never asks for your passphrase or recovery words. Only the operator can set wallet rules."));
}

function rule(name: string, value: string) {
  return div("", label(name), div("mono", value));
}

export function policyChecks(session: Session) {
  return panel("policy", session,
    title(screens.policy, "Edit policy.toml as the service user, then check it in the terminal.", tag("Read only")),
    h("section", "panel",
      div("split", heading("Running policy"), more("terminal", "Operator commands")),
      div("grid rules", rule("Allowed site", policy.site), rule("Per-call cap", zats(policy.perCall)),
        rule("Rolling 24 hours", zats(policy.daily)), rule("Fee ceiling", zats(policy.feeCeiling))),
      div("rule row pin", icon("pin", 24), address("Full testnet pin")),
      div("row hash", h("b", "", "Policy hash"), h("code", "address", policyHash))),
    div("split checks wrap", heading("Deployment checks"),
      div("row wrap", label("Terminal only"), h("code", "accent", commands.doctor))),
    p(doctorAdvice, "small"),
    table("Deployment checks", ["Requirement", "What to verify", "Result"],
      deploymentChecks.map(([name, detail]) => [name, detail, tag("Not checked")])),
    hint("warning", "Root access still needs review",
      "Pause until you verify the agent cannot become root. These checks alone cannot establish isolation."));
}

function paymentRecord(row: typeof requests[number]) {
  return h("section", "panel stack gap-16",
    div("row", tile("record"), heading("Payment record")),
    div("small", address("Pinned payee · " + policy.site),
      meta("Network", "Zcash testnet"), meta("Fee ceiling", zats(policy.feeCeiling)),
      meta("Counted against budget", zats(budgetCharge(row)))),
    p("The daemon followed the operator’s policy. The panel can neither approve nor refund payments."),
    div("push", more("agent", "See what the agent receives")));
}

function refusalAdvice() {
  return h("section", "panel stack gap-20",
    div("row", tile("pin"), heading("Keep the pin in place")),
    p("Verify the address with the seller through a separate channel. The request could have been redirected."),
    p("Only the operator can change the pin in the terminal."),
    wire(exampleResponse.error, true), div("push", more("policy", "Review the saved rule")));
}

export function decision(screen: "payment" | "denied", session: Session) {
  const paid = screen === "payment";
  const row = paid ? requests[1] : requests[0];
  const outcome = paid ? "Approved" : "Refused";
  const summary = h("section", "panel split summary",
    div("stack", div("row", tag(outcome), label("Guard decision")),
      h("h1", "", screens[screen]),
      p(paid ? "The seller returned the report to the agent." : "Nothing was signed or sent. The budget is unchanged.")),
    div("amount", label(paid ? "Paid" : "Requested"),
      div("amt", number(row.amount) + " ", h("small", "", "zats"))));
  const history = h("section", "panel stack gap-20",
    heading("Decision history"),
    track(icon(paid ? "approved" : "refused"), outcome,
      paid ? "The guard approved this agent payment." : exampleResponse.error.code),
    div("small", meta("Time · UTC", row.time), meta("Site", policy.site),
      meta("Requested", zats(row.amount)), meta("Paid", zats(paid ? row.amount : 0))),
    div("push", more("payments", "All payments")));
  return panel(screen, session,
    div("split breadcrumb", link("overview", "link", icon("back", 16), "Overview"),
      span("mono small muted", row.time + " UTC  /  " + policy.site)),
    summary, div("grid record", history, paid ? paymentRecord(row) : refusalAdvice()));
}

function indicator(symbol: Icon) {
  return div("indicator", dial(), icon(symbol, 40));
}

export function unreachable(session: Session) {
  return panel("locked", session, h("section", "context",
    indicator("unknown"), div("label accent", "Local service  /  Testnet"), h("h1", "", screens.locked),
    p("The service may be stopped, locked or not configured. Check the cause on the service host.", "lead"),
    div("panel stack gap-16", div("split", label("Terminal only"), icon("terminal", 24)),
      div("command", "If the testnet service is locked", h("code", "", commands.unlock)),
      div("command", "If the foreground daemon is stopped", h("code", "", commands.run)),
      div("command", "If the wallet is not configured", h("code", "", commands.init)))));
}

export function paused(session: Session) {
  if (session.service.status === "Pause requested") {
    return panel("paused", session, h("section", "context",
      indicator("clock"), h("h1", "", session.service.status),
      p("Waiting for the daemon to confirm the pause.", "lead")));
  }
  return panel("paused", session, h("section", "context",
    indicator("paused"), div("label accent", (session.service.reason ?? pauseReason) + "  /  Testnet"),
    h("h1", "", screens.paused),
    p("The daemon refuses new payments. Payments approved before the pause can still complete.", "lead"),
    div("panel stack gap-16",
      div("split", heading("Resume in the operator terminal"), icon("terminal", 24)),
      p(resumeAdvice),
      div("command", label("Terminal only"), h("code", "", commands.resume))),
    div("row gap-24", link("overview", "btn primary", icon("refresh"), "Check status"), more("terminal", "Operator commands"))));
}
