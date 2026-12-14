# Clearview Ad Blocker v1.0.1

- Block embedded ad frames under the specific ad-serving path on jp.medialhot.shop. Other paths and top-level visits remain available.
- Hide their floating container and close button when **Hide ad spaces** is on.
- Pause or resume on individual sites, including subdomains.
- Optionally hide leftover ad spaces with a local stylesheet.

## Installation

Requires Chrome 145 or later. To install manually, unzip `clearview-adblock-v1.0.1.zip`. Open `chrome://extensions`, enable Developer mode, select Load unpacked and choose the extracted folder containing `manifest.json`. Pin Clearview and reload open web pages.

## Verification

Compare the ZIP with the accompanying SHA-256 file. The automated checks cover filter conversion, ordinary content, a cross-origin frame, per-site exceptions, restoring blocking and optional styling in an isolated browser. The website permission prompt needs a manual check.

The original work is MIT licensed. The included EasyList rules are adapted under CC BY-SA 3.0.
