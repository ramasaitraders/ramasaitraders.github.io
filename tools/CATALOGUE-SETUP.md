# Shop catalogue in Google Sheets (prices, stock, offers, "Most ordered")

The website reads its products, prices, stock and offers from three tabs in the
same Google Sheet that logs the orders (**RST Orders**). Change a cell there and
the next time any customer opens or refreshes the website, it shows the change.
No change to the website files is needed.

If the sheet cannot be read (no internet to Google, tabs not set up yet, or a
broken tab), the website shows the list built into `index.html`, so the shop is
never empty.

## One-time setup (about 5 minutes)

1. Open the **RST Orders** Google Sheet and choose **Extensions > Apps Script**.
2. In `Code.gs`, select everything, delete it, and paste the whole of
   [`order-id-apps-script.gs`](order-id-apps-script.gs). Click **Save**.
3. In the function list at the top (next to **Run**), choose
   **setupCatalogue**, then click **Run**. If Google asks for permission,
   allow it as before. Three new tabs appear in the sheet: **Catalogue**,
   **Offers** and **Settings**, filled with the website prices and the
   LAUNCH10 offer. Running it again never overwrites a tab that exists.
4. Click **Deploy > Manage deployments**, click the pencil (**Edit**), set
   **Version: New version**, and click **Deploy**. The web app URL stays the
   same, so nothing changes in the website.
5. Check: open the web app URL with `?catalogue=1` added at the end. It should
   show `{"ok":true,"products":[...` . Opening it does not use up an order ID.

## Catalogue tab: one row per product grade

| Column | What to enter |
| --- | --- |
| Category | Dropdown: Dry fruits, Nuts and seeds, Whole spices, Masala and more |
| Product | Name shown on the website. Rows with the same name show as one product with several grades. |
| Telugu name | Shown under the name. |
| Grade | Classic, Premium, Royal, Raw, Roasted, ... Leave blank if there is only one. |
| 100 g ... 1 packet | Price in ₹ for that pack size, **On request**, or blank if that size is not sold. Other entries are refused. |
| Stock | Dropdown: **In stock** / **Out of stock**. Out of stock: shown with an "Out of stock" label, cannot be added to the cart. |
| Show on website | Dropdown: **Yes** / **No**. No: hidden from the website. |
| Photo file | Photo in the website `images` folder, e.g. `images/almonds.webp`. Blank: the drawn icon. |

- New product: add a row. A new photo has to be added to the `images` folder
  of the website repository first.
- New pack size: insert a column before **Stock** with the size as its header,
  e.g. `2 kg`.
- If a customer already has an item in the cart and it goes out of stock or is
  hidden, the website removes it from the cart and tells them.

## Offers tab: one row per offer code

| Column | What to enter |
| --- | --- |
| Code | What the customer types or taps, e.g. LAUNCH10 (letters, numbers, - or _) |
| Offer text | Shown in the moving offer line and in the cart. In the moving line the website adds the minimum order and the maximum discount by itself, unless the text already gives the amount. |
| Type | Dropdown: **Percent off**, **Flat ₹ off**, **Free delivery** |
| Value | Percent, or rupees. Blank for Free delivery. |
| Max discount ₹ | Upper limit for Percent off. Blank: no limit. |
| Minimum items total ₹ | Offer works only from this items total. Blank: any order. |
| Start date / End date | Optional. The offer is on only between these dates (India time). Type the date itself, not a formula such as `=TODAY()`. |
| Active | Dropdown: **Yes** turns the offer on, **No** turns it off. |
| Show in cart | **No**: not listed in the cart; works only when the customer types the code. |

If the sheet cannot be read, the website uses the copy of LAUNCH10 in section 1c of
`index.html`, so keep its minimum, maximum and end date the same as here.

In the cart each offer has a **T&C** button. The website writes these terms and
conditions from the columns above, so they always match what the offer does. An
offer that does not fit the cart yet says there how much is missing; the bill
shows an offer only when it takes money off.

To end the launch offer: set **Active** of LAUNCH10 to **No**. To start a new
offer: add a row, or set **Active** of one of the prepared rows (INTRO10,
FLAT50, FREEDEL) to **Yes**.

## Settings tab: "Most ordered" badge

| Setting | Default | Meaning |
| --- | --- | --- |
| Show Most ordered badge | Yes | No: no badges |
| Number of products with the badge | 3 | How many products get "★ Most ordered" |
| Days of orders counted | 30 | Orders from the last this many days count |
| Minimum orders for the badge | 1 | A product needs at least this many orders |

The count is the number of orders that included the product, read from the
**Items** column of the **Orders** tab. Orders marked **Not received** and
out-of-stock products do not count. The count is refreshed about every 5 minutes.
Test orders also count; delete their rows in the Orders tab to remove them.

The other rows of the Settings tab are explained in
[ORDER-ID-SETUP.md](ORDER-ID-SETUP.md) (blocked numbers, unpaid orders) and
[REVIEWS-AND-COUPONS.md](REVIEWS-AND-COUPONS.md) (reviews, next-order coupon).

## "Pairs with" column (optional): what the cart suggests

The cart screen shows an **You may also like** row of small packs. By itself it
picks products from categories that are not in the cart yet (a dry fruit buyer
sees spices and seeds; a cloves or masala buyer sees small dry fruit packs),
in their cheapest pack: up to 25% of the items total, never above ₹150, and always at least up to ₹99,
"Most ordered" products first. Products with "Price on request" or out of stock
are never shown.

To choose the suggestions yourself, add a **Pairs with** column:

1. Paste the updated [`order-id-apps-script.gs`](order-id-apps-script.gs) into
   **Extensions > Apps Script** (select all, delete, paste, **Save**).
2. In the function list, choose **addPairsColumn** and click **Run**. A
   **Pairs with** column appears at the end of the Catalogue tab.
3. **Deploy > Manage deployments**, pencil (**Edit**), **Version: New version**,
   **Deploy**. The web app URL stays the same.
4. In **Pairs with**, write product names separated by commas, exactly as in
   the Product column. Example, on the Cloves row: `Cashews, Raisins`.

When Cloves is in a cart, Cashews and Raisins are then suggested first (in
their cheapest pack, up to ₹150 each), even though they are from another or
the same category. The automatic picks fill the rest of the row. Until the
column is added, the row works with the automatic picks only. The limits
(₹99 floor, ₹150, 25%, 8 items) are in section 1h of `index.html`.

## Notes

- The website keeps the last sheet it read in the customer's browser, so a
  returning customer sees the latest prices at once; a first-time visitor sees
  them a second or two after the page opens.
- Prices in the WhatsApp message and bill are always taken from what the
  website shows at the moment the customer sends the order. If they differ from
  this sheet, the **Check** column of the order says so.
- Editing the sheet needs no new deployment. Only changing the script code
  needs step 4 again.
