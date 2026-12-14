import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import sharp from "sharp";

// Render original vector artwork around screenshots from a loopback fixture.
const { version } = JSON.parse(readFileSync("extension/manifest.json"));
for (const dir of ["assets", "images", "store/assets"]) mkdirSync(dir, {recursive:true});
const icon = execFileSync("unzip", ["-p", "output/release/clearview-adblock-v" + version + ".zip", "icons/128.png"]);
writeFileSync("store/assets/icon-128.png", icon);
const mark = readFileSync("tools/mark.svg", "utf8").split("\n").slice(1,-2).join("");
function logo(x,y,size) {
  return `<g fill="none" transform="translate(${x} ${y}) scale(${size/128})">${mark}</g>`;
}
const themes = [
  ["#ECF9E8","#A8E8DB","#103D36","#315F55","#FFCE69","#99D4B7","#50A78E","#226F62","#0D443D","#B3EAD8"],
  ["#FFF5D8","#FFE1A6","#3B3E28","#5F5D43","#FFA064","#EDC391","#C79862","#897E50","#375542","#FFD998"],
  ["#113E41","#206569","#ECFFE9","#C1E7DC","#FDF0B3","#438780","#286B6A","#194E50","#10373D","#549F92"]
];
function landscape(index, promo = false) {
  const [sky,end,,,sun,far,middle,near,front,lake] = themes[index];
  const trees = [[-12,834,1.36],[48,811,0.85],[94,827,1.08],[148,820,0.68],
    [1194,795,1.3],[1153,781,.83],[1257,821,1.84],[1102,780,.48]];
  return `<defs>
    <linearGradient id="sky" x2=".88" y2=".7"><stop stop-color="${sky}"/><stop offset="1" stop-color="${end}"/></linearGradient>
    <linearGradient id="water" x2="0" y2="1"><stop stop-color="${lake}"/><stop offset="1" stop-color="${middle}"/></linearGradient>
    <path id="fir" d="M0 0v-40h-38l23-50h-13l21-49h-11L0-206l19 67H8l20 49H15l25 50H6V0Z"/>
  </defs>
  <rect width="1280" height="800" fill="url(#sky)"/>
  <g transform="translate(${promo ? 315 : 542} ${promo ? 326 : 547})">
    <circle r="101" fill="${sun}" opacity=".23"/><circle r="75" fill="${sun}"/>
    <path d="M-109-8h75M-60 3h42M16-33h99M84-22h66" stroke="#fff" opacity=".7" stroke-linecap="round" stroke-width="6"/>
  </g>
  <path d="M0 558Q105 551 200 596T440 558T606 529Q786 596 932 460T1280 390V800H0Z" fill="${far}"/>
  <path d="M0 628Q176 581 286 620T509 596T734 583T1048 519T1280 450V800H0Z" fill="${middle}"/>
  <path d="M0 604Q78 585 243 635L401 672H0ZM1280 491Q1179 490 1017 576T710 673H1280Z" fill="${near}"/>
  <path d="M0 660H1280V800H0Z" fill="url(#water)"/>
  <path d="M355 684h123m55-7h78m-179 23h120m-180 19h46m104 16h170m-74-30h83m-353 33h128m40 27h51" stroke="#FBFFE7" stroke-width="5" opacity=".65" stroke-linecap="round"/>
  <path d="M0 664q55-4 194 31t248 105H0ZM1280 635q-126 54-261 83T712 800h568Z" fill="${near}"/>
  <g fill="${front}">
    ${trees.map(([x,y,k])=>`<use xlink:href="#fir" transform="translate(${x} ${y}) scale(${k})"/>`).join("")}
    <path d="M0 725q167 11 295 75H0ZM1280 692q-217 18-418 108h418Z"/>
  </g>
  <g fill="none" stroke="${front}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" transform="translate(${promo?882:508} ${promo?220:113})">
    <path d="M0 4q14-4 23 9 2-11 18-17M37 25q10-2 16 6 3-8 13-11"/>
  </g>`;
}
function svg(body,w=1280,h=800,view="0 0 1280 800") {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${view}" font-family="Helvetica Neue,Arial,sans-serif">${body}</svg>`);
}
for (const [name,w,h,view,size] of [["small",440,280,"12 0 1256 800",395], ["marquee",1400,560,"0 190 1280 512",267]]) {
  const body = landscape(0,true) + logo(640-size/2,(name==="small"?365:425)-size/2,size);
  await sharp(svg(body,w,h,view)).removeAlpha().png().toFile("store/assets/" + name + ".png");
}

const cards = [
  ["01-blocking","active",["Block ads","on your device."],["Chrome checks requests against local","filters. No account or tracking."]],
  ["02-pause","paused",["Pause for","one site."],["Allow ads on a site you support.","Keep blocking everywhere else."]],
  ["03-cleanup","dark-css",["Hide leftover","ad spaces."],["Optional page styling hides common","ad containers. You control access."]]
];
const capture = name => readFileSync("output/capture/" + name + ".png");
for (const [i,[name,file,title,description]] of cards.entries()) {
  const [, ,ink,muted] = themes[i];
  let art = landscape(i) + logo(91,78,61);
  art += `<text x="165" y="122" font-weight="bold" fill="${ink}" letter-spacing="-1" font-size="39">Clearview</text>`;
  title.forEach((line,j) => { art += `<text x="90" y="${253+82*j}" font-weight="bold" fill="${ink}" letter-spacing="-3" font-size="78">${line}</text>`; });
  description.forEach((line,j) => { art += `<text x="94" y="${397+38*j}" fill="${muted}" font-size="28">${line}</text>`; });
  const screen = capture(file);
  const {width,height} = await sharp(screen).metadata();
  const w = 464, h = Math.round(w*height/width), y = Math.round((800-h)/2);
  art += `<clipPath id="window"><rect x="714" y="${y}" width="${w}" height="${h}" rx="25"/></clipPath>
    <rect x="720" y="${y+12}" width="${w}" height="${h}" rx="26" fill="#052B27" opacity=".12"/>
    <image clip-path="url(#window)" x="714" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" xlink:href="data:image/png;base64,${screen.toString("base64")}"/>`;
  await sharp(svg(art)).removeAlpha().png().toFile("images/" + name + ".png");
}

// Assemble a compact README loop from four actual popup states.
const frames = [];
for (const state of ["active","pause-short","paused","resumed"]) {
  const screen = capture(state);
  const {width,height} = await sharp(screen).metadata();
  const backdrop = svg(`<g transform="translate(-240 0) scale(1.375)">${landscape(0,true)}</g>
    <rect x="288" y="56" width="${width}" height="${height}" rx="24" fill="#052B27" opacity=".14"/>
    <clipPath id="popup"><rect x="280" y="42" width="${width}" height="${height}" rx="24"/></clipPath>
    <image clip-path="url(#popup)" x="280" y="42" width="${width}" height="${height}" xlink:href="data:image/png;base64,${screen.toString("base64")}"/>`, 640,550,"0 0 1280 1100");
  const frame = await sharp(backdrop).flatten({background:"#155E53"}).removeAlpha().raw().toBuffer();
  frames.push(frame);
}
await sharp(Buffer.concat(frames), {raw:{width:640,height:550*frames.length,channels:3,pageHeight:550}})
  .gif({loop:0, delay:[2400,1600,2500,1800], effort:7, colours:180, dither:0.15}).toFile("assets/demo.gif");
