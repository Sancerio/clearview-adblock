# Contributing to Clearview

## Report a problem

Include the Chrome and Clearview versions, the expected behavior, what you observed and whether pausing or turning off **Hide ad spaces** helped. Use a public example or a small local reproduction. Never post tokens, cookies, full private URLs or unredacted browsing data. Report sensitive issues privately through the repository’s security reporting option when available.

## Work on a change

Fork the repository, create a branch and keep each pull request focused. Add a regression test and update the docs for behavior changes. Explain any added permission or data access. Keep executable code, assets and filters local to the installation.

Use Node.js 22.12+ and npm on macOS or Linux with `zip`, `unzip` and `ps`. Run `npm ci` in the repository root.

| Command | Result |
| --- | --- |
| `npm test` | Check filter conversion, provenance, pause coverage and permissions. |
| `npm run build` | Compile the checked-in EasyList snapshot into Chrome network rules. |
| `npm run verify` | Run unit checks, produce both ZIPs and validate store artwork. |
| `npm run test:browser` | Exercise the unpacked source against a loopback server. |
| `npm run test:store` | Package, extract and run the browser suite against the upload ZIP. |
| `npm run store:assets` | Capture high-resolution popup states from the package and regenerate the GIF, screenshots, icon and promo tiles. |

Install the matching browser with `npx playwright install chromium`. Browser tests require permission to launch an isolated Chrome for Testing process. They create temporary profiles, route test hosts to a local server, close the browser and check for surviving child processes. The default popup test supplies the tab URL normally granted by a toolbar click. A second temporary copy pre-grants optional host permissions to test CSS. No fixture permission is added to the release.

Before a release, click the real toolbar icon on an ordinary website. Check the hostname, pause and resume across a reload, and try declining, granting and removing the website permission. Verify that disabling optional CSS leaves network blocking active. Avoid publishing personal test data.

## Update filters

Download a fresh [EasyList snapshot](https://easylist.to/easylist/easylist.txt), inspect its version, commit and license, then replace `sources/easylist.txt` without normalizing line endings. Run `npm run build`, review the changed counts and exceptions, run `npm run verify` and `npm run test:store`, and commit the snapshot and generated JSON together. Regenerate screenshots if the visible date changes.

Keep site-specific additions in `extension/rules/local.json` separate from the generated snapshot. Use the narrowest resource and URL scope and include a positive match and negative controls.

The compiler skips unsupported syntax, including popup-only rules, scripts, regular expressions, rewrites and cosmetic filters. It groups domains only when their actions and remaining conditions match. Review new syntax before adding support. The [EasyList terms](https://easylist.to/pages/licence.html) apply to the source snapshot and adapted rules.

## Package a release

Keep the version in `extension/manifest.json`, `package.json` and the root entries of `package-lock.json` in sync. Use `./package.sh`. The versioned archive in `output/release/` contains the extension at its root, license, privacy policy and filter credits. The 128px store icon has transparent margins. The portable archive includes an installation guide and a nested extension folder. Neither archive contains dependencies, test files or Chrome’s generated metadata.

See [the store submission guide](store/SUBMISSION.md). Packaging does not upload, publish, create a tag or change a version.
