import assert from "node:assert/strict";
import { test } from "node:test";
import { MockService, policyHash, screens } from "../src/mock/model.ts";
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
  prepend(...nodes) { this.children.unshift(...nodes); }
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

const session = { service: new MockService(), requestPause: assert.fail };

test("the entire locked screen is status and terminal text with no input or editable surface", () => {
  const view = render("locked", session);
  for (const node of view.elements()) {
    assert.doesNotMatch(node.name, /^(input|textarea|select|button|form)$/);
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
  const view = render("policy", session);
  assert.ok(view.textContent.includes(policyHash));
  assert.equal(view.textContent.match(/Not checked/g)?.length, 4);
  assert.match(view.textContent, /sudo \/usr\/local\/bin\/zenvoyd doctor/);
  assert.match(view.textContent, /Run as root.*absolute path.*example.*exit code is 0/);
  assert.doesNotMatch(view.textContent, /\bPass\b|Last run/);
  assert.doesNotMatch(render("setup", session).textContent, /\b(Done|Now|Next|Pass)\b|Step \d of/);
});

test("a payment detail cannot submit or repeat a payment", () => {
  const view = render("payment", session);
  assert.match(view.textContent, /Paid and delivered/);
  assert.doesNotMatch(view.textContent, /manual|confirm/i);
  assert.match(view.textContent, /Fee ceiling25,000 zatsCounted against budget75,000 zats/);
  for (const node of view.elements()) {
    if (node.name === "dialog") assert.equal(node.className, "directory");
    if (node.name === "button") assert.ok(["Close", "Documentation", "Mock data", "Pause spending"].includes(node.textContent));
  }
  const refusal = render("denied", session);
  assert.ok(refusal.textContent.includes("payee_mismatchpayment refused by the operator's spending policy"));
});

test("all routes have a visible badge, one heading and only internal navigation", () => {
  for (const id of Object.keys(screens)) {
    const view = render(id, session);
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

test("the pause action becomes unavailable while awaiting confirmation and stays paused", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const service = new MockService();
  const view = () => render("overview", { service, requestPause: () => service.pause() });
  const action = () => [...view().elements()].find(node => node.className === "row actions");
  const button = action().children.find(node => node.name === "button");
  assert.equal(button.textContent, "Pause spending");
  const confirmation = button.onclick();
  assert.equal(action().textContent, "Pause requested");
  assert.ok(action().children.find(node => node.name === "button").disabled);
  const pending = render("paused", { service, requestPause: assert.fail });
  const heading = [...pending.elements()].find(node => node.name === "h1");
  assert.equal(heading.textContent, "Pause requested");
  t.mock.timers.runAll();
  await confirmation;
  assert.equal(action().textContent, "Paused");
  assert.ok(!action().children.some(node => node.name === "button"));
});

test("agent JSON preserves the refusal and contains no operator policy details", () => {
  const blocks = [...render("agent", session).elements()]
    .filter(node => node.name === "pre").map(node => JSON.parse(node.textContent));
  assert.deepEqual(blocks, [
    { id: 7, method: "pay_and_fetch", params: { url: "https://api.example.com/report", method: "GET" } },
    { id: 7, ok: false, error: { code: "payee_mismatch", message: "payment refused by the operator's spending policy", retryable: false, owner_action: true } },
  ]);
});

test("operator commands stay text and the only alternate network is an opt-in label", () => {
  const commands = render("terminal", session);
  const reference = [...commands.elements()].find(node => node.className === "terminal-only");
  assert.match(reference.textContent, /Terminal only/);
  assert.match(reference.textContent, /sudo zenvoyd --dir \/var\/lib\/zenvoy\/testnet unlock-service/);
  assert.match(reference.textContent, /zenvoyd policy-check/);
  assert.ok(reference.textContent.includes('zenvoyd send --url https://<allowlisted-host>/<path> --to <pinned utest1…> --zats <n> --memo "<text>"'));
  assert.doesNotMatch(commands.textContent, /in a second terminal|zenvoyd (policy-edit|mnemonic)/i);
  assert.match(commands.textContent, /Stop the daemon first.*start and unlock/);
  assert.match(reference.textContent, /zenvoyd resume/);
  assert.match(reference.textContent, /zenvoyd backup/);
  for (const node of reference.elements()) assert.doesNotMatch(node.name, /^(button|a|input|form)$/);

  for (const id of Object.keys(screens)) {
    const view = render(id, session);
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
    const nodes = [...render(screen, session).elements()];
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
