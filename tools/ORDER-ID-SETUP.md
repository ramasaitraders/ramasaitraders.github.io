# Orders in the Google Sheet: order IDs, payments and fake orders

The website sends every order to a small Google Apps Script inside the
**RST Orders** Google Sheet. The script gives the order its ID and keeps paid
and unpaid orders apart.

## What happens to an order

| Step | Where the order is | Payment column |
| --- | --- | --- |
| Customer taps **Proceed to pay with UPI** | tab **Not paid yet** | Not paid |
| Customer pays and taps **I have paid**, which opens WhatsApp with the order | stays in **Not paid yet** | Says paid |
| Items without a price: you still have to send the price | stays in **Not paid yet** | Price asked |
| You found the money in PhonePe: you pick **Paid** | moves to **Orders** by itself | Paid |
| The money never came: you pick **Not paid** | stays in **Not paid yet** | Not paid |

So an order that nobody paid for never gets into **Orders**.

## What to do with a new order

1. Open **Not paid yet**. New orders say **Says paid**.
2. Look in PhonePe for the amount. Payments made with the QR code or the "Pay
   with UPI" button also carry the order ID as the note, with spaces (such as
   RST 171226 001).
3. Money is there: set **Payment** to **Paid**. The row moves to **Orders**;
   pack the order.
   Money is not there: ask the customer on WhatsApp for a screenshot, and set
   **Not paid** if they never paid.

The website cannot see the shop's bank account, so "I have paid" is only what
the customer says. Pack only after you have seen the money.

Since 25 December 2026 the website no longer asks for the 12-digit UPI reference
number. The column **UPI ref no.** stays empty, and the Check column says "No UPI
ref no." on every order; that alone means nothing is wrong.

When the **Address** starts with **Deliver to:**, the customer ordered for
someone else. **Name** and **Phone** are the customer who pays; give the rider
the name and number after "Deliver to:".

Look also at rows that say **Price asked**, and at rows that say **Not paid**
when money arrives in PhonePe and no order matches it. Rows marked Not paid or
Price asked are deleted after 30 days; Says paid rows stay.

## The Check column

Apart from "No UPI ref no.", it is empty when nothing looked wrong. Otherwise it
says what did:

- the name looks made up, or the address looks incomplete
- the location is more than 25 km from Vijayawada
- the total does not match the prices and offers in this sheet
- earlier orders from the same number were marked Not received
- a coupon came from an order that is not marked Paid yet, or another order had
  already used it

## Block a number

In the **Settings** tab, type the mobile number next to **Blocked phone
numbers** (several numbers: put commas between them). The website then asks
that customer to call the shop and does not take the order.

The script also stops a flood: it accepts at most 40 new orders, 40 payment
notes, 15 reviews and 120 coupon checks in an hour. The numbers are in
`MAX_PER_HOUR` at the top of the script.

## Order IDs

Every order that is sent gets its own ID, also when a customer orders exactly the
same items again on the same day. Two rows with the same items and two IDs are
therefore two orders, and each needs its own payment. An order that is changed
before it is sent keeps its ID and its row.

`RST-171226-001` is the first order of 17 December 2026, `RST-171226-002` the
second. The count restarts at 001 every day (India time). If Google does not
answer within 10 seconds, the website uses a time instead, for example
`RST-171226-T153712` (15:37:12 IST), and sends the full order to the sheet
again when the customer sends it on WhatsApp. Orders never stop because of this.

A customer who changes the order before paying keeps the same ID and row.

## Your own columns

You may move columns and add your own in both tabs. The script finds its
columns by their names in row 1, so do not rename them. Use dropdowns, not tick
boxes: a tick box fills its cell, and new orders would then be written below the
last tick box.

## One-time setup (about 5 minutes, from your own Google account)

1. Open <https://sheets.new> to make a new Google Sheet and name it.
2. In the sheet, choose **Extensions > Apps Script**.
3. Delete the sample code in `Code.gs` and paste the whole of
   [`order-id-apps-script.gs`](order-id-apps-script.gs). Click **Save**.
4. Click **Deploy > New deployment**. Click the gear next to "Select type"
   and choose **Web app**.
5. Set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy**.
6. Google asks you to authorise the script (it needs your sheet and its own
   storage). Choose your account. If you see "Google hasn't verified this
   app", click **Advanced > Go to (project name) (unsafe)**. This warning is
   normal for a script you wrote yourself.
7. Copy the **Web app URL**. It looks like
   `https://script.google.com/macros/s/AKfy.../exec`. Put it between the quotes
   of `ORDER_ID_URL` in section **1f. ORDER IDs** of `index.html`.
8. In the function list next to **Run**, choose **setupCatalogue** and click
   **Run**, then do the same with **setupOrders**. All tabs are now there.
9. Optional check: open the URL in a browser. It should show
   `{"ok":true,...,"ordersToday":0}`. Opening it does not use up an ID.

## Later changes to the script

Paste the new code, click **Save**, then use **Deploy > Manage deployments >
Edit (pencil) > Version: New version > Deploy**. This keeps the same URL. A
fresh "New deployment" makes a new URL, which would then need to go into
`index.html` again. After an update of 23 December 2026 or later, run
**setupOrders** once: it adds new tabs, columns and settings and leaves what is
there as it is.
