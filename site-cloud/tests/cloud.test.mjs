import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, filterSlyData, redactSlyData, validateNetwork } from "../runtime/kernel.js";
import { buildToolTable, dispatchToolCall } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./stub_document.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

const BASE = "http://127.0.0.1:8090";
const NETWORK_NAME = "cloud_architect";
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

test("AetherMesh Cloud Architect network validates cleanly with specialist and peer target", async () => {
  const config = JSON.parse(await readFile(new URL("../cloud_architect.network.json", import.meta.url), "utf8"));
  const network = new AgentNetwork(config, NETWORK_NAME);
  const { errors, warnings, externals } = validateNetwork(network);
  assert.equal(errors.length, 0);
  assert.equal(warnings.length, 0);
  assert.ok(network.agents ? true : network.specMap.has("finops_specialist"));
  assert.ok(network.specMap.has("cloud_architect_assistant"));
  assert.equal(externals.length, 1);
});

test("Cloud Architect add_service, stale version/cost guards, and confirmed deployment work end-to-end", async () => {
  const config = JSON.parse(await readFile(new URL("../cloud_architect.network.json", import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const loaded = { config, manifest, network: new AgentNetwork(config, NETWORK_NAME) };

  const registry = new ActionRegistry();
  registerActions({ register: registry.register.bind(registry, scope()) });

  assert.equal(App.page.addService("nonexistent-node", 1).ok, false);

  const stale = AssistantMount.reviewDetails("deploy_demo_blueprint", {
    projectName: "AetherPilot",
    environment: "staging",
    version: 999
  });
  assert.match(stale.refusal, /changed/i);

  let confirmedProject = null;
  const ctx = makeContext(loaded, registry, async (items) => {
    confirmedProject = AssistantMount.reviewDetails(items[0].action, items[0].arguments).Project;
    return true;
  });
  const spec = loaded.network.getAgentSpec("cloud_architect_assistant");
  const table = await buildToolTable(ctx, spec, [], null);

  const rawAdd = await dispatchToolCall(ctx, table.toolByName.get("website_add_service"), {
    id: "redis-semantic-cache",
    quantity: 1
  }, null, []);
  const addRes = typeof rawAdd === "string" ? JSON.parse(rawAdd) : rawAdd;
  assert.equal(addRes.status, "succeeded");
  assert.equal(addRes.result.ok, true);

  const rawDeploy = await dispatchToolCall(ctx, table.toolByName.get("website_deploy_demo_blueprint"), {
    projectName: "AetherPilot",
    environment: "staging",
    version: App.page.version,
    expectedMonthlyUsd: App.page.stackLines().monthlyTotalUsd
  }, null, []);
  const deployRes = typeof rawDeploy === "string" ? JSON.parse(rawDeploy) : rawDeploy;
  assert.equal(confirmedProject, "AetherPilot");
  assert.equal(deployRes.status, "succeeded");
  assert.equal(deployRes.result.receipt.deploymentId, "AM-1001");
  assert.equal(deployRes.result.receipt.simulated, true);
});

test("Cloud Architect bridge shares catalog reads and sly_data redaction protects secrets", async () => {
  const bridgeReg = new ActionRegistry();
  registerBridgeActions({ register: bridgeReg.register.bind(bridgeReg, scope()) });
  const entry = [...bridgeReg.entries.values()].find((e) => e.name === "get_cloud_state");
  assert.equal(entry.availability, "bridge");
  const res = await entry.execute({});
  assert.ok(res.catalog.length >= 8);

  const redacted = redactSlyData({ apiKey: "secret-123", regionHint: "eu" });
  assert.equal(redacted.apiKey, "<redacted>");
  const filtered = filterSlyData({ apiKey: "secret-123", tenantTier: "free" }, ["tenantTier"]);
  assert.deepEqual(filtered, { tenantTier: "free" });
});
