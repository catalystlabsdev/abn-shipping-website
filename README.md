# abnworldwideventures.com

Static site for ABN Worldwide Ventures — crude oil and cargo shipping. Served by GitHub Pages from the `main` branch (custom domain in `CNAME`). Push to `main` and it deploys.

## Editing

It is a single page with no build step. Edit the files at the repo root directly:

- `index.html` — the page.
- `styles.css` — all styling.
- `script.js` — page behaviour (nav, ticker prices, reveal).
- `globe.js` — the turning night globe in the routes section: land dots, port lights, sea lanes and moving vessels, drawn on a canvas. Visitors can drag it to rotate (a flick carries on), zoom with the buttons or a trackpad pinch, steer with the arrow keys and double-click to reset. Lanes and lights are plain lists of `[lon, lat]` at the top of the file. Land outlines load at runtime from Natural Earth data on the jsDelivr CDN; if that fails the globe still draws lanes and lights.
- `404.html` — not-found page.
- `assets/logo/` — ABN logo files.
- `assets/fonts/` — Satoshi and General Sans (Fontshare licence). JetBrains Mono is loaded from Google Fonts.
- `assets/img/` — hero (`hero-2000.jpg`, `hero-1100.jpg`) and quote-band (`band-1600.jpg`) photographs. Both are U.S. Navy public-domain images (DoD DN-SC-93-05667 and DN-SN-88-10144, via Wikimedia Commons), cropped, colour-graded and with the ship names retouched out. No credit is required.
- `hero.js` — animates the sea in the hero so the tanker reads as under way. The ship outline it masks is traced for `hero-2000.jpg`; replace the photo and the outline needs redrawing.

## Ticker prices

The crude and gas prices in the hero ticker come from `data/prices.json`. Refresh it with:

```bash
python3 tools/update_prices.py
```

The `Refresh prices` workflow (`.github/workflows/prices.yml`) runs that script at 06:20 UTC, Monday to Saturday, commits the file when a value has changed and asks Pages to rebuild. Pull before you push, since it commits to `main`.

It pulls EIA daily spot prices (Brent, WTI, Henry Hub) and the IMF monthly Dubai average from FRED, with no API key. The page hides any daily price older than 10 days, so a stale file never shows old numbers.

## Local preview

```bash
python3 -m http.server 5190
```

Then open http://localhost:5190.
