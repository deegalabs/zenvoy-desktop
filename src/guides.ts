import { icon, type Icon } from "./icons.ts";
import { commands, operations, terminalOnly, walletSetup } from "./mock/commands.ts";
import { screens } from "./mock/model.ts";
import { apiErrors, diagnostics, exampleRequest, exampleResponse, refusals, states } from "./mock/states.ts";
import { sheet } from "./shell.ts";
import { div, h, heading, label, link, meta, more, p, span, tag, tile, title, wire } from "./ui.ts";

export function serviceStates() {
  const cards = states.map(([status, name, detail, action, target]) => {
    const message = p(detail);
    if (["Loading service", "Pending", "Unknown outcome"].includes(status)) message.setAttribute("role", "status");
    return h("section", "stack panel state",
      div("split wrap", tag(status), span("mono mini muted", "Testnet")),
      heading(name), message, div("push", link(target, "link", action)));
  });
  return sheet("states",
    title(screens.states, "Testnet · Owner only · Hide totals until the service verifies the ledger.",
      more("denied", "View a refused request"), true),
    div("grid state-grid", ...cards),
    div("split diagnostics", heading("Operator diagnostics"), label("Policy refusal · No send")),
    div("grid diagnoses",
      div("", ...diagnostics.map(([name, detail]) =>
        div("rule owner-row", h("b", "", name), p(detail, "small")))),
      h("section", "panel stack gap-16", heading("What the agent receives"),
        p("Forward the response unchanged. Keep rule details in the owner panel. Never reconstruct the code from a diagnosis."),
        wire(refusals[0]),
        h("p", "small muted", "Other policy refusals · Each code carries the same message. See the error codes in the ",
          link("agent", "inline-link", "Agent API docs"), "."),
        ...refusals.slice(1).map(item => wire(item)))));
}

function consoleBlock(symbol: Icon, name: string, context: string, pre: HTMLPreElement) {
  return div("console",
    div("split console-title", div("row", icon(symbol), span("mono small", name)), label(context)), pre);
}

function jsonBlock(name: string, value: object, highlight: string) {
  const quoted = JSON.stringify(highlight);
  const [start, end] = JSON.stringify(value, null, 2).split(quoted);
  return consoleBlock("code", name, "JSON", h("pre", "", start, span("accent", quoted), end));
}

export function agent() {
  return sheet("agent",
    title("Request a paid page", "Connect a TypeScript or Python client, or an MCP adapter, to the local agent socket.",
      label("Local socket  /  JSON"), true),
    div("grid guide",
      div("stack consoles",
        jsonBlock("Request", exampleRequest, exampleRequest.method),
        jsonBlock("Refused response", exampleResponse, exampleResponse.error.code)),
      h("section", "stack gap-20", heading("Handle the response"),
        p("On success, use the returned content. Keep the payment reference for reconciliation."),
        div("panel stack gap-16", div("row", tag("Refused"), h("b", "", "Stop the request")),
          p("Forward the stable code and exact message. Every policy refusal uses the same message. Do not infer or expose the reason."),
          wire(exampleResponse.error)),
        heading("Other API errors"),
        div("", ...apiErrors.map(([code, detail]) =>
          div("api-row rule", h("code", "", code), p(detail, "small")))))),
    div("grid rule delivery",
      div("stack gap-8", heading("Pending"), p("Wait for this request to finish. Do not start a second payment.")),
      div("stack gap-8", heading("Unknown outcome"),
        p("A missing response does not tell you whether funds moved. Stop and ask the owner to check. Do not pay again."))));
}

function commandBlock(name: string, context: string, lines: string[]) {
  const pre = h("pre", "");
  lines.forEach((line, i) => {
    if (i) pre.append("\n");
    if (line) pre.append(span(line.startsWith("#") ? "muted" : "cmd", line));
  });
  return consoleBlock("terminal", name, context, pre);
}

function detail(symbol: Icon, name: string, ...body: (string | Node)[]) {
  return div("detail rule", tile(symbol, false), div("", heading(name), h("p", "", ...body)));
}

export function terminal() {
  return sheet("terminal",
    title("Run zenvoyd from the terminal", "Command examples assume the service account and testnet configuration are already selected.",
      more("policy", "Deployment checks"), true),
    div("grid guide",
      div("stack consoles",
        commandBlock("Wallet setup", "Service user", walletSetup),
        commandBlock("Operations", "Owner · Testnet", operations),
        p("Run operations in a second terminal. If a send is uncertain, check the original ledger and wallet. Verifying the chain alone cannot tell you whether a payment reached the seller.", "small muted")),
      div("",
        detail("backup", "Back up before funding",
          "Record the recovery words offline. Keep the passphrase and backup out of agent logs and prompts."),
        detail("pin", "Confirm the payee independently",
          "Save the seller’s verified shielded address, allowlisted host and spending caps in the policy. Check the policy before starting."),
        detail("wallet", "Fund on testnet",
          "Send test coins to the address shown in the terminal. Wait for spendable notes before requesting a paid page."),
        detail("paused", "Kill switch", "Pausing blocks new payments. Run ", h("code", "", commands.resume),
          " with your passphrase, then restart and unlock the service."),
        div("panel stack", div("split", heading("After a testnet restart"), icon("lock", 24)),
          h("pre", "cmd", commands.unlock),
          p("Use the administrator terminal on the service host. Unlocking requires the owner’s passphrase at each start.", "small")))),
    h("section", "terminal-only", heading("Terminal only"),
      div("grid", ...terminalOnly.map(([name, command]) => meta(name, command)))));
}
