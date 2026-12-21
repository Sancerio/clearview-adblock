# Clearview Ad Blocker

[![License for original code](https://img.shields.io/badge/code-MIT-155E53)](LICENSE)
[![EasyList license](https://img.shields.io/badge/filters-CC%20BY--SA%203.0-155E53)](extension/NOTICE.txt)
[![Chrome 145+](https://img.shields.io/badge/Chrome-145%2B-155E53)](INSTALL.md)

<!-- store:start -->
[![Chrome Web Store version](https://img.shields.io/chrome-web-store/v/ilafhmbokmfnccmbhmiaelgjamngcgen)](https://chromewebstore.google.com/detail/ilafhmbokmfnccmbhmiaelgjamngcgen)

> **[Add Clearview to Chrome →](https://chromewebstore.google.com/detail/ilafhmbokmfnccmbhmiaelgjamngcgen)** · [Privacy policy](PRIVACY.md)
<!-- store:end -->

Clearview blocks ad requests in Chrome using filters stored on your device. Pause it on a site you want to support, then turn it back on from the same popup. No account or tracking.

![Clearview blocking ads, pausing on news.test and resuming](assets/demo.gif)

## Features

- **Block ad requests.** Chrome checks requests against bundled [EasyList](https://easylist.to/) filters. Additional rules recognize recurring ad frames even when their domains change. The toolbar badge counts filtering actions. One ad can make several requests.
- **Pause on one site.** Allow ads on a site while keeping blocking active elsewhere. Open **Paused sites** to resume blocking without visiting that site again.
- **Hide ad spaces.** Optionally hide common gaps that remain after ads are blocked. This uses a local stylesheet and requires website access.
- **Keep browsing private.** Clearview has no analytics or backend. It keeps the hostnames you pause in local Chrome rules. Read the [privacy policy](PRIVACY.md).

## Installation

Requires Chrome 145 or later. [Install from the Chrome Web Store](https://chromewebstore.google.com/detail/ilafhmbokmfnccmbhmiaelgjamngcgen) to receive updates automatically. Pin Clearview and reload any pages that were already open.

### Install from source

The unpacked extension runs without Node.js.

1. Download and extract the source ZIP from **Code → Download ZIP**, or clone this repository.
2. Open `chrome://extensions`, enable **Developer mode**, then select **Load unpacked**.
3. Choose the `extension` folder that contains `manifest.json`. If you downloaded the versioned release ZIP, select its extracted root instead.
4. Pin **Clearview Ad Blocker** from Chrome’s Extensions menu. Reload any pages that were already open.

Keep the extracted folder in place. Unpacked installations need manual updates. Keep only one copy enabled.

## Usage

Open Clearview from the toolbar. If a site is missing something you need, choose **Pause on this site** and reload when ready. The pause includes subdomains. Pausing `news.example.com` leaves `shop.example.com` alone. Pausing `example.com` replaces any narrower exceptions under it.

![The popup showing a paused site and the Resume button](images/02-pause.png)

Choose **Resume blocking** and reload to restore filtering. To remove optional website access, switch off **Hide ad spaces** and reload the page.

![Optional ad space cleanup in dark mode](images/03-cleanup.png)

## What to expect

Clearview leaves top-level navigation alone. It supports a subset of EasyList network rules and compatibility exceptions. Some sponsored posts, ads served with video, and first-party ads still appear. The [filter snapshot](extension/rules/summary.json) changes with extension releases.

When Chrome blocks an ad frame, the page can still contain the frame’s HTML and reserve space for it. Turn on **Hide ad spaces** once and reload to collapse recognized slots. Cleanup can miss empty containers or hide a mislabeled element. Clearview never treats the size of a video or a frame alone as evidence of an ad.

## Development

Use Node.js 22.12 or newer, npm, `zip` and `unzip` on macOS or Linux.

```sh
npm ci
npm run verify
npx playwright install chromium
npm run test:store
```

The tests check filter conversion, scope, permissions, and both archives. Browser checks run the extracted store package against a local fixture using disposable profiles. See [Contributing](CONTRIBUTING.md) for test details, manual checks and filter updates.

Run `./package.sh` to verify and build the versioned ZIP in `output/release/`. The version comes from the manifest and package files. Packaging leaves it unchanged.

## Support

[Report a bug or request a feature](https://github.com/Sancerio/clearview-adblock/issues). Please leave out private browsing data. [Pull requests](CONTRIBUTING.md) are welcome.

[![Sponsor on GitHub](https://img.shields.io/badge/sponsor-GitHub-lightgrey?logo=github)](https://github.com/sponsors/Sancerio)

## License

The original extension code, tools and artwork are under the [MIT License](LICENSE). EasyList by [The EasyList authors](https://easylist.to/) and the derived rules retain [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). See the [filter notice](extension/NOTICE.txt) for attribution and changes.
