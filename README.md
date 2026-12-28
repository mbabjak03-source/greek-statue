# Food and weight log

A calorie and weight tracker that runs in the phone's browser and installs to the home screen. No account, no server, no subscription.

- **Type a meal**: "2 eggs, 200 g rice, a flat white" is matched against a built-in food list (`foods.js`), typos included, logged as one entry and your own earlier entries.
- **Scan a barcode**: live camera, a photo or the typed number, looked up in [Open Food Facts](https://world.openfoodfacts.org) (data under the ODbL). Unknown products can be typed in once and are remembered.
- **Weight**: chart with a goal band and plan line, import from `date,weight` lines.
- **Claude, optional**: with your own API key under Settings, Claude reads whole sentences and photos. Billed per use by Anthropic.

Data lives in the browser's storage on that device. Clearing site data deletes it, so save a backup now and then (Weight, Import or export).

**Online copy, optional**: under Settings, connect a private GitHub repository with a fine-grained access key (Contents: read and write, that repository only). The app then writes `log.json` there after each change. Public repositories are refused. The key stays in the browser.

## Put it online

GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`. On a free GitHub plan the repository must be public. No personal data or key is in the code.

Then open the address in Chrome on Android and choose Add to Home screen.

## Work on it

There is no build step. Serve the folder with `npx http-server` and open it at `localhost`. Run the tests with `node --test`.

`vendor/` holds `@zxing/library` 0.21.3, `@anthropic-ai/sdk` 1.24.0 bundled with esbuild, and the Commissioner font. Raise the number in `CACHE` in `sw.js` when you add or remove a file.
