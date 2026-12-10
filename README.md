# abnworldwideventures.com

Static site for ABN Worldwide Ventures — crude oil and cargo shipping. Served by GitHub Pages from the `main` branch (custom domain in `CNAME`). Push to `main` and it deploys.

## Editing

It is a single page with no build step. Edit the files at the repo root directly:

- `index.html` — the page.
- `styles.css` — all styling.
- `script.js` — page behaviour.
- `404.html` — not-found page.
- `assets/logo/` — ABN logo files.
- `assets/fonts/` — Satoshi and General Sans (Fontshare licence). JetBrains Mono is loaded from Google Fonts.
- `assets/img/` — hero and band photos of the crude tanker Strymon by Simon Tomson (Geograph / Wikimedia Commons, CC BY-SA 2.0), cropped and colour-graded to navy; credited in the page footer. Keep the credit if you keep the photos.

## Local preview

```bash
python3 -m http.server 5190
```

Then open http://localhost:5190.
