import { dial, icon, type Icon } from "./icons.ts";
import { commands, signalAdvice, doctorAdvice, resumeAdvice } from "./mock/commands.ts";
import {
  budgetCharge, deploymentChecks, left, number, pauseTimeout, policy, policyHash, requests,
  screens, setupSteps, spent, walletBalance, zats,
} from "./mock/model.ts";
import { exampleResponse } from "./mock/states.ts";
import { panel, watchStatus, type Session } from "./shell.ts";
import {
  address, button, command, commandText, copyable, div, h, heading, label, link, meta, meter, modal, more, p, span, table,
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
    title(screens.payments, "Agent requests and guard decisions on testnet.", more("states", "When something goes wrong")),
    requestLedger());
}

export function overview(session: Session) {
  const description = p("");
  watchStatus(session, status => {
    description.textContent = {
      Active: "New requests can be paid if every policy check passes.",
      "Pause requested": "Waiting for the service to confirm the pause.",
      "Pause not confirmed": "The service may still be spending. Review the pause instructions.",
      Paused: "The service refuses new payments. Approved payments can still complete.",
    }[status];
  });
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
    div("split recent", heading("Recent requests"), more("states", "When something goes wrong")),
    requestLedger(), p("Pause blocks new requests. Approved payments can still complete. Resume in the operator terminal.", "small muted"));
}

export function setup(session: Session) {
  const instructions = h("section", "panel",
    h("h2", "label kicker", "Setup checklist"),
    h("ol", "steps", ...setupSteps.map(({ name }, i) =>
      h("li", "track", span("num", String(i + 1)), h("b", "", name)))));
  const example = h("section", "panel stack gap-20 example",
    tile("policy"), heading("Choose who can be paid"),
    p("Ask the seller for the full shielded address through a separate channel. Save it as the pin for the site. Use native Linux with separate agent and service accounts. WSL is outside the isolation claim."),
    div("small", meta("Example site", policy.site), meta("Maximum per call", zats(policy.perCall)),
      meta("Rolling 24-hour cap", zats(policy.daily)), meta("Fee ceiling", zats(policy.feeCeiling))),
    div("push", link("first-payment", "btn primary", icon("docs"), "Open setup guide")));
  return panel("setup", session,
    title(screens.setup, "Use this checklist on testnet. The setup guide includes the commands.", more("docs", "What Zenvoy402 does")),
    div("grid instructions", instructions, example),
    hint("lock", "Keep secrets in the terminal",
      "The panel never asks for your passphrase or recovery words. Only the operator can set wallet rules."));
}

function rule(name: string, value: string) {
  return div("", label(name), div("mono", value));
}

export function policyChecks(session: Session) {
  return panel("policy", session,
    title(screens.policy, "Stop the service. Edit, check and accept policy.toml in the terminal.", tag("Read only")),
    h("section", "panel",
      div("split", heading("Running policy"), more("terminal", "All commands")),
      div("grid rules", rule("Allowed site", policy.site), rule("Per-call cap", zats(policy.perCall)),
        rule("Rolling 24 hours", zats(policy.daily)), rule("Fee ceiling", zats(policy.feeCeiling))),
      div("rule row pin", icon("pin", 24), address("Full testnet pin")),
      div("row hash", h("b", "", "Policy hash"), copyable(h("code", "address", policyHash), "policy hash"))),
    div("split checks wrap", heading("Deployment checks"),
      div("row wrap", label("Terminal only"), command(commands.doctor, "accent"))),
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
    p("The service followed the operator’s policy. The panel can neither approve nor refund payments."),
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
  const dialog = modal("terminal-preview", "Terminal preview");
  const terminal = div("console");
  const notice = p("Preview. The app would open your terminal with this command typed. You check it, press Enter and type any password there. The app never sees it.");
  notice.id = "terminal-notice";
  dialog.setAttribute("aria-describedby", notice.id);
  dialog.append(terminal, notice);

  function example(condition: string, text: string) {
    const open = button("btn primary", icon("terminal"), "Open in terminal");
    open.setAttribute("aria-haspopup", "dialog");
    open.onclick = () => {
      terminal.replaceChildren(commandText(text));
      // Native dialog dismissal restores the element focused at showModal().
      open.focus();
      dialog.showModal();
    };
    return div("stack gap-8", h("b", "", condition), copyable(commandText(text), "command", open));
  }

  return panel("locked", session, h("section", "context",
    indicator("unknown"), div("label accent", "Local service  /  Testnet"), h("h1", "", screens.locked),
    p("The service may be stopped, locked or not configured. Check the cause on the service host.", "lead"),
    div("panel stack gap-16",
      example("If the testnet service is locked", commands.unlock),
      example("If the foreground service is stopped", commands.run),
      example("If the wallet is not configured", commands.init))), dialog);
}

export function paused(screen: "paused" | "timeout", session: Session) {
  const symbol = div("");
  const headingText = h("h1", "");
  const description = p("", "lead");
  const instructions = div("stack pause-instructions");
  const context = div("label accent", "Local service  /  Testnet");
  watchStatus(session, status => {
    const timeoutExample = screen === "timeout";
    const messages = {
      Active: [timeoutExample ? screens.timeout : "Spending active", timeoutExample
        ? "Choose Pause spending to simulate a request that receives no confirmation."
        : "No pause has been requested. Choose Pause spending to request a pause.", "active"],
      "Pause requested": [status, "Waiting for the service to confirm the pause.", "clock"],
      "Pause not confirmed": [status, `No confirmation after ${pauseTimeout / 1000} seconds. The service may still be spending.`, "warning"],
      Paused: ["Spending paused", "New payments are blocked. Payments approved before the pause can still complete.", "paused"],
    } as const satisfies Record<typeof status, readonly [string, string, Icon]>;
    const [name, detail, glyph] = messages[status];
    symbol.replaceChildren(indicator(glyph));
    headingText.textContent = name;
    description.textContent = detail;
    if (status === "Pause not confirmed") {
      instructions.append(div("panel stack gap-16",
        heading("Pause on the service host"),
        p(signalAdvice),
        div("command", label("Terminal only"), command(commands.signal))));
    } else if (status === "Paused") {
      context.textContent = session.service.reason + "  /  Testnet";
      instructions.append(div("panel stack gap-16",
        div("split", heading("Resume in the operator terminal"), icon("terminal", 24)),
        p(resumeAdvice), div("command", label("Terminal only"), command(commands.resume))));
    }
  });
  return panel(screen, session, h("section", "context",
    symbol, context, headingText, description, instructions,
    div("row gap-24 wrap", link("overview", "btn primary", icon("refresh"), "Check status"), more("terminal", "All commands"))));
}
