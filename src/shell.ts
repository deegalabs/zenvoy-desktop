import { icon } from "./icons.ts";
import { commands } from "./mock/commands.ts";
import { screens, type Screen, type MockService, type ServiceStatus } from "./mock/model.ts";
import { button, command, div, h, label, link, logo, more, span, tag } from "./ui.ts";

type Panel = "overview" | "setup" | "policy" | "payments" | "payment" | "denied" | "locked" | "paused" | "timeout";
type Sheet = Exclude<Screen, Panel>;

function directory(current: Screen) {
  const dialog = h("dialog", "directory");
  dialog.setAttribute("aria-labelledby", "directory-title");
  const title = h("h2", "", "Preview screens");
  title.id = "directory-title";
  const close = button("btn", "Close");
  close.onclick = () => dialog.close();
  const nav = h("nav", "grid");
  for (const id of Object.keys(screens) as Screen[]) {
    const item = link(id, "split", screens[id], icon("chevron", 16));
    if (id === current) item.setAttribute("aria-current", "page");
    item.onclick = () => dialog.close();
    nav.append(item);
  }
  dialog.append(div("split", title, span("tag current", "Mock data"), close), nav);
  return dialog;
}

function picker(dialog: HTMLDialogElement, docs = false) {
  const open = docs
    ? button("nav-item", icon("docs"), "Documentation")
    : button("tag current picker", "Mock data", icon("down", 16));
  open.setAttribute("aria-haspopup", "dialog");
  open.setAttribute("aria-label", docs ? "Documentation and preview screens" : "Mock data · Browse screens");
  open.onclick = () => dialog.showModal();
  return open;
}

function rail(current: Panel, dialog?: HTMLDialogElement) {
  const nav = h("nav", "stack");
  nav.setAttribute("aria-label", "Operator panel");
  const active = current === "denied" || current === "payment" ? "payments"
    : current === "locked" || current === "paused" || current === "timeout" ? "overview" : current;
  const items = [
    ["overview", "Overview"], ["payments", "Payments"],
    ["policy", "Policy & checks"], ["setup", "First run"],
  ] as const;
  for (const [id, text] of items) {
    const item = link(id, "nav-item", icon(id === "payments" ? "payment" : id), text);
    if (id === active) item.setAttribute("aria-current", current === id ? "page" : "location");
    nav.append(item);
  }
  const menu = h("details", "navigation",
    h("summary", "split", logo(), span("row", "Menu", icon("down", 16))),
    div("stack rail-body", logo(), label("Operator panel"), nav, div("push"),
      link("terminal", "nav-item", icon("terminal"), "Operator CLI"),
      dialog ? picker(dialog, true) : link("states", "nav-item", icon("docs"), "Request states"),
      div("railend rule stack",
        h("p", "small muted", "Desktop preview", h("br", ""), "Sample testnet data"))));
  return h("aside", "rail", menu);
}

export interface Session {
  service: MockService;
  signal: AbortSignal;
}

export function watchStatus({ service, signal }: Session, update: (status: ServiceStatus) => void) {
  update(service.status);
  service.addEventListener("change", () => update(service.status), { signal });
}

function serviceActions(current: Panel, session: Session) {
  const actions = div("row actions");
  if (current === "setup") {
    actions.append(span("small muted checklist", "Operator checklist"), h("b", "row", icon("clock"), "Setup"));
    return actions;
  }
  if (current === "locked") {
    actions.append(h("b", "row", icon("unknown"), "Not reachable"));
    return actions;
  }

  const active = h("b", "row", icon("active"), "Active");
  const pause = button("btn light", icon("pause"), "Pause spending");
  pause.onclick = () => {
    if (session.service.status !== "Active") return;
    pause.focus();
    return session.service.pause(current === "timeout" ? "timeout" : "confirm");
  };
  actions.append(pause);
  watchStatus(session, status => {
    if (status === "Active") {
      actions.prepend(active);
    } else if (status === "Pause requested") {
      // Keep the focused button connected and block repeat activation.
      active.remove();
      pause.setAttribute("aria-disabled", "true");
      pause.replaceChildren(icon("clock"), status);
    } else {
      const symbol = icon(status === "Paused" ? "paused" : "warning");
      const result = current === "paused" || current === "timeout"
        ? h("b", "row", symbol, status)
        : link("paused", "link", symbol, status);
      const restoreFocus = document.activeElement === pause;
      if (current === "paused" || current === "timeout") result.tabIndex = -1;
      actions.replaceChildren(result);
      if (restoreFocus) result.focus();
    }
  });
  return actions;
}

function serviceBar(current: Panel, session: Session, dialog?: HTMLDialogElement) {
  return h("header", "bar split",
    div("row service", tag("Testnet"), dialog ? picker(dialog) : span("tag current", "Mock data"),
      span("small muted daemon", "Local service  /  ", span("mono paper", "zenvoyd"))),
    serviceActions(current, session));
}

export function panel(current: Panel, session: Session, ...children: Node[]) {
  const dialog = current === "locked" ? undefined : directory(current);
  const content = div("screen " + current, ...children);
  if (!["setup", "locked", "paused", "timeout"].includes(current)) {
    watchStatus(session, status => {
      if (status === "Pause not confirmed") {
        content.prepend(div("command warning", icon("warning"),
          "The daemon may still be spending. Signal it as the service user on the host.",
          command(commands.signal)));
      }
    });
  }
  const main = h("main", "", serviceBar(current, session, dialog), content);
  const skip = link(current, "skip", "Skip to panel content");
  skip.onclick = event => {
    event.preventDefault();
    main.querySelector("h1")?.focus();
  };
  const view = div("window", skip, rail(current, dialog), main);
  if (dialog) view.append(dialog);
  return view;
}

export function sheet(current: Sheet, ...children: Node[]) {
  const dialog = directory(current);
  const section = {
    states: "Operator panel", agent: "Agent API", terminal: "Operator CLI",
    brand: "Design system", components: "Design system",
  }[current];
  const home = link("overview", "", logo(34));
  home.setAttribute("aria-label", "Zenvoy402 overview");
  const tools = div("row", picker(dialog));
  if (current !== "components") tools.prepend(tag("Testnet"));
  if (current === "agent") tools.append(more("setup", "Operator guide"));
  if (current === "brand") tools.append(label("01  /  Foundations"));
  if (current === "components") tools.append(label("02  /  Components"));
  const mast = h("header", "mast", div("row", home, label("/  " + section)), tools);
  return h("main", "sheet " + current, mast, ...children, dialog);
}
