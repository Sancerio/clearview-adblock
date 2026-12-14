# Clearview Ad Blocker privacy policy

Effective December 14, 2026

Clearview blocks ad requests on your device. The extension has no server or analytics service. It sends no browsing information to the developer, advertisers, filter authors or other third parties. You do not need an account.

## What the extension uses

- **Ad filtering.** Chrome compares web requests with the rules included in the extension. Chrome displays a count on the toolbar. Clearview does not keep a request log or a record of your visits.
- **The current site.** When you open the popup, Chrome makes the current tab URL available to Clearview. The popup uses the hostname to display the site and check whether blocking is paused. If you choose Reload, it checks that you are still on the same host. Clearview does not save the full URL, page title, query string or page contents.
- **Paused sites.** If you pause blocking, Chrome stores that hostname in a local extension rule. The exception includes subdomains. When optional ad space hiding is active, Chrome also uses those hostnames to exclude the same sites from styling. These settings are specific to your browser profile. Clearview does not sync them.
- **Hide ad spaces.** This optional switch requests access to HTTP and HTTPS websites. If you agree, Chrome applies a bundled stylesheet to hide common ad containers on eligible pages. Clearview does not run JavaScript in the page, extract its text, or read form fields.

## Your controls

Open **Paused sites** and choose **Resume** to delete a hostname. Pausing a parent site replaces any narrower entries. Turn **Hide ad spaces** off to remove the optional website access and stylesheet registration. Reload affected pages to see the changes. Settings remain in the browser until you change them or uninstall Clearview. Removing the extension removes its local rules and registrations.

Clearview does not sell, transfer or use your information for advertising, credit checks or profiling. Its use of data from Google APIs complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use), including the Limited Use requirements.

## Questions and updates

Contact the developer through [GitHub Issues](https://github.com/Sancerio/clearview-adblock/issues). Issues are public. Leave out private URLs, browsing history, account details and unredacted screenshots. GitHub handles information you choose to post under [its own privacy policy](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

Changes to this policy will appear here with a new effective date.
