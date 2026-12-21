# Clearview Ad Blocker v1.0.2

- Recognize two recurring types of third-party ad frames even when the host or campaign changes.
- Collapse matching sidebar and floating slots with **Hide ad spaces**, including slots added after page load. Nearby videos and links keep their place.
- Update EasyList to December 21, 2026, with 54,685 blocking filters and 539 compatibility exceptions.
- Keep existing permissions, local filtering and per-site pauses.

## Installation

Requires Chrome 145 or later. [Chrome Web Store](https://chromewebstore.google.com/detail/ilafhmbokmfnccmbhmiaelgjamngcgen) installations receive updates automatically after approval. Reload open pages after updating. To install manually, unzip `clearview-adblock-v1.0.2.zip`. Open `chrome://extensions`, enable Developer mode, select Load unpacked and choose the folder containing `manifest.json`. Keep only one copy enabled.

## Verification

Compare the ZIP with the accompanying SHA-256 file. Tests cover filter conversion, Chrome’s rule limits, changing domains, ordinary embeds, per-site exceptions and optional styling in an isolated browser. The website permission prompt requires a manual check.

The original work is MIT licensed. The included EasyList rules are adapted under CC BY-SA 3.0.
