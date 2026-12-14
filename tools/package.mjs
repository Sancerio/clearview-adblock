import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, lstatSync, writeFileSync, mkdtempSync,
  rmSync, renameSync, utimesSync, chmodSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import sharp from "sharp";

const arg = process.argv[2];
assert.ok([undefined, "--test", "--capture"].includes(arg), "Unknown packaging option");
const manifest = JSON.parse(readFileSync("extension/manifest.json"));
const { version } = manifest;
assert.match(version, /^\d+\.\d+\.\d+$/);
assert.equal(version, JSON.parse(readFileSync("package.json")).version);
assert.equal(manifest.manifest_version, 3);
assert.ok(manifest.name.length <= 75 && manifest.description.length <= 132);
assert.ok(!manifest.key && !manifest.update_url);
const files = [
  "NOTICE.txt", "manifest.json", "hills.svg", "popup.html", "popup.css", "popup.js",
  "sites.js", "spaces.css", "worker.js", "rules/easylist.json", "rules/local.json", "rules/summary.json",
  "icons/16.png", "icons/32.png", "icons/48.png", "icons/128.png"
].sort();
const actual = readdirSync("extension", { recursive:true }).filter(name =>
  !name.startsWith("_metadata/") && basename(name) !== ".DS_Store" &&
  !lstatSync(join("extension", name)).isDirectory());
assert.deepEqual(actual.sort(), files, "Review unexpected or missing extension files");
for (const name of files) assert.ok(lstatSync(join("extension", name)).isFile(), name);
const input = new Map(files.map(name => [name, readFileSync(join("extension", name))]));
const license = readFileSync("LICENSE");
const privacy = readFileSync("PRIVACY.md");
const store = new Map(input);
store.set("LICENSE.txt", license);
store.set("PRIVACY.md", privacy);

// CWS wants 96px of artwork on a transparent 128px canvas. Leave the toolbar
// icons and the unpacked development directory as they are.
const vector = readFileSync("tools/mark.svg", "utf8").replace('viewBox="0 0 128 128"', 'viewBox="3 3 122 122"');
const icon = await sharp(Buffer.from(vector), { density: 288 }).resize(96, 96)
  .extend({top:16, left:16, bottom:16, right:16, background:"#00000000"}).png().toBuffer();
store.set("icons/128.png", icon);
const portable = new Map([...input].map(([name, bytes]) => ["extension/" + name, bytes]));
portable.set("INSTALL.md", readFileSync("INSTALL.md"));
portable.set("LICENSE", license);
portable.set("PRIVACY.md", privacy);

const out = resolve("output");
const release = join(out, "release");
mkdirSync(release, { recursive:true });
const tmp = mkdtempSync(join(out, ".pack-"));
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

function pack(name, contents, target) {
  const root = join(tmp, name);
  const zip = join(tmp, name + ".zip");
  const entries = [...contents.keys()].sort();
  for (const file of entries) {
    const path = join(root, file);
    mkdirSync(dirname(path), {recursive:true});
    const bytes = contents.get(file);
    if (!file.endsWith(".png")) {
      assert.doesNotMatch(bytes.toString(), /\/(?:Volumes|Users|home|private\/tmp)\/|-----BEGIN [^-\n]*PRIVATE KEY-----/);
    }
    writeFileSync(path, bytes);
    chmodSync(path, 0o644);
    utimesSync(path, 946684800, 946684800);
  }
  const env = {...process.env, TZ:"UTC"};
  execFileSync("zip", ["-X", "-q", zip, ...entries], {cwd:root, env});
  const archived = execFileSync("unzip", ["-Z1", zip], {encoding:"utf8"}).trim().split("\n");
  assert.deepEqual(archived, entries);
  const extracted = join(tmp, name + "-verified");
  execFileSync("unzip", ["-qq", zip, "-d", extracted]);
  for (const file of entries) assert.ok(readFileSync(join(extracted, file)).equals(contents.get(file)), file);
  const hash = digest(readFileSync(zip));
  renameSync(zip, target);
  console.log("Verified", entries.length, "files", target, hash);
  return { hash, extracted };
}

try {
  const name = "clearview-adblock-v" + version + ".zip";
  const { hash, extracted } = pack("store", store, join(release, name));
  pack("portable", portable, join(out, "Clearview-" + version + ".zip"));
  writeFileSync(join(release, name + ".sha256"), hash + "  " + name + "\n");
  if (arg) {
    execFileSync(process.execPath, ["tests/browser.mjs"], {
      stdio:"inherit", env: {...process.env, CLEARVIEW_TEST_DIR:extracted,
        CLEARVIEW_CAPTURE: arg === "--capture" ? "1" : "0" }
    });
  }
} finally {
  rmSync(tmp, {recursive:true, force:true});
}
