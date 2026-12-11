import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { buildToolTable, dispatchToolCall } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./stub_document.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

const BASE = "http://127.0.0.1:8091";
const NETWORK_NAME = "sec_auditor";
const PAGE_HTML = await readFile(new URL("../index.html", import.meta.url), "utf8");
globalThis.document = StubDocument.fromHtml(PAGE_HTML, `${BASE}/`);

const { registerActions } = await import("../site-actions.js");
const { App } = await import("../script.js");
const { registerActions: registerBridgeActions } = await import("../bridge/bridge-actions.js");
const { AssistantMount } = await import("../site.js");

const scope = () => ({ base: BASE, network: NETWORK_NAME });

function makeContext(loaded, registry, confirm) {
  return {
    network: loaded.network,
    manifest: loaded.manifest,
    actions: registry,
    baseOrigin: BASE,
    displayOrigin: new URL(BASE).host,
    trace: new TraceBus(),
    isTop: true,
    frontMan: loaded.network.findFrontMan(),
    history: [],
    llm: new ScriptedModel([]),
    confirmWebsiteActions: confirm
  };
}

test("ShieldSec network definition validates cleanly with zero issues", async () => {
  const config = JSON.parse(await readFile(new URL("../sec_auditor.network.json", import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const network = new AgentNetwork(config, NETWORK_NAME);
  const { errors, warnings } = validateNetwork(network);
  assert.equal(errors.length, 0);
  assert.equal(warnings.length, 0);
  assert.equal(manifest.networks[0].front_man, "sec_auditor_assistant");
});

test("ShieldSec site actions evaluate stacks, refuse invalid region, and confirm attestations", async () => {
  const config = JSON.parse(await readFile(new URL("../sec_auditor.network.json", import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const loaded = { config, manifest, network: new AgentNetwork(config, NETWORK_NAME) };

  const registry = new ActionRegistry();
  registerActions({ register: registry.register.bind(registry, scope()) });

  const badRegion = App.page.runAudit({ services: ["edge-gateway"], region: "mars-1" });
  assert.equal(badRegion.ok, false);

  let confirmedName = null;
  const ctx = makeContext(loaded, registry, async (items) => {
    const content = AssistantMount.dialogContent(items[0]);
    confirmedName = content.details.Reviewer;
    return true;
  });
  const spec = loaded.network.getAgentSpec("sec_auditor_assistant");
  const table = await buildToolTable(ctx, spec, [], null);

  const rawAudit = await dispatchToolCall(ctx, table.toolByName.get("website_evaluate_architecture"), {
    services: ["edge-gateway", "redis-semantic-cache", "managed-postgres"],
    region: "eu-central",
    budgetUsd: 400,
    estimatedCostUsd: 135
  }, null, []);
  const auditRes = typeof rawAudit === "string" ? JSON.parse(rawAudit) : rawAudit;
  assert.equal(auditRes.status, "succeeded");
  assert.equal(auditRes.result.audit.score, 100);
  assert.equal(auditRes.result.audit.grade, "A");

  const rawAttest = await dispatchToolCall(ctx, table.toolByName.get("website_log_compliance_attestation"), {
    reviewer: "Maya Rao",
    version: App.page.version
  }, null, []);
  const attestRes = typeof rawAttest === "string" ? JSON.parse(rawAttest) : rawAttest;
  assert.equal(confirmedName, "Maya Rao");
  assert.equal(attestRes.status, "succeeded");
  assert.equal(attestRes.result.receipt.attestationId, "SEC-1001");
});

test("ShieldSec declined attestation does nothing", async () => {
  const config = JSON.parse(await readFile(new URL("../sec_auditor.network.json", import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const loaded = { config, manifest, network: new AgentNetwork(config, NETWORK_NAME) };
  const registry = new ActionRegistry();
  registerActions({ register: registry.register.bind(registry, scope()) });
  const beforeCount = App.page.attestations.length;

  const ctx = makeContext(loaded, registry, async () => false);
  const spec = loaded.network.getAgentSpec("sec_auditor_assistant");
  const table = await buildToolTable(ctx, spec, [], null);

  const raw = await dispatchToolCall(ctx, table.toolByName.get("website_log_compliance_attestation"), {
    reviewer: "Declined Test",
    version: App.page.version
  }, null, []);
  const res = typeof raw === "string" ? JSON.parse(raw) : raw;
  assert.equal(res.status, "cancelled");
  assert.equal(App.page.attestations.length, beforeCount);
});

test("ShieldSec bridge exposes read-only audit preview cleanly", async () => {
  const bridgeReg = new ActionRegistry();
  registerBridgeActions({ register: bridgeReg.register.bind(bridgeReg, scope()) });
  const catalog = bridgeReg.catalog(scope());
  assert.ok(catalog.some((e) => e.name === "get_audit_rules" && e.availability === "bridge"));
  assert.ok(catalog.some((e) => e.name === "audit_stack_preview" && e.availability === "bridge"));
  const entry = [...bridgeReg.entries.values()].find((e) => e.name === "audit_stack_preview");
  const res = await entry.execute({
    services: ["llm-gpu-cluster"],
    region: "us-east",
    budgetUsd: 200,
    estimatedCostUsd: 250
  });
  assert.equal(res.ok, true);
  assert.ok(res.score < 70);
});
