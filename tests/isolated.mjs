import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, cpSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

// Never connect to, modify or terminate an existing browser.
function sample(profile, tracked) {
  const rows = execFileSync("ps", ["-axo", "pid=,ppid=,command="], {encoding:"utf8", maxBuffer: 16e6})
    .split("\n").map(line => line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean);
  for (const [, pid, , cmd] of rows) if (cmd.includes("--user-data-dir=" + profile)) tracked.add(pid);
  let previous;
  do {
    previous = tracked.size;
    for (const [, pid, parent] of rows) if (tracked.has(parent)) tracked.add(pid);
  } while (tracked.size !== previous);
  return rows.filter(([,pid]) => tracked.has(pid)).map(([,pid]) => pid);
}

export async function isolated(run, grantStyle = false) {
  const root = mkdtempSync(join(tmpdir(), "clearview-qa-"));
  const profile = join(root, "profile");
  const extension = join(root, "extension");
  cpSync(process.env.CLEARVIEW_TEST_DIR || "extension", extension, {recursive:true, filter: path => !path.endsWith("_metadata")});
  // Chrome's native permission prompt is outside the page in headless mode.
  // The second, temporary test copy models an already accepted prompt.
  if (grantStyle) {
    const file = join(extension, "manifest.json");
    const manifest = JSON.parse(readFileSync(file));
    manifest.host_permissions = manifest.optional_host_permissions;
    delete manifest.optional_host_permissions;
    writeFileSync(file, JSON.stringify(manifest));
  }
  const tracked = new Set();
  let context, browser;
  try {
    context = await chromium.launchPersistentContext(profile, {
      channel: "chromium", headless: true, deviceScaleFactor:process.env.CLEARVIEW_CAPTURE === "1" ? 2 : 1, viewport: { width: 900, height: 650 },
      args: [
        "--disable-extensions-except=" + extension, "--load-extension=" + extension,
        "--no-proxy-server", "--disable-background-networking",
        "--host-resolver-rules=MAP *.test 127.0.0.1, MAP pagead2.googlesyndication.com 127.0.0.1, MAP * ~NOTFOUND"
      ]
    });
    browser = context.browser();
    context.setDefaultTimeout(12000);
    if (!sample(profile, tracked).length) throw new Error("Could not identify the isolated browser process");
    const worker = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
    console.log("Isolated browser", browser?.version(), "extension", worker.url());
    return await run(context, worker);
  } finally {
    try {
      sample(profile, tracked);
      try { await context?.close(); } finally { await browser?.close(); }
    } finally {
      let alive = sample(profile, tracked);
      for (let i = 0; alive.length && i < 30; i++) {
        await delay(150);
        alive = sample(profile, tracked);
      }
      if (alive.length) throw new Error("Isolated processes still running: " + alive.join(", "));
      console.log("Verified exit of isolated process tree (" + tracked.size + " PIDs).");
      rmSync(root, { recursive:true, force:true });
    }
  }
}
