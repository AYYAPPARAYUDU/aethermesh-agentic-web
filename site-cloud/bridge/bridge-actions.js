import { CloudData } from "../js/cloud-data.js";

/**
 * Shared read-only cloud catalog exposed via the CORS Action Bridge so external
 * Open Agentic Websites can query AetherMesh's public pricing and regions cleanly.
 */
class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_cloud_state",
      description: "Read AetherMesh's public cloud service catalog, monthly pricing, p95 latencies, compliance tags, and supported deployment regions. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: () => ({
        catalog: CloudData.SERVICES,
        regions: CloudData.REGIONS,
        peerAuditorUrl: CloudData.PEER_AUDITOR_URL
      })
    });
  }
}

export const registerActions = BridgeActions.registerActions;
