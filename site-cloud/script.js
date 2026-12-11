import { CloudData } from "./js/cloud-data.js";

/**
 * Interactive state controller for AetherMesh Cloud Architect Studio.
 * Page buttons, selectors, and agent site actions share this single store.
 */
class CloudArchitectPage {
  constructor() {
    this.version = 1;
    this.region = "eu-central";
    this.budgetUsd = 450;
    this.items = new Map([
      ["edge-gateway", 1],
      ["serverless-workers", 2],
      ["managed-postgres", 1]
    ]);
    this.deployments = [];
    this.fixedNow = null;
  }

  catalogIds() {
    return CloudData.SERVICES.map((s) => s.id);
  }

  todayIso() {
    return this.fixedNow || new Date().toISOString();
  }

  serviceById(id) {
    return CloudData.SERVICES.find((s) => s.id === id) || null;
  }

  stackLines() {
    const mult = (CloudData.REGIONS[this.region] || CloudData.REGIONS["us-east"]).multiplier;
    const lines = [];
    let monthlyTotalUsd = 0;
    let estimatedP95Ms = 0;

    for (const [id, qty] of this.items.entries()) {
      const svc = this.serviceById(id);
      if (!svc || qty <= 0) continue;
      const lineCost = Math.round(svc.monthlyUsd * qty * mult);
      monthlyTotalUsd += lineCost;
      estimatedP95Ms += Math.max(2, Math.round(svc.p95Ms / Math.sqrt(qty)));
      lines.push({
        id: svc.id,
        name: svc.name,
        tier: svc.tier,
        quantity: qty,
        unitUsd: svc.monthlyUsd,
        monthlyUsd: lineCost,
        p95Ms: svc.p95Ms
      });
    }

    return {
      lines,
      monthlyTotalUsd,
      estimatedP95Ms,
      underBudget: monthlyTotalUsd <= this.budgetUsd
    };
  }

  getState() {
    const summary = this.stackLines();
    return {
      version: this.version,
      now: this.todayIso(),
      region: this.region,
      regionInfo: CloudData.REGIONS[this.region],
      budgetUsd: this.budgetUsd,
      catalog: CloudData.SERVICES,
      regions: CloudData.REGIONS,
      stack: summary.lines,
      monthlyTotalUsd: summary.monthlyTotalUsd,
      estimatedP95Ms: summary.estimatedP95Ms,
      underBudget: summary.underBudget,
      latestDeployment: this.deployments[this.deployments.length - 1] || null,
      deploymentsCount: this.deployments.length,
      peerAuditor: {
        name: "ShieldSec Peer Compliance Auditor",
        networkUrl: CloudData.PEER_AUDITOR_URL,
        howToUse: "Ask the compliance partner to review our service ids, region, budgetUsd, and monthlyTotalUsd."
      }
    };
  }

  addService(id, quantity = 1) {
    const svc = this.serviceById(id);
    if (!svc) {
      return { ok: false, field: "id", reason: `Unknown service "${id}". Pick one from website_get_cloud_state.` };
    }
    const q = Number(quantity);
    if (!Number.isInteger(q) || q < 1 || q > 20) {
      return { ok: false, field: "quantity", reason: "Quantity must be a whole number from 1 to 20." };
    }
    const next = (this.items.get(id) || 0) + q;
    if (next > 20) {
      return { ok: false, field: "quantity", reason: `Maximum 20 nodes per service (${svc.name} would reach ${next}).` };
    }
    this.items.set(id, next);
    this.version += 1;
    this.render();
    return { ok: true, state: this.getState() };
  }

  setQuantities(updates, region, budgetUsd) {
    if (region !== undefined && region !== null) {
      if (!Object.hasOwn(CloudData.REGIONS, region)) {
        return { ok: false, field: "region", reason: `Unsupported region "${region}". Use eu-central, us-east, or ap-south.` };
      }
    }
    if (budgetUsd !== undefined && budgetUsd !== null) {
      const b = Number(budgetUsd);
      if (!Number.isFinite(b) || b < 20 || b > 50000) {
        return { ok: false, field: "budgetUsd", reason: "Budget must be between $20 and $50,000 per month." };
      }
    }
    if (Array.isArray(updates)) {
      for (const row of updates) {
        if (!this.serviceById(row?.id)) {
          return { ok: false, field: "items", reason: `Unknown service "${row?.id}".` };
        }
        const q = Number(row?.quantity);
        if (!Number.isInteger(q) || q < 0 || q > 20) {
          return { ok: false, field: "items", reason: `Invalid quantity for "${row?.id}": must be 0 to 20.` };
        }
      }
      for (const row of updates) {
        if (row.quantity === 0) {
          this.items.delete(row.id);
        } else {
          this.items.set(row.id, row.quantity);
        }
      }
    }
    if (region) this.region = region;
    if (budgetUsd !== undefined && budgetUsd !== null) this.budgetUsd = Number(budgetUsd);
    this.version += 1;
    this.render();
    return { ok: true, state: this.getState() };
  }

  checkDeployment(args) {
    const projectName = String(args?.projectName || "").trim();
    const environment = String(args?.environment || "staging").trim().toLowerCase();
    const version = Number(args?.version);
    const seenMonthlyUsd = args?.expectedMonthlyUsd !== undefined ? Number(args.expectedMonthlyUsd) : null;
    const summary = this.stackLines();

    if (!projectName || projectName.length < 2) {
      return { ok: false, field: "projectName", reason: "Provide a project name (at least 2 characters)." };
    }
    if (!["staging", "production"].includes(environment)) {
      return { ok: false, field: "environment", reason: 'Environment must be "staging" or "production".' };
    }
    if (summary.lines.length === 0) {
      return { ok: false, field: "stack", reason: "Your architecture stack is empty. Add at least one service first." };
    }
    if (Number.isFinite(version) && version !== this.version) {
      return { ok: false, field: "version", reason: "The stack changed after your last read; inspect state again and retry." };
    }
    if (seenMonthlyUsd !== null && Number.isFinite(seenMonthlyUsd) && seenMonthlyUsd !== summary.monthlyTotalUsd) {
      return {
        ok: false,
        field: "expectedMonthlyUsd",
        reason: `Monthly estimate changed from $${seenMonthlyUsd} to $${summary.monthlyTotalUsd}/mo. Confirm the updated cost first.`
      };
    }

    return {
      ok: true,
      projectName,
      environment,
      region: this.region,
      monthlyTotalUsd: summary.monthlyTotalUsd,
      estimatedP95Ms: summary.estimatedP95Ms,
      itemsSummary: summary.lines.map((l) => `${l.quantity}x ${l.name}`).join(", ")
    };
  }

  deployDemoBlueprint(args) {
    const check = this.checkDeployment(args);
    if (!check.ok) {
      return check;
    }
    const receipt = {
      deploymentId: `AM-${1001 + this.deployments.length}`,
      projectName: check.projectName,
      environment: check.environment,
      region: check.region,
      monthlyTotalUsd: check.monthlyTotalUsd,
      estimatedP95Ms: check.estimatedP95Ms,
      services: this.stackLines().lines,
      createdAt: this.todayIso(),
      simulated: true
    };
    this.deployments.push(receipt);
    this.version += 1;
    this.render();
    return { ok: true, receipt, version: this.version };
  }

  bindUi() {
    if (typeof document === "undefined") return;
    const catalogEl = document.getElementById("catalog-grid");
    if (catalogEl) {
      catalogEl.addEventListener("click", (e) => {
        const incBtn = e.target?.closest?.("[data-inc]");
        if (incBtn) {
          this.addService(incBtn.getAttribute("data-inc"), 1);
          return;
        }
        const decBtn = e.target?.closest?.("[data-dec]");
        if (decBtn) {
          const id = decBtn.getAttribute("data-dec");
          const cur = this.items.get(id) || 0;
          if (cur > 0) this.setQuantities([{ id, quantity: cur - 1 }], null, null);
        }
      });
    }
    const regionEl = document.getElementById("cloud-region");
    if (regionEl) {
      regionEl.value = this.region;
      regionEl.addEventListener("change", () => {
        this.setQuantities(null, regionEl.value, null);
      });
    }
    const budgetEl = document.getElementById("cloud-budget");
    if (budgetEl) {
      budgetEl.value = String(this.budgetUsd);
      const onBudgetUpdate = () => {
        const val = Number(budgetEl.value);
        if (Number.isFinite(val) && val >= 20) {
          this.setQuantities(null, null, val);
        }
      };
      budgetEl.addEventListener("input", onBudgetUpdate);
      budgetEl.addEventListener("change", onBudgetUpdate);
    }
    const form = document.getElementById("deploy-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const projectInput = document.getElementById("project-name");
        const envSelect = document.getElementById("deploy-env");
        const res = this.deployDemoBlueprint({
          projectName: projectInput?.value,
          environment: envSelect?.value,
          version: this.version
        });
        const msg = document.getElementById("deploy-status");
        if (msg) {
          msg.textContent = res.ok
            ? `Simulated blueprint ${res.receipt.deploymentId} provisioned for "${res.receipt.projectName}" ($${res.receipt.monthlyTotalUsd}/mo).`
            : `Could not deploy: ${res.reason}`;
        }
      });
    }
    this.render();
  }

  render() {
    if (typeof document === "undefined") return;
    const catalogEl = document.getElementById("catalog-grid");
    const summary = this.stackLines();

    if (catalogEl) {
      catalogEl.innerHTML = CloudData.SERVICES.map((svc) => {
        const qty = this.items.get(svc.id) || 0;
        return `
          <article class="svc-card ${qty > 0 ? "svc-active" : ""}">
            <div class="svc-top">
              <span class="tier-badge tier-${svc.tier}">${svc.tier}</span>
              <span class="svc-price">$${svc.monthlyUsd}/mo</span>
            </div>
            <h3>${svc.name}</h3>
            <p class="muted">${svc.summary}</p>
            <div class="svc-meta">
              <span>p95 +${svc.p95Ms}ms</span>
              <span>${svc.compliance[0]}</span>
            </div>
            <div class="svc-actions">
              <button type="button" class="btn-sm" data-dec="${svc.id}" ${qty === 0 ? "disabled" : ""}>−</button>
              <span class="qty-pill">${qty} nodes</span>
              <button type="button" class="btn-sm btn-add" data-inc="${svc.id}">+ Add</button>
            </div>
          </article>
        `;
      }).join("");
    }

    const totalEl = document.getElementById("stack-total");
    const p95El = document.getElementById("stack-p95");
    const budgetStatusEl = document.getElementById("stack-budget-status");
    const stackListEl = document.getElementById("stack-list");
    const regionEl = document.getElementById("cloud-region");
    const budgetEl = document.getElementById("cloud-budget");

    if (regionEl) regionEl.value = this.region;
    if (budgetEl && document.activeElement !== budgetEl) budgetEl.value = String(this.budgetUsd);
    if (totalEl) totalEl.textContent = `$${summary.monthlyTotalUsd}/mo`;
    if (p95El) p95El.textContent = `${summary.estimatedP95Ms} ms`;
    if (budgetStatusEl) {
      budgetStatusEl.textContent = summary.underBudget ? "Within Budget" : "Over Budget";
      budgetStatusEl.className = summary.underBudget ? "status-pill ok" : "status-pill warn";
    }
    if (stackListEl) {
      stackListEl.innerHTML = summary.lines.length
        ? summary.lines.map((l) => `<li><strong>${l.quantity}x</strong> ${l.name} <span>$${l.monthlyUsd}/mo</span></li>`).join("")
        : `<li class="muted">No active services yet. Click + Add or ask the AI Architect.</li>`;
    }

    this.renderTopology(summary.lines);
    this.renderReceipts();
  }

  renderTopology(lines) {
    const svg = document.getElementById("topology-svg");
    if (!svg) return;
    if (!lines.length) {
      svg.innerHTML = `<text x="300" y="105" text-anchor="middle" fill="#64748b" font-size="14">Add cloud services or prompt the agent to render live architecture topology</text>`;
      return;
    }
    const tiers = ["edge", "compute", "ai", "cache", "data", "ops"];
    const ordered = [...lines].sort((a, b) => tiers.indexOf(a.tier) - tiers.indexOf(b.tier));
    const width = 620;
    const height = 210;
    const stepX = ordered.length === 1 ? 0 : (width - 150) / (ordered.length - 1);

    const nodes = ordered.map((node, i) => {
      const x = ordered.length === 1 ? width / 2 : 75 + i * stepX;
      const y = i % 2 === 0 ? 74 : 138;
      return { ...node, x, y };
    });

    const edgesSvg = nodes.slice(0, -1).map((n, i) => {
      const next = nodes[i + 1];
      const cx1 = n.x + (next.x - n.x) * 0.5;
      const cx2 = next.x - (next.x - n.x) * 0.5;
      return `<path d="M ${n.x} ${n.y} C ${cx1} ${n.y}, ${cx2} ${next.y}, ${next.x} ${next.y}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="5 4" />`;
    }).join("");

    const nodesSvg = nodes.map((n) => `
      <g transform="translate(${n.x}, ${n.y})">
        <rect x="-56" y="-24" width="112" height="48" rx="10" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5" />
        <text x="0" y="-4" text-anchor="middle" fill="#f8fafc" font-size="10.5" font-weight="600">${n.id.slice(0, 16)}</text>
        <text x="0" y="13" text-anchor="middle" fill="#7dd3fc" font-size="9.5">${n.quantity}x · $${n.monthlyUsd}</text>
      </g>
    `).join("");

    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.innerHTML = `${edgesSvg}${nodesSvg}`;
  }

  renderReceipts() {
    const receiptsEl = document.getElementById("receipts-list");
    if (!receiptsEl) return;
    if (!this.deployments.length) {
      receiptsEl.innerHTML = `<p class="muted">No simulated blueprints deployed in this session yet.</p>`;
      return;
    }
    receiptsEl.innerHTML = this.deployments.slice().reverse().map((r) => `
      <div class="receipt-card">
        <strong>${r.deploymentId} · ${r.projectName}</strong> (${r.environment} · ${r.region})
        <div class="muted">$${r.monthlyTotalUsd}/mo · Est. ${r.estimatedP95Ms}ms p95 · Simulated</div>
      </div>
    `).join("");
  }
}

export class App {
  static page = new CloudArchitectPage();
}

if (typeof window !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => App.page.bindUi());
}
