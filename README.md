# Rama-Sai-Traders
Rama Sai Traders web app (static HTML + images), hosted on GitHub Pages at https://ramasaitraders.github.io/ (moved from srujan721.github.io/Rama-Sai-Traders on 19 Dec 2026)

WhatsApp order IDs (RST-DDMMYY-NNN): see [tools/ORDER-ID-SETUP.md](tools/ORDER-ID-SETUP.md).

Products, prices, stock, offers and the "Most ordered" badge come from the Google Sheet: see [tools/CATALOGUE-SETUP.md](tools/CATALOGUE-SETUP.md). The list in `index.html` is used only when the sheet cannot be read.

UPI payment: the UPI ID and payee name are in section 1g of `index.html`. The QR code is drawn by `js/qrcode.js` (qrcode-generator 1.4.4 by Kazuhiko Arase, MIT licence).

Search and AI visibility: `robots.txt` (all crawlers allowed, sitemap line), `sitemap.xml`, `llms.txt` (plain summary of the shop for AI assistants) and the JSON-LD business markup at the top of `index.html`. The product list in `llms.txt` and in the `<noscript>` block of `index.html` is a copy of the built-in list: update them when products are added or removed in the sheet. Update `<lastmod>` in `sitemap.xml` after a change.
