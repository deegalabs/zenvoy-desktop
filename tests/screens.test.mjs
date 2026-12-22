import assert from "node:assert/strict";
import { test } from "node:test";
import { MockService, pauseTimeout, policy, policyHash, screens } from "../src/mock/model.ts";
import { commands } from "../src/mock/commands.ts";
import { render } from "../src/screens.ts";

// A recording DOM lets Node execute the same renderers as the webview, including
// the navigation shell. Record attributes separately from IDL property writes.
class Element {
  children = [];
  attributes = new Map();

  constructor(name) { this.name = name.toLowerCase(); }
  setAttribute(key, value) { this.attributes.set(key.toLowerCase(), String(value)); }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  prepend(...nodes) {
    this.children.unshift(...nodes);
    for (const node of nodes) if (node instanceof Element) node.parent = this;
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter(node => node !== this);
  }
  focus() { document.activeElement = this; }
  set textContent(text) { this.children = [text]; }
  get textContent() {
    return this.children.map(child => typeof child === "string" ? child : child.textContent).join("");
  }
  add(name) {
    const child = new Element(name);
    this.append(child);
    return child;
  }
  createTHead() { return this.add("thead"); }
  createTBody() { return this.add("tbody"); }
  insertRow() { return this.add("tr"); }
  insertCell() { return this.add("td"); }
  *elements() {
    yield this;
    for (const child of this.children) if (child instanceof Element) yield* child.elements();
  }
}

globalThis.document = {
  createElement: name => new Element(name),
  createElementNS: (_, name) => new Element(name),
};

function newSession(service = new MockService()) {
  return { service, signal: new AbortController().signal };
}
// Each standalone render has the same lifetime as a view in the app.
const snapshot = screen => render(screen, newSession());

test("the entire locked screen is status and terminal text with no input or editable surface", () => {
  const view = snapshot("locked");
  for (const node of view.elements()) {
    assert.doesNotMatch(node.name, /^(input|textarea|select|form)$/);
    if (node.name === "button") {
      assert.equal(node.type, "button");
      assert.equal(node.textContent, "Copy");
      assert.equal(node.attributes.get("aria-label"), "Copy command");
    }
    assert.ok(!node.attributes.has("contenteditable"));
    assert.ok(!("contentEditable" in node));
    assert.ok(!("contenteditable" in node));
    assert.notEqual(node.attributes.get("role"), "textbox");
  }
  assert.match(view.textContent, /Not reachable/);
  assert.match(view.textContent, /If the testnet service is locked/);
  assert.deepEqual([...view.elements()].filter(node => node.name === "code").map(node => node.textContent),
    ["sudo zenvoyd --dir /var/lib/zenvoy/testnet unlock-service", "zenvoyd run", "zenvoyd init"]);
  assert.doesNotMatch(view.textContent, /passphrase|wallet locked|service restarted|[•●]{2,}/i);
});

test("deployment requirements and first run show no invented observations", () => {
  const view = snapshot("policy");
  assert.ok(view.textContent.includes(policyHash));
  assert.equal(view.textContent.match(/Not checked/g)?.length, 4);
  assert.match(view.textContent, /sudo \/usr\/local\/bin\/zenvoyd doctor/);
  assert.match(view.textContent, /Run as root.*absolute path.*example.*exit code is 0/);
  assert.doesNotMatch(view.textContent, /\bPass\b|Last run/);
  assert.doesNotMatch(snapshot("setup").textContent, /\b(Done|Now|Next|Pass)\b|Step \d of/);
});

test("a payment detail cannot submit or repeat a payment", () => {
  const view = snapshot("payment");
  assert.match(view.textContent, /Paid and delivered/);
  assert.doesNotMatch(view.textContent, /manual|confirm/i);
  assert.match(view.textContent, /Fee ceiling25,000 zatsCounted against budget75,000 zats/);
  for (const node of view.elements()) {
    if (node.name === "dialog") assert.equal(node.className, "directory");
    if (node.name === "button") assert.ok(["Close", "Documentation", "Mock data", "Pause spending", "Copy"].includes(node.textContent));
  }
  const refusal = snapshot("denied");
  assert.ok(refusal.textContent.includes("payee_mismatchpayment refused by the operator's spending policy"));
});

test("all routes have a visible badge, one heading and only internal navigation", () => {
  for (const id of Object.keys(screens)) {
    const view = snapshot(id);
    const nodes = [...view.elements()];
    assert.equal(nodes.filter(node => node.name === "h1").length, 1, id);
    const header = nodes.find(node => node.name === "header");
    assert.ok(header.textContent.includes("Mock data"), id);
    for (const node of nodes) {
      if (node.name === "a") {
        assert.ok(node.href.startsWith("#") && Object.hasOwn(screens, node.href.slice(1)), node.href);
      }
      assert.doesNotMatch(node.name, /^(input|textarea|select|form)$/);
      assert.ok(!node.attributes.has("contenteditable") && !("contentEditable" in node));
      assert.notEqual(node.attributes.get("role"), "textbox");
      if (node.name === "button") assert.doesNotMatch(node.textContent, /resume|edit|send|unlock|backup|mnemonic/i);
    }
  }
});

test("pause updates one mounted view, keeps focus and links to the confirmed status", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const session = newSession();
  const active = render("paused", session);
  assert.doesNotMatch(active.textContent, /paused|zenvoyd resume/i);
  const view = render("overview", session);
  const action = [...view.elements()].find(node => node.className === "row actions");
  const button = action.children.find(node => node.name === "button");
  assert.equal(button.textContent, "Pause spending");
  const confirmation = button.onclick();
  assert.equal(action.textContent, "Pause requested");
  assert.equal(button.attributes.get("aria-disabled"), "true");
  assert.equal(document.activeElement, button);
  assert.equal(button.onclick(), undefined);
  assert.match(view.textContent, /Waiting for the daemon/);
  const heading = [...active.elements()].find(node => node.name === "h1");
  assert.equal(heading.textContent, "Pause requested");
  t.mock.timers.runAll();
  await confirmation;
  assert.equal(action.textContent, "Paused");
  assert.equal(document.activeElement.href, "#paused");
  assert.equal(heading.textContent, "Spending paused");
  assert.match(active.textContent, /Stop the daemon first.*zenvoyd resume/);
  assert.equal([...active.elements()].find(node => node.textContent === "Check status").href, "#overview");
});

test("the timeout scenario stays unconfirmed and gives the running daemon instruction", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const session = newSession();
  const view = render("timeout", session);
  const button = [...view.elements()].find(node => node.textContent === "Pause spending");
  const timeout = button.onclick();
  t.mock.timers.tick(pauseTimeout - 1);
  assert.equal(session.service.status, "Pause requested");
  const other = [...view.elements()].find(node => node.textContent === "Check status");
  other.focus();
  t.mock.timers.tick(1);
  await timeout;
  assert.equal(document.activeElement, other);
  assert.equal(session.service.status, "Pause not confirmed");
  for (const screen of [view, render("paused", session), snapshot("states")]) {
    assert.match(screen.textContent, /Pause not confirmed.*kill -USR1 <zenvoyd pid>/);
  }
  assert.doesNotMatch(view.textContent, /Spending paused|zenvoyd resume/);
  assert.match(render("overview", session).textContent, /Pause not confirmed.*kill -USR1 <zenvoyd pid>/);
  await session.service.pause();
  assert.equal(session.service.status, "Pause not confirmed");
});

test("agent JSON preserves the refusal and contains no operator policy details", () => {
  const blocks = [...snapshot("agent").elements()]
    .filter(node => node.name === "pre").map(node => JSON.parse(node.textContent));
  assert.deepEqual(blocks, [
    { id: 7, method: "pay_and_fetch", params: { url: "https://api.example.com/report", method: "GET" } },
    { id: 7, ok: false, error: { code: "payee_mismatch", message: "payment refused by the operator's spending policy", retryable: false, owner_action: true } },
  ]);
});

test("operator commands stay text and the only alternate network is an opt-in label", () => {
  const commands = snapshot("terminal");
  const reference = [...commands.elements()].find(node => node.className === "terminal-only");
  assert.match(reference.textContent, /Terminal only/);
  assert.match(reference.textContent, /sudo zenvoyd --dir \/var\/lib\/zenvoy\/testnet unlock-service/);
  assert.match(reference.textContent, /zenvoyd policy-check/);
  assert.ok(reference.textContent.includes('zenvoyd send --url https://<allowlisted-host>/<path> --to <pinned utest1…> --zats <n> --memo "<text>"'));
  assert.doesNotMatch(commands.textContent, /in a second terminal|zenvoyd (policy-edit|mnemonic)/i);
  assert.match(commands.textContent, /Stop the daemon first.*start and unlock/);
  assert.match(reference.textContent, /zenvoyd resume/);
  assert.match(reference.textContent, /zenvoyd backup/);
  for (const node of reference.elements()) {
    assert.doesNotMatch(node.name, /^(a|input|form)$/);
    if (node.name === "button") assert.equal(node.textContent, "Copy");
  }

  for (const id of Object.keys(screens)) {
    const view = snapshot(id);
    assert.match(view.textContent, /Testnet/);
    if (id === "components") {
      const label = [...view.elements()].find(node => node.textContent === "Mainnet · Opt-in · Real funds");
      assert.equal(label.name, "span");
    } else {
      assert.doesNotMatch(view.textContent, /mainnet/i);
    }
  }
});

test("the rail opens the payments list and distinguishes sections from current pages", () => {
  for (const screen of ["payments", "payment", "denied", "locked", "paused"]) {
    const nodes = [...snapshot(screen).elements()];
    const nav = nodes.filter(node => node.className === "nav-item");
    assert.equal(nav.find(node => node.textContent === "Payments").href, "#payments");
    const current = nav.find(node => node.attributes.has("aria-current"));
    assert.equal(current.href, ["locked", "paused"].includes(screen) ? "#overview" : "#payments");
    assert.equal(current.attributes.get("aria-current"), screen === "payments" ? "page" : "location");
    if (screen === "payments") {
      const ledger = nodes.find(node => node.name === "table");
      assert.equal([...ledger.elements()].filter(node => node.name === "tr").length, 4);
      assert.match(ledger.textContent, /View refusal.*View payment/);
    }
  }
});

test("narrow table labels match the headers and do not repeat them for screen readers", () => {
  for (const id of ["overview", "payments", "policy"]) {
    const ledger = [...snapshot(id).elements()].find(node => node.name === "table");
    const [head, ...rows] = [...ledger.elements()].filter(node => node.name === "tr");
    const columns = head.children.map(cell => cell.textContent);
    for (const row of rows) {
      const labels = row.children.map(cell => cell.children[0]);
      assert.deepEqual(labels.map(label => label.textContent), columns);
      for (const label of labels) assert.equal(label.attributes.get("aria-hidden"), "true");
    }
  }
});

test("keyboard copy controls write only displayed reference text, pin or hash and announce the result", async t => {
  const copied = [];
  const browser = { setTimeout() {}, clearTimeout() {} };
  const clipboard = { writeText: async value => { copied.push(value); } };
  globalThis.window = browser;
  navigator.clipboard = clipboard;
  t.after(() => {
    delete globalThis.window;
    delete navigator.clipboard;
  });
  const expected = new Set([...Object.values(commands), policy.pin, policyHash]);
  for (const id of Object.keys(screens)) {
    const view = snapshot(id);
    for (const row of view.elements()) {
      if (row.className !== "copyable") continue;
      const [value, button, status] = row.children;
      assert.equal(button.name, "button");
      assert.equal(button.type, "button");
      assert.equal(button.textContent, "Copy");
      assert.equal(button.attributes.get("aria-describedby"), value.id);
      assert.equal(status.attributes.get("role"), "status");
      await button.onclick();
      assert.equal(copied.at(-1), value.textContent);
      assert.equal(status.textContent, "Copied");
    }
  }
  assert.deepEqual(new Set(copied), expected);

  const [value, copy, status] = [...snapshot("locked").elements()]
    .find(node => node.className === "copyable").children;
  value.isConnected = true;
  let selected;
  browser.getSelection = () => ({ selectAllChildren: node => { selected = node; } });
  clipboard.writeText = async () => { throw new Error("Clipboard unavailable"); };
  await copy.onclick();
  assert.equal(selected, value);
  assert.match(status.textContent, /Ctrl\+C/);
});
