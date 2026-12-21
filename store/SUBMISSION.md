# Clearview release checklist

Update the existing [Clearview Ad Blocker listing](https://chromewebstore.google.com/detail/ilafhmbokmfnccmbhmiaelgjamngcgen) in the Chrome Web Store publisher account. Verify item ID `ilafhmbokmfnccmbhmiaelgjamngcgen` before uploading. Keep other extensions’ listings and packages separate.

## 1. Validate the release

- [ ] Finish the manual toolbar, permissions and publisher-site checks in [Contributing](../CONTRIBUTING.md).
- [ ] Run `npm run release:prepare` to refresh the snapshot, verify the package and test the extracted store ZIP. For an offline rebuild of the reviewed snapshot use `./package.sh` and `npm run test:store`. Compare the candidate with the release checksum. Rebuild and recheck if the tested files change.
- [ ] Use the same versioned ZIP in `output/release/` for both the store and GitHub Releases. The root contains `manifest.json`. The nested portable ZIP is for unpacked installation only.

## 2. Update the open source project

Use the public repository **Sancerio/clearview-adblock** with default branch **main**. Keep Issues and private vulnerability reporting enabled.

> Block ad requests in Chrome with local EasyList filters, per-site controls and optional ad space cleanup.

Suggested topics are `adblock`, `browser-extension`, `chrome-extension`, `easylist`, `manifest-v3` and `privacy`.

- [ ] Push the reviewed commit. Confirm the automated checks pass. Check the README demo and links in a signed-out browser.
- [ ] Verify that all three proposed URLs below open publicly. Update every reference if the owner or repository name changes.
- [ ] Tag the verified commit with the manifest version prefixed by `v`. Prepare a GitHub release with [release notes](RELEASE.md), the versioned ZIP and its SHA-256 file.

## 3. Chrome Web Store listing

Use [the developer dashboard](https://chrome.google.com/webstore/devconsole) with the correct publisher and [two-step verification](https://developer.chrome.com/docs/webstore/program-policies/policies). Check the publisher contact details and any required account declarations. Do not copy another extension’s legal declarations.

| Field | Proposed value |
| --- | --- |
| Name | Clearview Ad Blocker |
| Short description | Block ad requests with local filters. Pause for individual sites and optionally hide leftover ad spaces. |
| Detailed description | Paste [description.txt](description.txt). |
| Language | English |
| Category | Privacy & Security |
| Price and visibility | Free, Public, all supported regions |
| Homepage | `https://github.com/Sancerio/clearview-adblock` |
| Support | `https://github.com/Sancerio/clearview-adblock/issues` |
| Privacy policy | `https://github.com/Sancerio/clearview-adblock/blob/main/PRIVACY.md` |
| Icon | [128 × 128](assets/icon-128.png) |
| Screenshots in order | [Blocking](../images/01-blocking.png), [Pause](../images/02-pause.png), [Cleanup](../images/03-cleanup.png) at 1280 × 800 |
| Promotional tiles | [Small 440 × 280](assets/small.png) and [marquee 1400 × 560](assets/marquee.png) |

The screenshots use the extension popup on a fictitious host with explanatory captions. The CSS example uses a temporary test profile with access granted. See [listing fields](https://developer.chrome.com/docs/webstore/cws-dashboard-listing), [image specifications](https://developer.chrome.com/docs/webstore/images) and [distribution options](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution).

## 4. Privacy practices

### Single purpose

Block unwanted advertising on web pages by filtering ad requests and optionally hiding leftover ad containers, with site-specific controls.

### Permission justifications

**declarativeNetRequest**

Chrome matches web requests against bundled EasyList rules to block ads. A higher-priority local rule allows requests for sites the user pauses. Chrome supplies the action count for the toolbar badge. Clearview does not record requests.

**activeTab**

When the user clicks Clearview, the popup reads the active tab URL to display the hostname and check the pause list. It checks the hostname again before a user-requested reload. This avoids ongoing access to all tabs.

**scripting**

When the user opts into Hide ad spaces, Clearview registers a bundled CSS file at document start and excludes paused sites. It updates or removes the registration as settings change. It injects no JavaScript.

**Optional host permissions for HTTP and HTTPS**

Hide ad spaces needs permission to apply local CSS to regular web pages across sites. Clearview requests website access when the user enables that option and removes it when the user turns it off. Network filtering works without that access.

### Remote code and data use

- **Remote code** — No. All executable code, rules and CSS ship in the ZIP. The build converts a checked-in data snapshot. The extension has no remote configuration or list downloads.
- **Browsing information** — Disclose the active tab URL and the paused hostnames as local handling of web browsing data. Use **Web history** for URLs and domains where the form asks which data is handled. If the dashboard distinguishes transmission from on-device use, report no off-device collection. The popup reads a URL on demand. The extension stores only the chosen hostnames in Chrome rules and, when enabled, CSS exclusions. It keeps no history of visits.
- **Other categories** — Clearview does not extract page contents, identity, health, payment, login, communications, location or user activity data. CSS applies locally without scraping content.
- **Certifications** — The publisher should review the actual checkboxes against [PRIVACY.md](../PRIVACY.md) and the final build. Clearview does not sell or transfer data, use it for unrelated purposes, or assess creditworthiness. No certification has been made by this document.

References include [the dashboard privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [Google’s FAQ on local data handling](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) and [Limited Use](https://developer.chrome.com/docs/webstore/program-policies/limited-use).

## 5. Reviewer test instructions

No login, subscription or credentials are needed. Use Chrome 145 or newer.

1. Open a regular website that loads third-party display ads. Click the toolbar icon. The popup shows the current hostname and blocking status. Chrome’s badge shows a count when matching requests are blocked.
2. Choose **Pause on this site** and reload. Open **Paused sites** to verify the entry. Open a different, unrelated website and verify that blocking is still active there.
3. Resume blocking and reload the first site. Open **Hide ad spaces**, allow website access and reload. Common ad containers are hidden on eligible pages. Disable the switch to remove optional access. Network filtering continues.
4. Expand **EasyList** to inspect the bundled filter date and credits.

## 6. Review and share

- [ ] Confirm the exact ZIP and permitted account details before submission. Verify the desired publication setting and check [the review status and publication window](https://developer.chrome.com/docs/webstore/publish).
- [ ] After approval and publication, verify the signed-out store page, title, publisher, install flow and permission prompt. Disable any unpacked duplicate in the test profile.
- [ ] Verify the Chrome Web Store link in the README and the repository homepage. The version badge can lag publication.
- [ ] Publish the GitHub release, confirm both downloads and the checksum, and share the Chrome Web Store URL.
