# AetherMesh Open Agentic Web Ecosystem

> Two interoperable, browser-native **Open Agentic Web (MVP Spec 0.3)** websites that collaborate directly in the visitor's browser over CORS — combining interactive Cloud & AI architecture design (**AetherMesh Cloud Architect Studio**) with independent compliance & FinOps auditing (**ShieldSec Peer Compliance Auditor**).

- **Live Primary Studio:** https://aethermesh-cloud-studio.vercel.app
- **Live Peer Auditor:** https://shieldsec-peer-auditor.vercel.app
- **Public Repository:** https://github.com/AYYAPPARAYUDU/aethermesh-agentic-web

Built for **The Open Agentic Web Challenge** (Cognizant AI Lab × MIT Media Lab NANDA × Mozilla × AWS).

---

## Architecture Overview

AetherMesh demonstrates decentralized site-to-site AI agent collaboration with **zero agent backend server** and **zero key custody**:

```text
+---------------------------------------------------+          CORS / bridge/action-bridge.html          +---------------------------------------------------+
|  Site 1: AetherMesh Cloud Architect Studio        |  ---------------------------------------------------->  |  Site 2: ShieldSec Peer Compliance Auditor        |
|  (./site-cloud)                                   |                                                        |  (./site-auditor)                                 |
|                                                   |  <----------------------------------------------------  |                                                   |
|  * Front-man: cloud_architect_assistant           |     Read-only peer tools & allowlisted linking         |  * Front-man: sec_auditor_assistant               |
|  * Specialist: finops_specialist                  |     (agent-manifest.json + sec_auditor.network.json)   |  * Standards: SOC 2, GDPR, OWASP API, FinOps      |
|  * UI: Live SVG Topology, Cost/p95 Simulator      |                                                        |  * UI: Live Compliance Matrix & Scorecards        |
|  * Guarded Actions (ActionRegistry):              |                                                        |  * Guarded Actions (ActionRegistry):              |
|    - get_cloud_state        (read)                |                                                        |    - get_audit_rules        (read · bridge)       |
|    - add_cloud_service      (read/state)          |                                                        |    - audit_stack_preview    (read · bridge)       |
|    - set_cloud_stack        (read/state)          |                                                        |    - record_audit_attestation (irreversible)     |
|    - deploy_demo_blueprint  (irreversible)        |                                                        |                                                   |
+---------------------------------------------------+                                                        +---------------------------------------------------+
                         |                                                                                                            |
                         +--------------------------+     Visitor BYOK Key stays strictly in browser     +----------------------------+
                                                    v     (Otari / OpenRouter / Gemini / OpenAI-compat)  v
                                          Visitor Browser (runtime/sandbox-worker.js CSP + Web Runtime)
```

---

## MVP Profile 0.3 Conformance Checklist

Every requirement from the Cognizant / NANDA **Worldwide Agentic Web MVP Spec (Profile 0.3)** is implemented across both static sites:

1. **Client-Side Browser Execution:** `runtime/` runs multi-agent orchestration completely in the visitor's browser (`sandbox-worker.js` with locked CSP `default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`).
2. **BYOK Inference & Strict Key Isolation:** Visitors bring their own key (Otari, OpenRouter, Gemini, or custom OpenAI-compatible router). Keys live in browser memory/session only and are never forwarded to publisher origins or peer websites.
3. **Public Discovery Artifacts:** Both sites expose `agent-manifest.json`, `*.network.json`, `links.json`, `agent-mcp.json`, `.well-known/nsdeploy.json`, and `.well-known/nsdeploy-agent.json`.
4. **Cross-Origin Resource Sharing (`vercel.json`):** Public `.json` artifacts and `.well-known/*` endpoints send `Access-Control-Allow-Origin: *` while keeping HTML pages free of permissive CORS wildcard headers.
5. **Allowlisted Peer Policy (`allowed_peers` + `peer_policy`):** `site-cloud` explicitly allowlists only the verified `site-auditor` peer origin and requests visitor consent before remote invocation.
6. **Guarded Write Operations (`ActionRegistry`):** Safe read/preview tools run immediately (`get_cloud_state`, `audit_stack_preview`), while irreversible state-committing actions (`deploy_demo_blueprint`, `record_audit_attestation`) enforce explicit single-action user confirmation dialogs and stale-version protection (`version` check).
7. **Honest Scope Guardrails:** Simulated receipts (`AM-1001`, `SEC-5001`) make clear that no real AWS/GCP infrastructure is billed or modified.

---

## Local Setup & Verification

**Prerequisites:** Node.js `v20+` (verified on `v26.5.0`).

### 1. Run Unit & Integration Tests

```powershell
# Site 2: ShieldSec Peer Compliance Auditor
cd aethermesh-agentic-web\site-auditor
node --test tests\auditor.test.mjs

# Site 1: AetherMesh Cloud Architect Studio
cd ..\site-cloud
node --test tests\cloud.test.mjs
```

### 2. Serve Both Sites Locally with Spec-Compliant CORS & CSP Headers

Using the reference `serve_site.mjs` from `cognizant-ai-labs/agentic-web`:

```powershell
# Terminal 1 — Peer Auditor on port 8091
node path\to\serve_site.mjs .\site-auditor --port 8091

# Terminal 2 — Primary Cloud Architect Studio on port 8090
node path\to\serve_site.mjs .\site-cloud --port 8090
```

Open `http://127.0.0.1:8090` in your browser to inspect:
- Live catalog additions (`+ Add` / `−`) & live SVG topology wiring
- Monthly FinOps spend & p95 latency calculation + budget ceiling guardrails
- Runtime boot & cross-origin peer link card for **ShieldSec Peer Compliance Auditor** inside `#agent-app`

---

## Hosting Both Sites Live on Vercel (Public HTTPS)

Because `site-cloud` links to `site-auditor` across origins:

1. Deploy `site-auditor/` first as an independent static Vercel project (`https://<your-auditor>.vercel.app`).
2. Update the 4 local peer references (`http://127.0.0.1:8091`) inside `site-cloud/` to your live `https://<your-auditor>.vercel.app`:
   - `site-cloud/js/cloud-data.js` (`PEER_AUDITOR_URL`)
   - `site-cloud/cloud_architect.hocon` (`link_labels`, system prompt instruction, and `tools` entry)
   - `site-cloud/agent-manifest.json` (`allowed_peers`)
3. Rebuild `site-cloud`'s compiled artifacts using `build_network.mjs`, re-run `node --test`, and deploy `site-cloud/` to Vercel (`https://<your-cloud>.vercel.app`).
4. Verify live cross-origin discovery by opening `https://<your-cloud>.vercel.app` and confirming **ShieldSec Peer Compliance Auditor** appears under connected peer networks.
