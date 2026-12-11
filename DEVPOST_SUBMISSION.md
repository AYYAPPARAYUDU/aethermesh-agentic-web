# Devpost Submission Kit — The Open Agentic Web Challenge

**Hackathon:** The Open Agentic Web Challenge (`https://cognizant-agenticweb.devpost.com/`)  
**Deadline:** January 11, 2027 · 8:00 AM PT (9:30 PM IST)  
**Prize Pool:** \$10,000 USD Cash (\$5,000 / \$3,000 / \$2,000) + \$2,750 Mozilla Otari Credits

---

## Copy-Paste Devpost Fields

### Project Name
`AetherMesh Open Agentic Web Studio & ShieldSec Peer Auditor`

### Elevator Pitch (Tagline, < 200 chars)
`Two interoperable Open Agentic Web (MVP 0.3) sites uniting interactive Cloud & AI stack architecture with cross-origin peer compliance auditing directly in your browser.`

### Built With (Tags)
`javascript` `html5` `css3` `svg` `open-agentic-web` `neuro-san` `web-workers` `cors` `byok` `vercel`

---

### Inspiration
Most AI developer tools today lock users inside proprietary SaaS dashboards where API keys sit on third-party servers and external integrations require complex backend OAuth proxies. With the **Open Agentic Web (MVP Profile 0.3)** specification from Cognizant AI Lab and MIT Media Lab NANDA, any static website can publish its capabilities cleanly (`agent-manifest.json`, `.network.json`, `links.json`, `.well-known/*`) and collaborate with independent peer agent websites right inside the visitor's browser.

We built **AetherMesh** to showcase how **two separate static sites** — a visual Cloud & AI Stack Architect and an independent Compliance Auditor — can interoperate safely over CORS with zero agent backend servers and strict client-side BYOK key isolation.

---

### What It Does
AetherMesh consists of two independent, spec-compliant Open Agentic Web sites:

1. **AetherMesh Cloud Architect Studio (`site-cloud/`)**
   - **Live Visual Canvas:** Add/remove Cloud & AI infrastructure nodes (Edge WAF, Compute Workers, Dedicated LLM GPU Node, Qdrant Vector DB, Managed Postgres + pgvector, Redis Semantic Cache, Event Stream, OpenTelemetry Trace Mesh) and watch the **interactive Bezier SVG topology**, monthly FinOps cost, p95 latency budget, and compliance posture update live.
   - **Multi-Agent Orchestration in Browser:** Coordinates a `cloud_architect_assistant` front-man with a dedicated `finops_specialist` advisor and cross-site peer calls.
   - **Guarded Site Actions:** Exposes `get_cloud_state`, `add_cloud_service`, `set_cloud_stack`, and an explicit confirmation-gated `deploy_demo_blueprint` action with optimistic version checks (`version` guard) to prevent race conditions.

2. **ShieldSec Peer Compliance Auditor (`site-auditor/`)**
   - **Independent Peer Origin:** Enforces **SOC 2 Type II**, **GDPR Data Residency**, **OWASP API Top 10**, and **FinOps Budget Discipline** rules.
   - **Read-Only CORS Bridge + Guarded Attestation:** Exports `get_audit_rules` and `audit_stack_preview` cleanly over CORS so AetherMesh's browser agent can consult it after visitor consent, while keeping `record_audit_attestation` gated behind an explicit confirmation prompt (`SEC-5001`).

---

### How We Built It
- **MVP Profile 0.3 Artifacts:** Authored clean HOCON agent networks (`cloud_architect.hocon`, `sec_auditor.hocon`) compiled with `build_network.mjs` into `*.network.json`, `agent-manifest.json`, `links.json`, `agent-mcp.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`, and `bridge/action-bridge.html`.
- **Single-Store Dual-Mode Control:** Both human UI controls (`+ Add` buttons, dropdowns, forms) and AI `ActionRegistry` handlers operate on the same underlying state store (`CloudArchitectPage` and `ShieldSecAuditorPage`), ensuring UI and agent remain 100% synchronized.
- **Zero-Custody Sandbox Execution:** Uses the official `runtime/` web worker sandbox (`sandbox-worker.js`) with locked CSP headers (`default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`) and client-only BYOK routing (`Otari`, `OpenRouter`, `Gemini`, or OpenAI-compatible endpoints).
- **Automated Verification:** Covered by `node --test` integration suites on both sites plus Playwright headless Chrome E2E verification and demo recording.

---

### Challenges We Ran Into
- Keeping **client UI state, optimistic concurrency checks (`version` mismatches), and browser agent confirmations** consistent across rapid multi-step tool calls without adding any backend database.
- Enforcing **strict CORS boundaries (`vercel.json`)** so only public `.json` discovery artifacts and bridge endpoints expose `Access-Control-Allow-Origin: *`, while HTML documents and visitor BYOK secrets never cross origin boundaries.

---

### What's Next for AetherMesh
- Publish live interactive FinOps Pareto frontier recommendations directly through CRUSE generative widgets.
- Add multi-peer federation presets (e.g., AWS Well-Architected reviewer peer + Terraform HCL exporter peer).

---

### Required Human Steps Before Clicking "Submit Project" on Devpost
1. **Deploy Both Sites Live to HTTPS (e.g., Vercel):**
   - Deploy `site-auditor/` first and copy its `https://<auditor-domain>.vercel.app` URL.
   - Replace the 4 `http://127.0.0.1:8091` references in `site-cloud/` (`js/cloud-data.js`, `cloud_architect.hocon`, `agent-manifest.json`), re-run `build_network.mjs` + `node --test`, and deploy `site-cloud/`.
2. **Push to a Public GitHub Repository:**
   - Upload `aethermesh-agentic-web/` (with updated HTTPS peer URLs) to a public GitHub repo under your account.
3. **Upload Demo Video to YouTube (< 2 minutes):**
   - Upload the recorded demo video at `videos/aethermesh-open-agentic-web-demo.webm` (kept under 2 minutes, unlisted or public on YouTube as required by Devpost).
4. **Paste Links & Screenshots into Devpost:**
   - Live Try-It Link: your deployed `https://<cloud-domain>.vercel.app` URL
   - GitHub Repo Link & YouTube Demo Link
   - Upload screenshots from our verification run (`cloud-initial.png`, `cloud-active.png`, `cloud-assistant.png`, `auditor-top.png`).
