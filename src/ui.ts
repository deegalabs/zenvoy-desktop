import { icon, mark, type Icon } from "./icons.ts";
import { policy, segmentSize, spent, type Screen } from "./mock/model.ts";
import { refusals } from "./mock/states.ts";

type Child = Node | string;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, classes: string, ...children: Child[]) {
  const element = document.createElement(tag);
  if (classes) element.className = classes;
  if (children.length === 1 && typeof children[0] === "string") element.textContent = children[0];
  else element.append(...children);
  return element;
}

export const div = (classes: string, ...children: Child[]) => h("div", classes, ...children);
export const span = (classes: string, ...children: Child[]) => h("span", classes, ...children);
export const p = (text: string, classes = "") => h("p", classes, text);
export const heading = (text: string) => h("h2", "", text);
export const label = (text: string) => div("label", text);
export const tile = (name: Icon, lit = true) => span(lit ? "tile lit" : "tile", icon(name, 24));
export const logo = (size = 32, tag: "div" | "h1" = "div") =>
  h(tag, "logo", mark(size), span("", "Zenvoy", span("accent", "402")));
export const planned = () => span("tag planned", "Planned");

export function link(target: Screen, classes: string, ...children: Child[]) {
  const a = h("a", classes, ...children);
  a.href = "#" + target;
  return a;
}

export const more = (target: Screen, text: string) => link(target, "link", text, icon("forward"));

export function button(classes: string, ...children: Child[]) {
  const button = h("button", classes, ...children);
  button.type = "button";
  return button;
}

export function modal(name: string, title: string, ...badges: Node[]) {
  const dialog = h("dialog", name);
  const heading = h("h2", "", title);
  heading.id = name + "-title";
  dialog.setAttribute("aria-labelledby", heading.id);
  const close = button("btn", "Close");
  close.onclick = () => dialog.close();
  dialog.append(div("split", heading, ...badges, close));
  return dialog;
}

export const testnet = () => span("network", "Testnet");

const tags = {
  "Read only": ["lock", ""],
  Approved: ["approved", ""],
  Paid: ["approved", ""],
  Refused: ["refused", "alert"],
  Pending: ["clock", "current"],
  Paused: ["paused", ""],
  "Pause not confirmed": ["warning", "alert"],
  "Not reachable": ["unknown", ""],
  "Not checked": ["minus", "wait"],
  "Loading service": ["clock", "current"],
  Empty: ["minus", ""],
  Error: ["refused", "alert"],
  "Unknown outcome": ["unknown", "alert"],
  "No content": ["minus", ""],
} as const;

export function tag(text: keyof typeof tags) {
  const [symbol, variant] = tags[text];
  return span(("tag " + variant).trim(), icon(symbol, 16), text);
}

export function title(text: string, description: string | HTMLParagraphElement, action: Child, sheet = false) {
  return div(sheet ? "top" : "split title", div("", h("h1", "", text), typeof description === "string" ? p(description) : description), action);
}

let copyId = 0;

export function copyable(value: HTMLElement, name = "command", primary?: HTMLButtonElement) {
  const copy = button("btn copy", "Copy");
  value.id = "copy-value-" + ++copyId;
  copy.setAttribute("aria-label", "Copy " + name);
  copy.setAttribute("aria-describedby", value.id);
  const feedback = span("small copy-feedback");
  feedback.setAttribute("role", "status");
  let clear: number | undefined;
  copy.onclick = async () => {
    window.clearTimeout(clear);
    feedback.textContent = "";
    try {
      await navigator.clipboard.writeText(value.textContent);
      feedback.textContent = "Copied";
    } catch {
      // Some webviews disallow clipboard writes. Select the existing text without a hidden input.
      if (!value.isConnected) return;
      window.getSelection()?.selectAllChildren(value);
      feedback.textContent = "Use Ctrl+C or ⌘C to copy";
    }
    clear = window.setTimeout(() => { feedback.textContent = ""; }, 4000);
  };
  if (primary) primary.setAttribute("aria-describedby", value.id);
  return div("copyable", value, ...(primary ? [primary] : []), copy, feedback);
}

// Keep each argument intact, including placeholders with spaces. Copy reads textContent.
export function commandText(text: string, classes = "cmd") {
  return h("code", classes, ...text.split(/(<[^>]+>|\S+)/).map(part =>
    part.trim() ? span("token", part) : part));
}

export function command(text: string, classes = "") {
  return copyable(commandText(text, classes));
}

export function address(caption: string) {
  const pin = h("bdi", "address", policy.pin);
  pin.dir = "ltr";
  return div("stack payee", h("b", "", caption), copyable(pin, "testnet pin"));
}

export function meta(key: string, value: string) {
  return div("meta", span("", key), span("mono", value));
}

export function wire(refusal: typeof refusals[number], caption = false) {
  const result = div("stack wire", h("code", "", refusal.code), span("", refusal.message));
  if (caption) result.prepend(label("Agent response"));
  return result;
}

export function meter() {
  const bar = div("row meter");
  bar.setAttribute("aria-hidden", "true");
  for (let amount = 0; amount < policy.daily; amount += segmentSize) {
    bar.append(span(amount < spent ? "filled" : ""));
  }
  return bar;
}

export function table(name: string, columns: string[], rows: Child[][]) {
  const ledger = h("table", "ledger");
  // Preserve the table structure in webviews that infer roles from CSS display.
  ledger.setAttribute("role", "table");
  ledger.setAttribute("aria-label", name);
  const header = ledger.createTHead().insertRow();
  header.setAttribute("role", "row");
  for (const column of columns) {
    const cell = h("th", "", column);
    cell.scope = "col";
    cell.setAttribute("role", "columnheader");
    header.append(cell);
  }
  const body = ledger.createTBody();
  body.setAttribute("role", "rowgroup");
  for (const cells of rows) {
    const row = body.insertRow();
    row.setAttribute("role", "row");
    for (const [index, child] of cells.entries()) {
      const cell = row.insertCell();
      cell.setAttribute("role", "cell");
      const caption = span("column-label", columns[index]);
      caption.setAttribute("aria-hidden", "true");
      cell.append(caption, child);
    }
  }
  return div("table-wrap", ledger);
}

export function track(marker: Child, name: string, detail: string) {
  return div("track", div("num", marker),
    div("", h("h3", "", name), p(detail)));
}
