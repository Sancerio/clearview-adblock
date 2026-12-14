import { canonicalSites, cleanupStyle, pauseId, pauseRule, validHost, web } from "./sites.js";

const dnr = chrome.declarativeNetRequest;

// Chrome's own persistent dynamic rule is the only copy of the pause list.
async function pausedSites() {
  const [rule] = await dnr.getDynamicRules({ ruleIds: [pauseId] });
  return canonicalSites(rule?.condition.topDomains ?? []);
}

async function syncStyle(sites) {
  const style = cleanupStyle(sites);
  const ids = [style.id];
  const [current] = await chrome.scripting.getRegisteredContentScripts({ ids });
  const allowed = await chrome.permissions.contains(web);
  if (!allowed && current) {
    await chrome.scripting.unregisterContentScripts({ ids });
  } else if (allowed && !current) {
    await chrome.scripting.registerContentScripts([style]);
  } else if (allowed && JSON.stringify(current.excludeMatches ?? []) !== JSON.stringify(style.excludeMatches)) {
    await chrome.scripting.updateContentScripts([style]);
  }
  return allowed;
}

async function apply(message) {
  const sites = await pausedSites();
  if (message.type === "change") {
    if (!validHost(message.host) || typeof message.pause !== "boolean") throw new Error("Invalid site");
    const next = new Set(sites);
    if (message.pause) next.add(message.host);
    else next.delete(message.host);
    const updated = canonicalSites(next);
    await dnr.updateDynamicRules({
      removeRuleIds: [pauseId],
      addRules: updated.length ? [pauseRule(updated)] : []
    });
    return { sites: updated, cleanup: await syncStyle(updated) };
  }
  return { sites, cleanup: await syncStyle(sites) };
}

// Keep writes from different popup windows and permission events in order.
let pending = Promise.resolve();
function enqueue(message = {}) {
  const result = pending.then(() => apply(message));
  pending = result.catch(error => console.error("Could not synchronize Clearview", error));
  return result;
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.url !== chrome.runtime.getURL("popup.html") ||
      !["state", "change"].includes(message?.type)) return;
  enqueue(message).then(reply, () => reply({ error: true }));
  return true;
});

function initialize() {
  dnr.setExtensionActionOptions({ displayActionCountAsBadgeText: true });
  chrome.action.setBadgeBackgroundColor({ color: "#12584A" });
  enqueue();
}
chrome.runtime.onInstalled.addListener(initialize);
chrome.runtime.onStartup.addListener(initialize);
chrome.permissions.onAdded.addListener(() => enqueue());
chrome.permissions.onRemoved.addListener(() => enqueue());
