/**
 * Grounded security & compliance catalog shared by the ShieldSec UI,
 * site actions, and cross-site action bridge.
 */
export class AuditData {
  static FRAMEWORKS = [
    {
      id: "soc2-type2",
      name: "SOC 2 Type II",
      focus: "Access control, audit logging, encryption at rest & in transit",
      requiredTags: ["encryption", "audit-logs", "auth-gateway"],
      baseScorePenalty: 18
    },
    {
      id: "gdpr-eu",
      name: "GDPR Data Residency",
      focus: "EU regional affinity, PII minimization, right-to-erasure pipelines",
      requiredTags: ["eu-region", "encryption", "pii-filter"],
      baseScorePenalty: 22
    },
    {
      id: "owasp-api",
      name: "OWASP API Top 10",
      focus: "Rate limiting, BOLA/IDOR guards, strict schema validation",
      requiredTags: ["rate-limit", "auth-gateway", "schema-guard"],
      baseScorePenalty: 20
    },
    {
      id: "finops-guard",
      name: "FinOps Budget Discipline",
      focus: "Autoscaling caps, cache offload, idle scale-to-zero safeguards",
      requiredTags: ["cache-offload", "autoscale-cap"],
      baseScorePenalty: 15
    }
  ];

  static RULE_CONTROLS = [
    {
      id: "ctrl-zero-trust",
      framework: "soc2-type2",
      severity: "HIGH",
      control: "Zero-Trust Edge Auth & Rate Limits",
      check: "Requires an Edge API Gateway or Auth WAF in front of public compute nodes."
    },
    {
      id: "ctrl-cache-shield",
      framework: "finops-guard",
      severity: "MEDIUM",
      control: "Cache Offload Before Vector / SQL",
      check: "Recommends Redis semantic cache whenever GPU LLM or Vector DB nodes exceed 1 instance."
    },
    {
      id: "ctrl-encrypted-state",
      framework: "gdpr-eu",
      severity: "HIGH",
      control: "Encrypted Stateful Persistence & Residency",
      check: "Stateful stores must pin compliant regions (eu-central / us-east) with audit trails."
    },
    {
      id: "ctrl-byok-isolation",
      framework: "owasp-api",
      severity: "CRITICAL",
      control: "Client-Side BYOK & Private Context Isolation",
      check: "API keys and sly_data secrets never traverse peer agent boundaries."
    }
  ];

  /**
   * Deterministically score a comma-separated or list of component keywords.
   *
   * @param {string[]} services Array of service names/ids
   * @param {string} region Deployment region ("eu-central" | "us-east" | "ap-south")
   * @param {number} monthlyBudgetUsd Monthly cost ceiling in USD
   * @param {number} estimatedCostUsd Stack monthly cost in USD
   */
  static evaluateStack(services, region, monthlyBudgetUsd, estimatedCostUsd) {
    const normalized = (Array.isArray(services) ? services : [])
      .map((s) => String(s || "").trim().toLowerCase())
      .filter(Boolean);

    const hasGateway = normalized.some((s) => s.includes("gateway") || s.includes("edge") || s.includes("waf"));
    const hasCache = normalized.some((s) => s.includes("redis") || s.includes("cache"));
    const hasDb = normalized.some((s) => s.includes("postgres") || s.includes("qdrant") || s.includes("vector") || s.includes("db"));
    const hasAi = normalized.some((s) => s.includes("llm") || s.includes("gpu") || s.includes("inference") || s.includes("agent"));

    const findings = [];
    let score = 100;

    if (normalized.length === 0) {
      return {
        ok: false,
        reason: "Provide at least one cloud service to audit."
      };
    }

    if (!hasGateway) {
      score -= 22;
      findings.push({
        severity: "HIGH",
        control: "OWASP API / Zero-Trust Edge",
        detail: "No API Gateway or Edge Proxy detected in stack — exposes backend services directly."
      });
    }
    if ((hasAi || hasDb) && !hasCache) {
      score -= 14;
      findings.push({
        severity: "MEDIUM",
        control: "FinOps Cache Offload",
        detail: "AI/Database tier lacks a Redis Semantic Cache — expect 25-40% higher compute spend."
      });
    }
    if (region !== "eu-central") {
      score -= 10;
      findings.push({
        severity: "LOW",
        control: "GDPR EU Residency",
        detail: `Region "${region}" is outside EU (eu-central); add EU replica for strict GDPR data localization.`
      });
    }
    if (monthlyBudgetUsd > 0 && estimatedCostUsd > monthlyBudgetUsd) {
      score -= 18;
      findings.push({
        severity: "HIGH",
        control: "FinOps Budget Ceiling",
        detail: `Estimated $${estimatedCostUsd}/mo exceeds budget ceiling of $${monthlyBudgetUsd}/mo.`
      });
    }
    if (findings.length === 0) {
      findings.push({
        severity: "PASS",
        control: "All Core Controls Verified",
        detail: "Edge zero-trust, cache offload, residency, and FinOps budget checks passed cleanly."
      });
    }

    const boundedScore = Math.max(20, score);
    return {
      ok: true,
      score: boundedScore,
      grade: boundedScore >= 90 ? "A" : boundedScore >= 75 ? "B" : "C",
      region,
      servicesCount: normalized.length,
      findings
    };
  }
}
