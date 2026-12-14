import { readFileSync, writeFileSync } from "node:fs";

const id = process.argv[2];
if (!/^[a-p]{32}$/.test(id ?? "")) throw new Error("Provide Clearview's published 32-character Chrome Web Store ID.");
const url = "https://chromewebstore.google.com/detail/" + id;
const badges = [["users", "users"], ["rating", "rating"], ["v", "version"]]
  .map(([key, title]) => "[![Chrome Web Store " + title + "](https://img.shields.io/chrome-web-store/" + key + "/" + id + ")](" + url + ")");
const links = ["<!-- store:start -->", ...badges, "", "> **[Add Clearview to Chrome →](" + url + ")**", "<!-- store:end -->"].join("\n");
const input = readFileSync("README.md", "utf8");
const region = /<!-- store:start -->[\s\S]*?<!-- store:end -->/g;
if (input.match(region)?.length !== 1) throw new Error("Expected one store section");
writeFileSync("README.md", input.replace(region, links));
console.log("Updated the local README. Verify this listing before publishing changes.", url);
