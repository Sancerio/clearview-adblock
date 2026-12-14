import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { compile } from "./compiler.mjs";

const source = readFileSync("sources/easylist.txt", "utf8");
const version = source.match(/^! Version: (\d{12})$/m)?.[1];
const revision = source.match(/^! Commit: ([a-f0-9]{40})$/m)?.[1];
if (!source.startsWith("[Adblock Plus") || !version || !revision || !source.includes("easylist_allowlist.txt")) {
  throw new Error("Expected a complete EasyList file with version and revision.");
}
const { rules, counts } = compile(source);
if (counts.domains < 30000 || counts.exceptions < 300 || rules.length > 30000) {
  throw new Error("Unexpected filter counts. Inspect the source and compiler before replacing rules.");
}
const summary = {
  source: "https://easylist.to/easylist/easylist.txt", version, revision,
  sha256: createHash("sha256").update(source).digest("hex"), ...counts
};
writeFileSync("extension/rules/easylist.json", "[\n" + rules.map(rule => JSON.stringify(rule)).join(",\n") + "\n]\n");
writeFileSync("extension/rules/summary.json", JSON.stringify(summary, null, 2) + "\n");
console.log(summary);
