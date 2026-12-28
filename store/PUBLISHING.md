# Publishing to the Chrome Web Store

## One-time setup
1. Sign in to https://chrome.google.com/webstore/devconsole with the Google account that will own the listing.
2. Pay the one-time $5 registration fee and complete account verification (can take up to a day).

## Test the package first
1. Build it:
   ```sh
   ./scripts/build-extension.sh
   ```
2. In Chrome open `chrome://extensions`, switch on **Developer mode**, click **Load unpacked** and choose `dist/extension`.
3. Click the toolbar icon. Check: the app opens in a tab, **Open notes folder** works, notes save, Vim keys work, an image can be pasted, and the tab is reused when you click the icon again.

## Submit
1. In the developer dashboard click **New item** and upload `dist/note-maker-extension-<version>.zip`.
2. Fill the **Store listing**, **Privacy** and **Distribution** tabs using `store/LISTING.md`. Upload screenshots.
3. Choose visibility (Public, or Unlisted to share by link only) and **Submit for review**.
4. Review usually takes one to a few days. You will get an email with the result.

## Releasing an update
1. Change the `version` in `extension/manifest.json` (it must increase, e.g. `1.0.1`).
2. Run `./scripts/build-extension.sh`, then in the dashboard open the item, **Package**, **Upload new package**, and submit.
3. The website/PWA updates on its own when you push to `main`. Remember to bump `CACHE_VERSION` in `sw.js` if you added or renamed files.
