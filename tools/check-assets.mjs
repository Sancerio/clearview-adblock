import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
const { version } = JSON.parse(readFileSync("extension/manifest.json"));
const zip = "output/release/clearview-adblock-v" + version + ".zip";
const icon = execFileSync("unzip", ["-p", zip, "icons/128.png"]);
assert.ok(icon.equals(readFileSync("store/assets/icon-128.png")), "Store icon differs from ZIP");
const pixels = await sharp(icon).ensureAlpha().raw().toBuffer();
let ink = 0;
for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
  if (!pixels[4*(128*y+x)+3]) continue;
  assert.ok(x >= 16 && y >= 16 && x < 112 && y < 112);
  ink++;
}
assert.ok(ink > 7300);
for (const [path, width, height] of [
  ["store/assets/icon-128.png",128,128], ["store/assets/small.png",440,280],
  ["store/assets/marquee.png",1400,560], ["images/01-blocking.png",1280,800],
  ["images/02-pause.png",1280,800], ["images/03-cleanup.png",1280,800]
]) {
  const metadata = await sharp(path).metadata();
  assert.deepEqual([metadata.format, metadata.width, metadata.height], ["png",width,height]);
  if (width !== 128) assert.equal(metadata.hasAlpha, false);
}
const demo = await sharp("assets/demo.gif", {animated:true}).metadata();
assert.ok(demo.pages >= 3 && demo.loop === 0);
console.log("Verified the packaged icon, two promotional tiles, three screenshots and animated demo.");
