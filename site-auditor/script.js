import { AuditData } from "./js/audit-data.js";

/**
 * Interactive state controller for ShieldSec Peer Auditor.
 * Both page controls and agent site-actions mutate/read this single instance.
 */
class AuditorPage {
  constructor() {
    this.version = 1;
    this.attestations = [];
    this.lastEvaluation = null;
    this.selectedServices = ["edge-gateway", "managed-postgres"];
    this.selectedRegion = "eu-central";
    this.budgetCeiling = 450;
  }

  static pageInfo() {
    return {
      site: "ShieldSec Peer Compliance Auditor",
      specVersion: "Worldwide Agentic Web MVP 0.3",
      supportedStandards: AuditData.FRAMEWORKS.map((f) => f.name),
      callerSiteHint: "Called peer-to-peer by AetherMesh Cloud Architect with zero BYOK key disclosure."
    };
  }

  getState() {
    return {
      version: this.version,
      frameworks: AuditData.FRAMEWORKS,
      controls: AuditData.RULE_CONTROLS,
      pageDraft: {
        services: [...this.selectedServices],
        region: this.selectedRegion,
        budgetCeilingUsd: this.budgetCeiling
      },
      lastEvaluation: this.lastEvaluation,
      attestationsCount: this.attestations.length,
      latestAttestation: this.attestations[this.attestations.length - 1] || null,
      info: AuditorPage.pageInfo()
    };
  }

  runAudit(args) {
    const services = Array.isArray(args?.services) ? args.services : this.selectedServices;
    const region = String(args?.region || this.selectedRegion || "eu-central").trim();
    const budget = Number.isFinite(Number(args?.budgetUsd)) ? Number(args.budgetUsd) : this.budgetCeiling;
    const cost = Number.isFinite(Number(args?.estimatedCostUsd)) ? Number(args.estimatedCostUsd) : 240;

    if (!["eu-central", "us-east", "ap-south"].includes(region)) {
      return { ok: false, field: "region", reason: "Region must be one of eu-central, us-east, or ap-south." };
    }
    const result = AuditData.evaluateStack(services, region, budget, cost);
    if (!result.ok) {
      return { ok: false, field: "services", reason: result.reason };
    }
    this.lastEvaluation = {
      ...result,
      estimatedCostUsd: cost,
      budgetUsd: budget,
      auditedAt: new Date().toISOString()
    };
    this.version += 1;
    this.render();
    return { ok: true, version: this.version, audit: this.lastEvaluation };
  }

  checkAttestation(args) {
    const reviewer = String(args?.reviewer || "").trim();
    const version = Number(args?.version);
    if (!reviewer) {
      return { ok: false, field: "reviewer", reason: "Provide a reviewer name before logging an attestation." };
    }
    if (!this.lastEvaluation) {
      return { ok: false, field: "audit", reason: "Run an architecture audit first before logging an attestation." };
    }
    if (Number.isFinite(version) && version !== this.version) {
      return { ok: false, field: "version", reason: "Audit state changed since check; re-read state and retry." };
    }
    return {
      ok: true,
      reviewer,
      grade: this.lastEvaluation.grade,
      score: this.lastEvaluation.score,
      region: this.lastEvaluation.region
    };
  }

  logAttestation(args) {
    const check = this.checkAttestation(args);
    if (!check.ok) {
      return check;
    }
    const receipt = {
      attestationId: `SEC-${1000 + this.attestations.length + 1}`,
      reviewer: check.reviewer,
      score: check.score,
      grade: check.grade,
      region: check.region,
      timestamp: new Date().toISOString(),
      simulated: true
    };
    this.attestations.push(receipt);
    this.version += 1;
    this.render();
    return { ok: true, receipt, version: this.version };
  }

  bindUi() {
    if (typeof document === "undefined") {
      return;
    }
    const frameworksEl = document.getElementById("frameworks-grid");
    if (frameworksEl) {
      frameworksEl.innerHTML = AuditData.FRAMEWORKS.map((f) => `
        <article class="card">
          <span class="tag">${f.id}</span>
          <h3>${f.name}</h3>
          <p>${f.focus}</p>
        </article>
      `).join("");
    }
    const runBtn = document.getElementById("run-sample-audit");
    if (runBtn) {
      runBtn.addEventListener("click", () => {
        const regSelect = document.getElementById("region-select");
        const budgetInput = document.getElementById("budget-input");
        this.runAudit({
          services: this.selectedServices,
          region: regSelect?.value || "eu-central",
          budgetUsd: Number(budgetInput?.value || 450),
          estimatedCostUsd: 260
        });
      });
    }
    document.querySelectorAll("[data-service-toggle]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const svc = cb.getAttribute("data-service-toggle");
        if (cb.checked && !this.selectedServices.includes(svc)) {
          this.selectedServices.push(svc);
        } else if (!cb.checked) {
          this.selectedServices = this.selectedServices.filter((s) => s !== svc);
        }
        this.version += 1;
      });
    });
    this.render();
  }

  render() {
    if (typeof document === "undefined") {
      return;
    }
    const out = document.getElementById("audit-output");
    if (!out) {
      return;
    }
    if (!this.lastEvaluation) {
      out.innerHTML = `<p class="muted">Select stack components above or ask the ShieldSec Agent to run an audit.</p>`;
      return;
    }
    const ev = this.lastEvaluation;
    out.innerHTML = `
      <div class="score-banner">
        <div>
          <strong>Compliance Score: ${ev.score}/100 (Grade ${ev.grade})</strong>
          <div class="muted">Region: ${ev.region} · Services: ${ev.servicesCount} · Est. $${ev.estimatedCostUsd}/mo</div>
        </div>
        <span class="tag">v${this.version}</span>
      </div>
      <ul class="findings-list">
        ${ev.findings.map((f) => `<li><span class="sev sev-${f.severity.toLowerCase()}">${f.severity}</span> <strong>${f.control}:</strong> ${f.detail}</li>`).join("")}
      </ul>
    `;
  }
}

export class App {
  static page = new AuditorPage();
}

if (typeof window !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => App.page.bindUi());
}
