# RiceWorld

[Open RiceWorld](https://riceworld.deadlymind.com/)

Scatter white rice on dark cloth, take a picture from above, and turn it into a fantasy atlas. The browser finds grains, clusters them into terrain and draws a coastline, forests, mountain ranges, rivers and named towns. The initial photo is a drawing made by the program.

## Start

Use a recent Node.js version (22.16 or newer). From this directory run

```sh
node tools/serve.mjs
```

Open [RiceWorld on this computer](http://127.0.0.1:4401/). No installation, build or service account is needed.

## Two designs

The [classic atlas](http://127.0.0.1:4401/?look=classic) opens first. Try the [new relief map](http://127.0.0.1:4401/?look=new) with its own light and dark modes. The button in the header remembers your choice across Loadout apps for a year. Switching back clears that cookie. Opening a preview only sets a temporary preference on this site. The theme is stored locally. Both pages use the same draft, shelf and .riceworld files. The globe offers 20 languages. It also appears inside the grain editor, place names and saved maps. Switch while editing to keep the current form, unsaved marks and undo history. Changing the language never changes the geography or names you typed.

## Languages

A language in the address, such as [Arabic](http://127.0.0.1:4401/?lang=ar) or [Japanese in the relief view](http://127.0.0.1:4401/?look=new&lang=ja), comes first. Otherwise the app checks the choice saved in this browser, then the browser languages, then English. Only the selected translation is requested. The worker keeps it for offline use alongside English. Arabic and Urdu mirror the controls while maps keep their orientation.

English is in `src/words/en.js`. The other 19 tables are in `locales/`, with additional plural forms where needed. `node tools/pages.mjs` validates all keys and placeholders and checks the default pages. Use `node tools/pages.mjs --write` after editing the templates. The release workflow runs `node tools/pages.mjs --pack` on the runner to give both designs translated pages, missing pages and preview metadata even without JavaScript.

The relief view uses a higher angle on narrow screens so the villages have more room. Layers trace a smoothed elevation grid. The PNG and poster use the current view. Zooming in Explore only changes the preview. Bricolage Grotesque is bundled under its [SIL Open Font License](fonts/bricolage-grotesque.OFL.txt).

## Make a map

- Choose or drop a photo, or use the camera. Check the proposed marks before drawing. Close the editor to keep the last map. Keep the table dark and even, avoid patterned cloth, and leave space between groups of grains. Use a photo up to 25 MB and 60 megapixels. JPEG, PNG and WebP are the most portable formats.
- Choose **Edit grains**. Tap a ring to remove it or an empty patch to add rice. Use zoom for fine corrections. With the canvas focused, arrow keys move the cursor, Shift moves it faster, and Enter or Space adds or removes a grain. A large pile uses several area markers. The displayed mark count does not try to count grains hidden beneath other grains.
- Choose **Draw map**, then tap a town or use **Rename places**. **Explore map** enlarges the drawing. Try **Atlas**, **Old parchment**, **Sea chart** or **Winter** without changing the geography. Save a PNG or choose A4, Letter, A3 or A2 and match the paper size in the print dialog. The classic poster overlays SVG shorelines, symbols, rivers and names on a shaded raster. The relief poster uses SVG for the entire drawing. Use 100% scale and disable headers and footers.
- **My maps** can keep several snapshots. Click a preview to reopen it. Undo removal works until you leave the page. Clear draft leaves these copies alone. **Save file** exports a versioned .riceworld file including the reduced RGBA photo, original and edited marks, names and style. **Open file** or dropping the file restores it. Keep a backup if your browser may clear saved data.
- The same decoded photo and edits give the same geography. Different decoders, image resampling, fonts and color profiles can change pixels between browsers.

The app only asks its own host for static files. Photos, names and markers stay in the browser. A draft, including a reduced photo up to 960 pixels on the long side, is kept in IndexedDB. A new photo replaces it only after **Draw map**. **Clear draft** removes the stored draft. Undo can recover up to ten changes in the open tab, including Clear. If another tab saved first, save your current map and reload before continuing. Browser storage can be cleared or evicted, so save a picture you like. The service worker caches both designs without cookies after the first visit. The last one you opened is available offline and switching still works. Camera access and offline caching require a secure context such as localhost or HTTPS. Following a footer link opens the linked site.

## What the proof measures

Run `node test/proof.mjs` to repeat the fixed-seed simulation. It generates 50 synthetic photos at 720 × 480 pixels with 20 to 400 grains each, 10,500 grains overall. Each photo combines woven dark cloth, uneven light, variable grain size and orientation, shadows, blur and noise. The detector only receives image pixels. A grain is apart if no other grain has a pixel within 3 pixels of it before blur. A detection within 3.5 pixels of its center counts once. Unmatched detections outside the pile masks and their 3-pixel tolerance count as extras. For piles the comparison is area intersection over union in the neighborhood of the pile.

| Check | Measured result | Required |
| --- | --- | --- |
| Isolated grains | 4,241 of 4,253 (99.72%) | At least 95% |
| Extra marks | 14 (0.33 per 100 isolated grains) | At most 3 per 100 |
| Heap area | 90.63% IoU, lowest scene 81.41% | Local guard of 80% overall and 60% per scene |
| Rivers | 308 on 50 maps, 24,324 strictly descending adjacent steps | No uphill step or land endpoint |

A flood from the ocean raises terrain in closed basins up to their spill point. The proof independently checks connectivity to the map border, the height of each source and each step of every channel. It also rejects missing rivers. A sparse photo without hills may have no rivers.

The [Publish workflow](../../actions/workflows/publish.yml) runs the proof and uses Playwright on hosted runners to check Chromium, Firefox and WebKit before replacing the static files in the **live** release. It checks responsive layout, photo import, a wrong file, keyboard and pointer edits, recovery after a reload, repeatability, rename, PNG download, print controls and an offline reload. The tests intercept the print controls in all three engines and check a real one-page PDF from Explore in Chromium.

## Text and tests

[English phrases](src/words/en.js) supply the page, generated HTML and manifest, canvas, print, announcements and error text. Made-up names are deterministic map data. The developer preview at [local pseudo-language](http://127.0.0.1:4401/?lang=zz) brackets labels to expose missed strings. Use a fresh browser profile for this check. Run `node tools/pages.mjs --write` after changing phrases, and `node tools/pages.mjs` to compare the committed static files. No build is needed to use the app.

`node test/files.mjs` checks a mixed-script map round trip, 14 bad file cases and four image sizes. The hosted browser test also covers stale saves, rejected deletion, photo staging, undo, saved copies, file import, four styles, vector geometry, A2 and A3 paper dimensions and the bracketed test language.

The language check takes screenshots of each design and language at 320, 390 and 1440 pixels. It also reopens saved map files, checks exported PNG dimensions and printed labels, and reloads offline in Arabic, Japanese, Russian, German and Hindi.

The hosted Caddy check serves the same site on two temporary local hostnames, exercises the shared cookie and verifies the saved map, theme and offline switch at desktop and phone widths in Chromium, Firefox and WebKit.

## Not tested

Real rice on a table, a physical phone camera on HTTPS, physical A4, Letter, A3 and A2 output, and all possible lighting, device and file combinations remain untested. Dense heaps cannot be separated into reliable individual counts. Broken lighting, bright patterns and transparent surfaces can require manual correction.
