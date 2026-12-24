import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  budgetCharge, screens, screenFromHash, requests, policy, left, spent, policyHash,
  segmentSize, zats, deploymentChecks, setupSteps, MockService, confirmationDelay,
} from "../src/mock/model.ts";
import { states, diagnostics, refusals, exampleResponse, apiErrors } from "../src/mock/states.ts";

test("all snapshots resolve, unknown fragments fall back to overview", () => {
  assert.equal(Object.keys(screens).length, 20);
  for (const id of Object.keys(screens)) assert.equal(screenFromHash("#" + id), id);
  for (const hash of ["", "#", "#__proto__", "#constructor", "#missing"]) {
    assert.equal(screenFromHash(hash), "overview");
  }
  assert.equal(states.length, 10);
});

test("only paid requests count towards the rolling budget", () => {
  assert.deepEqual(requests.map(row => row.details), ["denied", "payment", null]);
  assert.equal(requests[0].decision, "Refused");
  assert.deepEqual(requests.map(budgetCharge), [0, 75_000, 75_000]);
  assert.equal(spent, 150_000);
  assert.equal(spent / segmentSize, 15);
  assert.equal(policy.daily / segmentSize, 30);
  assert.equal(zats(left), "150,000 zats");
  assert.equal(policy.perCall, 60_000);
  assert.match(policy.pin, /^utest1[a-z0-9]+$/);
  assert.equal(policyHash, createHash("sha256").update(JSON.stringify(policy)).digest("hex"));
});

test("setup instructions and deployment requirements contain no observed results", () => {
  assert.deepEqual(setupSteps.map(step => step.name), [
    "Separate the accounts", "Create the wallet", "Back up the wallet", "Set the first rule",
    "Accept the rule", "Get your wallet address", "Start the service", "Fund with test coins", "Try a paid request",
  ]);
  assert.deepEqual(setupSteps.flatMap(step => step.commands),
    ["init", "backup", "policy", "accept", "address", "run", "unlock", "status"]);
  assert.deepEqual(deploymentChecks, [
    ["Native Linux host", "Exclude WSL."],
    ["Separate OS accounts", "Use different agent and service users."],
    ["No path to root", "Review privileges and Docker access."],
    ["Service files", "Prevent the agent from modifying the policy or ledger."],
  ]);
});

test("a fixed-reason pause stays pending until the mock confirms it", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const service = new MockService();
  assert.equal(service.status, "Active");
  assert.equal(service.reason, null);
  const confirmation = service.pause();
  assert.equal(service.status, "Pause requested");
  assert.equal(service.reason, "Operator action");
  t.mock.timers.tick(confirmationDelay - 1);
  await service.pause();
  assert.equal(service.status, "Pause requested");
  t.mock.timers.tick(1);
  await confirmation;
  assert.equal(service.status, "Paused");
  await service.pause();
  assert.equal(service.status, "Paused");
  assert.equal(service.reason, "Operator action");
});

test("agent fixtures preserve exact codes and expose no operator details", () => {
  const message = "payment refused by the operator's spending policy";
  assert.equal(diagnostics.length, 6);
  assert.deepEqual(refusals, [
    { code: "payee_mismatch", message },
    { code: "budget_exhausted", message },
    { code: "paused", message: "the request was refused by the operator's policy" },
  ]);
  assert.deepEqual(exampleResponse, { id: 7, ok: false, error: { code: "payee_mismatch", message, retryable: false, owner_action: true } });
  assert.deepEqual(apiErrors.map(([code]) => code),
    ["not_accepted", "fetch_failed", "busy", "too_many_requests", "invalid_request"]);
});

test("every non-root testnet command selects the service account", async () => {
  const { commands } = await import("../src/mock/commands.ts");
  for (const [key, command] of Object.entries(commands)) {
    if (["signal", "unlock", "doctor"].includes(key)) continue;
    assert.ok(command.startsWith("sudo -u zenvoy zenvoyd --dir /var/lib/zenvoy/testnet "), key);
  }
});

test("operator examples keep the testnet paths and reviewed syntax", async () => {
  const { commands } = await import("../src/mock/commands.ts");
  const service = "sudo -u zenvoy zenvoyd --dir /var/lib/zenvoy/testnet";
  assert.deepEqual(commands, {
    init: `${service} init`, run: `${service} run`, backup: `${service} backup`,
    policy: `${service} policy-check`, accept: `${service} policy-accept --sha256 <the sha256 above>`,
    address: `${service} address`, signal: "kill -USR1 <zenvoyd pid>",
    pause: `${service} pause --reason "<why>"`, resume: `${service} resume`, status: `${service} status`,
    export: `${service} ledger export`, ledger: `${service} ledger verify`,
    doctor: "sudo /usr/local/bin/zenvoyd --dir /var/lib/zenvoy/testnet doctor",
    unlock: "sudo zenvoyd --dir /var/lib/zenvoy/testnet unlock-service",
    send: `${service} send --url https://<allowlisted-host>/<path> --to <pinned utest1…> --zats <n> --memo "<text>"`,
  });
});
