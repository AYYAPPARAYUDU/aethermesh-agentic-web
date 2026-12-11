import { App } from "./script.js";

/**
 * Boots the Open Agentic Web runtime inside AetherMesh Cloud Architect Studio
 * and mirrors protocol/spec readiness metrics cleanly without altering runtime/.
 */
export class AssistantMount {
  static GREETING = "I can explore cloud & AI service costs, add or rebalance stack nodes on the live topology map, consult ShieldSec Peer Auditor over CORS, and provision simulated deployment blueprints.";

  static DIALOGS = {
    "deploy_demo_blueprint": {
      title: "Provision this simulated cloud blueprint?",
      sentence: "This creates a simulated deployment receipt for the stack below. No real cloud infrastructure is billed or provisioned.",
      confirm: "Provision blueprint",
      decline: "Keep designing"
    }
  };

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;

      await AssistantMount.updateProtocolHud(booted.engine);
      const needsKey = AssistantMount.needsKey(booted.engine);
      status.textContent = needsKey
        ? "Runtime active (MVP 0.3). Select Otari, OpenRouter, or your LLM key in AI model settings below to chat."
        : "AetherMesh Cloud Architect connected and ready.";
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      status.textContent = "Assistant could not boot. All manual cloud calculator & topology features remain active.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static async updateProtocolHud(engine) {
    const routerEl = document.getElementById("hud-router");
    const peersEl = document.getElementById("hud-peers");
    const actionsEl = document.getElementById("hud-actions");
    if (routerEl) {
      routerEl.textContent = engine.byokKey ? "BYOK Client-Only Active" : "BYOK Client Isolation Ready";
    }
    try {
      const manifestUrl = new URL("agent-manifest.json", import.meta.url).href;
      const res = await fetch(manifestUrl);
      if (res.ok) {
        const manifest = await res.json();
        if (peersEl && Array.isArray(manifest.allowed_peers)) {
          const count = manifest.allowed_peers.length;
          const mode = manifest.peer_policy?.mode || "closed";
          peersEl.textContent = `${count} Allowlisted Peer (${mode})`;
        }
      }
    } catch {
      // Fallback already shown in HTML
    }
    if (actionsEl && engine?.actions && engine?.top?.network?.name) {
      const registered = engine.actions.catalog({
        base: engine.top.base,
        network: engine.top.network.name
      });
      actionsEl.textContent = `${registered.length} Guarded Site Tools`;
    }
  }

  static needsKey(engine) {
    return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" requires its own single confirmation.`);
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) return;
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) return;
    title.tabIndex = -1;
    title.focus();
  }

  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      console.error("Could not build confirmation details", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`
    };
  }

  static reviewDetails(action, args) {
    if (action === "deploy_demo_blueprint") {
      const check = App.page.checkDeployment(args);
      if (!check.ok) {
        return { refusal: check.reason };
      }
      return {
        "Project": check.projectName,
        "Environment": check.environment,
        "Region": check.region,
        "Stack Services": check.itemsSummary,
        "Estimated Cost": `$${check.monthlyTotalUsd}/mo (Simulated)`,
        "Estimated p95": `${check.estimatedP95Ms} ms`
      };
    }
    return {};
  }

  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
