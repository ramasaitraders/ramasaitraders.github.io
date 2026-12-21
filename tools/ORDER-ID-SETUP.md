# Order IDs for WhatsApp orders (RST-DDMMYY-NNN)

When a customer taps **Proceed to pay** on the Delivery screen, the website asks a small
Google Apps Script for the next order ID of the day, for example
`RST-171226-001`, then `RST-171226-002`. The count restarts at 001 every day
(India time). The ID goes on the first line of the WhatsApp message and is
shown to the customer on the page. Every order is also saved as a row in a
Google Sheet.

Until the script is set up, or if Google does not answer within 8 seconds,
the website uses a time-based ID instead, for example `RST-171226-T153712`
(the T means "time": 15:37:12 IST). Orders never stop because of this, and a
time-based ID can never be the same as a counted one.

## One-time setup (about 5 minutes, from your own Google account)

1. Open <https://sheets.new> to make a new Google Sheet. Name it
   `Rama Sai Traders orders`.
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
   `https://script.google.com/macros/s/AKfy.../exec`.
8. Optional check: open that URL in a browser. It should show
   `{"ok":true,...,"ordersToday":0}`. Opening it does not use up an ID.

## Put the URL in the website

In `index.html`, find this line in section **1f. ORDER IDs** (just below the delivery charge):

```js
const ORDER_ID_URL = "";
```

Paste the URL between the quotes and commit:

```js
const ORDER_ID_URL = "https://script.google.com/macros/s/AKfy.../exec";
```

## Later changes to the script

After editing the script, use **Deploy > Manage deployments > Edit (pencil)
> Version: New version > Deploy**. This keeps the same URL. A fresh
"New deployment" makes a new URL, which would then need to go into
`index.html` again.

## Notes

- The **Orders** tab is created by the script on the first order, with
  columns: Time (IST), Order ID, Name, Phone, Order type, Items, Total,
  Address, Map link, Notes.
- The ID is needed before the payment, because it is the payment note in the
  UPI app. So a row in the Orders tab means that the customer reached the
  Payment screen, not that they paid: check PhonePe and WhatsApp.
- If the customer goes back and forth without changing the order, the website
  reuses the same ID. A changed order gets a new one, and a customer who
  leaves without sending the WhatsApp message leaves a gap.
