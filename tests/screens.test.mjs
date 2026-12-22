import assert from "node:assert/strict";
import { test } from "node:test";
import { MockService, policyHash } from "../src/mock/model.ts";
import { decision, policyChecks, setup, unreachable } from "../src/owner.ts";

// A recording DOM lets Node execute the same renderers as the webview, including
// the navigation shell. Record attributes separately from IDL property writes.
class Element {
  children = [];
  attributes = new Map();

  constructor(name) { this.name = name.toLowerCase(); }
  setAttribute(key, value) { this.attributes.set(key.toLowerCase(), String(value)); }
  append(...nodes) { this.children.push(...nodes); }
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
  const view = unreachable(session);
  for (const node of view.elements()) {
    assert.doesNotMatch(node.name, /^(input|textarea|select|button|form)$/);
    assert.ok(!node.attributes.has("contenteditable"));
    assert.ok(!("contentEditable" in node));
    assert.ok(!("contenteditable" in node));
    assert.notEqual(node.attributes.get("role"), "textbox");
  }
  assert.match(view.textContent, /Not reachable/);
  assert.ok(view.textContent.includes("Unlock from the terminal: sudo zenvoyd unlock-service"));
  assert.doesNotMatch(view.textContent, /passphrase|wallet locked|service restarted|[•●]{2,}/i);
});

test("deployment requirements and first run show no invented observations", () => {
  const view = policyChecks(session);
  assert.ok(view.textContent.includes(policyHash));
  assert.equal(view.textContent.match(/Not checked/g)?.length, 4);
  assert.match(view.textContent, /zenvoyd doctor/);
  assert.doesNotMatch(view.textContent, /\bPass\b|Last run/);
  assert.doesNotMatch(setup(session).textContent, /\b(Done|Now|Next|Pass)\b|Step \d of/);
});

test("a payment detail cannot submit or repeat a payment", () => {
  const view = decision("payment", session);
  assert.match(view.textContent, /Paid and delivered/);
  assert.doesNotMatch(view.textContent, /25,000|manual|confirm/i);
  for (const node of view.elements()) {
    if (node.name === "dialog") assert.equal(node.className, "directory");
    if (node.name === "button") assert.ok(["Close", "Documentation", "Mock data", "Pause spending"].includes(node.textContent));
  }
  const refusal = decision("denied", session);
  assert.ok(refusal.textContent.includes("payee_mismatchpayment refused by the operator's spending policy"));
});
