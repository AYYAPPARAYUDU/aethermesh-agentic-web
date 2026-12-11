import { AuditData } from "../js/audit-data.js";

/**
 * Shared read-only compliance & auditing tools exposed via the Action Bridge
 * to peer Open Agentic Web callers over CORS.
 */
class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_audit_rules",
      description: "Read ShieldSec's public SOC2, GDPR, OWASP API, and FinOps compliance standards and rule controls. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: () => ({
        frameworks: AuditData.FRAMEWORKS,
        controls: AuditData.RULE_CONTROLS
      })
    });

    actions.register({
      name: "audit_stack_preview",
      description: "Run a read-only compliance score check on a proposed list of cloud services, region, budgetUsd, and estimatedCostUsd.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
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
      execute: (args) => AuditData.evaluateStack(
        args.services,
        args.region,
        Number(args.budgetUsd || 0),
        Number(args.estimatedCostUsd || 0)
      )
    });
  }
}

export const registerActions = BridgeActions.registerActions;
