import { AuditData } from "./js/audit-data.js";
import { App } from "./script.js";

/**
 * Registers ShieldSec Compliance Auditor site actions.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getRulesAction());
    actions.register(SiteActions.auditPreviewAction());
    actions.register(SiteActions.evaluateAction());
    actions.register(SiteActions.attestAction());
  }

  static auditPreviewAction() {
    return {
      name: "audit_stack_preview",
      description: "Run a read-only SOC2, GDPR, OWASP API, and FinOps compliance score preview on a list of cloud services, region, budgetUsd, and estimatedCostUsd without modifying the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["services", "region"],
        properties: {
          services: { type: "array", minItems: 1, items: { type: "string" } },
          region: { type: "string", enum: ["eu-central", "us-east", "ap-south"] },
          budgetUsd: { type: "number", minimum: 10 },
          estimatedCostUsd: { type: "number", minimum: 0 }
        }
      },
      execute: (args) => AuditData.evaluateStack(args.services, args.region, args.budgetUsd || 0, args.estimatedCostUsd || 0)
    };
  }

  static getRulesAction() {
    return {
      name: "get_audit_rules",
      description: "Read the public SOC2, GDPR, OWASP API, and FinOps compliance rules, plus the current UI draft evaluation and version. Call before answering about compliance standards.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: () => App.page.getState()
    };
  }

  static evaluateAction() {
    return {
      name: "evaluate_architecture",
      description: "Score a proposed list of cloud service names against SOC2, GDPR, OWASP API, and FinOps controls in a specific region and budget ceiling. Returns score, grade, and actionable findings.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["services", "region"],
        properties: {
          services: {
            type: "array",
            minItems: 1,
            items: { type: "string" },
            description: "Cloud services to evaluate, e.g. ['edge-gateway', 'qdrant-vector', 'llm-gpu']."
          },
          region: {
            type: "string",
            enum: ["eu-central", "us-east", "ap-south"],
            description: "Target cloud deployment region."
          },
          budgetUsd: {
            type: "number",
            minimum: 10,
            description: "Monthly cost limit in USD."
          },
          estimatedCostUsd: {
            type: "number",
            minimum: 0,
            description: "Estimated monthly spend in USD."
          }
        }
      },
      execute: (args) => App.page.runAudit(args)
    };
  }

  static attestAction() {
    return {
      name: "log_compliance_attestation",
      description: "Record an immutable simulated compliance attestation receipt for the latest audited architecture. Requires visitor confirmation dialog.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["reviewer", "version"],
        properties: {
          reviewer: {
            type: "string",
            minLength: 2,
            description: "Reviewer full name."
          },
          version: {
            type: "integer",
            minimum: 1,
            description: "Current state version from evaluate_architecture or get_audit_rules."
          }
        }
      },
      execute: (args) => App.page.logAttestation(args)
    };
  }
}

export const registerActions = SiteActions.registerActions;
