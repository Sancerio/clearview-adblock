import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { parseFilter, compile } from "../tools/compiler.mjs";
import { buildSnapshot } from "../tools/snapshot.mjs";
import { canonicalSites, cleanupStyle, coveringSite, siteFromUrl, pauseRule } from "../extension/sites.js";

test("the snapshot exactly reproduces the shipped rules and metadata", () => {
  const source = readFileSync("sources/easylist.txt", "utf8");
  const summary = JSON.parse(readFileSync("extension/rules/summary.json"));
  const { rules, summary: counts } = buildSnapshot(source, summary);
  assert.deepEqual(JSON.parse(readFileSync("extension/rules/easylist.json")), rules);
  assert.equal(summary.sha256, createHash("sha256").update(source).digest("hex"));
  assert.deepEqual(counts, summary);
  assert.ok(source.includes("! Version: " + summary.version));
  assert.ok(source.includes("! Commit: " + summary.revision));
  assert.ok(counts.blocks > 30000 && counts.chromeRules < 30000);
});

test("release refresh rejects incomplete, changed and older snapshots", () => {
  const source = readFileSync("sources/easylist.txt", "utf8");
  const previous = JSON.parse(readFileSync("extension/rules/summary.json"));
  assert.throws(() => buildSnapshot(source.slice(0, -100), previous), /complete EasyList/);
  assert.throws(() => buildSnapshot(source.replace("! Licence:", "! Changed:"), previous), /complete EasyList/);
  assert.throws(() => buildSnapshot(source.replace(previous.version, "199901010000"), previous), /older/);
  assert.throws(() => buildSnapshot(source.replace("! Homepage:", "! Changed:"), previous), /inconsistent/);
  assert.throws(() => buildSnapshot(source, { ...previous, domains: previous.domains * 2 }), /counts/);
});

test("all filter actions stay below user pauses and leave main pages alone", () => {
  const { rule_resources } = JSON.parse(readFileSync("extension/manifest.json")).declarative_net_request;
  for (const {path} of rule_resources) {
    const rules = JSON.parse(readFileSync("extension/" + path));
    for (const { id, condition, action, priority } of rules) {
      assert.equal(id, rules[id - 1].id);
      assert.ok(["allow", "block"].includes(action.type));
      assert.ok(condition.excludedResourceTypes?.includes("main_frame") ||
        (condition.resourceTypes?.length && !condition.resourceTypes.includes("main_frame")));
      assert.ok(priority < pauseRule(["news.test"]).priority);
      assert.ok(condition.urlFilter || condition.regexFilter || condition.requestDomains?.length);
      if (condition.regexFilter) {
        assert.equal(condition.urlFilter, undefined);
        assert.equal(condition.domainType, "thirdParty");
        assert.deepEqual(condition.resourceTypes, ["sub_frame"]);
        assert.equal(condition.isUrlFilterCaseSensitive, true);
        assert.equal(action.type, "block");
        assert.equal(priority, 1);
      }
    }
    assert.equal(new Set(rules.map(r => r.id)).size, rules.length);
  }
});

test("party, domain, type and exception restrictions survive conversion", () => {
  const rule = parseFilter("@@||ads.example/f.js$script,third-party,domain=news.test|~pay.news.test");
  assert.deepEqual(rule, { action: {type:"allow"}, priority: 2, condition: {
    urlFilter: "||ads.example/f.js", resourceTypes: ["script"], domainType: "thirdParty",
    initiatorDomains: ["news.test"], excludedInitiatorDomains: ["pay.news.test"]
  } });
  assert.deepEqual(parseFilter("||ads.test^$~image,~third-party").condition, {
    domainType:"firstParty", excludedResourceTypes:["image","main_frame"], requestDomains:["ads.test"]
  });
});

test("unsupported syntax is skipped, never widened into a general block", () => {
  for (const line of ["||ads.test^$document", "||ads.test^$script,popup", "/expr.*/",
    "||x.test^$domain=foo.*", "||example.com^$redirect=noopjs", "foo$script,~script",
    "||ad.test^$badfilter", "||ad.test^$domain=", "||*foo", "x##.ad", "foo$~popup"]) {
    assert.equal(parseFilter(line), null, line);
  }
});

test("grouping preserves distinct scopes, duplicates and priorities", () => {
  const { rules } = compile(["||ad.test^","||b.test^","||ad.test^","||c.test^$script",
    "||d.test^$third-party", "@@||ad.test^"].join("\n"));
  assert.equal(rules.length, 4);
  assert.deepEqual(rules[0].condition.requestDomains, ["ad.test","b.test"]);
  assert.equal(rules[3].action.type, "allow");
});

test("host permissions and pauses are bounded by real domain labels", () => {
  assert.equal(siteFromUrl("https://UsEr:pw@EXAMPLE.org:8443/p?q=secret"), "example.org");
  assert.equal(siteFromUrl("https://bücher.de/"), "xn--bcher-kva.de");
  for (const url of ["file:///test", null, "chrome://settings", "https://com/", "http://[::1]/",
    "chrome-extension://abc/index.html", "https://*.test/"]) assert.equal(siteFromUrl(url), null);
  assert.equal(coveringSite("notnews.test", ["news.test"]), undefined);
  assert.equal(coveringSite("news.test.invalid", ["news.test"]), undefined);
  assert.equal(coveringSite("tv.news.test", ["news.test"]), "news.test");
  assert.deepEqual(pauseRule(["news.test"]).condition.topDomains, ["news.test"]);
  assert.deepEqual(cleanupStyle(["news.test"]).excludeMatches, ["*://*.news.test/*"]);
});

test("no required host access, page JavaScript or network logging permission", () => {
  const manifest = JSON.parse(readFileSync("extension/manifest.json"));
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.content_scripts, undefined);
  assert.deepEqual(manifest.permissions.sort(), ["activeTab","declarativeNetRequest","scripting"]);
  assert.equal(cleanupStyle([]).js, undefined);
  assert.equal(cleanupStyle([]).allFrames, false);
});

test("a single resume clears overlapping pauses in either order", () => {
  const entries = ["tv.news.test", "live.tv.news.test", "news.test", "othernews.test", "news.test"];
  for (const sites of [entries, [...entries].reverse()]) {
    const canonical = canonicalSites(sites);
    assert.deepEqual(canonical, ["news.test", "othernews.test"]);
    const owner = coveringSite("tv.news.test", canonical);
    const remaining = canonical.filter(name => name !== owner);
    assert.equal(coveringSite("tv.news.test", remaining), undefined);
    assert.deepEqual(cleanupStyle(remaining).excludeMatches, ["*://*.othernews.test/*"]);
  }
});
