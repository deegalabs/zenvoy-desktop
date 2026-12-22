import { icon, type Icon } from "./icons.ts";
import { screens, type Screen, type MockService } from "./mock/model.ts";
import { button, div, h, label, link, logo, more, span, tag } from "./ui.ts";

type Panel = "overview" | "setup" | "policy" | "payments" | "payment" | "denied" | "locked" | "paused";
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
    : current === "locked" || current === "paused" ? "overview" : current;
  const items = [
    ["overview", "Overview"], ["payments", "Payments"],
    ["policy", "Policy & checks"], ["setup", "First run"],
  ] as const;
  for (const [id, text] of items) {
    const item = link(id, "nav-item", icon(id === "payments" ? "payment" : id), text);
    if (id === active) item.setAttribute("aria-current", current === id ? "page" : "location");
    nav.append(item);
  }
  return h("aside", "rail stack",
    logo(), label("Operator panel"), nav, div("push"),
    link("terminal", "nav-item", icon("terminal"), "Operator CLI"),
    dialog ? picker(dialog, true) : link("states", "nav-item", icon("docs"), "Request states"),
    div("railend rule stack",
      h("p", "small muted", "Desktop preview", h("br", ""), "Sample testnet data")));
}

export interface Session {
  service: MockService;
  requestPause: () => void;
}

function serviceBar(current: Panel, session: Session, dialog?: HTMLDialogElement) {
  const state = current === "setup" ? "Setup" : current === "locked" ? "Not reachable"
    : current === "paused" && session.service.status === "Active" ? "Paused" : session.service.status;
  const symbols = {
    Setup: "clock", "Not reachable": "unknown", Paused: "paused", Active: "active", "Pause requested": "clock",
  } as const satisfies Record<typeof state, Icon>;
  const actions = div("row actions");
  actions.setAttribute("role", "status");
  if (current === "setup") actions.append(span("small muted checklist", "Operator checklist"));
  const pending = state === "Pause requested";
  if (!pending) {
    actions.append(state === "Paused" && current !== "paused"
      ? link("paused", "link", icon(symbols[state]), state)
      : h("b", "row", icon(symbols[state]), state));
  }
  if (pending || state === "Active") {
    const pause = button("btn light", icon(pending ? "clock" : "pause"),
      pending ? state : "Pause spending");
    pause.disabled = pending;
    pause.onclick = session.requestPause;
    actions.append(pause);
  }
  return h("header", "bar split",
    div("row service", tag("Testnet"), dialog ? picker(dialog) : span("tag current", "Mock data"),
      span("small muted daemon", "Local service  /  ", span("mono paper", "zenvoyd"))),
    actions);
}

export function panel(current: Panel, session: Session, ...children: Node[]) {
  const dialog = current === "locked" ? undefined : directory(current);
  const main = h("main", "", serviceBar(current, session, dialog), div("screen " + current, ...children));
  main.tabIndex = -1;
  const skip = link(current, "skip", "Skip to panel content");
  skip.onclick = event => {
    event.preventDefault();
    main.focus();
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
