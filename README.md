# abnworldwideventures.com

Static site for ABN Worldwide — crude oil and cargo shipping. Served by GitHub Pages from the `main` branch (custom domain in `CNAME`). Push to `main` and it deploys.

## Editing

It is a single page with no build step. Edit the files at the repo root directly:

- `index.html` — the page.
- `styles.css` — all styling.
- `script.js` — page behaviour.
- `404.html` — not-found page.
- `assets/logo/` — ABN logo files.
- `assets/fonts/` — Satoshi and General Sans (Fontshare licence). JetBrains Mono is loaded from Google Fonts.
- Hero photo — CC BY-SA 3.0, credited in the page footer.

## Local preview

```bash
python3 -m http.server 5190
```

Then open http://localhost:5190.
