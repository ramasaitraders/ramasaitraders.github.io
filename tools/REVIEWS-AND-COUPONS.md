# Customer reviews and the next-order coupon

Both live in the **RST Orders** Google Sheet, next to the orders.

## Reviews

Customers tap a star or **Write a review** on the website. The form asks for
stars, name and mobile number; a few words and a photo are optional. The review
goes to the tab **Reviews**. The mobile number is never shown on the website.

**Which reviews are shown at once.** Only when the mobile number belongs to an
order marked **Paid**, and nothing looks like spam. The number of stars plays no
part. If the order is still "To check", the review waits and appears by itself
when you set that order to **Paid**.

**Which reviews wait for you.** Everything else has **Waiting** under **Show on
website**, and **Check** says why: no paid order for this number, a link or phone
number in the text, rude or random words, the same words as another review, a
second review from one number, the shop's own number, or many reviews in one hour.
Read it and pick **Yes** or **No**. Photos always wait: look at the picture, then
set **Show photo**.

| Column | What it is for |
| --- | --- |
| Show on website | **Yes**, **No** or **Waiting** |
| Check | Why the review waits. Empty: nothing found |
| Order ID | Filled in for a paid order; the website says "Verified order". For someone who bought at the counter, type `Shop`: the website says "Shop customer" |
| Show photo | **Yes**, **No** or **Waiting** |
| Shop reply | Optional. Shown under the review |

Use **No** for spam and abuse, not for a low rating. The website tells readers
that good and bad reviews are shown alike, and the Indian standard for online
reviews (IS 19000:2022) asks for the same. A short, polite **Shop reply** helps
more. Never write a review yourself as if you were a customer: the Consumer
Protection (E-Commerce) Rules, 2020 forbid it.

Send a customer this link to open the form straight away:
<https://ramasaitraders.github.io/#review>

The phone that sent an order is asked "How was your order?" once, a day later.
Where the section sits, and when the rating joins the moving strip, is set in
section 1d of `index.html`.

To stop reviews from appearing by themselves, set **Show verified reviews at
once** to **No** in the **Settings** tab.

## Next-order coupon

On since 23 December 2026. Every order comes with a code for the next one. The
customer sees it after sending the order, it is in their WhatsApp message, and the
same phone offers it in the next cart.

| Setting | Value on 23 December 2026 | Meaning |
| --- | --- | --- |
| Next-order coupon | Yes | **Yes** turns it on for orders from then on. **No** stops new codes; codes already given still work. |
| Coupon discount ₹ | 50 | Money off the next order |
| Coupon minimum items total ₹ | 500 | The next order must reach this |
| Coupon valid for days | 90 | Counted from the order |
| Coupon only for the same phone number | No | **No**: whoever has the code can use it, once. **Yes**: only an order with the mobile number the code was given to can use it. |

A code works once, from the next day, for whoever has it, and not together with
another offer. A customer may give it to someone else.

- While an order with the code is at the payment page, the code is reserved for
  that order for 15 minutes. Anyone else who tries it is told so in the cart.
- When that order is sent on WhatsApp, the code is switched off. In the column
  **Next-order coupon** of the order it came with, the code turns grey and the cell
  names the order that used it, for example `used in RST-241226-002`. The code
  stays off if you delete that order's row later.
- An order that is never paid gives the code back, and so does one you mark **Not
  received**.
- A code stops working if you mark the order it came with **Not received**. To
  switch off one code by hand, clear its cell.

The terms are in the same cell, so a later change in the Settings tab does not
alter codes customers already have. **Offer used** shows which code an order used.
