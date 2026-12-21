# Rama-Sai-Traders
Rama Sai Traders web app (static HTML + images), hosted on GitHub Pages at https://ramasaitraders.github.io/ (moved from srujan721.github.io/Rama-Sai-Traders on 19 Dec 2026)

WhatsApp order IDs (RST-DDMMYY-NNN): see [tools/ORDER-ID-SETUP.md](tools/ORDER-ID-SETUP.md).

Products, prices, stock, offers and the "Most ordered" badge come from the Google Sheet: see [tools/CATALOGUE-SETUP.md](tools/CATALOGUE-SETUP.md). The list in `index.html` is used only when the sheet cannot be read.

UPI payment: the UPI ID and payee name are in section 1g of `index.html`. The QR data comes from `js/qrcode.js` (qrcode-generator 1.4.4 by Kazuhiko Arase, MIT licence); `qrSvg` in `index.html` lays the code out around the almond of the shop logo (`ALMOND`, traced from `images/logo.webp`). Squares that would touch the almond are left out, nothing is pasted over the code, and error correction H rebuilds them. Keep the almond at 38% of the code or smaller, the squares dark and the three corner squares square. On a phone the Payment screen also has buttons for PhonePe, GPay, Paytm and one more: Android opens the chosen app (Other shows all UPI apps); an iPhone has no such list, so each button uses that app's own link. The UPI ID has a Copy button because some UPI apps refuse payment links or saved QR pictures above ₹2,000.

Search and AI visibility: `robots.txt` (all crawlers allowed, sitemap line), `sitemap.xml`, `llms.txt` (plain summary of the shop for AI assistants) and the JSON-LD business markup at the top of `index.html`. The product list in `llms.txt` and in the `<noscript>` block of `index.html` is a copy of the built-in list: update them when products are added or removed in the sheet. Update `<lastmod>` in `sitemap.xml` after a change.

Checkout: after View cart the customer goes through four screens: Cart (items, "Add a little more" row, offers, bill), Delivery (location, address, name, phone, notes, Pay by UPI), Payment (order ID, UPI QR, "I have paid" sends the WhatsApp order) and Done. The phone's back button goes back one screen. If the phone reloads the page while the customer is in the UPI app, the checkout reopens on the same screen with the same amount, promo and order ID (kept in that browser tab only, sessionStorage key `rst-checkout`). A cart that was already sent on WhatsApp is emptied at the next visit. New prices from the sheet wait until the customer leaves the Payment screen. Cash on delivery is off (`COD` in section 1g of `index.html`); the add-on rules are in section 1h. Add `?test=1` to the address to try the checkout without taking an order number from the sheet.

Saved addresses (section 1i): on the Delivery screen a customer can save the details as Home, Work or a name of their own, and tap a saved one next time to fill in location, address, name, phone and notes. They are kept only in that browser on that phone (localStorage key `rst-addr-v1`), never sent to the sheet; a new phone or cleared browser data starts empty.

Search box: other names customers type (badam, kaju, elaichi, lavangam and so on) are in section 3b of `index.html`; add words there for a new product. The words that list a whole category (dry fruits, spices) are the `find:` part of each category in section 2.

Phones: the page uses only what iOS 13 and Chrome 80 know, or has a fallback (iOS 13 cannot show WebP pictures and gets the drawn icons). `site.webmanifest` and `icon-512.png` give the name and icon for Add to Home screen.
