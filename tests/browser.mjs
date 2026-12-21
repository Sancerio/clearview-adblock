import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import { isolated } from "./isolated.mjs";
import { checkFrameLayout, checkFrameRequests, frameProbes } from "./frames.mjs";

const output = process.env.CLEARVIEW_CAPTURE === "1" ? "output/capture" : "output/playwright";
mkdirSync(output, { recursive: true });
const hits = [];
const server = createServer((req, res) => {
  const port = server.address().port;
  const path = req.url;
  const ad = "http://pagead2.googlesyndication.com:" + port;
  hits.push(path);
  res.setHeader("Cache-Control", "no-store");
  if (path.endsWith(".js")) {
    res.setHeader("Content-Type", "application/javascript");
    return res.end(path === "/normal.js" ? "window.good=true" : "window.ad=true");
  }
  res.setHeader("Content-Type", "text/html");
  if (path === "/frame") return res.end('<script src="'+ad+'/frame.js"></script>');
  res.end('<!doctype html><title>News</title><h1>Story</h1><div class="ad-slot">Ad space</div>' +
    // srcdoc renders inline. The CSS fixture must never call an external ad server.
    '<div class="fixed right-2 bottom-2" id="floating"><div><iframe srcdoc="" src="https://jp.medialhot.shop/s1/example?cv1=demo"></iframe></div><button>Close</button></div>' +
    '<div class="fixed right-2 bottom-2" id="ordinary"><div><iframe srcdoc="" src="https://jp.medialhot.shop/help"></iframe></div><button>Help</button></div>' +
    '<p class="address">Ordinary content</p><script src="/normal.js"></script>' +
    '<script src="'+ad+'/sponsor.js"></script><iframe src="http://frame.test:'+port+'/frame"></iframe>');
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const url = host => "http://" + host + ":" + server.address().port + "/";

async function check(context, worker, cleanup = false) {
  const page = context.pages()[0];
  const popupUrl = worker.url().replace("worker.js", "popup.html");
  const problems = [];
  context.on("weberror", err => problems.push(err.error().message));
  context.on("console", message => {
    if (message.type() === "error" && message.location().url.startsWith("chrome-extension:"))
      problems.push(message.text());
  });
  const blocked = [];
  page.on("requestfailed", req => blocked.push([req.url(), req.failure().errorText]));

  async function visit(host, paused, cleanup = false) {
    blocked.length = hits.length = 0;
    await page.goto(url(host));
    const expected = paused ? 1 : 0;
    assert.equal(await page.evaluate(() => window.good), true);
    assert.equal(await page.locator(".address").isVisible(), true);
    assert.equal(await page.locator(".ad-slot").isVisible(), !cleanup || paused, "space visibility on " + host);
    assert.equal(await page.locator("#floating button").isVisible(), !cleanup || paused);
    assert.equal(await page.locator("#ordinary button").isVisible(), true);
    assert.equal(await page.locator("#ordinary iframe").isVisible(), true);
    await checkFrameLayout(page, cleanup && !paused);
    await checkFrameRequests(page, paused);
    for (const path of ["/sponsor.js","/frame.js"]) {
      assert.equal(hits.filter(x => x === path).length, expected, host+" "+path+" "+JSON.stringify(hits));
      if (!paused) assert.ok(blocked.some(([u,e]) => u.endsWith(path) && e.includes("ERR_BLOCKED_BY_CLIENT")),JSON.stringify(blocked));
    }
    console.log("PASS", host, paused ? "allowed" : "blocked scripts and frames", cleanup ? "with cleanup" : "without cleanup");
  }

  assert.deepEqual(await worker.evaluate(async () => (await chrome.declarativeNetRequest.getEnabledRulesets()).sort()), ["easylist","local"]);
  if (!cleanup) {
    const adFrame = "https://jp.medialhot.shop/s1/example?cv1=demo&cv2=demo";
    const probes = [
      ...frameProbes,
      [adFrame,"sub_frame","block"],
      [adFrame,"main_frame",null],
      [adFrame,"image",null],
      ["https://jp.medialhot.shop/help","sub_frame",null],
      ["https://jp.medialhot.shop.elsewhere.test/s1/example","sub_frame",null],
      ["https://other.test/?target="+adFrame,"sub_frame",null],
      ["https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js","script","block"],
      ["https://securepubads.g.doubleclick.net/tag/js/gpt.js","script","block"],
      ["https://www.googletagservices.com/tag/js/gpt.js","script","block"],
      ["https://amazon-adsystem.com/aax2/apstag.js","script","block"],
      ["https://amazon-adsystem.com/aax2/apstag.js","script","allow","https://accuweather.com"],
      ["https://pagead2.googlesyndication.com/","main_frame",null],
      ["https://pagead2.googlesyndication.com.unrelated.test/content.js","script",null],
      ["https://example.com/static/logo.svg","image",null],
      ["https://news.test/search?q=pagead2.googlesyndication.com","xmlhttprequest",null]
    ];
    const rules = await worker.evaluate(async () => {
      const result = {};
      for (const {id,path} of chrome.runtime.getManifest().declarative_net_request.rule_resources) {
        const entries = await (await fetch(path)).json();
        for (const {id:ruleId, condition} of entries) {
          if (!condition.regexFilter) continue;
          const support = await chrome.declarativeNetRequest.isRegexSupported({
            regex: condition.regexFilter, isCaseSensitive: condition.isUrlFilterCaseSensitive
          });
          if (!support.isSupported) throw new Error(id + " rule " + ruleId + " unsupported: " + support.reason);
        }
        result[id] = Object.fromEntries(entries.map(rule => [rule.id,rule.action.type]));
      }
      return result;
    });
    for (const [target,type,expected,initiator="https://news.test"] of probes) {
      const matches = await worker.evaluate(async request =>
        (await chrome.declarativeNetRequest.testMatchOutcome(request)).matchedRules, {url:target,type,initiator});
      const found = matches.map(match => rules[match.rulesetId][match.ruleId]);
      assert.deepEqual(found, expected ? [expected] : [], target+" from "+initiator);
    }
    console.log("PASS", probes.length, "Chrome rule probes");
    await visit("news.test", false);
  } else {
    // The pre-granted copy starts with an asynchronous onInstalled registration.
    // A real opt-in waits for this registration before suggesting a reload.
    await worker.evaluate(async () => {
      for (let i = 0; i < 100; i++) {
        const [style] = await chrome.scripting.getRegisteredContentScripts({ids:["ad-spaces"]});
        if (style?.css?.includes("spaces.css")) return;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      throw new Error("Initial CSS registration did not complete");
    });
    await visit("news.test", false, true);
  }
  const popup = await context.newPage();
  await popup.setViewportSize({width:360,height:590});
  if (!cleanup) {
    await popup.goto(popupUrl);
    await popup.locator('body[data-state="unavailable"]').waitFor();
    assert.equal(await popup.locator("#cleanup").getAttribute("aria-checked"), "false");
    assert.equal(await popup.locator("#toggle").isVisible(), false);
    assert.deepEqual(await worker.evaluate(() => chrome.scripting.getRegisteredContentScripts()), []);
    await popup.locator("body").screenshot({ path: output + "/unavailable.png" });
    console.log("PASS non-web page, no site access, no injected CSS");
    // Opening the HTML in a background tab does not invoke the toolbar's activeTab grant.
    // Supply only the fixture URL in place of the one Chrome exposes on toolbar clicks.
    await popup.addInitScript(site => {
      const query = chrome.tabs.query.bind(chrome.tabs);
      chrome.tabs.query = async options => (await query(options)).map(tab => ({...tab, url:site}));
    }, url("news.test"));
  }
  await page.bringToFront();
  await popup.goto(popupUrl);
  await popup.locator("#date").filter({hasText: /[0-9]/}).waitFor();
  assert.equal(await popup.locator("#cleanup").getAttribute("aria-checked"), String(cleanup));
  await popup.locator('body[data-state="active"]').waitFor();
  assert.equal(await popup.locator("#site").innerText(), "news.test");
  const suffix = cleanup ? "-css" : "";
  await popup.locator("body").screenshot({ path: output + "/active" + suffix + ".png" });
  if (cleanup) {
    await popup.emulateMedia({colorScheme:"dark"});
    await popup.locator("body").screenshot({path:output+"/dark-css.png"});
  }
  await popup.locator("#toggle").click();
  await popup.locator('body[data-state="paused"]').waitFor();
  await popup.locator("body").screenshot({path:output+"/pause-short"+suffix+".png"});
  await popup.locator("#exceptions summary").click();
  await popup.locator("body").screenshot({path:output+"/paused"+suffix+".png"});
  await visit("news.test", true, cleanup);
  await page.bringToFront();
  await popup.reload();
  await popup.locator('body[data-state="paused"]').waitFor();
  assert.equal(await popup.locator("#count").innerText(), "1");
  await popup.locator("#exceptions summary").click();
  await visit("tv.news.test", true, cleanup);
  await visit("othernews.test", false, cleanup);
  await popup.getByRole("button", {name:"Resume blocking on news.test"}).click();
  await popup.locator('body[data-state="active"]').waitFor();
  await popup.locator("body").screenshot({path:output+"/resumed"+suffix+".png"});
  await visit("news.test", false, cleanup);
  assert.equal((await worker.evaluate(() => chrome.declarativeNetRequest.getDynamicRules())).length, 0);
  if (cleanup) {
    // This copy can query the actual active tab after each navigation.
    async function toggleOn(host, before, after) {
      await page.bringToFront();
      await popup.reload();
      await popup.locator('body[data-state="' + before + '"]').waitFor();
      assert.equal(await popup.locator("#site").innerText(), host);
      await popup.locator("#toggle").click();
      await popup.locator('body[data-state="' + after + '"]').waitFor();
    }
    await visit("tv.news.test", false, true);
    await toggleOn("tv.news.test", "active", "paused");
    await visit("news.test", false, true);
    await toggleOn("news.test", "active", "paused");
    assert.equal(await popup.locator("#count").innerText(), "1");
    await visit("tv.news.test", true, true);
    await toggleOn("tv.news.test", "paused", "active");
    await visit("tv.news.test", false, true);
    assert.equal(await popup.locator("#count").innerText(), "0");
    assert.deepEqual(await worker.evaluate(() => chrome.declarativeNetRequest.getDynamicRules()), []);
    console.log("PASS one-click resume after a child pause followed by a parent pause");
  }
  const manager = await context.newPage();
  await manager.goto("chrome://extensions/");
  const diagnostics = await manager.evaluate(async id => {
    const info = await chrome.developerPrivate.getExtensionInfo(id);
    return {
      manifest: info.manifestErrors || [],
      runtime: info.runtimeErrors || [],
      warnings: info.installWarnings || []
    };
  }, new URL(worker.url()).hostname);
  assert.deepEqual(diagnostics, {manifest: [], runtime: [], warnings: []});
  assert.deepEqual(problems, []);
  console.log("PASS pause removed, no extension errors");
}

try {
  await isolated(check);
  await isolated((context, worker) => check(context, worker, true), true);
}
finally { server.closeAllConnections(); server.close(); }
