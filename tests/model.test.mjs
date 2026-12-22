import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  screens, screenFromHash, requests, policy, left, spent, policyHash,
  segmentSize, validCap, zats, deploymentChecks, setupSteps, MockService, confirmationDelay,
} from "../src/mock/model.ts";
import { states, diagnostics, refusals, exampleResponse, apiErrors } from "../src/mock/states.ts";

test("all snapshots and state links resolve, unknown fragments fall back to overview", () => {
  assert.equal(Object.keys(screens).length, 12);
  for (const id of Object.keys(screens)) assert.equal(screenFromHash("#" + id), id);
  for (const hash of ["", "#", "#__proto__", "#constructor", "#missing"]) {
    assert.equal(screenFromHash(hash), "overview");
  }
  assert.equal(states.length, 9);
  for (const [, , , , target] of states) assert.ok(Object.hasOwn(screens, target));
});

test("only paid requests count towards the rolling budget", () => {
  assert.deepEqual(requests.map(row => row.details), ["denied", "payment", null]);
  assert.equal(requests[0].decision, "Refused");
  assert.equal(spent, 100_000);
  assert.equal(spent / segmentSize, 10);
  assert.equal(policy.daily / segmentSize, 30);
  assert.equal(zats(left), "200,000 zats");
  assert.equal(policy.perCall, 60_000);
  assert.match(policy.pin, /^utest1[a-z0-9]+$/);
  assert.equal(policyHash, createHash("sha256").update(JSON.stringify(policy)).digest("hex"));
});

test("setup instructions and deployment requirements contain no observed results", () => {
  assert.equal(setupSteps.length, 5);
  assert.equal(deploymentChecks.length, 4);
  for (const row of [...setupSteps, ...deploymentChecks]) assert.equal(row.length, 2);
});

test("a fixed-reason pause stays pending until the mock confirms it", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const service = new MockService();
  assert.equal(service.status, "Active");
  assert.equal(service.reason, null);
  const confirmation = service.pause();
  assert.equal(service.status, "Pause requested");
  assert.equal(service.reason, "Owner action");
  t.mock.timers.tick(confirmationDelay - 1);
  await service.pause();
  assert.equal(service.status, "Pause requested");
  t.mock.timers.tick(1);
  await confirmation;
  assert.equal(service.status, "Paused");
  await service.pause();
  assert.equal(service.status, "Paused");
  assert.equal(service.reason, "Owner action");
});

test("agent fixtures preserve exact codes and expose no operator details", () => {
  const message = "payment refused by the operator's spending policy";
  assert.equal(diagnostics.length, 6);
  assert.deepEqual(refusals, ["payee_mismatch", "budget_exhausted", "paused"].map(code => ({ code, message })));
  assert.deepEqual(exampleResponse, { id: 7, ok: false, error: { code: "payee_mismatch", message } });
  assert.deepEqual(apiErrors.map(([code]) => code),
    ["not_accepted", "fetch_failed", "busy", "too_many_requests", "invalid_request"]);
});

test("the cap example accepts positive whole zats only", () => {
  for (const input of ["1", "60000"]) assert.ok(validCap(input));
  for (const input of ["", "0", "01", "2.5", "-1", " 3", "1e3"]) assert.ok(!validCap(input));
});

test("operator examples distinguish the running signal from stopped-only operations", async () => {
  const { commands, operations, walletSetup } = await import("../src/mock/commands.ts");
  assert.deepEqual(operations, [
    "# Stop new payments · Daemon running", "kill -USR1 <zenvoyd pid>",
    "# Daemon stopped only · Choose one operation", 'zenvoyd pause --reason "<why>"',
    "zenvoyd resume", "zenvoyd status", "zenvoyd ledger verify",
  ]);
  assert.deepEqual(walletSetup.filter(line => !line.startsWith("#")),
    ["zenvoyd init", "zenvoyd backup", "zenvoyd policy-check", "zenvoyd address", "zenvoyd run"]);
  assert.equal(commands.doctor, "sudo /usr/local/bin/zenvoyd doctor");
  assert.equal(commands.unlock, "sudo zenvoyd --dir /var/lib/zenvoy/testnet unlock-service");
  assert.equal(commands.send, 'zenvoyd send --url https://<allowlisted-host>/<path> --to <pinned utest1…> --zats <n> --memo "<text>"');
  assert.deepEqual(new Set([...operations, ...walletSetup].filter(line => !line.startsWith("#"))
    .concat(commands.doctor, commands.unlock, commands.send)), new Set(Object.values(commands)));
});
