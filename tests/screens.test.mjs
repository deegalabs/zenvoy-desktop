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
function snapshot(screen, service = new MockService()) {
  const controller = new AbortController();
  const view = render(screen, { service, signal: controller.signal });
  controller.abort();
  return view;
}

test("the entire locked screen is status and terminal text with no input or editable surface", () => {
  const view = snapshot("locked");
  for (const node of view.elements()) {
    assert.doesNotMatch(node.name, /^(input|textarea|select|form)$/);
    if (node.name === "button") {
      assert.equal(node.type, "button");
      assert.ok(["Copy", "Open in terminal", "Close"].includes(node.textContent));
      if (node.textContent === "Copy") assert.equal(node.attributes.get("aria-label"), "Copy command");
    }
    assert.ok(!node.attributes.has("contenteditable"));
    assert.ok(!("contentEditable" in node));
    assert.ok(!("contenteditable" in node));
    assert.notEqual(node.attributes.get("role"), "textbox");
  }
  assert.match(view.textContent, /Not reachable/);
  assert.match(view.textContent, /If the testnet service is locked/);
  assert.deepEqual([...view.elements()].filter(node => node.name === "code").map(node => node.textContent),
    ["sudo zenvoyd --dir /var/lib/zenvoy/testnet unlock-service",
      "sudo -u zenvoy zenvoyd --dir /var/lib/zenvoy/testnet run",
      "sudo -u zenvoy zenvoyd --dir /var/lib/zenvoy/testnet init"]);
  assert.doesNotMatch(view.textContent, /passphrase|wallet locked|service restarted|[•●]{2,}/i);
});

test("each terminal preview opens only inert text and Close, with no input or execution", async t => {
  const view = snapshot("locked");
  const dialog = [...view.elements()].find(node => node.name === "dialog");
  const rows = [...view.elements()].filter(node => node.className === "copyable");
  assert.equal(rows.length, 3);
  const unexpected = t.mock.fn();
  globalThis.window = { open: unexpected, __TAURI_INTERNALS__: { invoke: unexpected } };
  navigator.clipboard = { writeText: unexpected };
  t.after(() => {
    delete globalThis.window;
    delete navigator.clipboard;
  });

  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  for (const [index, row] of rows.entries()) {
    const [value, open, copy] = row.children;
    assert.equal(value.textContent, [commands.unlock, commands.run, commands.init][index]);
    assert.equal(open.textContent, "Open in terminal");
    assert.equal(open.className, "btn primary");
    assert.equal(open.attributes.get("aria-describedby"), value.id);
    assert.equal(copy.textContent, "Copy");
    await open.onclick();
    assert.equal(dialog.open, true);
    assert.equal(document.activeElement, open);
    assert.deepEqual(controls(view), allowedControls("Active").locked);
    const nodes = [...dialog.elements()];
    assert.deepEqual(nodes.filter(node => node.name === "code").map(node => node.textContent), [value.textContent]);
    assert.equal(nodes.find(node => node.name === "p").textContent,
      "Preview. The app would open your terminal with this command typed. You check it, press Enter and type any password there. The app never sees it.");
    nodes.find(node => node.name === "button").onclick();
    assert.equal(dialog.open, false);
    assert.equal(unexpected.mock.callCount(), 0);
  }
});

test("deployment requirements and first run show no invented observations", () => {
  const view = snapshot("policy");
  assert.ok(view.textContent.includes(policyHash));
  assert.equal(view.textContent.match(/Not checked/g)?.length, 4);
  assert.match(view.textContent, /sudo \/usr\/local\/bin\/zenvoyd --dir \/var\/lib\/zenvoy\/testnet doctor/);
  assert.match(view.textContent, /Run as root.*absolute path.*example.*exit code is 0/);
  // Adjacent elements run together in textContent, hiding word boundaries.
  for (const screen of [view, snapshot("setup")]) {
    for (const node of screen.elements()) {
      for (const child of node.children) {
        if (typeof child === "string") {
          assert.doesNotMatch(child, /\b(?:Done|Now|Next|Pass|Passed|Last run|Step \d+ of)\b/i);
        }
      }
    }
  }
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

// Keep the expected actions independent of the renderer. Repeated controls count,
// including links inside the closed directory and the disabled component example.
const picker = "button Mock data (Mock data · Browse screens)";
const directory = [
  "dialog directory", "button Close", "#overview Spending overview", "#payments Payments",
  "#payment Paid and delivered", "#denied Payee mismatch", "#policy Policy & checks",
  "#setup Prepare your first payment", "#locked Not reachable", "#paused Pause status",
  "#timeout Pause timeout example", "#states Service and payment states", "#agent Agent API",
  "#terminal Operator CLI", "#brand Brand foundations", "#components Controls and feedback",
];
const rail = [
  "details navigation", "summary Zenvoy402Menu", "#overview Overview", "#payments Payments",
  "#policy Policy & checks", "#setup First run", "#terminal Operator CLI",
];
const sheet = ["#overview Zenvoy402 (Zenvoy402 overview)", picker];
const ledger = ["#states Request states", "#denied View refusal", "#payment View payment"];
const copy = key => "Copy command " + commands[key];
const pin = "Copy testnet pin " + policy.pin;

function allowedControls(status) {
  const guide = ["#overview Check status", "#terminal Operator commands"];
  const panel = (id, ...content) => {
    const controls = ["#" + id + " Skip to panel content", ...rail];
    if (id === "locked") return [...controls, "#states Request states", ...content];
    controls.push("button Documentation (Documentation and preview screens)", picker);
    if (id !== "setup") {
      if (status === "Active") controls.push("button Pause spending");
      else if (status === "Pause requested") controls.push("button Pause requested");
      else if (id === "paused" || id === "timeout") controls.push(copy(status === "Paused" ? "resume" : "signal"));
      else {
        controls.push("#paused " + status);
        if (status === "Pause not confirmed") controls.push(copy("signal"));
      }
    }
    return [...controls, ...content, ...directory];
  };
  return {
    overview: panel("overview", "#denied Review", ...ledger),
    payments: panel("payments", ...ledger),
    payment: panel("payment", "#overview Overview", "#payments All payments", pin, "#agent See what the agent receives"),
    denied: panel("denied", "#overview Overview", "#payments All payments", "#policy Review the saved rule"),
    policy: panel("policy", "#terminal Operator commands", pin, "Copy policy hash " + policyHash, copy("doctor")),
    setup: panel("setup", "#terminal Open setup guide", "#terminal Review operator commands"),
    locked: panel("locked", ...["unlock", "run", "init"].flatMap(key => ["button Open in terminal", copy(key)]),
      "dialog terminal-preview", "button Close"),
    paused: panel("paused", ...guide),
    timeout: panel("timeout", ...guide),
    states: [...sheet, "#denied View a refused request", "#setup View setup steps", "#agent View agent guide",
      "#terminal Open pause guide", copy("signal"), "#timeout View timeout example", "#paused Review pause",
      "#locked View service state", "#agent View delivery guidance", "#terminal Review ledger commands",
      "#payments Review payment history", "#denied Inspect refusal", "#agent Agent API docs", ...directory],
    agent: [...sheet, "#setup Operator guide", ...directory],
    terminal: [...sheet, "#policy Deployment checks",
      ...["init", "backup", "policy", "address", "run", "signal", "status", "pause", "resume", "ledger",
        "unlock", "resume", "policy", "backup", "unlock", "doctor", "send"].map(copy), ...directory],
    brand: [...sheet, ...directory],
    components: [...sheet, "#setup Continue", "#policy Check policy", "disabled button Pause",
      "#denied Review decision", ...directory],
  };
}

const passive = new Set("aside b bdi br circle code div h1 h2 h3 header img main nav p path pre section small span svg table tbody td th thead tr".split(" "));
function controls(view) {
  const nodes = [...view.elements()];
  const result = [];
  for (const node of nodes) {
    const { name, attributes, textContent } = node;
    const keys = [...Object.keys(node), ...attributes.keys()];
    for (const key of keys) {
      if (key === "onclick" && !attributes.has(key)) {
        if (name === "button" && !node.disabled) continue;
        if (name === "a" && ["skip", "split"].includes(node.className)) continue;
      }
      if (key === "tabIndex" && name === "b" && node.tabIndex === -1) continue;
      assert.doesNotMatch(key, /^(on|tabindex|contenteditable|accesskey|draggable)/i, name);
    }
    const role = attributes.get("role") ?? node.role;
    if (role) assert.ok(["status", "table", "rowgroup", "row", "columnheader", "cell"].includes(role), role);
    if (passive.has(name)) continue;
    const aria = attributes.get("aria-label") ?? node.ariaLabel;
    const label = textContent + (aria ? " (" + aria + ")" : "");
    if (name === "button") {
      assert.equal(node.type, "button", label);
      if (textContent === "Copy") {
        const id = attributes.get("aria-describedby");
        assert.ok(id && !node.disabled);
        const value = nodes.find(item => item.id === id);
        result.push(aria + " " + value.textContent);
      } else {
        result.push((node.disabled ? "disabled " : "") + "button " + label);
      }
    } else if (name === "a") result.push(node.href + " " + label);
    else if (name === "summary") result.push("summary " + label);
    else if (name === "details" || name === "dialog") result.push(name + " " + node.className);
    else assert.fail("Unexpected control " + name + " " + label);
  }
  return result;
}

test("every route exposes only its listed controls throughout a pause", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  for (const outcome of ["confirm", "timeout"]) {
    const service = new MockService();
    const check = () => {
      const allowed = allowedControls(service.status);
      assert.deepEqual(Object.keys(allowed).sort(), Object.keys(screens).sort());
      for (const [id, expected] of Object.entries(allowed)) {
        assert.deepEqual(controls(snapshot(id, service)), expected, id + " / " + service.status);
      }
    };
    check();
    const pause = service.pause(outcome);
    check();
    t.mock.timers.runAll();
    await pause;
    check();
  }
});

test("all routes have a visible badge, one heading and only internal navigation", () => {
  for (const id of Object.keys(screens)) {
    const view = snapshot(id);
    const nodes = [...view.elements()];
    assert.equal(nodes.filter(node => node.name === "h1").length, 1, id);
    for (const logo of nodes.filter(node => node.className === "logo")) {
      assert.equal(logo.textContent, "Zenvoy402");
      assert.equal([...logo.elements()].find(node => node.className === "accent").textContent, "402");
    }
    const header = nodes.find(node => node.name === "header");
    assert.ok(header.textContent.includes("Mock data"), id);
    for (const node of nodes) {
      if (node.name === "a") {
        assert.ok(node.href.startsWith("#") && Object.hasOwn(screens, node.href.slice(1)), node.href);
      }
      assert.doesNotMatch(node.name, /^(input|textarea|select|form)$/);
      assert.ok(!node.attributes.has("contenteditable") && !("contentEditable" in node));
      assert.notEqual(node.attributes.get("role"), "textbox");
    }
  }
});

test("pause updates one mounted view, keeps focus and links to the confirmed status", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const session = newSession();
  const active = render("paused", session);
  assert.doesNotMatch(active.textContent, /paused|zenvoyd --dir \/var\/lib\/zenvoy\/testnet resume/i);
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
  assert.match(active.textContent, /Stop the daemon first.*zenvoyd --dir \/var\/lib\/zenvoy\/testnet resume/);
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
  for (const id of ["terminal", "states", "timeout", "paused", "overview", "payments", "payment", "denied", "policy"]) {
    const text = snapshot(id, session.service).textContent;
    assert.ok(text.includes(commands.signal), id);
    assert.match(text, /USR1 signal must be sent by the daemon's OS user or root/, id);
    assert.doesNotMatch(text, /as the service user/i, id);
  }
  assert.doesNotMatch(view.textContent, /Spending paused|zenvoyd --dir \/var\/lib\/zenvoy\/testnet resume/);
  assert.match(render("overview", session).textContent, /Pause not confirmed.*kill -USR1 <zenvoyd pid>/);
  await session.service.pause();
  assert.equal(session.service.status, "Pause not confirmed");
});

test("refusal guidance preserves the distinct pre-request pause message", () => {
  const states = snapshot("states").textContent;
  assert.ok(states.includes("pausedthe request was refused by the operator's policy"));
  for (const text of [states, snapshot("agent").textContent]) {
    assert.doesNotMatch(text, /same message/i);
  }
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
  assert.match(reference.textContent, /zenvoyd --dir \/var\/lib\/zenvoy\/testnet policy-check/);
  assert.ok(reference.textContent.includes('zenvoyd --dir /var/lib/zenvoy/testnet send --url https://<allowlisted-host>/<path> --to <pinned utest1…> --zats <n> --memo "<text>"'));
  assert.doesNotMatch(commands.textContent, /in a second terminal|zenvoyd (policy-edit|mnemonic)/i);
  assert.match(commands.textContent, /Stop the daemon first.*start and unlock/);
  assert.match(reference.textContent, /zenvoyd --dir \/var\/lib\/zenvoy\/testnet resume/);
  assert.match(reference.textContent, /zenvoyd --dir \/var\/lib\/zenvoy\/testnet backup/);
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
      const [value] = row.children;
      const [button, status] = row.children.slice(-2);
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

  const [value, , copy, status] = [...snapshot("locked").elements()]
    .find(node => node.className === "copyable").children;
  value.isConnected = true;
  let selected;
  browser.getSelection = () => ({ selectAllChildren: node => { selected = node; } });
  clipboard.writeText = async () => { throw new Error("Clipboard unavailable"); };
  await copy.onclick();
  assert.equal(selected, value);
  assert.match(status.textContent, /Ctrl\+C/);
});

test("not_accepted suggests retrying when retryable is true", () => {
  const row = [...snapshot("agent").elements()]
    .find(node => node.className === "api-row rule" && node.children[0].textContent === "not_accepted");
  assert.match(row.children[1].textContent, /retry the same request.*before.*expires.*retryable.*true/i);
  assert.doesNotMatch(row.children[1].textContent, /\bstop\b/i);
});
