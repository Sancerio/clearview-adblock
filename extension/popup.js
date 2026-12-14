import { coveringSite, siteFromUrl, web } from "./sites.js";

const $ = id => document.getElementById(id);
let tab, host, state;
let busy = false;

function draw() {
  const paused = coveringSite(host, state.sites);
  const mode = !host ? "unavailable" : paused ? "paused" : "active";
  document.body.dataset.state = mode;
  $("status").textContent = !host ? "No website" : paused ? "Paused here" : "Blocking ads";
  $("site").textContent = host || "Open an HTTP or HTTPS site.";
  $("site").title = host || "";
  $("toggle").hidden = !host;
  $("action").textContent = paused ? "Resume blocking" : "Pause on this site";
  $("pauseIcon").toggleAttribute("hidden", !!paused);
  $("resumeIcon").toggleAttribute("hidden", !paused);
  $("scope").hidden = !host;
  $("scope").textContent = paused && paused !== host
    ? "Resuming affects " + paused + " and its subdomains."
    : "Site pauses include subdomains.";
  $("cleanup").setAttribute("aria-checked", String(state.cleanup));
  $("cleanupHint").textContent = state.cleanup ? "On for sites with blocking" : "Needs website access";
  $("count").textContent = state.sites.length;
  $("empty").hidden = state.sites.length > 0;
  $("sites").replaceChildren();
  for (const name of state.sites) {
    const row = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = name;
    const button = document.createElement("button");
    button.textContent = "Resume";
    button.setAttribute("aria-label", "Resume blocking on " + name);
    button.addEventListener("click", () => changeSite(name, false));
    row.append(label, button);
    $("sites").append(row);
  }
}

function controls(disabled) {
  busy = disabled;
  for (const button of document.querySelectorAll("button")) button.disabled = disabled;
}

function error(message) {
  $("error").textContent = message;
  $("error").hidden = false;
}

async function read(message = { type: "state" }) {
  const answer = await chrome.runtime.sendMessage(message);
  if (!answer || answer.error) throw new Error("Settings unavailable");
  state = answer;
  draw();
}

async function change(operation) {
  if (busy) return;
  controls(true);
  $("error").hidden = true;
  const before = coveringSite(host, state.sites);
  const previousStyle = state.cleanup;
  try {
    await operation();
    if (host && (previousStyle !== state.cleanup || before !== coveringSite(host, state.sites))) {
      $("notice").hidden = false;
    }
  } catch {
    error("Could not confirm the change. Reopen Clearview and check your settings.");
    try { await read(); } catch { return; }
  } finally {
    controls(false);
  }
}

function changeSite(name, pause) {
  return change(() => read({ type: "change", host: name, pause }));
}

$("toggle").addEventListener("click", () => {
  const paused = coveringSite(host, state.sites);
  changeSite(paused || host, !paused);
});
$("cleanup").addEventListener("click", () => change(async () => {
  const granted = state.cleanup
    ? await chrome.permissions.remove(web)
    : await chrome.permissions.request(web);
  if (!granted) error("Website access was unchanged. Your blocking settings are still in place.");
  await read();
}));
$("reload").addEventListener("click", async () => {
  try {
    const current = await chrome.tabs.get(tab.id);
    if (siteFromUrl(current.url) !== host) throw new Error("Tab changed");
    await chrome.tabs.reload(tab.id);
    window.close();
  } catch { error("Reload the site manually to apply your settings."); }
});

async function start() {
  try {
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    host = siteFromUrl(tab?.url);
    await read();
    controls(false);
  } catch {
    $("status").textContent = "Unavailable";
    $("toggle").hidden = true;
    error("Could not read blocking settings. Reopen Clearview to try again.");
  }
  const summary = await (await fetch("rules/summary.json")).json();
  const v = summary.version;
  $("date").textContent = new Date(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8))
    .toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  $("stats").textContent = summary.blocks.toLocaleString("en-US") + " blocking filters and " +
    summary.exceptions.toLocaleString("en-US") + " exceptions from EasyList.";
}
start().catch(() => error("Filter details are unavailable."));
