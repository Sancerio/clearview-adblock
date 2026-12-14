import sharp from "sharp";
for (const size of [16, 32, 48, 128]) {
  await sharp("tools/mark.svg", { density: 384 })
    .resize(size, size).png().toFile("extension/icons/" + size + ".png");
}
