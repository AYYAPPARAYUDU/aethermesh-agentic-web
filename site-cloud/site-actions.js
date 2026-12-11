import { App } from "./script.js";

/**
 * Registers AetherMesh Cloud Architect's page actions with the browser runtime.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.addServiceAction());
    actions.register(SiteActions.setQuantitiesAction());
    actions.register(SiteActions.deployAction());
  }

  static readStateAction() {
    return {
      name: "get_cloud_state",
      description: "Read the cloud service catalog, regions, current active stack, monthly cost total, latency p95, state version, latest simulated deployment, and ShieldSec peer auditor URL. Always call before answering about prices, stack items, or partner links.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: () => App.page.getState()
    };
  }

  static addServiceAction() {
    return {
      name: "add_service",
      description: "Call only when the visitor asks to add cloud services. Adds quantity nodes of one service id from website_get_cloud_state to the live topology stack. Returns updated state and version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "quantity"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Cloud service id from website_get_cloud_state."
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 20,
            description: "Number of nodes/instances to add."
          }
        }
      },
      execute: (args) => App.page.addService(args.id, args.quantity)
    };
  }

  static setQuantitiesAction() {
    return {
      name: "set_service_quantities",
      description: "Update exact node counts (0 removes a service), change target region (eu-central, us-east, ap-south), or update monthly budgetUsd on the stack.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "quantity"],
              properties: {
                id: { type: "string", enum: App.page.catalogIds() },
                quantity: { type: "integer", minimum: 0, maximum: 20 }
              }
            }
          },
          region: { type: "string", enum: ["eu-central", "us-east", "ap-south"] },
          budgetUsd: { type: "number", minimum: 20, maximum: 50000 }
        }
      },
      execute: (args) => App.page.setQuantities(args.items, args.region, args.budgetUsd)
    };
  }

  static deployAction() {
    return {
      name: "deploy_demo_blueprint",
      description: "Provision a simulated cloud blueprint receipt for the current stack. Requires visitor confirmation in the browser dialog.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["projectName", "environment", "version"],
        properties: {
          projectName: { type: "string", minLength: 2, description: "Project or application name." },
          environment: { type: "string", enum: ["staging", "production"], description: "Deployment environment." },
          version: { type: "integer", minimum: 1, description: "Current stack version from website_get_cloud_state." },
          expectedMonthlyUsd: { type: "number", minimum: 0, description: "Monthly cost total shown to the visitor." }
        }
      },
      execute: (args) => App.page.deployDemoBlueprint(args)
    };
  }
}

export const registerActions = SiteActions.registerActions;
