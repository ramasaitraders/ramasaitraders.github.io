# Rama-Sai-Traders
Rama Sai Traders web app (static HTML + images), hosted on GitHub Pages at https://ramasaitraders.github.io/ (moved from srujan721.github.io/Rama-Sai-Traders on 19 Dec 2026)

WhatsApp order IDs (RST-DDMMYY-NNN): see [tools/ORDER-ID-SETUP.md](tools/ORDER-ID-SETUP.md).

Products, prices, stock, offers and the "Most ordered" badge come from the Google Sheet: see [tools/CATALOGUE-SETUP.md](tools/CATALOGUE-SETUP.md). The list in `index.html` is used only when the sheet cannot be read.

UPI payment: the UPI ID and payee name are in section 1g of `index.html`. The QR code is drawn by `js/qrcode.js` (qrcode-generator 1.4.4 by Kazuhiko Arase, MIT licence).

Search and AI visibility: `robots.txt` (all crawlers allowed, sitemap line), `sitemap.xml`, `llms.txt` (plain summary of the shop for AI assistants) and the JSON-LD business markup at the top of `index.html`. The product list in `llms.txt` and in the `<noscript>` block of `index.html` is a copy of the built-in list: update them when products are added or removed in the sheet. Update `<lastmod>` in `sitemap.xml` after a change.

Checkout: after View cart the customer goes through four screens: Cart (items, "Add a little more" row, offers, bill), Delivery (location, address, name, phone, notes, Pay by UPI), Payment (order ID, UPI QR, "I have paid" sends the WhatsApp order) and Done. The phone's back button goes back one screen. Cash on delivery is off (`COD` in section 1g of `index.html`); the add-on rules are in section 1h. Add `?test=1` to the address to try the checkout without taking an order number from the sheet.

Saved addresses (section 1i): on the Delivery screen a customer can save the details as Home, Work or a name of their own, and tap a saved one next time to fill in location, address, name, phone and notes. They are kept only in that browser on that phone (localStorage key `rst-addr-v1`), never sent to the sheet; a new phone or cleared browser data starts empty.
