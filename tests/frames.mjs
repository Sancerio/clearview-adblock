import assert from "node:assert/strict";

// Synthetic examples only. No publisher URL, campaign data or viewer ID.
const id = "01234567-89ab-4cde-8012-3456789abcde";
const display = "https://s.fixture-one.shop/s1/" + id;
const rotated = "https://s.fixture-four.invalid/s1/" + id + "/";
const widget = "https://creative.fixture-two.invalid/widgets/v4/Universal";
const campaign = widget + "?campaignId=demo&tag=test&targetDomain=example.test";

export const frameProbes = [
  [display, "sub_frame", "block"],
  ["https://xy.fixture-three.shop/s1/" + id + "?cv1=test", "sub_frame", "block"],
  [rotated, "sub_frame", "block"],
  [campaign, "sub_frame", "block"],
  ["https://creative.another.invalid/widgets/v13/Universal?other=on&targetDomain=example.test&tag=x&campaignId=42", "sub_frame", "block"],
  [display, "main_frame", null],
  [display, "image", null],
  [display, "sub_frame", null, "https://www.fixture-one.shop"],
  [campaign, "main_frame", null],
  [campaign, "script", null],
  [campaign, "sub_frame", null, "https://www.fixture-two.invalid"],
  ["https://s.fixture-one.shop/s1/help", "sub_frame", null],
  ["https://checkout.fixture-one.shop/s1/" + id, "sub_frame", null],
  [display + "/preview", "sub_frame", null],
  [display.replace("-4cde", "-1cde"), "sub_frame", null],
  [display.replace("-8012", "-0012"), "sub_frame", null],
  ["https://docs.test/link?next=" + display, "sub_frame", null],
  [widget + "?campaignId=demo", "sub_frame", null],
  [widget + "?targetDomain=example.test", "sub_frame", null],
  [campaign.replace("campaignId=", "mycampaignId="), "sub_frame", null],
  [campaign.replace("targetDomain=", "xtargetDomain="), "sub_frame", null],
  [campaign.replace("creative.", "player."), "sub_frame", null],
  [campaign.replace("/Universal?", "/Help?"), "sub_frame", null],
  ["https://docs.test/link?next=" + campaign, "sub_frame", null]
];

// A real navigation distinguishes a network block from a CSS-only result.
// .invalid cannot resolve, and the isolated profile also denies external DNS.
export async function checkFrameRequests(page, paused) {
  for (const url of [rotated, campaign]) {
    const failure = page.waitForEvent("requestfailed", req => req.url() === url);
    await page.evaluate(src => {
      const frame = document.createElement("iframe");
      frame.src = src;
      document.body.append(frame);
    }, url);
    const request = await failure;
    assert.equal(request.failure().errorText, paused ? "net::ERR_NAME_NOT_RESOLVED" : "net::ERR_BLOCKED_BY_CLIENT");
  }
}

// Append after page load, as a lazy sidebar does. srcdoc isolates layout from
// the network test, including on paused sites with the stylesheet disabled.
export async function checkFrameLayout(page, hide) {
  const slot = (url, attrs) => '<div class="hidden lg:block">' +
    '<div class="mx-auto" style="width:300px;height:250px">' +
    '<iframe srcdoc="" src="' + url + '" ' + attrs + '></iframe></div></div>';
  const attributes = 'width="300" height="250" scrolling="no" referrerpolicy="no-referrer"';
  const pair = slot(display, attributes) + slot(campaign, 'width="300px" height="250px" style="display:block"');
  const group = 'class="space-y-6 mb-6" style="margin-bottom:24px"';
  const fixture =
    '<aside><div id="pair" ' + group + '>' + pair + '</div><a id="story">Read more</a></aside>' +
    '<div id="mixed" ' + group + '>' + pair + '<div id="preview"><video></video>Preview</div></div>' +
    '<div id="ordinary-slots">' + slot("https://s.fixture-one.shop/s1/help", attributes) +
    slot(widget + "?campaignId=demo", attributes) + slot("https://maps.test/embed", attributes) + '</div>' +
    '<div id="rotating" class="fixed right-2 bottom-2"><div class="mx-auto">' +
    '<iframe srcdoc="" src="' + display + '" width="300" height="100" scrolling="no" referrerpolicy="no-referrer"></iframe>' +
    '</div><button>Close</button></div>';
  await page.evaluate(html => document.body.insertAdjacentHTML("beforeend", html), fixture);
  const frames = page.locator("#pair iframe[referrerpolicy], #mixed iframe[referrerpolicy], #rotating iframe");
  assert.equal(await frames.count(), 3);
  for (const src of [display, rotated]) {
    if (src === rotated) {
      await frames.evaluateAll((elements, url) => {
        for (const frame of elements) frame.src = url;
      }, src);
    }
    for (const selector of ["#pair", "#mixed .mx-auto", "#rotating button"]) {
      assert.ok(await page.locator(selector).count() > 0);
      for (const element of await page.locator(selector).all()) {
        assert.equal(await element.isVisible(), !hide, selector + " on " + src);
      }
    }
  }
  for (const selector of ["#story", "#preview video", "#ordinary-slots iframe"]) {
    assert.ok(await page.locator(selector).count() > 0);
    for (const element of await page.locator(selector).all()) {
      assert.equal(await element.isVisible(), true, selector);
    }
  }
}
