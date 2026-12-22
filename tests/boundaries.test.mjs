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
