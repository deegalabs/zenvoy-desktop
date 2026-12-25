import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

function* sources(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!["target", "gen"].includes(entry.name)) yield* sources(path);
    } else if (!/\.(png|ico|lock)$/.test(path)) {
      yield path;
    }
  }
}

const read = path => readFileSync(path, "utf8");

// Match references as well as calls, including aliases and quoted property names.
// Computed global access can also assemble an API name from separate strings.
const network = /\b(?:fetch|XMLHttpRequest|WebSocket|WebSocketStream|EventSource|sendBeacon|WebTransport|RTCPeerConnection)\b|\b(?:window|globalThis|self|navigator)\s*(?:\?\.)?\s*\[/i;

test("network guard catches direct, aliased and bracket access", () => {
  for (const api of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "sendBeacon"]) {
    assert.match(`const request = ${api};`, network);
    assert.match(`client["${api}"]()`, network);
  }
  assert.match("globalThis['fe' + 'tch']", network);
  assert.doesNotMatch("pay_and_fetch fetch_failed", network);
});

test("application and build sources exclude networking and HTML injection", () => {
  const forbidden = /innerHTML|(?:https?:)?\/\/(?:localhost|127\.|0\.0\.0\.0|\[::1\])/i;
  for (const root of ["src", "scripts", "src-tauri"]) {
    for (const file of sources(root)) {
      const source = read(file);
      assert.doesNotMatch(source, network, file);
      assert.doesNotMatch(source, forbidden, file);
    }
  }
});

test("frontend uses only bundle-relative imports and inert terminal text", () => {
  for (const file of sources("src")) {
    const text = read(file);
    assert.doesNotMatch(text, /^\s*import\s+(?:[^;]*?\sfrom\s+)?["'](?!\.\.?\/)|\bimport\s*\(/m, file);
    assert.doesNotMatch(text, /\b(?:confirm|review)\s+(?:send|manual payment)|\bmanual payment\b/i, file);
  }
  assert.deepEqual(JSON.parse(read("package.json")).dependencies ?? {}, {});
});

test("native host permits only the main window's zoom hotkeys on platforms that require it", () => {
  const config = JSON.parse(read("src-tauri/tauri.conf.json"));
  assert.equal(config.build.frontendDist, "../dist");
  assert.equal(config.build.devUrl, undefined);
  assert.equal(config.productName, "Zenvoy402 Preview");
  assert.equal(config.app.windows.length, 1);
  assert.equal(config.app.windows[0].zoomHotkeysEnabled, true);
  assert.ok(!config.app.withGlobalTauri);
  assert.equal(config.app.security.freezePrototype, true);
  assert.deepEqual(config.app.security.capabilities, [{
    identifier: "preview-zoom", windows: ["main"], platforms: ["linux", "macOS"],
    permissions: ["core:webview:allow-set-webview-zoom"],
  }]);
  const html = read("src/index.html");
  assert.doesNotMatch(html, /<(?:input|textarea)\b|contenteditable/i);
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.equal(config.app.security.csp, policy + "; frame-ancestors 'none'");
  assert.equal(policy, "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
  assert.doesNotMatch(read("src-tauri/src/main.rs"), /invoke_handler|\.plugin\(|tauri::command|\.expect\(/);
  assert.doesNotMatch(read("src-tauri/Cargo.toml"), /tauri-plugin|zenvoyd/);
});

test("the Tauri CLI and crate are pinned to the same 2.11 minor", () => {
  const cli = JSON.parse(read("package.json")).devDependencies["@tauri-apps/cli"];
  assert.match(cli, /^2\.11\.\d+$/);
  assert.match(read("src-tauri/Cargo.toml"), /^tauri = "=2\.11\.6"$/m);
});

test("the accent, artwork and design sheet use brand gold without legacy purple", () => {
  for (const file of sources("src")) {
    assert.doesNotMatch(read(file), /purple|#(?:bd|b5)9aff|(?:189|181)[,\s]+154[,\s]+255/i, file);
  }
  assert.match(read("src/styles.css"), /--accent:\s*#F4B728;/i);
  assert.match(read("src/brand.svg"), /#F4B728/i);
  assert.match(read("src/sheets.css"), /\.swatch\.gold/);
});

test("the page has a gold tab icon and the build copies it", () => {
  assert.match(read("src/index.html"), /<link rel="icon" href="\.\/icon\.svg" type="image\/svg\+xml">/);
  assert.match(read("src/icon.svg"), /#F4B728/i);
  assert.match(read("scripts/assets.mjs"), /"icon\.svg"/);
});

test("both native icons match the reviewed gold PNG", () => {
  const png = readFileSync("src-tauri/icons/icon.png");
  const ico = readFileSync("src-tauri/icons/icon.ico");
  assert.equal(createHash("sha256").update(png).digest("hex"),
    "fef44eb174f2c11a4930c9b90f2849606c4fe1daa405de32a3f2ecacf97c04b6");
  assert.equal(ico.readUInt16LE(4), 1);
  assert.deepEqual(ico.subarray(ico.readUInt32LE(18)), png);
});

test("terminal previews have no process, shell, native invocation or external launch API", () => {
  const native = /\b(?:__TAURI\w*|invoke|child_process|exec(?:File)?(?:Sync)?|execute|spawn(?:Sync)?|openUrl|openPath|openExternal)\b/i;
  const launch = /\b(?:Command|shell)\s*\.\s*(?:create|open|sidecar)\b|\b(?:eval|prompt|open|Function)\s*\(/;
  for (const file of sources("src")) {
    if (!file.endsWith(".ts")) continue;
    const source = read(file);
    assert.doesNotMatch(source, native, file);
    assert.doesNotMatch(source, launch, file);
  }
});
