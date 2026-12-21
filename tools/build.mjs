import { readFileSync, writeFileSync } from "node:fs";
import { buildSnapshot, digest, downloadSnapshot } from "./snapshot.mjs";

const refresh = process.argv[2] === "--refresh";
if (process.argv.length > (refresh ? 3 : 2)) throw new Error("Expected no arguments or --refresh");
const input = "sources/easylist.txt";
const current = readFileSync(input, "utf8");
const previous = refresh ? JSON.parse(readFileSync("extension/rules/summary.json")) : undefined;
if (refresh && digest(current) !== previous.sha256) throw new Error("Local snapshot differs from its recorded digest.");
const source = refresh ? await downloadSnapshot() : current;
const { rules, summary } = buildSnapshot(source, previous);
if (refresh && source !== current) writeFileSync(input, source);
writeFileSync("extension/rules/easylist.json", "[\n" + rules.map(rule => JSON.stringify(rule)).join(",\n") + "\n]\n");
writeFileSync("extension/rules/summary.json", JSON.stringify(summary, null, 2) + "\n");
console.log(summary);
