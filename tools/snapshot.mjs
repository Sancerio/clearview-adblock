import { createHash } from "node:crypto";
import { compile } from "./compiler.mjs";

export const sourceUrl = "https://easylist.to/easylist/easylist.txt";
export const digest = source => createHash("sha256").update(source).digest("hex");

// Only the maintainer's release command downloads data. Neither this module
// nor the original list is bundled into the extension.
export async function downloadSnapshot() {
  const response = await fetch(sourceUrl, { redirect: "error", signal: AbortSignal.timeout(30000) });
  if (!response.ok || !response.body) throw new Error("EasyList download failed with HTTP " + response.status);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 8 * 1024 * 1024) throw new Error("Unexpectedly large EasyList download");
    chunks.push(chunk);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
}

export function buildSnapshot(source, previous) {
  const version = source.match(/^! Version: (\d{12})$/m)?.[1];
  const revision = source.match(/^! Commit: ([a-f0-9]{40})$/m)?.[1];
  if (!source.startsWith("[Adblock Plus 2.0]") || !version || !revision ||
      !/^! Title: EasyList$/m.test(source) ||
      !/^! Licence: https:\/\/easylist\.to\/pages\/licence\.html$/m.test(source) ||
      !source.includes("easylist/easylist_allowlist.txt") ||
      !source.trimEnd().endsWith("easylist_adult/adult_allowlist_popup.txt ***")) {
    throw new Error("Expected a complete EasyList snapshot with its version, commit and licence.");
  }
  const sha256 = digest(source);
  if (previous && (version < previous.version || (version === previous.version && sha256 !== previous.sha256))) {
    throw new Error("Refusing an older or inconsistent EasyList version.");
  }
  const { rules, counts } = compile(source);
  if (counts.domains < 30000 || counts.exceptions < 300 || rules.length > 30000 ||
      (previous && (counts.domains < previous.domains * 0.9 || counts.exceptions < previous.exceptions * 0.9))) {
    throw new Error("Unexpected filter counts. Inspect the source and compiler before replacing rules.");
  }
  return { rules, summary: { source: sourceUrl, version, revision, sha256, ...counts } };
}
