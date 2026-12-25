/* The shop: settings, products, search, cart, checkout and reviews. Used by every page, so a change here counts for all of them.
   The settings and the product list come first (sections 1 to 3b); each has its own notes. */
{
document.body.insertAdjacentHTML("beforeend", RST_FOOT);   // the foot of the page, from js/frame.js

/* ================================================================
   1. SHOP DETAILS: edit these lines.
   phone: country code + number, digits only (91 = India). WhatsApp and all orders use this one.
   phone2: a second number to call, under Contact us, for when the first is busy ("" hides it).
   years / experience / badgeRibbon / badgeImage: the gold laurel badge at the top
   right ("years: ''" hides it). experience is read aloud by screen readers.
   The proprietor is named in the About us text (section 1e).
   The shop address is no longer shown at the top.
   ================================================================ */
const SHOP = {
  name: "Rama Sai Traders",
  phone: "919440582082",
  phoneShown: "+91 94405-82082",
  phone2: "919629606785",
  phone2Shown: "+91 96296-06785",
  maps: "https://www.google.com/maps/search/?api=1&query=Gulabchand%20Street%2C%20One%20Town%2C%20Vijayawada%20520001",   // Directions button on the home page. It opens the street; put the link of the shop's own Google Maps listing here once Google has approved it
  years: "22",
  experience: "Serving health, Estd. 2004",
  badgeRibbon: "ESTD. 2004",
  badgeImage: "images/badge-serving-health.webp?v=2",  // round shop badge (SERVING HEALTH, ESTD. 2004); "" uses the drawn badge with years and badgeRibbon above
  logo: "images/logo.webp",  // shop logo picture ("" uses the built-in placeholder mark)
  logoHasName: true           // true when the logo picture already shows the shop name
};

/* ================================================================
   1b. DELIVERY CHARGE
   Free delivery when the items total is freeFrom or more.
   Below that, the delivery charge is not added to the bill: the
   customer pays the rider fare (Rapido in Vijayawada) at the time
   of receipt (text below). Home delivery is the only order type.
   The items total is taken before any promo discount.
   ================================================================ */
const DELIVERY = { freeFrom: 899, payText: "Rider fare on receipt",
  short: "rider fare on receipt",
  area: "We deliver only within Vijayawada at the moment.",
  // a map location more than farKm km from this point in the city cannot go on to payment; farStop: false only warns
  city: "Vijayawada", centre: [16.51, 80.63], farKm: 25, farStop: true,
  note: "Delivery charges are paid separately to the delivery partner on receipt. We do not inflate prices to cover delivery." };

/* ================================================================
   1f. ORDER IDs
   Every order gets an ID such as RST-171226-001 (date + count of the
   day, India time). The count comes from the Google Apps Script in
   tools/order-id-apps-script.gs, which also keeps paid and unpaid
   orders apart, stores the reviews and checks the coupons; how it works
   and how to set it up is in tools/ORDER-ID-SETUP.md. Paste its Web app
   URL between the quotes. While this is "" (or Google does not answer
   within 10 seconds) the site uses a time-based ID instead, e.g.
   RST-171226-T153712.
   ================================================================ */
const ORDER_ID_URL = "https://script.google.com/macros/s/AKfycbwG8sXQDdzYsZ2AMDciuYKOVfgpVx1LysxTwD_eObDGhDXYBWL-vgZdjc4dw69N8uZU/exec";

/* ================================================================
   1g. UPI PAYMENT
   The Payment screen has the QR code, then on a phone one "Pay with
   UPI" button, then the UPI ID with a Copy button. "I have paid" at
   the bottom sends the order on WhatsApp. The page cannot see whether
   the money came: the shop looks in PhonePe. The amount
   and the order ID (as the payment note) are filled in. On Android the
   button makes the phone list all its UPI apps. An iPhone has no such
   list, so there the button opens a short list of our own (UPI_APPS).
   name must be the name the UPI ID is registered under. The money goes
   straight to this UPI ID; check the UPI app (for example PhonePe) for
   the payment before sending the order. id: "" hides the UPI option.
   A UPI app may open, show the payment and still refuse it: NPCI's rules
   do not let apps take a payment that starts on a website when the UPI ID
   belongs to a person. The UPI ID of an online merchant account (a payment
   gateway) does not have this limit. The screen therefore also says to
   copy the UPI ID and pay to it; above linkMax it says so from the start.
   ================================================================ */
const UPI = { id: "preview-only@notreal", name: "Preview, do not pay", linkMax: 2000 };   // name as registered on the UPI ID
/* Cash on delivery: false hides it, so customers pay online by UPI.
   true shows "Cash on delivery" as a second choice on the Delivery screen. */
const COD = false;

/* ================================================================
   1h. "YOU MAY ALSO LIKE" ROW (cart screen)
   A sideways row of small last-minute packs under the cart items.
   sub is an optional line under the title.
   - Never shows a category that is already in the cart (a dry fruit
     buyer sees spices and seeds; a cloves or masala buyer sees small
     dry fruit packs).
   - Each product is offered in its cheapest in-stock pack (usually
     100 g). That pack may cost up to maxShare of the items total
     (25% = 0.25), never more than maxPrice, and always at least up to
     floor (so even a one-item cart sees packs up to ₹99). Products
     with "Price on request" or out of stock never appear.
   - Products named in the "Pairs with" column of the Catalogue tab for
     an item in the cart come first (they may be from the same
     category, and only maxPrice applies to them). Then "Most ordered"
     products, then the rest, taking turns between categories.
   - The row hides itself when nothing fits. show: false turns it off.
   ================================================================ */
const ADDONS = { show: true, title: "You may also like", sub: "", maxPrice: 150, maxShare: 0.25, floor: 99, max: 8 };

/* Test mode: add ?test=1 to the page address. The order then gets a
   TEST ID made on the phone (no number is taken from the Google Sheet
   and nothing is written to it), a review is only shown and not saved,
   and a location outside Vijayawada gives a warning but does not stop. */
const TEST = true;   // preview: nothing is written to the sheet

/* ================================================================
   1d. CUSTOMER REVIEWS
   Customers write them in the "Write a review" form. They are kept in the
   "Reviews" tab of the RST Orders sheet, and the page shows the rows that
   say Yes under "Show on website" (see tools/REVIEWS-AND-COUPONS.md). A link
   that opens the form straight away, to send to a customer:
   https://ramasaitraders.github.io/#review
   midFrom:   from this many reviews on, the section sits after the first
              product group; with fewer it sits above About us.
   stripFrom, stripMin: from this many reviews, with at least this average,
              the moving strip at the top also gives the rating.
   askAfter:  hours after an order before the same phone is asked
              "How was your order?" (once).
   ================================================================ */
const REVIEWS = { midFrom: 3, stripFrom: 5, stripMin: 4, askAfter: 24 };

/* ================================================================
   1c. PROMO CODES
   Every active code below is shown in the cart under "Offers" with
   its own Apply button, so customers do not need to know the code.
   Add show: false to a code that customers must type in themselves
   (the box for a code appears only then, or while the shop gives
   next-order coupons).
   To start an offer, remove the // in front of a line and set your
   own code, value and dates. Renaming a code needs no other change.
   type:    "percent" (value = % off, maxOff = largest discount in ₹)
            "flat"    (value = ₹ off)
            "freedelivery" (no delivery charge)
   minCart: smallest items total for the code to work (0 = any).
   The page writes the terms and conditions of an offer from these
   values, and says in the cart how much is missing up to minCart.
   from / until: "YYYY-MM-DD", both days included. "" = no limit.
   ================================================================ */
const PROMOS = [
  { code: "LAUNCH10", label: "Launching offer: 10% off", type: "percent", value: 10, maxOff: 100, minCart: 500, from: "", until: "2027-01-31" },
  // { code: "INTRO10", label: "Intro offer: 10% off", type: "percent", value: 10, maxOff: 100, minCart: 0, from: "2027-01-01", until: "2027-01-31" },
  // { code: "FLAT50", label: "₹50 off on orders above ₹500", type: "flat", value: 50, minCart: 500, from: "", until: "" },
  // { code: "FREEDEL", label: "Free delivery on any order", type: "freedelivery", minCart: 0, from: "", until: "" },
];

/* ================================================================
   1e. ABOUT US
   One paragraph per line, shown in the "About us" section near the
   end of the page. An empty list hides the section. A line starting
   with "## " is shown as a heading; text between ** and ** is bold.
   Lines written as "2004 | What happened" become the row of years.
   ================================================================ */
const ABOUT = [
  "## Three generations in dry fruits and spices",
  "Our family has traded in dry fruits and spices for more than five decades. The business began in the 1970s and has passed from one generation to the next, and with it the knowledge of where to buy, how to judge a lot and what a fair rate is.",
  "1970s | The family business in dry fruits and spices begins",
  "1984 | Murali Krishna Murthy Chalavadi joins the trade",
  "2004 | Rama Sai Traders is established in Vijayawada",
  "Today | More than 60 products, delivered to homes across Vijayawada",
  "**Selected and graded.** Every lot is checked and graded before it is sold. Most products come in two or three grades, such as Classic, Premium and Royal, so you know what you are paying for and receive the same quality every time.",
  "**Transparent pricing.** We offer the best rates in the market for the best quality. Delivery charges are shown separately and are never built into product prices.",
  "**Proprietor:** Radhika Chalavadi"
];

/* ================================================================
   2. CATEGORIES (tabs across the top), in display order.
   pic: the round picture in the tab, 168 x 168 ("" draws the icon). The one for "All" is in drawTabs.
   find: what customers type to see the whole category.
   page: the category's own page (dry-fruits is the file dry-fruits.html). Categories with the same page stand on it together.
   ================================================================ */
const CATS = [
  { id: "dry",    name: "Dry fruits",       icon: "almond", pic: "images/cat-dry.webp", find: "dry fruits, fruits", page: "dry-fruits" },
  { id: "nuts",   name: "Nuts and seeds",   icon: "peanut", pic: "images/cat-nuts.webp", find: "nuts and seeds, nuts seeds", page: "dry-fruits" },
  { id: "spice",  name: "Whole spices",     icon: "star",   pic: "images/cat-spice.webp", find: "whole spices, spices", page: "spices" },
  { id: "masala", name: "Masala and more",  icon: "heap:#8a4a24", pic: "images/cat-masala.webp", page: "masalas" }
];
const PAGE = document.body.getAttribute("data-page") || "";   // the category page that is open; "" on the home page, which has everything
const SHOWN = PAGE ? CATS.filter(c => c.page === PAGE) : CATS;   // what this page lists. Search, cart and checkout always know all products
const linkTo = page => (page || "index") + ".html";   // the address of a category page, or of the home page
const PAGE_LINK = { "dry-fruits": "Dry fruits page", "spices": "Spices page", "masalas": "Masalas page" };   // the links beside the headings on the home page

/* ================================================================
   3. PRODUCTS: one block per product.
   types:  the quality grades (e.g. Classic, Premium, Royal). Each has its
           own pack sizes and prices.
   packs:  "pack size": price in rupees. 0 means "Price on request".
           Example: "250 g": 280, "500 g": 535
   photo:  "" uses the drawing. To use a shop photo, put the file in
           the images folder and write e.g. "images/almonds.jpg".
   To remove a product, delete its whole { ... } block.
   To remove a type or a pack size, delete that line or entry.
   ================================================================ */
const PRODUCTS = [
  { cat: "dry", name: "Almonds", te: "బాదం", icon: "almond", photo: "images/almonds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 120, "250 g": 280, "500 g": 535, "750 g": 770, "1 kg": 960 } },
      { type: "Premium", packs: { "100 g": 125, "250 g": 290, "500 g": 555, "750 g": 800, "1 kg": 1000 } },
      { type: "Royal", packs: { "100 g": 155, "250 g": 360, "500 g": 695, "750 g": 1000, "1 kg": 1250 } }
    ] },
  { cat: "dry", name: "Cashews", te: "జీడిపప్పు", icon: "cashew", photo: "images/cashews.webp",
    types: [
      { type: "Classic", packs: { "100 g": 110, "250 g": 260, "500 g": 500, "750 g": 720, "1 kg": 900 } },
      { type: "Premium", packs: { "100 g": 120, "250 g": 285, "500 g": 545, "750 g": 785, "1 kg": 980 } },
      { type: "Royal", packs: { "100 g": 150, "250 g": 350, "500 g": 665, "750 g": 960, "1 kg": 1200 } }
    ] },
  { cat: "dry", name: "Pistachios", te: "పిస్తా", icon: "pista", photo: "images/pistachios.webp",
    types: [
      { type: "Salted, in shell", packs: { "100 g": 225, "250 g": 520, "500 g": 1000, "750 g": 1440, "1 kg": 1800 } },
      { type: "Plain, Classic", packs: { "100 g": 340, "250 g": 785, "500 g": 1500, "750 g": 2160, "1 kg": 2700 } },
      { type: "Plain, Premium", packs: { "100 g": 355, "250 g": 825, "500 g": 1580, "750 g": 2280, "1 kg": 2850 } }
    ] },
  { cat: "dry", name: "Walnuts", te: "అక్రోట్", icon: "walnut", photo: "images/walnuts.webp",
    types: [
      { type: "Classic", packs: { "100 g": 210, "250 g": 495, "500 g": 945, "750 g": 1360, "1 kg": 1700 } },
      { type: "Premium", packs: { "100 g": 240, "250 g": 550, "500 g": 1050, "750 g": 1520, "1 kg": 1900 } }
    ] },
  { cat: "dry", name: "Raisins", te: "కిస్మిస్", icon: "raisin", photo: "images/raisins.webp",
    types: [
      { type: "Classic", packs: { "100 g": 58, "250 g": 135, "500 g": 255, "750 g": 370, "1 kg": 460 } },
      { type: "Premium", packs: { "100 g": 61, "250 g": 140, "500 g": 270, "750 g": 390, "1 kg": 490 } },
      { type: "Royal", packs: { "100 g": 65, "250 g": 150, "500 g": 290, "750 g": 415, "1 kg": 520 } }
    ] },
  { cat: "dry", name: "Dates", te: "ఖర్జూరం", icon: "date", photo: "images/dates.webp",
    types: [
      { type: "Classic", packs: { "100 g": 40, "250 g": 93, "500 g": 180, "750 g": 255, "1 kg": 320 } },
      { type: "Premium", packs: { "100 g": 88, "250 g": 205, "500 g": 390, "750 g": 560, "1 kg": 700 } },
      { type: "Royal", packs: { "100 g": 110, "250 g": 260, "500 g": 500, "750 g": 720, "1 kg": 900 } }
    ] },
  { cat: "dry", name: "Dry dates (Chuhara)", te: "ఎండు ఖర్జూరం", icon: "date:#9a6a3a", photo: "images/dry-dates.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "dry", name: "Anjeer (dry figs)", te: "అంజీర్", icon: "fig", photo: "images/anjeer.webp",
    types: [
      { type: "Classic", packs: { "100 g": 140, "250 g": 320, "500 g": 610, "750 g": 880, "1 kg": 1100 } },
      { type: "Premium", packs: { "100 g": 150, "250 g": 350, "500 g": 665, "750 g": 960, "1 kg": 1200 } }
    ] },
  { cat: "dry", name: "Dry apricots", te: "", icon: "apricot", photo: "images/dry-apricots.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "dry", name: "Prunes", te: "", icon: "date:#2e1a2a", photo: "images/prunes.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "dry", name: "Dried cranberries", te: "", icon: "raisin:#a3172d", photo: "images/dried-cranberries.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "dry", name: "Dry coconut", te: "ఎండు కొబ్బరి", icon: "coconut", photo: "images/dry-coconut.webp",
    types: [
      { type: "Classic", packs: { "100 g": 28, "250 g": 64, "500 g": 120, "750 g": 175, "1 kg": 220 } },
      { type: "Premium", packs: { "100 g": 30, "250 g": 70, "500 g": 135, "750 g": 190, "1 kg": 240 } }
    ] },
  { cat: "dry", name: "Makhana (fox nuts)", te: "మఖానా", icon: "makhana", photo: "images/makhana.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "dry", name: "Mixed dry fruits", te: "", icon: "mixed", photo: "images/mixed-dry-fruits.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "nuts", name: "Peanuts", te: "వేరుశనగ పప్పు", icon: "peanut", photo: "images/peanuts.webp",
    types: [
      { type: "Raw", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } },
      { type: "Roasted", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "nuts", name: "Chironji (Sara pappu)", te: "సార పప్పు", icon: "seed:#9a7448", photo: "images/chironji.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "nuts", name: "Melon seeds (Magaz)", te: "కర్బూజ గింజలు", icon: "seed:#f4ecd8", photo: "images/melon-seeds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 45, "250 g": 105, "500 g": 200, "750 g": 290, "1 kg": 360 } },
      { type: "Premium", packs: { "100 g": 50, "250 g": 115, "500 g": 220, "750 g": 320, "1 kg": 400 } },
      { type: "Royal", packs: { "100 g": 56, "250 g": 130, "500 g": 250, "750 g": 360, "1 kg": 450 } }
    ] },
  { cat: "nuts", name: "Pumpkin seeds", te: "గుమ్మడి గింజలు", icon: "seed:#5f8a3a", photo: "images/pumpkin-seeds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 82, "250 g": 190, "500 g": 365, "750 g": 530, "1 kg": 660 } },
      { type: "Premium", packs: { "100 g": 85, "250 g": 195, "500 g": 375, "750 g": 545, "1 kg": 680 } }
    ] },
  { cat: "nuts", name: "Sunflower seeds", te: "పొద్దుతిరుగుడు గింజలు", icon: "seed:#a8a594", photo: "images/sunflower-seeds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 22, "250 g": 52, "500 g": 100, "750 g": 145, "1 kg": 180 } },
      { type: "Premium", packs: { "100 g": 25, "250 g": 58, "500 g": 110, "750 g": 160, "1 kg": 200 } }
    ] },
  { cat: "nuts", name: "Watermelon seeds", te: "పుచ్చ గింజలు", icon: "seed:#e6d6b0", photo: "images/watermelon-seeds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 81, "250 g": 190, "500 g": 360, "750 g": 520, "1 kg": 650 } },
      { type: "Premium", packs: { "100 g": 85, "250 g": 195, "500 g": 375, "750 g": 545, "1 kg": 680 } }
    ] },
  { cat: "nuts", name: "Flax seeds", te: "అవిసె గింజలు", icon: "seed:#7a4a24", photo: "images/flax-seeds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 20, "250 g": 46, "500 g": 89, "750 g": 130, "1 kg": 160 } },
      { type: "Premium", packs: { "100 g": 22, "250 g": 52, "500 g": 100, "750 g": 145, "1 kg": 180 } }
    ] },
  { cat: "nuts", name: "Chia seeds", te: "చియా గింజలు", icon: "seed:#5a5550", photo: "images/chia-seeds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 32, "250 g": 75, "500 g": 145, "750 g": 210, "1 kg": 260 } },
      { type: "Premium", packs: { "100 g": 38, "250 g": 87, "500 g": 165, "750 g": 240, "1 kg": 300 } }
    ] },
  { cat: "nuts", name: "Sabja (basil seeds)", te: "సబ్జా గింజలు", icon: "seed:#231c1a", photo: "images/sabja.webp",
    types: [
      { type: "Classic", packs: { "100 g": 35, "250 g": 81, "500 g": 155, "750 g": 225, "1 kg": 280 } },
      { type: "Premium", packs: { "100 g": 38, "250 g": 87, "500 g": 165, "750 g": 240, "1 kg": 300 } }
    ] },
  { cat: "nuts", name: "Sesame seeds", te: "నువ్వులు", icon: "seed:#f2ead8", photo: "images/sesame-seeds.webp",
    types: [
      { type: "White", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } },
      { type: "Black", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "nuts", name: "Mixed seeds", te: "", icon: "seed:#9a7a4a", photo: "images/mixed-seeds.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "nuts", name: "Areca nut (Vakkalu)", te: "వక్కలు", icon: "nutmeg:#9a5a30", photo: "images/areca-nut.webp",
    types: [
      { type: "Classic", packs: { "100 g": 75, "250 g": 175, "500 g": 335, "750 g": 480, "1 kg": 600 } },
      { type: "Premium", packs: { "100 g": 86, "250 g": 200, "500 g": 385, "750 g": 550, "1 kg": 690 } },
      { type: "Royal", packs: { "100 g": 98, "250 g": 225, "500 g": 435, "750 g": 625, "1 kg": 780 } }
    ] },
  { cat: "nuts", name: "Halim seeds (garden cress)", te: "హలీమ్ గింజలు", icon: "seed:#b0482a", photo: "images/halim-seeds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 20, "250 g": 46, "500 g": 89, "750 g": 130, "1 kg": 160 } },
      { type: "Premium", packs: { "100 g": 22, "250 g": 52, "500 g": 100, "750 g": 145, "1 kg": 180 } }
    ] },
  { cat: "spice", name: "Green cardamom", te: "యాలకులు", icon: "pod", photo: "images/green-cardamom.webp",
    types: [
      { type: "Classic", packs: { "100 g": 400, "250 g": 930, "500 g": 1780, "750 g": 2560, "1 kg": 3200 } },
      { type: "Premium", packs: { "100 g": 440, "250 g": 1010, "500 g": 1940, "750 g": 2800, "1 kg": 3500 } },
      { type: "Royal", packs: { "100 g": 490, "250 g": 1130, "500 g": 2160, "750 g": 3120, "1 kg": 3900 } }
    ] },
  { cat: "spice", name: "Black cardamom", te: "పెద్ద యాలకులు", icon: "pod:#4a3426", photo: "images/black-cardamom.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "spice", name: "Cinnamon", te: "దాల్చిన చెక్క", icon: "stick", photo: "images/cinnamon.webp",
    types: [
      { type: "Classic", packs: { "100 g": 38, "250 g": 87, "500 g": 165, "750 g": 240, "1 kg": 300 } },
      { type: "Premium", packs: { "100 g": 44, "250 g": 100, "500 g": 195, "750 g": 280, "1 kg": 350 } },
      { type: "Royal", packs: { "100 g": 60, "250 g": 140, "500 g": 265, "750 g": 385, "1 kg": 480 } }
    ] },
  { cat: "spice", name: "Cloves", te: "లవంగాలు", icon: "clove", photo: "images/cloves.webp",
    types: [
      { type: "Classic", packs: { "100 g": 145, "250 g": 335, "500 g": 640, "750 g": 920, "1 kg": 1150 } },
      { type: "Premium", packs: { "100 g": 155, "250 g": 360, "500 g": 695, "750 g": 1000, "1 kg": 1250 } },
      { type: "Royal", packs: { "100 g": 170, "250 g": 390, "500 g": 750, "750 g": 1080, "1 kg": 1350 } }
    ] },
  { cat: "spice", name: "Bay leaf (Biryani leaf)", te: "బిర్యానీ ఆకు", icon: "leaf", photo: "images/bay-leaf.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "spice", name: "Star anise", te: "అనాస పువ్వు", icon: "star", photo: "images/star-anise.webp",
    types: [
      { type: "Classic", packs: { "100 g": 62, "250 g": 145, "500 g": 280, "750 g": 400, "1 kg": 500 } },
      { type: "Premium", packs: { "100 g": 75, "250 g": 175, "500 g": 335, "750 g": 480, "1 kg": 600 } },
      { type: "Royal", packs: { "100 g": 85, "250 g": 195, "500 g": 375, "750 g": 545, "1 kg": 680 } }
    ] },
  { cat: "spice", name: "Mace (Japatri)", te: "జాపత్రి", icon: "mace", photo: "images/mace.webp",
    types: [
      { type: "Classic", packs: { "100 g": 340, "250 g": 785, "500 g": 1500, "750 g": 2160, "1 kg": 2700 } },
      { type: "Premium", packs: { "100 g": 375, "250 g": 870, "500 g": 1670, "750 g": 2400, "1 kg": 3000 } },
      { type: "Royal", packs: { "100 g": 400, "250 g": 930, "500 g": 1780, "750 g": 2560, "1 kg": 3200 } }
    ] },
  { cat: "spice", name: "Nutmeg", te: "జాజికాయ", icon: "nutmeg", photo: "images/nutmeg.webp",
    types: [
      { type: "Classic", packs: { "100 g": 105, "250 g": 245, "500 g": 470, "750 g": 680, "1 kg": 850 } },
      { type: "Premium", packs: { "100 g": 110, "250 g": 260, "500 g": 500, "750 g": 720, "1 kg": 900 } }
    ] },
  { cat: "spice", name: "Black stone flower", te: "రాతి పువ్వు", icon: "lichen", photo: "images/black-stone-flower.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "spice", name: "Marathi moggu", te: "మరాఠీ మొగ్గ", icon: "moggu", photo: "images/marathi-moggu.webp",
    types: [
      { type: "Classic", packs: { "100 g": 75, "250 g": 175, "500 g": 335, "750 g": 480, "1 kg": 600 } },
      { type: "Premium", packs: { "100 g": 82, "250 g": 190, "500 g": 365, "750 g": 530, "1 kg": 660 } }
    ] },
  { cat: "spice", name: "Shahi jeera", te: "షాజీరా", icon: "grain:#3b2a1e", photo: "images/shahi-jeera.webp",
    types: [
      { type: "Classic", packs: { "100 g": 35, "250 g": 81, "500 g": 155, "750 g": 225, "1 kg": 280 } },
      { type: "Premium", packs: { "100 g": 44, "250 g": 100, "500 g": 195, "750 g": 280, "1 kg": 350 } }
    ] },
  { cat: "spice", name: "Cumin (Jeera)", te: "జీలకర్ర", icon: "grain:#8a6a40", photo: "images/cumin.webp",
    types: [
      { type: "Classic", packs: { "100 g": 41, "250 g": 96, "500 g": 185, "750 g": 265, "1 kg": 330 } },
      { type: "Premium", packs: { "100 g": 45, "250 g": 105, "500 g": 200, "750 g": 290, "1 kg": 360 } },
      { type: "Royal", packs: { "100 g": 50, "250 g": 115, "500 g": 220, "750 g": 320, "1 kg": 400 } }
    ] },
  { cat: "spice", name: "Fennel (Sompu)", te: "సోంపు", icon: "grain:#8aa04a", photo: "images/fennel.webp",
    types: [
      { type: "Classic", packs: { "100 g": 31, "250 g": 72, "500 g": 140, "750 g": 200, "1 kg": 250 } },
      { type: "Premium", packs: { "100 g": 62, "250 g": 145, "500 g": 280, "750 g": 400, "1 kg": 500 } }
    ] },
  { cat: "spice", name: "Mustard seeds (Aavalu)", te: "ఆవాలు", icon: "pepper:#4a2a1c", photo: "images/mustard-seeds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 16, "250 g": 38, "500 g": 72, "750 g": 105, "1 kg": 130 } },
      { type: "Premium", packs: { "100 g": 20, "250 g": 46, "500 g": 89, "750 g": 130, "1 kg": 160 } }
    ] },
  { cat: "spice", name: "Fenugreek seeds (Menthulu)", te: "మెంతులు", icon: "seed:#d2a03c", photo: "images/fenugreek-seeds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 14, "250 g": 32, "500 g": 61, "750 g": 88, "1 kg": 110 } },
      { type: "Premium", packs: { "100 g": 18, "250 g": 41, "500 g": 78, "750 g": 110, "1 kg": 140 } },
      { type: "Royal", packs: { "100 g": 20, "250 g": 46, "500 g": 89, "750 g": 130, "1 kg": 160 } }
    ] },
  { cat: "spice", name: "Ajwain (Vaamu)", te: "వాము", icon: "grain:#a08458", photo: "images/ajwain.webp",
    types: [
      { type: "Classic", packs: { "100 g": 34, "250 g": 78, "500 g": 150, "750 g": 215, "1 kg": 270 } },
      { type: "Premium", packs: { "100 g": 38, "250 g": 87, "500 g": 165, "750 g": 240, "1 kg": 300 } },
      { type: "Royal", packs: { "100 g": 52, "250 g": 120, "500 g": 235, "750 g": 335, "1 kg": 420 } }
    ] },
  { cat: "spice", name: "Black pepper", te: "మిరియాలు", icon: "pepper", photo: "images/black-pepper.webp",
    types: [
      { type: "Classic", packs: { "100 g": 110, "250 g": 255, "500 g": 490, "750 g": 705, "1 kg": 880 } },
      { type: "Premium", packs: { "100 g": 120, "250 g": 275, "500 g": 525, "750 g": 760, "1 kg": 950 } },
      { type: "Royal", packs: { "100 g": 125, "250 g": 290, "500 g": 555, "750 g": 800, "1 kg": 1000 } }
    ] },
  { cat: "spice", name: "Coriander seeds", te: "ధనియాలు", icon: "pepper:#c4a46a", photo: "images/coriander-seeds.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "spice", name: "Poppy seeds (Khus khus)", te: "గసగసాలు", icon: "seed:#efe9dc", photo: "images/poppy-seeds.webp",
    types: [
      { type: "Classic", packs: { "100 g": 180, "250 g": 420, "500 g": 805, "750 g": 1160, "1 kg": 1450 } },
      { type: "Premium", packs: { "100 g": 200, "250 g": 465, "500 g": 890, "750 g": 1280, "1 kg": 1600 } },
      { type: "Royal", packs: { "100 g": 210, "250 g": 495, "500 g": 945, "750 g": 1360, "1 kg": 1700 } }
    ] },
  { cat: "spice", name: "Dry red chillies", te: "ఎండు మిరపకాయలు", icon: "chilli", photo: "images/dry-red-chillies.webp",
    types: [
      { type: "Guntur", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } },
      { type: "Kashmiri", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "spice", name: "Kasuri methi", te: "కసూరి మేతి", icon: "leaf:#6a8a3a", photo: "images/kasuri-methi.webp",
    types: [
      { type: "Classic", packs: { "100 g": 50, "250 g": 115, "500 g": 220, "750 g": 320, "1 kg": 400 } },
      { type: "Premium", packs: { "100 g": 56, "250 g": 130, "500 g": 250, "750 g": 360, "1 kg": 450 } }
    ] },
  { cat: "spice", name: "Saffron (Kesar)", te: "కుంకుమ పువ్వు", icon: "saffron", photo: "images/saffron.webp",
    types: [
      { type: "Iranian", packs: { "1 g": 0, "2 g": 0, "5 g": 0 } },
      { type: "Kashmiri", packs: { "1 g": 0, "2 g": 0, "5 g": 0 } }
    ] },
  { cat: "masala", name: "Biryani masala powder", te: "బిర్యానీ మసాలా", icon: "heap:#8a4a24", photo: "images/biryani-masala-powder.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "masala", name: "Garam masala powder", te: "గరం మసాలా", icon: "heap:#6b3a20", photo: "images/garam-masala-powder.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "masala", name: "Chicken masala", te: "చికెన్ మసాలా", icon: "heap:#b5462a", photo: "images/chicken-masala.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "masala", name: "Mutton masala", te: "మటన్ మసాలా", icon: "heap:#7a2e1c", photo: "images/mutton-masala.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "masala", name: "Turmeric powder", te: "పసుపు", icon: "heap:#e8a813", photo: "images/turmeric-powder.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "masala", name: "Red chilli powder (Karam)", te: "కారం", icon: "heap:#c62a1a", photo: "images/red-chilli-powder.webp",
    types: [
      { type: "Standard", packs: { "100 g": 54, "250 g": 125, "500 g": 240, "750 g": 345, "1 kg": 430 } }
    ] },
  { cat: "masala", name: "Coriander powder", te: "ధనియాల పొడి", icon: "heap:#a8864a", photo: "images/coriander-powder.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "masala", name: "Cumin powder", te: "జీలకర్ర పొడి", icon: "heap:#8a6a40", photo: "images/cumin-powder.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "masala", name: "Ginger garlic paste", te: "అల్లం వెల్లుల్లి పేస్ట్", icon: "jar", photo: "images/ginger-garlic-paste.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "masala", name: "Fried onions (Birista)", te: "వేయించిన ఉల్లిపాయలు", icon: "flakes", photo: "images/fried-onions.webp",
    types: [
      { type: "Standard", packs: { "100 g": 0, "250 g": 0, "500 g": 0, "750 g": 0, "1 kg": 0 } }
    ] },
  { cat: "masala", name: "Patika bellam chips (rock sugar)", te: "పటిక బెల్లం చిప్స్", icon: "packet", photo: "images/patika-bellam-chips.webp",
    types: [
      { type: "Classic", packs: { "100 g": 10, "250 g": 23, "500 g": 44, "750 g": 64, "1 kg": 80 } },
      { type: "Premium", packs: { "100 g": 11, "250 g": 26, "500 g": 50, "750 g": 72, "1 kg": 90 } }
    ] },
  { cat: "masala", name: "Kewra water", te: "కేవడా నీళ్ళు", icon: "bottle", photo: "images/kewra-water.webp",
    types: [
      { type: "Regular", packs: { "1 bottle": 0 } }
    ] },
  { cat: "masala", name: "Rose water", te: "రోజ్ వాటర్", icon: "bottle:#f6dde4", photo: "images/rose-water.webp",
    types: [
      { type: "Regular", packs: { "1 bottle": 0 } }
    ] },
  { cat: "masala", name: "Food colour (biryani orange)", te: "", icon: "packet", photo: "images/food-colour.webp",
    types: [
      { type: "Regular", packs: { "1 packet": 0 } }
    ] },
  { cat: "masala", name: "Biryani whole spice kit", te: "", icon: "packet:#5f8a3a", photo: "images/biryani-whole-spice-kit.webp",
    types: [
      { type: "Regular", packs: { "1 packet": 0 } }
    ] }
];

/* ================================================================
   3b. SEARCH WORDS: other names customers type for a product, in
   English letters (Hindi, Telugu, other spellings). Product name:
   words. The Telugu name and the grades are searched as well.
   ================================================================ */
const SEARCH_WORDS = {
  "Almonds": "badam pappu nuts", "Cashews": "kaju jeedi pappu jidi pappu cashew nuts", "Pistachios": "pista pappu nuts", "Walnuts": "akhrot akrot", "Raisins": "kishmish kismis dry grapes endu draksha",
  "Dates": "khajur kharjuram karjuram", "Dry dates (Chuhara)": "kharik endu kharjuram karjuram", "Anjeer (dry figs)": "anjir fig athi pandu", "Dry apricots": "khubani jardalu apricot", "Prunes": "dried plum aloo bukhara",
  "Dried cranberries": "cranberry", "Dry coconut": "kopra copra endu kobbari nariyal", "Makhana (fox nuts)": "phool makhana lotus seeds foxnut", "Mixed dry fruits": "mix dryfruit",
  "Peanuts": "groundnut palli verusanaga moongphali mungfali", "Chironji (Sara pappu)": "charoli sarapappu", "Melon seeds (Magaz)": "magaj kharbuja karbuja", "Pumpkin seeds": "gummadi ginjalu kaddu", "Sunflower seeds": "surajmukhi poddu tirugudu ginjalu",
  "Watermelon seeds": "puchakaya puccha ginjalu tarbooj", "Flax seeds": "alsi avisa avise ginjalu linseed", "Chia seeds": "chia ginjalu", "Sabja (basil seeds)": "sabza tukmaria", "Sesame seeds": "til nuvvulu gingelly", "Areca nut (Vakkalu)": "supari betel nut vakka", "Halim seeds (garden cress)": "aliv haleem asaliya",
  "Green cardamom": "elaichi ilaichi elachi yalakulu elakulu", "Black cardamom": "badi elaichi pedda yalakulu", "Cinnamon": "dalchini dalchina chekka", "Cloves": "lavangam lavangalu laung", "Bay leaf (Biryani leaf)": "tej patta biryani aku masala aku", "Star anise": "anasa puvvu chakra phool biryani puvvu",
  "Mace (Japatri)": "javitri japathri", "Nutmeg": "jajikaya jaiphal", "Black stone flower": "kalpasi dagad phool rathi puvvu", "Marathi moggu": "marati moggu kapok buds", "Shahi jeera": "sajeera shajeera caraway", "Cumin (Jeera)": "jeelakarra zeera", "Fennel (Sompu)": "saunf",
  "Mustard seeds (Aavalu)": "avalu rai sarson", "Fenugreek seeds (Menthulu)": "methi mentulu", "Ajwain (Vaamu)": "vamu omam carom", "Black pepper": "miriyalu kali mirch peppercorn", "Coriander seeds": "dhaniyalu dhania", "Poppy seeds (Khus khus)": "gasagasalu khaskhas", "Dry red chillies": "endu mirchi mirapakayalu lal mirch",
  "Kasuri methi": "kasoori methi fenugreek leaves", "Saffron (Kesar)": "kumkuma puvvu zafran", "Biryani masala powder": "biriyani podi", "Garam masala powder": "podi", "Turmeric powder": "pasupu haldi", "Red chilli powder (Karam)": "kaaram mirchi podi lal mirch", "Coriander powder": "dhaniyala podi dhania", "Cumin powder": "jeera powder jeelakarra podi",
  "Ginger garlic paste": "allam vellulli adrak lahsun", "Fried onions (Birista)": "brown onions ullipayalu", "Patika bellam chips (rock sugar)": "mishri misri kalkandu rock candy", "Kewra water": "kevda mogali", "Rose water": "gulab jal paneeru", "Food colour (biryani orange)": "food color biriyani kesari", "Biryani whole spice kit": "biriyani dinusulu"
};

/* ---------------- nothing below needs editing ---------------- */
const UA = navigator.userAgent || "";
const IOS = /iP(hone|ad|od)/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const INAPP = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|LinkedInApp|musical_ly|BytedanceWebview/i.test(UA);
const PHONE = IOS || /Android|Mobile/i.test(UA) || !!(window.matchMedia && matchMedia("(pointer:coarse)").matches && navigator.maxTouchPoints);   // a phone or tablet: UPI apps can be opened on it
/* phones without gap in flex rows (iPhone before iOS 14.5): the style sheet then uses margins */
{ const d = document.createElement("div"); d.style.cssText = "display:flex;flex-direction:column;row-gap:1px;position:absolute"; d.appendChild(document.createElement("div")); d.appendChild(document.createElement("div")); document.body.appendChild(d); if (d.scrollHeight !== 1) document.documentElement.classList.add("nogap"); d.parentNode.removeChild(d); }
/* Drawn product pictures (no photos needed). Each draws on a 100 x 100 square. */
const rep = (s, at) => at.map(([x, y, r, k]) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + k + ') translate(-50 -50)">' + s + '</g>').join("");
const ICONS = {
  almond: c => rep('<path d="M50 14C70 30 74 60 60 80C54 88 46 88 40 80C26 60 30 30 50 14Z" fill="' + (c || "#b5793f") + '"/><path d="M50 24C47 42 47 62 50 80M43 36C41 50 42 64 45 75M57 36C59 50 58 64 55 75" stroke="#6e4220" stroke-width="2.4" fill="none" opacity=".45"/>', [[32, 50, -28, .62], [68, 46, 24, .62], [50, 66, 85, .56]]),
  cashew: c => rep('<path d="M28 34C28 16 56 10 70 24C84 38 84 64 68 78C58 87 44 84 47 74C50 66 62 60 60 47C58 36 44 34 40 43C35 52 28 48 28 34Z" fill="' + (c || "#ecd6a6") + '" stroke="#c49a5a" stroke-width="2"/>', [[36, 44, -20, .6], [64, 58, 150, .6], [62, 30, 60, .45]]),
  pista: c => rep('<ellipse cx="50" cy="50" rx="22" ry="32" fill="#dcc49a" stroke="#b89868" stroke-width="2"/><path d="M50 22C38 34 36 64 50 80C64 64 62 34 50 22Z" fill="' + (c || "#8fb03e") + '"/><path d="M50 30C46 44 46 62 50 72" stroke="#6b3a5a" stroke-width="3" opacity=".5" fill="none"/>', [[34, 52, -20, .62], [66, 48, 25, .62]]),
  walnut: c => rep('<path d="M50 18C74 18 84 38 82 54C80 74 64 84 50 84C36 84 20 74 18 54C16 38 26 18 50 18Z" fill="' + (c || "#b98b57") + '"/><path d="M50 20V82M30 36C38 40 38 48 30 52M30 62C38 64 38 72 32 76M70 36C62 40 62 48 70 52M70 62C62 64 62 72 68 76M40 28C44 34 44 40 40 44M60 28C56 34 56 40 60 44" stroke="#7a5430" stroke-width="2.6" fill="none"/>', [[38, 46, -10, .62], [64, 60, 15, .6]]),
  raisin: c => rep('<ellipse cx="50" cy="50" rx="30" ry="22" fill="' + (c || "#8a9a3a") + '"/><path d="M30 46C40 40 52 56 70 46" stroke="#000" stroke-width="3" opacity=".22" fill="none"/>', [[30, 36, 20, .45], [56, 32, -15, .45], [74, 50, 35, .45], [40, 58, -30, .45], [62, 70, 10, .45], [30, 74, 50, .42]]),
  date: c => rep('<ellipse cx="50" cy="50" rx="18" ry="36" fill="' + (c || "#5b2a14") + '"/><ellipse cx="43" cy="38" rx="4" ry="14" fill="#fff" opacity=".22"/><path d="M40 66C46 70 54 70 60 64" stroke="#000" stroke-width="2" opacity=".25" fill="none"/>', [[34, 50, -20, .7], [64, 52, 18, .7]]),
  fig: c => rep('<path d="M50 20C56 20 56 28 60 32C76 40 82 58 74 72C66 84 34 84 26 72C18 58 24 40 40 32C44 28 44 20 50 20Z" fill="' + (c || "#a77b4f") + '"/><path d="M50 14V24" stroke="#5a3a20" stroke-width="5"/><path d="M36 54C44 60 56 60 64 54" stroke="#6e4b2a" stroke-width="2.4" fill="none" opacity=".6"/>', [[36, 52, -12, .62], [66, 54, 14, .62]]),
  apricot: c => rep('<circle cx="50" cy="52" r="32" fill="' + (c || "#ee9b2b") + '"/><path d="M50 22C42 40 42 64 50 84" stroke="#b8661a" stroke-width="3" fill="none"/><circle cx="38" cy="40" r="7" fill="#fff" opacity=".2"/>', [[34, 48, 0, .6], [66, 56, 20, .6]]),
  coconut: c => '<path d="M14 54A36 36 0 0 0 86 54Z" fill="#6b4423"/><path d="M20 54A30 30 0 0 0 80 54Z" fill="#f6f0e2"/><rect x="12" y="50" width="76" height="6" rx="3" fill="#8a5a33"/>',
  makhana: c => rep('<circle cx="50" cy="50" r="30" fill="#f7f2e8" stroke="#d8ccb8" stroke-width="3"/><path d="M36 42C42 36 52 34 60 40" stroke="#c9b9a0" stroke-width="3" fill="none"/><circle cx="58" cy="60" r="6" fill="#8a6a4a" opacity=".7"/>', [[32, 40, 0, .5], [66, 38, 40, .48], [48, 66, 80, .52], [76, 66, 10, .4]]),
  peanut: c => rep('<path d="M50 14C64 14 68 30 62 42C58 48 58 52 62 58C68 70 64 86 50 86C36 86 32 70 38 58C42 52 42 48 38 42C32 30 36 14 50 14Z" fill="' + (c || "#d7b07a") + '" stroke="#b08a52" stroke-width="2"/><path d="M42 26L58 30M40 66L60 70M44 76L56 78" stroke="#a07a48" stroke-width="2" opacity=".6"/>', [[36, 50, -30, .62], [64, 50, 25, .62]]),
  seed: c => rep('<ellipse cx="50" cy="50" rx="26" ry="15" fill="' + (c || "#efe7d3") + '" stroke="#000" stroke-opacity=".15" stroke-width="3"/>', [[28, 34, 20, .42], [50, 28, -30, .42], [72, 36, 60, .42], [34, 54, -50, .42], [58, 50, 10, .42], [78, 58, -20, .42], [26, 74, 40, .42], [48, 72, -10, .42], [70, 78, 30, .42], [44, 90, 0, .36]]),
  grain: c => rep('<path d="M50 18C58 30 58 70 50 82C42 70 42 30 50 18Z" fill="' + (c || "#8a6a40") + '"/><path d="M50 24V76" stroke="#000" stroke-opacity=".25" stroke-width="2"/>', [[28, 36, 30, .45], [48, 30, -20, .45], [70, 34, 50, .45], [36, 58, -60, .45], [60, 56, 20, .45], [78, 64, -30, .45], [30, 78, 10, .45], [54, 78, 70, .45]]),
  pepper: c => rep('<circle cx="50" cy="50" r="22" fill="' + (c || "#2e2420") + '"/><path d="M38 44C44 40 52 42 56 48M42 58C48 62 56 60 60 54" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none"/>', [[30, 36, 0, .55], [54, 30, 40, .55], [74, 42, 80, .55], [38, 58, 20, .55], [62, 58, 60, .55], [30, 78, 10, .55], [54, 80, 30, .55], [76, 70, 0, .55]]),
  pod: c => rep('<path d="M50 12C66 28 68 66 54 86C52 89 48 89 46 86C32 66 34 28 50 12Z" fill="' + (c || "#7dae46") + '"/><path d="M50 18V84M42 30C38 48 40 68 46 80M58 30C62 48 60 68 54 80" stroke="#000" stroke-opacity=".2" stroke-width="2.4" fill="none"/>', [[32, 50, -30, .6], [56, 46, 5, .6], [74, 56, 35, .55]]),
  stick: c => rep('<rect x="18" y="40" width="64" height="20" rx="6" fill="' + (c || "#9a5a2c") + '"/><ellipse cx="82" cy="50" rx="5" ry="10" fill="#6e3c1a"/><path d="M78 44C84 46 84 54 78 56" stroke="#c88a54" stroke-width="2" fill="none"/><path d="M22 46H76M22 54H76" stroke="#000" stroke-opacity=".18" stroke-width="2"/>', [[50, 34, -18, .9], [50, 62, -8, .9]]),
  clove: c => rep('<path d="M50 34V86" stroke="' + (c || "#5b3420") + '" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="26" r="11" fill="#6e4028"/><path d="M38 34L50 40L62 34L58 46H42Z" fill="#5b3420"/>', [[30, 50, -25, .62], [52, 46, 5, .62], [72, 52, 30, .62]]),
  leaf: c => rep('<path d="M50 10C72 28 72 66 50 90C28 66 28 28 50 10Z" fill="' + (c || "#7f8f3c") + '"/><path d="M50 16V88M50 36L38 28M50 50L36 42M50 64L38 58M50 36L62 28M50 50L64 42M50 64L62 58" stroke="#000" stroke-opacity=".2" stroke-width="2" fill="none"/>', [[38, 50, -25, .8], [64, 52, 25, .8]]),
  star: c => '<g transform="translate(50 50)">' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => '<path transform="rotate(' + a + ')" d="M0 0C-7 -8 -6 -28 0 -38C6 -28 7 -8 0 0Z" fill="' + (c || "#7b3c20") + '" stroke="#4e2410" stroke-width="1.5"/><circle transform="rotate(' + a + ')" cx="0" cy="-22" r="3" fill="#c48a4a"/>').join("") + '<circle r="6" fill="#4e2410"/></g>',
  mace: c => rep('<path d="M30 70C24 50 34 24 50 18C66 24 76 50 70 70C62 82 38 82 30 70Z" fill="' + (c || "#d0612a") + '"/><path d="M40 70C36 52 42 34 50 26M60 70C64 52 58 34 50 26M50 30V74M34 54C42 50 58 50 66 54" stroke="#fbe2c4" stroke-opacity=".6" stroke-width="2.4" fill="none"/>', [[36, 50, -20, .7], [64, 52, 20, .7]]),
  nutmeg: c => rep('<ellipse cx="50" cy="50" rx="28" ry="34" fill="' + (c || "#8b5a33") + '"/><path d="M30 40C40 36 46 44 56 40C64 36 70 44 72 50M28 58C38 54 46 62 56 58C64 54 70 60 72 66" stroke="#5a361b" stroke-width="2.6" fill="none"/>', [[36, 50, -10, .62], [66, 54, 15, .62]]),
  lichen: c => rep('<path d="M20 50C16 34 34 20 48 26C58 16 78 24 78 40C90 50 82 72 66 72C58 84 36 82 32 70C18 70 14 58 20 50Z" fill="' + (c || "#6e6a62") + '"/><circle cx="40" cy="44" r="5" fill="#d9d4c6"/><circle cx="60" cy="40" r="4" fill="#d9d4c6"/><circle cx="52" cy="60" r="6" fill="#d9d4c6"/><circle cx="68" cy="56" r="3" fill="#d9d4c6"/><circle cx="32" cy="60" r="3" fill="#d9d4c6"/>', [[38, 44, 0, .62], [64, 62, 40, .6]]),
  moggu: c => rep('<path d="M50 30C62 30 66 50 62 70C58 86 42 86 38 70C34 50 38 30 50 30Z" fill="' + (c || "#5a3a24") + '"/><path d="M38 34C42 22 58 22 62 34Z" fill="#3a2414"/><path d="M50 18V26" stroke="#3a2414" stroke-width="4"/><path d="M44 46C46 60 46 70 46 78M56 46C54 60 54 70 54 78" stroke="#000" stroke-opacity=".2" stroke-width="2" fill="none"/>', [[32, 52, -20, .62], [54, 46, 5, .62], [74, 54, 25, .58]]),
  chilli: c => rep('<path d="M28 22C22 28 26 38 34 46C46 58 56 72 74 84C80 88 84 84 80 78C70 62 60 44 46 30C40 24 34 18 28 22Z" fill="' + (c || "#c3241c") + '"/><path d="M26 22C22 16 18 12 12 12" stroke="#5a7a2a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M40 34C50 44 60 56 70 70" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none"/>', [[46, 44, 0, .7], [58, 62, 15, .7]]),
  saffron: c => '<path d="M50 84C40 66 28 52 20 30M50 84C46 62 44 46 44 22M50 84C54 62 58 44 64 22M50 84C60 66 72 54 82 34M50 84C48 70 36 60 30 46M50 84C56 70 66 62 74 50" stroke="' + (c || "#c4121c") + '" stroke-width="3.4" fill="none" stroke-linecap="round"/><g fill="#f08a1c"><circle cx="20" cy="30" r="3"/><circle cx="44" cy="22" r="3"/><circle cx="64" cy="22" r="3"/><circle cx="82" cy="34" r="3"/><circle cx="30" cy="46" r="3"/><circle cx="74" cy="50" r="3"/></g>',
  heap: c => '<path d="M10 80C18 60 34 34 50 32C66 34 82 60 90 80Z" fill="' + (c || "#8a4a24") + '"/><path d="M30 58C38 52 44 50 50 50M54 44C60 46 66 52 70 60" stroke="#fff" stroke-opacity=".22" stroke-width="3" fill="none"/><rect x="6" y="78" width="88" height="8" rx="4" fill="#000" opacity=".12"/>',
  flakes: c => rep('<path d="M20 50C30 30 70 30 80 50C70 42 30 42 20 50Z" fill="' + (c || "#a5612b") + '"/>', [[30, 36, 20, .5], [60, 30, -30, .5], [74, 52, 40, .5], [40, 56, -10, .5], [26, 72, 30, .5], [56, 74, -40, .5], [76, 76, 10, .45]]),
  jar: c => '<rect x="26" y="34" width="48" height="52" rx="8" fill="' + (c || "#e9dcc0") + '" stroke="#b49a6a" stroke-width="2.4"/><rect x="22" y="22" width="56" height="14" rx="4" fill="#c0392b"/><rect x="32" y="50" width="36" height="20" rx="3" fill="#fff" opacity=".7"/><path d="M38 60H62" stroke="#c0392b" stroke-width="3"/>',
  bottle: c => '<path d="M42 12H58V30C70 36 72 44 72 54V84C72 88 68 90 64 90H36C32 90 28 88 28 84V54C28 44 30 36 42 30Z" fill="' + (c || "#d9efe8") + '" stroke="#6a9a8a" stroke-width="2.4"/><rect x="40" y="8" width="20" height="8" rx="2" fill="#2f6a5a"/><rect x="32" y="56" width="36" height="20" rx="3" fill="#fff" opacity=".8"/><path d="M38 66H62" stroke="#2f6a5a" stroke-width="3"/>',
  packet: c => '<path d="M24 22L30 16L36 22L42 16L48 22L54 16L60 22L66 16L72 22L76 18V84C76 88 72 90 68 90H32C28 90 24 88 24 84Z" fill="' + (c || "#f07a1a") + '"/><rect x="32" y="42" width="36" height="28" rx="4" fill="#fff" opacity=".85"/><circle cx="50" cy="56" r="8" fill="' + (c || "#f07a1a") + '"/>',
  mixed: c => rep('<path d="M50 14C70 30 74 60 60 80C54 88 46 88 40 80C26 60 30 30 50 14Z" fill="#b5793f"/>', [[66, 46, 24, .55], [46, 66, 80, .5]]) + rep('<path d="M28 34C28 16 56 10 70 24C84 38 84 64 68 78C58 87 44 84 47 74C50 66 62 60 60 47C58 36 44 34 40 43C35 52 28 48 28 34Z" fill="#ecd6a6" stroke="#c49a5a" stroke-width="2"/>', [[32, 38, -20, .5]]) + rep('<ellipse cx="50" cy="50" rx="30" ry="22" fill="#2d1c2a"/>', [[26, 70, 10, .32], [80, 26, 40, .32], [76, 78, -20, .32]]) + rep('<ellipse cx="50" cy="50" rx="30" ry="22" fill="#8a9a3a"/>', [[50, 22, 0, .3], [22, 50, 60, .3]])
};
function iconSVG(spec) {
  const [k, c] = String(spec || "").split(":");
  const f = ICONS[k] || ICONS.heap;
  return '<svg viewBox="0 0 100 100" aria-hidden="true">' + f(c) + '</svg>';
}

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = n => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const KEY = "rst-cart-v2";

const OPT = {};
function indexProducts() {
  for (const k of Object.keys(OPT)) delete OPT[k];
  PRODUCTS.forEach((p, i) => {
    p.i = i; p.opts = []; if (!Array.isArray(p.pairs)) p.pairs = [];
    p.types.forEach(t => Object.entries(t.packs).forEach(([pack, price]) => p.opts.push({ type: t.type, pack, price: Number(price) || 0, out: !!t.out, key: p.name + "|" + t.type + "|" + pack })));
    p.out = p.opts.every(o => o.out);
    p.opts.forEach(o => OPT[o.key] = { p, o });
  });
}

/* ================================================================
   Live catalogue from the Google Sheet (tabs Catalogue, Offers and
   Settings in the "RST Orders" sheet; see tools/CATALOGUE-SETUP.md).
   The Apps Script at ORDER_ID_URL answers ?catalogue=1 with the rows.
   The page first shows the last catalogue it saw (or the built-in
   lists above), then applies the sheet as soon as it answers. If the
   sheet cannot be read, the built-in lists stay in use.
   ================================================================ */
const CAT_KEY = "rst-catalogue-v1";
const BUILTIN = PRODUCTS.map(p => ({ name: p.name, te: p.te, icon: p.icon, photo: p.photo }));
const CAT_ICON = { dry: "mixed", nuts: "seed", spice: "star", masala: "heap" };
let TOP = new Set();   // lower-case product names with the "Most ordered" badge
let apiV = 1, fromSheet = {};   // version of the script in the sheet (2 keeps reviews, payments and coupons), and the rest of its answer
let catAsked = Promise.resolve();   // settles when the sheet has answered on this visit
function setCatalogue(d) {
  if (!d || d.ok !== true || !Array.isArray(d.products)) return false;
  const catId = {}; CATS.forEach(c => { catId[c.name.toLowerCase()] = c.id; catId[c.id] = c.id; });
  const base = {}; BUILTIN.forEach(b => base[b.name.toLowerCase()] = b);
  const list = [], byName = {};
  for (const r of d.products) {
    if (!r || typeof r !== "object" || r.show === false) continue;
    const name = String(r.name || "").trim().slice(0, 80), grade = String(r.grade || "").trim().slice(0, 60) || "Standard";
    const cat = catId[String(r.cat || "").trim().toLowerCase()];
    if (!name || !cat || name.includes("|") || grade.includes("|")) continue;
    const packs = {};
    for (const [k, v] of Object.entries(r.packs && typeof r.packs === "object" ? r.packs : {})) {
      const size = String(k).trim().slice(0, 30), n = Number(v);
      if (size && !size.includes("|") && isFinite(n) && n >= 0 && n < 1e7) packs[size] = Math.round(n * 100) / 100;
    }
    if (!Object.keys(packs).length) continue;
    let p = byName[name.toLowerCase()];
    if (!p) {
      const b = base[name.toLowerCase()] || {}, ph = String(r.photo || "").trim();
      p = { cat, name, te: String(r.te || b.te || "").trim().slice(0, 80), icon: b.icon || CAT_ICON[cat], photo: /^images\/[\w.-]+\.(webp|jpe?g|png)$/i.test(ph) ? ph : (b.photo || ""), types: [] };
      byName[name.toLowerCase()] = p; list.push(p);
    }
    /* "Pairs with" column (optional): product names separated by commas, merged over all grades */
    p.pairs = p.pairs || [];
    for (const n of String(r.pairs || "").split(/[,;\n]/)) { const x = n.trim().toLowerCase().slice(0, 80); if (x && !p.pairs.includes(x) && p.pairs.length < 12) p.pairs.push(x); }
    if (!p.types.some(t => t.type === grade)) p.types.push({ type: grade, packs, out: r.stock === false });
  }
  if (!list.length) return false;   // an empty or broken sheet never empties the shop
  PRODUCTS.length = 0; list.forEach(p => PRODUCTS.push(p));
  if (Array.isArray(d.offers)) {
    PROMOS.length = 0;
    for (const o of d.offers) {
      if (!o || !/^[A-Za-z0-9_-]{2,20}$/.test(String(o.code || "")) || !["percent", "flat", "freedelivery"].includes(o.type)) continue;
      const num = v => Math.max(0, Number(v) || 0), day = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : "";
      PROMOS.push({ code: String(o.code).toUpperCase(), label: String(o.label || "").slice(0, 80), type: o.type, value: o.type === "percent" ? Math.min(100, num(o.value)) : num(o.value),
        maxOff: num(o.maxOff), minCart: num(o.minCart), from: day(o.from), until: day(o.until), show: o.show !== false });
    }
  }
  TOP = new Set((Array.isArray(d.top) ? d.top : []).map(n => String(n).trim().toLowerCase()));
  apiV = Number(d.v) || 1; fromSheet = { reviews: d.reviews, loyalty: d.loyalty };
  indexProducts();
  return true;
}
indexProducts();
let catSeen = "";
try { const c = localStorage.getItem(CAT_KEY) || ""; if (c && setCatalogue(JSON.parse(c))) catSeen = c; } catch (e) {}

function readCart() {
  let c = {}; try { c = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  for (const k of Object.keys(c)) if (!OPT[k] || OPT[k].o.out || !(c[k] > 0)) delete c[k];
  return c;
}
let cart = readCart();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} };
/* Values for this tab only (sessionStorage). Browsers built into some apps, and browsers with all
   cookies blocked, have no storage: a copy in memory keeps the checkout working for the visit. */
const tabMem = {};
const tabStore = {
  get: k => { let v = null; try { v = sessionStorage.getItem(k); } catch (e) {} return v === null && k in tabMem ? tabMem[k] : v; },
  set: (k, v) => { tabMem[k] = v; try { sessionStorage.setItem(k, v); } catch (e) {} },
  del: k => { delete tabMem[k]; try { sessionStorage.removeItem(k); } catch (e) {} }
};

const keep = {   // values kept on this phone (localStorage)
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  del: k => { try { localStorage.removeItem(k); } catch (e) {} },
  json: k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
};
/* Sends one note to the script in the sheet; null when there is no answer in time. */
function post(body, ms, last) {
  return Promise.resolve(null);   // preview: nothing is ever sent to the sheet
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = setTimeout(() => ctl && ctl.abort(), ms);
  return Promise.race([
    fetch(ORDER_ID_URL, { method: "POST", body: JSON.stringify(Object.assign({ v: 2 }, body)), signal: ctl ? ctl.signal : undefined, keepalive: !!last }).then(x => x.json()),   // last: goes out even while the phone is leaving the page
    new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms + 100))
  ]).catch(() => null).then(r => { clearTimeout(timer); if (r && r.v > apiV) apiV = r.v; return r; });
}

const pic = (p, now) => p.photo ? '<img src="' + esc(p.photo) + '" alt="' + esc(p.name) + '"' + (now ? "" : ' loading="lazy"') + ' data-i="' + p.i + '">' : iconSVG(p.icon);   // now: inside the checkout or the pack sheet, where Safari can leave lazy pictures blank
document.addEventListener("error", e => { const im = e.target; if (im.tagName === "IMG" && im.dataset.i) { const p = PRODUCTS[im.dataset.i]; im.parentNode.classList.remove("ph0"); im.outerHTML = iconSVG(p.icon); } }, true);
const qtyOf = p => p.opts.reduce((s, o) => s + (cart[o.key] || 0), 0);
const priceText = p => {
  const ps = p.opts.filter(o => p.out || !o.out).map(o => o.price).filter(x => x > 0);
  if (!ps.length) return '<span class="price req">Price on<br>request</span>';
  const min = Math.min(...ps);
  return '<span class="price">' + (p.opts.length > 1 ? '<small>from </small>' : '') + inr(min) + '</span>';
};
const stepper = (q, act, label) => '<span class="step" role="group" aria-label="' + esc(label) + '"><button type="button" data-act="' + esc(act) + '-" aria-label="Remove one">−</button><span>' + q + '</span><button type="button" data-act="' + esc(act) + '+" aria-label="Add one">+</button></span>';

/* Redraws part of the page and puts the focus back on the button that was used (keyboards and screen readers lose their place otherwise). */
function redraw(box, draw) {
  const key = b => b.dataset.act || b.dataset.offer || b.dataset.tab || b.dataset.ad || "terms " + b.dataset.terms, a = document.activeElement, was = a && box.contains(a) ? key(a) : "";
  draw();
  if (!was) return;
  const all = Array.from(box.querySelectorAll("[data-act],[data-offer],[data-tab],[data-terms],[data-ad]")), find = k => all.find(b => key(b) === k);
  const b = find(was) || find(was.replace(/-$/, "+")) || (step ? $("coTitle") : null);
  if (b) b.focus({ preventScroll: true });
}

/* header */
const ICO = {
  call: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z"/></svg>',
  wa: '<svg aria-hidden="true"><use href="#i-wa"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m15 5-6-2-6 2v16l6-2 6 2 6-2V3l-6 2Zm0 14-6-2V5l6 2v12Z"/></svg>'
};
$("shopName").textContent = SHOP.name;
const LAUREL = '<svg class="laurel" viewBox="0 0 120 112" role="img" aria-label="EXP"><g fill="none" stroke="var(--gold)" stroke-width="1.6" stroke-linecap="round"><path d="M47.3 89L37.4 84.2L29.1 76.9L23 67.7L19.6 57.1L19.2 46.1L21.7 35.3L27 25.6L34.8 17.7"/><path d="M72.7 89L82.6 84.2L90.9 76.9L97 67.7L100.4 57.1L100.8 46.1L98.3 35.3L93 25.6L85.2 17.7"/></g><g fill="var(--gold)"><path d="M37.4 84.2Q32.3 80.7 26.8 85Q32.9 88.4 37.4 84.2ZM37.4 84.2Q38.5 79 33.3 76Q32.5 82 37.4 84.2ZM29.1 76.9Q25.3 72.4 19 74.9Q23.8 79.7 29.1 76.9ZM29.1 76.9Q31.5 72.4 27.4 68.2Q25.1 73.6 29.1 76.9ZM23 67.7Q20.6 62.5 14.2 63.3Q17.5 68.9 23 67.7ZM23 67.7Q26.4 64.1 23.7 59.2Q20.2 63.6 23 67.7ZM19.6 57.1Q18.7 51.8 12.6 50.8Q14.2 56.8 19.6 57.1ZM19.6 57.1Q23.7 54.7 22.4 49.4Q18.1 52.6 19.6 57.1ZM19.2 46.1Q19.8 40.9 14.3 38.5Q14.3 44.4 19.2 46.1ZM19.2 46.1Q23.6 44.8 23.8 39.7Q18.9 41.5 19.2 46.1ZM21.7 35.3Q23.6 30.7 19.2 27Q17.6 32.5 21.7 35.3ZM21.7 35.3Q26.1 35.3 27.6 30.6Q22.6 31.1 21.7 35.3ZM27 25.6Q29.9 21.8 26.8 17.4Q24 22 27 25.6ZM27 25.6Q31 26.7 33.6 22.7Q29 22 27 25.6ZM34.8 17.7Q38.3 14.9 36.7 10.1Q32.9 13.6 34.8 17.7ZM34.8 17.7Q38.2 19.7 41.6 16.7Q37.5 14.8 34.8 17.7Z"/><path d="M82.6 84.2Q87.1 88.4 93.2 85Q87.7 80.7 82.6 84.2ZM82.6 84.2Q87.5 82 86.7 76Q81.5 79 82.6 84.2ZM90.9 76.9Q96.2 79.7 101 74.9Q94.7 72.4 90.9 76.9ZM90.9 76.9Q94.9 73.6 92.6 68.2Q88.5 72.4 90.9 76.9ZM97 67.7Q102.5 68.9 105.8 63.3Q99.4 62.5 97 67.7ZM97 67.7Q99.8 63.6 96.3 59.2Q93.6 64.1 97 67.7ZM100.4 57.1Q105.8 56.8 107.4 50.8Q101.3 51.8 100.4 57.1ZM100.4 57.1Q101.9 52.6 97.6 49.4Q96.3 54.7 100.4 57.1ZM100.8 46.1Q105.7 44.4 105.7 38.5Q100.2 40.9 100.8 46.1ZM100.8 46.1Q101.1 41.5 96.2 39.7Q96.4 44.8 100.8 46.1ZM98.3 35.3Q102.4 32.5 100.8 27Q96.4 30.7 98.3 35.3ZM98.3 35.3Q97.4 31.1 92.4 30.6Q93.9 35.3 98.3 35.3ZM93 25.6Q96 22 93.2 17.4Q90.1 21.8 93 25.6ZM93 25.6Q91 22 86.4 22.7Q89 26.7 93 25.6ZM85.2 17.7Q87.1 13.6 83.3 10.1Q81.7 14.9 85.2 17.7ZM85.2 17.7Q82.5 14.8 78.4 16.7Q81.8 19.7 85.2 17.7Z"/><path d="M60 1.4L61.2 4.4L64.4 4.6L61.9 6.6L62.7 9.7L60 8L57.3 9.7L58.1 6.6L55.6 4.6L58.8 4.4ZM48 6.1L48.9 8.3L51.2 8.4L49.4 10L50 12.3L48 11L46 12.3L46.6 10L44.8 8.4L47.1 8.3ZM72 6.1L72.9 8.3L75.2 8.4L73.4 10L74 12.3L72 11L70 12.3L70.6 10L68.8 8.4L71.1 8.3Z"/></g><text x="60" y="60" text-anchor="middle" class="ly">YRS</text><text x="60" y="73" text-anchor="middle" class="lw">YEARS</text><path d="M14 82H106L100 90L106 98H14L20 90Z" fill="var(--gold)"/><path d="M14 98L22 104V98Z M106 98L98 104V98Z" fill="var(--golddk)"/><text x="60" y="93.4" text-anchor="middle" class="lr">RIBBON</text></svg>';
if (SHOP.years && SHOP.badgeImage) { $("badge").hidden = false; $("badge").classList.add("pic"); $("badge").innerHTML = '<img src="' + esc(SHOP.badgeImage) + '" alt="' + esc(SHOP.experience || SHOP.years + " years") + '" width="300" height="300">'; $("badge").querySelector("img").addEventListener("error", () => { $("badge").hidden = true; }); }   // very old phones cannot show the picture
else if (SHOP.years) { $("badge").hidden = false; $("badge").innerHTML = LAUREL.replace("EXP", esc(SHOP.experience || SHOP.years + " years")).replace("YRS", esc(SHOP.years)).replace("RIBBON", esc(SHOP.badgeRibbon || "")); }
/* the almond and leaf of images/logo.webp, redrawn as lines so they stay sharp at any size (box 75.3 wide, 100 high) */
const ALMOND = '<path fill="#137c41" d="M27.1 24.9c-.1 0-.3 0-.4-.1c-.5-.3-2.6-4-3.3-4.8c-2.3-2.8-8.3-9-11.8-9.6c.9 1.5 2.7 2.8 4 4.2c2.5 2.8 7.6 9.7 8 13.3c-1.5 .5-3.3 .3-5 .1c-6.4-.6-12-3.9-15.1-9.7c-.8-1.7-1.5-3.5-2-5.3c-.5-1.7-2.1-11.7-1-12.7c.9-.9 25.2-.8 27.1 17.8c.2 2.1 .4 5-.5 6.8z"/><path fill="#d99945" d="M2.1 83.5c-9.2-23.9 13.7-47.4 32.4-58.7c7.4-4.4 15.8-7.9 24.2-9.6c3.4-.7 7.9-1.5 11.1 .3c3.2 1.8 4 6.4 4.6 9.7c4.5 24.7-9.5 59.3-32.5 71c-6.9 3.5-14.6 4.9-22.1 2.9c-7.8-2.1-14.8-8-17.7-15.6z"/><path fill="#c27f36" d="M69.8 15.5c3.2 1.8 4 6.4 4.6 9.7c4.5 24.7-9.5 59.3-32.5 71c-6.9 3.5-14.6 4.9-22.1 2.9c-7.8-2.1-14.8-8-17.7-15.6c.9 .7 1.9 1.4 2.9 2c13.4 6.7 30.5-11.6 37.6-21.2c.9-1.1 5.4-7.9 5.9-8.3c.3-.2 .4-.1 .7-.2c.1 .1 .2 .2 .3 .4c.2 .8-.8 2.4-1.1 3.2c-1.2 2.9-2.7 5.7-4.5 8.3c-1.5 2.1-7 8.6-7.6 10c3.2-.7 7.8-5.4 10.1-7.8c2.9-3.2 5.8-6.3 8.3-9.7c4.5-6.1 10.4-18.3 12.5-25.6c.6-2.1 1.1-4.2 1.7-6.4c.8-3.3 1.7-6.9 1.4-10.4c-.1-.7-.4-1.6-.5-2.3z"/><path fill="#d99945" d="M61.7 59.2c-.2 .1-.3 0-.6 .2c-.4 .3-3.7 5.8-4.2 6.7c-3.4 6-9.3 12.3-14.6 16.7c-3 2.5-6.2 4.6-9.7 6.4c-.4 .2-2.7 1.1-2.8 1.4c-1.1 2 2.6 .6 3.3 .4c5-1.7 11.5-5.5 15.3-9.2c5-4.8 11-13.7 13.1-20.4c.2-.5 .6-1.3 .5-1.8c-.1-.2-.2-.3-.3-.4z"/><path fill="#eeba75" d="M22.1 67.2c0-.1-.2-.2-.2-.4c-.1-.7 1.4-3.9 1.7-4.7c.6-1.4 1.1-2.8 1.9-4.2c3.7-7.1 11.7-15.4 18.7-19.2c.6-.3 2.6-1.5 3.2-1.5c.2 0 .3 .2 .5 .2c-.2 .8 0 .3-.5 1c-.9 1.1-4.1 3.6-5.3 4.9c-1.7 1.6-3.4 3.2-5 4.8c-4.4 4.5-8.8 10.6-12.2 15.9c-.4 .7-1.6 3-2.2 3.2c-.2 .1-.4 0-.6 0zM29.5 41.3c-.5-.1-.6-.3-.5-.8c0-.3 1.1-1.6 1.3-1.9c4.8-6.8 13.7-12.9 21.6-15.5c.8-.3 2.7-1.1 3.6-1c.2 .1 .4 .1 .5 .3c.2 .3 .1 .6-.1 .9c-.3 .4-9.3 5.5-10.5 6.3c-1.5 .9-3 1.9-4.4 3c-1.4 1-10.8 8.8-11.5 8.7zM8.7 79c-.5 .1-.5-.3-.7-.6c-.4-.7-.4-2.6-.5-3.4c-.1-3.5 .6-8 1.9-11.2c1.7-4.5 4.6-8.4 7.7-12c.4-.5 1.8-2.5 2.5-2.2c.4 .1 .5 .5 .4 .9c0 .4-2.2 3.4-2.5 4.1c-3.6 6.5-6.4 13.4-7.8 20.6c-.1 .7-.4 3.7-1 3.8z"/>';
const MARK = '<svg viewBox="-20 -8 115 116" aria-hidden="true">' + ALMOND + '</svg>';
$("coMark").innerHTML = '<svg viewBox="0 0 75.3 100">' + ALMOND + '</svg>';
$("logo").innerHTML = SHOP.logo ? '<img src="' + esc(SHOP.logo) + '" alt="">' : MARK;
const wideLogo = !!(SHOP.logo && SHOP.logoHasName);
const setWide = on => { $("logo").classList.toggle("wide", on); $("shopName").classList.toggle("sr", on); };
setWide(wideLogo);
const logoImg = $("logo").querySelector("img"); if (logoImg) logoImg.addEventListener("error", () => { setWide(false); $("logo").innerHTML = MARK; });

/* the line about the shop under the header (home page) */
if ($("slMap")) {
  $("slMap").href = SHOP.maps; $("slMap").innerHTML = ICO.pin + "Directions";
  $("slCall").href = "tel:+" + SHOP.phone; $("slCall").innerHTML = ICO.call + "Call"; $("slCall").setAttribute("aria-label", "Call " + SHOP.phoneShown);
}

/* offers: free-delivery rule and any running promo */
const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);   // the date in India, whatever the phone's time zone
const isLive = x => x && x.code && (!x.from || today >= x.from) && (!x.until || today <= x.until);
/* Coupons from earlier orders (Settings tab: "Next-order coupon"). Each works once, for whoever has the code. The phone keeps
   those that came with its own orders and those typed in here (typed), and offers them in the next cart. held: the order on
   this phone that the sheet has reserved the coupon for. used: gone at the next visit. */
const COUPON_KEY = "rst-coupons";
let coupons = (keep.json(COUPON_KEY) || []).filter(c => c && c.code && c.value > 0 && !c.used);
const couponOffer = c => ({ code: c.code, label: (c.typed ? "Coupon: " : "From your last order: ") + inr(c.value) + " off", type: "flat", value: c.value, maxOff: 0, minCart: c.min || 0, from: c.from || "", until: c.until || "", mine: true });
let livePromos = [];
const setLive = () => { livePromos = PROMOS.concat(coupons.map(couponOffer)).filter(isLive); };
setLive();
const keepCoupons = () => { keep.set(COUPON_KEY, JSON.stringify(coupons)); setLive(); };
const ownCoupon = code => coupons.find(x => x.code === code);
function addCoupon(c) {
  if (!c || !c.code) return;
  const i = coupons.findIndex(x => x.code === c.code);
  if (i < 0) coupons = [c].concat(coupons).slice(0, 5); else coupons[i] = c;
  keepCoupons();
}
function dropCoupon(code) { coupons = coupons.filter(x => x.code !== code); keepCoupons(); }
/* who can use a coupon: "" while the sheet has not said so */
const couponFor = () => { const l = fromSheet.loyalty; return !l ? "" : l.any ? "any" : "phone"; };
const findPromo = code => livePromos.find(x => x.code.toUpperCase() === String(code).trim().toUpperCase());
/* an offer's smallest order and largest discount, for the customer to read; "" when the offer text already gives the amount */
const saysAmount = (x, n) => new RegExp("(^|\\D)" + n + "(\\D|$)").test(String(x.label || "").replace(/,/g, ""));
const offerMin = x => x.minCart && !saysAmount(x, x.minCart) ? inr(x.minCart) : "";
const offerMax = x => x.type === "percent" && x.maxOff && !saysAmount(x, x.maxOff) ? inr(x.maxOff) : "";
/* its terms and conditions, written from the values that the page itself uses, so the two always agree */
const offerRules = x => [
  x.type === "percent" ? x.value + "% off the items total" + (x.maxOff ? ", up to " + inr(x.maxOff) : "") + "." : x.type === "flat" ? inr(x.value) + " off the items total." : "No delivery charge on this order.",
  x.minCart ? "The items total must be " + inr(x.minCart) + " or more." : "",
  x.until ? "Valid until " + dayShown(x.until) + "." : "",
  x.mine ? { any: "Works once. Anyone who has the code can use it.", phone: "Works once, with the mobile number of the order it came with." }[couponFor()] || "Works once." : "",
  "Only one offer can be used on an order."
].filter(Boolean);
const TRUCK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M3 6h11v9H3zM14 9h4l3 3v3h-7zM6.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/></svg>';
function drawTicker() {
const shownPromos = livePromos.filter(x => x.show !== false && !x.mine);
const promoText = shownPromos.length ? " · " + shownPromos.map(x => (x.label || x.code) + (offerMax(x) ? " up to " + offerMax(x) : "") + (offerMin(x) ? " on orders of " + offerMin(x) + " and above" : "") + " with code " + x.code).join(" · ") : "";
const rated = REV.n >= REVIEWS.stripFrom && REV.avg >= REVIEWS.stripMin ? " · Rated " + REV.avg.toFixed(1) + " out of 5 in " + REV.n + " customer reviews" : "";
/* the strip text is built from DELIVERY and PROMOS; it repeats so the scroll fills wide screens and loops without a gap */
const tickText = TRUCK + esc("Free home delivery in Vijayawada on orders of " + inr(DELIVERY.freeFrom) + " and above" + promoText + rated);
$("trail").innerHTML = '<span>' + tickText + '</span>' + ('<span aria-hidden="true">' + tickText + '</span>').repeat(7);
}
$("tick").addEventListener("click", () => { const b = $("tick"); b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); });
$("areaNote").textContent = DELIVERY.area;

/* customer reviews: { n, avg, ok, list } from the Reviews tab. s stars, n name, t words, d day, v "order" or "shop", p photo, r reply */
let REV = { n: 0, avg: 0, ok: 0, list: [] };
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.4 2.95 5.98 6.6.96-4.78 4.65 1.13 6.57L12 17.46l-5.9 3.1 1.13-6.57-4.78-4.65 6.6-.96z"/></svg>';
const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="currentColor"/><path d="m4.6 8.3 2.3 2.3 4.5-4.9" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const RATED = ["Tap a star to rate us", "Poor", "Fair", "Good", "Very good", "Excellent"];
const starRow = n => '<span class="stars" role="img" aria-label="' + n + ' out of 5 stars">★★★★★<i style="width:' + n * 20 + '%">★★★★★</i></span>';
const starPick = n => [1, 2, 3, 4, 5].map(i => '<button type="button" data-rate="' + i + '"' + (i <= n ? ' class="on"' : '') + ' aria-label="' + i + (i === 1 ? " star" : " stars") + '">' + STAR + '</button>').join("");
const dayShown = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ""); return m ? Number(m[3]) + " " + MONTHS[m[2] - 1] + " " + m[1] : ""; };
function setReviews(d) {
  const list = (d && Array.isArray(d.list) ? d.list : []).filter(r => r && r.n && r.s >= 1 && r.s <= 5);
  REV = { n: Math.max(list.length, Number(d && d.n) || 0), avg: Math.min(5, Number(d && d.avg) || 0), ok: Number(d && d.ok) || 0, list };
}
function reviewCard(r) {
  return '<figure class="tcard" role="listitem"><div class="ttop">' + starRow(Math.round(r.s)) + '<span>' + esc(dayShown(r.d)) + '</span></div>' +
    (r.t || r.p ? '<div class="tmid">' + (r.p ? '<button type="button" class="tpic" data-pic="' + esc(r.id) + '" aria-label="See the photo from ' + esc(r.n) + '"></button>' : '') + (r.t ? '<div><blockquote class="cut">' + esc(r.t) + '</blockquote></div>' : '') + '</div>' : '') +
    (r.r ? '<p class="treply"><b>Reply from the shop</b>' + esc(r.r) + '</p>' : '') +
    '<figcaption><b>' + esc(r.n) + '</b>' + (r.v ? '<span class="tver">' + TICK + (r.v === "shop" ? "Shop customer" : "Verified order") + '</span>' : '') + '</figcaption></figure>';
}
function drawReviews() {
  const mine = myReview(), write = mine ? "Change your review" : "Write a review";
  $("tstTitle").textContent = REV.n ? "What our customers say" : "Customer reviews";
  $("tstBody").innerHTML = REV.n
    ? '<div class="rhead"><div class="rsum"><b>' + REV.avg.toFixed(1) + '</b><span>' + starRow(REV.avg) + '<small>' + REV.n + (REV.n === 1 ? " review" : " reviews") + (REV.ok ? ", " + (REV.ok === REV.n ? "all" : REV.ok) + " from verified orders" : "") + '</small></span></div>' +
      '<button type="button" class="rbtn" data-review>' + write + '</button><span class="arrows" id="revArrows" hidden></span></div>' +
      '<div class="tgrid" id="tgrid" role="list" aria-labelledby="tstTitle">' + REV.list.map(reviewCard).join("") + '</div>' +
      '<p class="note">Verified order means the reviewer’s mobile number matches a paid order. Good and bad reviews are shown alike; only spam is left out.</p>'
    : '<div class="rnew"><p><b>Have you bought from us?</b>Tell others how it was. It takes less than a minute, and your number is never shown.</p>' +
      '<div class="pick" role="group" aria-label="Rate ' + esc(SHOP.name) + '">' + starPick(0) + '</div><button type="button" class="rbtn" data-review>' + write + '</button></div>';
  if (REV.n) {
    arrows($("tgrid"), $("revArrows"));
    $("tgrid").querySelectorAll("blockquote").forEach(q => { if (q.scrollHeight > q.clientHeight + 4) q.insertAdjacentHTML("afterend", '<button type="button" class="link" data-more>Read more</button>'); else q.classList.remove("cut"); });
    watchPhotos();
  }
  placeReviews();
}
/* with enough reviews the section comes after the first product group of the All tab; otherwise it stays above About us */
const homeReviews = () => { if ($("tst").parentNode !== document.body) document.body.insertBefore($("tst"), $("about")); };
function placeReviews() {
  const grid = !PAGE && REV.n >= REVIEWS.midFrom && tab === "all" && !$("q").value.trim() ? document.querySelector("#main .grid") : null;
  if (!grid) homeReviews(); else if (grid.nextSibling !== $("tst")) grid.parentNode.insertBefore($("tst"), grid.nextSibling);
}
/* photos are asked for only when the reviews come near the screen */
const photos = {};   // review id: picture
let photoEye = null;
function watchPhotos() {
  if (photoEye) { photoEye.disconnect(); photoEye = null; }
  putPhotos();
  if (!REV.list.some(r => r.p && !photos[r.id])) return;
  if (!window.IntersectionObserver) { getPhotos(); return; }
  photoEye = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { photoEye.disconnect(); photoEye = null; getPhotos(); } }, { rootMargin: "500px" });
  photoEye.observe($("tst"));
}
function putPhotos() {
  document.querySelectorAll("#tgrid .tpic").forEach(b => { const src = photos[b.dataset.pic]; if (src && !b.firstChild) { const im = new Image(); im.alt = ""; im.src = src; b.appendChild(im); } });
}
async function getPhotos() {
  const want = REV.list.filter(r => r.p && !photos[r.id]).map(r => r.id);
  for (let i = 0; i < want.length; i += 6) {
    let d = null; try { d = await fetch(ORDER_ID_URL + "?photos=" + want.slice(i, i + 6).map(encodeURIComponent).join(",")).then(x => x.json()); } catch (e) {}
    if (!d || !d.photos) return;
    for (const k in d.photos) if (isPhoto(d.photos[k])) photos[k] = d.photos[k];
    putPhotos();
  }
}
const isPhoto = s => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(String(s));

/* the review form */
const REV_KEY = "rst-review", LAST_KEY = "rst-last";   // this customer's own review, and the last order sent from this phone
const myReview = () => { const r = keep.json(REV_KEY); return r && r.id ? r : null; };
let revStars = 0, revPhoto = "";
function drawStars() {
  document.querySelectorAll("#revStars label").forEach((l, i) => l.classList.toggle("on", i < revStars));
  $("revWord").textContent = RATED[revStars];
}
$("revStars").innerHTML = [1, 2, 3, 4, 5].map(i => '<label><input type="radio" name="rstar" value="' + i + '" aria-label="' + i + (i === 1 ? " star, " : " stars, ") + RATED[i] + '">' + STAR + '</label>').join("");
$("revStars").addEventListener("change", e => { revStars = Number(e.target.value); setErr("estar", [], ""); drawStars(); });
function setRevPhoto(d) {
  revPhoto = d; $("rpicImg").hidden = $("rpicDel").hidden = !d; $("rpicTx").textContent = d ? "Change photo" : "Add a photo";
  if (d) $("rpicImg").src = d; else $("rpicImg").removeAttribute("src");
}
function openReview(n) {
  const mine = myReview(), last = keep.json(LAST_KEY) || {}, a = saGet(saData.last) || saData.list[0] || {};
  $("revForm").hidden = false; $("revOk").hidden = true;
  $("revTitle").textContent = mine ? "Change your review" : "Write a review";
  if (mine && !$("rtext").value) { $("rtext").value = mine.t || ""; if (!revStars) revStars = mine.s || 0; }
  if (n) revStars = n;
  document.querySelectorAll("#revStars input").forEach(i => { i.checked = Number(i.value) === revStars; });
  if (!$("rname").value) $("rname").value = (mine && mine.n) || form().payName || last.name || (a.who === "other" ? "" : a.cname) || "";
  if (!$("rphone").value) $("rphone").value = cleanPhone((mine && mine.p) || form().payRaw || last.phone || (a.who === "other" ? "" : a.cphone) || "");
  for (const [e, f] of [["estar", []], ["ername", "rname"], ["erphone", "rphone"], ["erev", []]]) setErr(e, f, "");
  drawStars(); show("revVeil");
}
/* the photo is made smaller on the phone before it is sent; this also takes out the place and time a camera stores in it */
async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const c = document.createElement("canvas"), g = c.getContext("2d");
    for (let side = 1000; side >= 400; side -= 150) {
      const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight));
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      for (const q of [.8, .7, .6]) { const d = c.toDataURL("image/jpeg", q); if (d.length <= 88000 && isPhoto(d)) return d; }
    }
  } catch (e) {} finally { URL.revokeObjectURL(url); }
  return "";
}
$("rpic").addEventListener("change", async () => {
  const f = $("rpic").files[0]; $("rpic").value = ""; if (!f) return;
  $("rpicTx").textContent = "Reading the photo…";
  const d = await shrinkPhoto(f); setRevPhoto(d || revPhoto);
  setErr("erev", [], d ? "" : "This photo could not be read. Please try another one.");
});
$("rpicDel").addEventListener("click", () => setRevPhoto(""));
const REV_WHY = { busy: "Too many reviews are coming in right now. Please try again in an hour.", old: "Reviews cannot be saved right now. Please try again later.", none: "Your review could not be sent. Check your internet connection and try again." };
let revBusy = false;
$("revForm").addEventListener("submit", async e => {
  e.preventDefault(); if (revBusy) return;
  const name = $("rname").value.trim().replace(/\s+/g, " "), phone = cleanPhone($("rphone").value), text = $("rtext").value.trim();
  setErr("estar", [], revStars ? "" : "Please tap a star first.");
  setErr("ername", "rname", junk(name) ? "Please enter your name." : "");
  setErr("erphone", "rphone", !phone || fakeDigits(phone) ? "Enter your 10-digit mobile number. It is never shown." : "");
  setErr("erev", [], "");
  if (!revStars) { $("revStars").querySelector("input").focus(); return; }
  if (junk(name)) { $("rname").focus(); return; }
  if (!phone || fakeDigits(phone)) { $("rphone").focus(); return; }
  const mine = myReview(), last = keep.json(LAST_KEY) || {};
  revBusy = true; $("revSend").setAttribute("aria-busy", "true"); $("revSend").textContent = "Posting…";
  if (!TEST && apiV < 2) await catAsked;   // the answer from the sheet says whether it can keep reviews
  const r = TEST ? { ok: true, live: true, id: "TEST", key: "" } : apiV < 2 ? { error: "old" }
    : await post({ act: "review", stars: revStars, name, phone, text, photo: revPhoto, order: last.id || "", rid: mine ? mine.id : "", key: mine ? mine.key : "" }, 25000);
  revBusy = false; $("revSend").removeAttribute("aria-busy"); $("revSend").textContent = "Post review";
  if (!r || !r.ok) { setErr("erev", [], REV_WHY[r && r.error] || REV_WHY.none); return; }
  const day = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  if (!TEST) keep.set(REV_KEY, JSON.stringify({ id: r.id, key: r.key, s: revStars, n: name, p: phone, t: text }));
  if (r.live) {   // show it straight away; the next visit reads it from the sheet
    const old = REV.list.filter(x => x.id !== r.id), had = REV.list.find(x => x.id === r.id), n = REV.n + (had ? 0 : 1);
    REV = { n, avg: (REV.avg * REV.n - (had ? had.s : 0) + revStars) / n, ok: REV.ok + (r.verified && !(had && had.v) ? 1 : 0),
      list: [{ id: r.id, n: name, s: revStars, t: text, d: day, v: r.verified ? "order" : "", p: TEST && !!revPhoto, r: had ? had.r : "" }].concat(old) };
    if (TEST && revPhoto) photos.TEST = revPhoto;
  }
  drawReviews(); drawTicker(); drawAsk();
  $("revOk").innerHTML = '<div class="donetick" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="m5.5 12.5 4.3 4.3 8.7-9.3"/></svg></div><p style="font-size:18px;font-weight:600">Thank you, ' + esc(name.split(" ")[0]) + '</p>' +
    '<p>' + (TEST ? "Test mode: nothing was saved. The review on the page is only a preview for you." : r.live ? "Your review is on the page now." + (revPhoto ? " Your photo appears once the shop has looked at it." : "") : "Your review appears on the page once the shop has checked that it is not spam.") + '</p>' +
    (revStars <= 2 ? '<p>We are sorry it was not right. Tell us what went wrong and we will look into it.</p><a class="wabtn" href="' + esc(waLink("Hello, I have a complaint about my order" + (last.id ? " " + last.id : "") + ": ")) + '"' + (PHONE ? "" : ' target="_blank" rel="noopener"') + '>' + ICO.wa + 'Message the shop on WhatsApp</a>' : '') +
    '<button class="done" type="button" data-close>Close</button>';
  $("revForm").hidden = true; $("revOk").hidden = false; $("rtext").value = ""; setRevPhoto(""); revStars = 0;
  $("revSheet").scrollTop = 0; $("revOk").querySelector("[data-close]").focus({ preventScroll: true });
});

/* "How was your order?": asked once, on the phone that sent the order */
function drawAsk() {
  const l = keep.json(LAST_KEY), old = l ? Date.now() - l.t : 0;
  const on = !!l && !l.asked && !myReview() && old > REVIEWS.askAfter * 3600e3 && old < 60 * 864e5;
  $("ask").hidden = !on;
  if (on) $("ask").innerHTML = '<span>How was your order of ' + esc(dateIN(l.t).replace(/ \d+$/, "")) + '?</span><span class="pick" role="group" aria-label="Rate your order">' + starPick(0) + '</span><button type="button" class="x" id="askNo" aria-label="Not now">×</button>';
}
const askDone = () => { const l = keep.json(LAST_KEY); if (l && !l.asked) { l.asked = 1; keep.set(LAST_KEY, JSON.stringify(l)); } drawAsk(); };

/* about us, on the home page */
if (ABOUT.length && !PAGE) {
  $("about").hidden = false;
  const rich = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"), year = t => /^([^|]{1,14}?) \| (.+)$/.exec(t);
  $("aboutBody").innerHTML = ABOUT.map((t, i) => {
    const y = year(t);
    if (y) return (year(ABOUT[i - 1] || "") ? "" : '<ol class="years">') + '<li><b>' + esc(y[1]) + '</b>' + esc(y[2]) + '</li>' + (year(ABOUT[i + 1] || "") ? "" : '</ol>');
    return t.startsWith("## ") ? '<h3>' + esc(t.slice(3)) + '</h3>' : '<p>' + rich(t) + '</p>';
  }).join("");
}

/* contact us */
const callBtn = (n, shown) => '<a class="acall" href="tel:+' + esc(n) + '" aria-label="Call ' + esc(shown) + '">' + ICO.call + esc(shown) + '</a>';
$("contactBody").innerHTML = '<p>Call us to ask about products, prices or your order.</p>' +
  '<div class="calls">' + callBtn(SHOP.phone, SHOP.phoneShown) + (SHOP.phone2 ? callBtn(SHOP.phone2, SHOP.phone2Shown) : "") + '</div>';

/* floating WhatsApp button; on a computer WhatsApp opens in a new tab, so the shop page stays open */
$("waFab").href = "https://wa.me/" + SHOP.phone;
if (!PHONE) for (const id of ["waFab", "send"]) { $(id).target = "_blank"; $(id).rel = "noopener"; }

/* tabs. On the home page they choose what is listed; on a category page they are links to the other pages */
let tab = "all";
const firstOf = c => CATS.find(x => x.page === c.page) === c;   // a page opens with this category
function drawTabs() {
  const all = [{ id: "all", name: "All", icon: "mixed", pic: "images/cat-all.webp" }].concat(CATS);
  $("tabs").innerHTML = all.map(c => {
    const n = c.id === "all" ? PRODUCTS.length : PRODUCTS.filter(p => p.cat === c.id).length;
    return (PAGE ? '<a class="tab" href="' + esc(linkTo(c.page)) + (c.page && !firstOf(c) ? '#' + c.id : '') + '" data-tab="' + c.id + '">'
      : '<button class="tab' + (tab === c.id ? ' on' : '') + '" type="button" data-tab="' + c.id + '" aria-pressed="' + (tab === c.id) + '">') + (c.pic ? '<img src="' + esc(c.pic) + '" alt="" width="46" height="46" decoding="sync">' : iconSVG(c.icon)) + esc(c.name.replace(" and ", " & ")) + ' <span class="n">' + n + '</span>' + (PAGE ? '</a>' : '</button>');
  }).join("");
}

/* product grid */
function cardFoot(p) {
  const q = qtyOf(p);
  const one = p.opts.length === 1;
  const btn = q ? stepper(q, (one ? "one" : "sheet"), p.name) : p.out ? '<span class="oos">Out of stock</span>' : '<button class="add" type="button" data-act="' + (one ? "one+" : "open") + '" aria-label="Add ' + esc(p.name) + '">ADD</button>';
  return priceText(p) + btn;
}
function card(p) {
  const nt = p.types.length, np = new Set(p.opts.map(o => o.pack)).size;
  const opt = p.opts.length > 1
    ? '<button class="opt" type="button" data-act="open">' + (nt > 1 ? '<b>' + nt + ' types</b> · ' : '') + np + ' sizes ▾</button>'
    : '<span class="opt" style="border:0;padding-left:2px">' + esc(p.opts[0].pack) + '</span>';
  const top = !p.out && TOP.has(p.name.toLowerCase()) ? '<span class="topb">★ Most ordered</span>' : '';
  return '<article class="card' + (p.out ? ' out' : '') + '" data-p="' + p.i + '">' + top +
    '<button class="pic' + (p.photo ? ' ph0' : '') + '" type="button" data-act="open" aria-label="Options for ' + esc(p.name) + '">' + pic(p) + '</button>' +
    '<div class="nm">' + esc(p.name) + '</div>' + (p.te ? '<div class="te" lang="te">' + esc(p.te) + '</div>' : '') +
    opt + '<div class="foot">' + cardFoot(p) + '</div></article>';
}
/* one spelling for sounds that people write in several ways: baadam, badam; elaichee, elaichi; jeera, jira */
const sound = s => String(s).toLowerCase().replace(/ee|ii/g, "i").replace(/oo|uu/g, "u").replace(/([bcdgjpst])h/g, "$1").replace(/w/g, "v").replace(/z/g, "j").replace(/([a-z])\1+/g, "$1");
const extraWords = {}; for (const k in SEARCH_WORDS) extraWords[k.toLowerCase()] = SEARCH_WORDS[k];
const flat = s => sound(s).replace(/[\s(),]+/g, "").replace(/s$/, "");
const wholeCat = (c, q) => flat(q).length > 4 && !!c.find && c.find.split(",").some(x => flat(x).startsWith(flat(q)));   // "dry fruits" or "spices" lists the whole category
const hay = p => sound([p.name, p.te, p.types.map(t => t.type).join(" "), extraWords[p.name.toLowerCase()] || ""].join(" "));
function drawGrid() {
  const q = $("q").value.trim().toLowerCase(), words = sound(q).split(/[\s,]+/).filter(Boolean);
  const match = p => { if (!words.length) return true; const h = hay(p), run = h.replace(/[\s(),]+/g, ""); return words.every(w => h.includes(w) || run.includes(w)); };   // "jeedipappu" finds "jeedi pappu"
  const cats = q ? CATS : tab === "all" ? SHOWN : CATS.filter(c => c.id === tab), one = PAGE && !q && SHOWN.length < 2;   // one: the page's own heading is enough
  let html = "", any = false;
  for (const c of cats) {
    const whole = wholeCat(c, q), ps = PRODUCTS.filter(p => p.cat === c.id && (whole || match(p)));
    if (!ps.length) continue; any = true;
    const more = !PAGE && !q && c.page && firstOf(c) ? '<a class="h2more" href="' + esc(linkTo(c.page)) + '">' + esc(PAGE_LINK[c.page] || "See the page") + '</a>' : "";
    html += (one ? '' : '<h2' + (PAGE ? ' id="' + c.id + '"' : '') + ' data-sec="' + c.id + '">' + esc(c.name) + more + '</h2>') + '<div class="grid">' + ps.map(card).join("") + '</div>';
  }
  homeReviews();
  if (PAGE) $("intro").hidden = !!q;   // the page's heading and introduction make room for what was found
  $("main").innerHTML = any ? html : '<p class="empty">Nothing matches “' + esc(q) + '”. You can type it in the notes when you send the order.</p>';
  placeReviews(); spyCat = null; spy(); fabClear();
}
/* The round WhatsApp button moves up a little when it would come to rest on an ADD or + / - button. */
let fabT = 0;
function fabClear() {
  const f = $("waFab"), h = f.offsetHeight, x0 = f.offsetLeft - 4, x1 = x0 + f.offsetWidth + 8; let top = f.offsetTop;
  const under = Array.from(document.querySelectorAll("#main .foot [data-act],#main .opt[data-act]")).map(b => b.getBoundingClientRect()).filter(r => r.right > x0 && r.left < x1).sort((a, b) => b.top - a.top);
  for (const r of under) if (r.bottom > top - 4 && r.top < top + h + 4) top = r.top - h - 8;
  const up = f.offsetTop - top; f.style.transform = up > 0 && up < 170 ? "translateY(-" + Math.round(up) + "px)" : "";
}
const fabSoon = () => { clearTimeout(fabT); fabT = setTimeout(fabClear, 130); };
/* scroll-spy: on the All tab the highlighted chip follows the category in view */
let spyCat = null, spyQueued = false;
function spy() {
  let cur = "";
  if (tab === "all" && !$("q").value.trim()) {
    const line = document.querySelector(".top").getBoundingClientRect().bottom + (PAGE ? 40 : -4);   // a section counts once its heading slides under the sticky bar (on a category page: once it is just below it, where a link to it stops)
    for (const h of document.querySelectorAll("#main h2[data-sec]")) { if (h.getBoundingClientRect().top < line) cur = h.dataset.sec; else break; }
  }
  if (cur === spyCat) return;
  spyCat = cur;
  const want = cur || (PAGE ? SHOWN[0].id : tab);
  let el = null;
  document.querySelectorAll("#tabs .tab").forEach(b => { const on = b.dataset.tab === want; b.classList.toggle("on", on); b.setAttribute(PAGE ? "aria-current" : "aria-pressed", String(on)); if (on) el = b; });
  const row = $("tabs");
  if (el && row.scrollWidth > row.clientWidth) {   // keep the highlighted chip visible in the sideways chip row
    const r = row.getBoundingClientRect(), b = el.getBoundingClientRect();
    if (b.left < r.left || b.right > r.right) row.scrollTo({ left: row.scrollLeft + b.left - r.left - 12, behavior: "smooth" });
  }
}
/* a category page: to one of its categories */
function toSection(id) {
  const first = id === SHOWN[0].id, y = Math.max(0, (first ? $("intro") : $(id)).getBoundingClientRect().top + window.scrollY - document.querySelector(".top").offsetHeight - (first ? 0 : 6));
  if (!first || window.scrollY > y) window.scrollTo(0, y);
}
window.addEventListener("scroll", () => { if (spyQueued) return; spyQueued = true; requestAnimationFrame(() => { spyQueued = false; spy(); }); }, { passive: true });
window.addEventListener("scroll", fabSoon, { passive: true });
window.addEventListener("resize", () => { spyCat = null; spy(); fabSoon(); });
function refreshCard(p) {
  const el = document.querySelector('.card[data-p="' + p.i + '"] .foot');
  if (el) redraw(el, () => { el.innerHTML = cardFoot(p); });
}

/* Left and right buttons for a row that scrolls sideways (a mouse has no swipe). They stay away when everything fits. */
const ARROW = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="' + (d < 0 ? "M14.5 5.5 8 12l6.5 6.5" : "M9.5 5.5 16 12l-6.5 6.5") + '"/></svg>';
const arrowRows = [];
function arrows(row, box) {
  if (!row.arrowsOf || row.arrowsOf !== box) {
    row.arrowsOf = box;
    box.innerHTML = [-1, 1].map(d => '<button type="button" class="arw" aria-label="' + (d < 0 ? "Show earlier" : "Show more") + '">' + ARROW(d) + '</button>').join("");
    Array.from(box.children).forEach((b, i) => b.addEventListener("click", () => {
      if (b.getAttribute("aria-disabled") === "true") return;
      const to = row.scrollLeft + (i ? 1 : -1) * Math.max(150, row.clientWidth * .8), calm = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
      if (row.scrollTo) row.scrollTo({ left: to, behavior: calm ? "auto" : "smooth" }); else row.scrollLeft = to;
    }));
    row.addEventListener("scroll", () => drawArrows(row), { passive: true });
    arrowRows.push(row);
  }
  drawArrows(row);
}
function drawArrows(row) {
  const box = row.arrowsOf, max = row.scrollWidth - row.clientWidth;
  if (!row.clientWidth) return;   // not on screen
  box.hidden = max < 8;
  box.children[0].setAttribute("aria-disabled", String(row.scrollLeft < 4));
  box.children[1].setAttribute("aria-disabled", String(row.scrollLeft > max - 4));
}
window.addEventListener("resize", () => { for (let i = arrowRows.length; i--;) if (document.contains(arrowRows[i])) drawArrows(arrowRows[i]); else arrowRows.splice(i, 1); });

/* totals */
function summary() {
  let items = 0, total = 0, onReq = 0;
  for (const [k, n] of Object.entries(cart)) { const { o } = OPT[k]; items += n; if (o.price) total += o.price * n; else onReq++; }
  return { items, total, onReq, lines: Object.keys(cart).length };
}
let barHas = "", barN = 0;   // the pictures and the number of items that the pill shows
function drawBar() {
  const s = summary(), ps = [], btn = $("openCart");
  $("bar").hidden = !s.items;
  $("barCount").textContent = s.items + (s.items === 1 ? " item" : " items");
  for (const k of Object.keys(cart).reverse()) if (ps.length < 3 && !ps.includes(OPT[k].p)) ps.unshift(OPT[k].p);   // the last three products, the newest in front
  const has = ps.map(p => p.name).join("|");
  if (has !== barHas) $("barPics").innerHTML = ps.map(p => '<span>' + (p.photo ? '<img src="' + esc(p.photo) + '" alt="" data-i="' + p.i + '">' : iconSVG(p.icon)) + '</span>').join("");
  if (barN && s.items > barN && btn.animate && !(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches)) btn.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
  barHas = has; barN = s.items;
  fabSoon();
}

/* option sheet (types and pack sizes) */
let openP = null;
function drawOpt() {
  const p = PRODUCTS[openP];
  let h = '<div class="grab" aria-hidden="true"></div><div class="shead"><span class="pic' + (p.photo ? ' ph0' : '') + '">' + pic(p, true) + '</span><div><h3 id="optTitle">' + esc(p.name) + '</h3>' + (p.te ? '<div class="te" lang="te">' + esc(p.te) + '</div>' : '') + '</div><button class="x" type="button" data-close aria-label="Close">×</button></div>';
  for (const t of p.types) {
    if (p.types.length > 1) h += '<div class="vt">' + esc(t.type) + '</div>';
    for (const o of p.opts.filter(o => o.type === t.type)) {
      const q = cart[o.key] || 0;
      h += '<div class="orow"><span class="l"><b>' + esc(o.pack) + '</b><small>' + (o.price ? inr(o.price) : "Price on request") + '</small></span>' +
        (q ? stepper(q, "k:" + o.key, o.pack) : o.out ? '<span class="oos">Out of stock</span>' : '<button class="add" type="button" data-act="k:' + esc(o.key) + '+" aria-label="Add ' + esc(t.type + " " + o.pack) + '">ADD</button>') + '</div>';
    }
  }
  const q = qtyOf(p);
  h += '<button class="done" type="button" data-close>' + (q ? "Done · " + q + " in cart" : "Done") + '</button>';
  redraw($("optSheet"), () => { $("optSheet").innerHTML = h; });
}
function openOpt(i) { openP = i; drawOpt(); show("optVeil"); }

/* cart sheet */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateIN = (t = Date.now()) => { const d = new Date(t + 330 * 60000); return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear(); };   // India time, as in the order ID
const plain = t => String(t).replace(/[*_~`]/g, "").replace(/\s+/g, " ").trim();   // keep WhatsApp formatting marks out of customer text
function buildText(id) {
  /* Sections are split by a rule line. The bill sits in a WhatsApp
     monospace block (```) so the amounts line up; it is kept narrow so it
     still reads in the slim bubble a Google Maps preview causes. Items keep
     the name on one line and "500 g x 1 = ₹570" under it. */
  const keys = Object.keys(cart); if (!keys.length) return "";
  const s = summary(), f = form(), b = bill();
  const RULE = "──────────────────", DOTS = "· · · · · · · · · · · ·";
  /* WhatsApp shows a line that starts "1." as an indented numbered list
     item, and it draws figure spaces at the width of a plain space. On
     Android (measured from a real order) the item name then starts about
     seven spaces in, so the weight line is indented by seven figure spaces,
     plus two more for each extra digit of the item number. This lines the
     weight up under the first letter of the item name to within a few
     pixels; WhatsApp's own list indent is not under our control. */
  const FIG = "\u2007";
  const L = [];
  if (id) L.push("*Order ID: " + id + "*");
  L.push("*New order from " + (plain(f.payName) || "customer") + "*", "Date: " + dateIN(id ? orderTime(id) : undefined));
  if (f.payShown) L.push("Phone: " + f.payShown);
  if (f.other) L.push("_For someone else: deliver to " + (plain(f.name) || "the person below") + "._");
  let n = 0;
  for (const c of CATS) {
    const ks = keys.filter(k => OPT[k].p.cat === c.id); if (!ks.length) continue;
    L.push(RULE, "*" + c.name.toUpperCase() + "*");
    ks.forEach((k, i) => {
      const { p, o } = OPT[k], q = cart[k];
      if (i) L.push(DOTS);
      const no = String(++n);
      L.push(no + "." + FIG + p.name + (p.types.length > 1 ? ", " + o.type : ""));
      L.push(FIG.repeat(7 + 2 * (no.length - 1)) + o.pack + " x " + q + " = " + (o.price ? inr(o.price * q) : "On request"));
    });
  }
  /* Bill rows as [label, value], kept to about 16 characters so the
     monospace block fits a phone bubble without wrapping (Android shows
     wide digits in monospace). Plain ASCII apart from ₹; the rule inside
     the block is hyphens, which every monospace font draws at one width. */
  // no ₹ inside the monospace block: WhatsApp draws ₹ in another font (columns drift) and links amounts after it
  const num = t => String(t).replace(/₹/g, "");
  const known = !s.onReq, rows = [["Items", known ? num(inr(s.total)) : s.total ? num(inr(s.total)) + "+" : "On request"]];
  for (const r of b.rows.slice(1)) {
    if (r.wlabel) rows.push([promo.code, /^− /.test(r.text) ? "-" + num(r.text.slice(2)) : r.text === "free delivery" ? "Free del." : "Later"]);
    else rows.push(["Delivery", r.free ? "FREE" : r.text === DELIVERY.payText ? "Extra" : "See note"]);
  }
  const tot = ["To pay", known ? num(b.totalText) : "To confirm"];
  const W = Math.max(...rows.concat([tot]).map(([l, v]) => l.length + 2 + v.length));
  const line = ([l, v]) => l + " ".repeat(W - l.length - v.length) + v;
  L.push(RULE, "*BILL DETAILS* (" + s.items + (s.items === 1 ? " item" : " items") + ", in ₹)", "```" + rows.map(line).join("\n"), "_".repeat(W), line(tot) + "```");
  if (s.onReq) L.push("The shop will confirm prices for items marked On request.");
  if (!known) L.push("Free delivery from " + inr(DELIVERY.freeFrom) + ". Below that, rider fare on receipt.");
  if (b.payLater) L.push("To pay is without delivery charges. " + DELIVERY.note);
  else if (b.delNote) L.push(DELIVERY.note);
  if (id) L.push(RULE, "*Payment: " + payText(b) + "*");
  if (id && useUpi(b)) L.push("_Please verify in PhonePe before confirming._");
  if (f.note) L.push(RULE, "*Notes:* " + f.note);
  if (f.addr || f.map) {
    L.push(RULE, "*Delivery address*");
    if (f.other && f.name) L.push("Name: " + plain(f.name));
    if (f.phoneShown) L.push("Phone: " + f.phoneShown);
    if (f.addr) L.push(f.addr.replace(/\s*\n\s*/g, ", "));
    if (f.map) L.push("Location: " + f.map);
  }
  const g = id ? savedOid().gift : null;
  if (g) L.push(RULE, "*Coupon for the next order: " + g.code + "*", inr(g.value) + " off one order of " + inr(g.min) + " and above, from " + dayShown(g.from) + " to " + dayShown(g.until) + ".");
  return "*TEST from the website preview. Not a real order.*\n" + L.join("\n");
}
function drawCart() {
  const keys = Object.keys(cart);
  if (!keys.length) { closeCo(); return; }
  redraw($("lines"), () => { $("lines").innerHTML = keys.map(k => {
    const { p, o } = OPT[k], q = cart[k];
    return '<div class="line"><span class="pic' + (p.photo ? ' ph0' : '') + '">' + pic(p, true) + '</span><div class="lt"><span class="l">' + esc(p.name) + '</span>' +
      '<span class="m">' + esc((p.types.length > 1 ? o.type + ", " : "") + o.pack) + (o.price && q > 1 ? '<small>' + inr(o.price) + ' each</small>' : '') + '</span></div>' +
      '<div class="lr">' + stepper(q, "k:" + k, p.name + " " + o.pack) + '<span class="amt">' + (o.price ? inr(o.price * q) : '<small>Price on request</small>') + '</span></div></div>';
  }).join(""); });
  drawAddons();
  drawBill();
}

/* "You may also like": the list is chosen when the cart screen opens and
   kept while the customer is on it, so the row does not jump about as
   they add things; it is chosen again the next time the screen opens. */
let addonKeys = [];
const PLUS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M8 3v10M3 8h10"/></svg>';
function pickAddons() {
  addonKeys = [];
  if (!ADDONS.show) return;
  const s = summary(), inCat = new Set(), inProd = new Set(), pairs = [];
  for (const k of Object.keys(cart)) { const { p } = OPT[k]; inCat.add(p.cat); inProd.add(p.name.toLowerCase()); p.pairs.forEach(n => { if (!pairs.includes(n)) pairs.push(n); }); }
  const cap = s.total > 0 ? Math.max(ADDONS.floor || 0, Math.min(ADDONS.maxPrice, s.total * ADDONS.maxShare)) : ADDONS.maxPrice;   // per pack: max(₹99, min(₹150, 25% of items)); no known total (items on request): ₹150
  const small = p => p.opts.filter(o => !o.out && o.price > 0).sort((a, b) => a.price - b.price)[0];   // cheapest in-stock pack
  const taken = new Set(), out = [];
  const take = (p, o) => { taken.add(p.name.toLowerCase()); out.push(o.key); };
  const byName = {}; PRODUCTS.forEach(p => byName[p.name.toLowerCase()] = p);
  for (const n of pairs) {   // the shop's own pairings first
    const p = byName[n], o = p && !inProd.has(n) && !taken.has(n) ? small(p) : null;
    if (o && o.price <= ADDONS.maxPrice && out.length < ADDONS.max) take(p, o);
  }
  const fits = PRODUCTS.filter(p => !inCat.has(p.cat) && !inProd.has(p.name.toLowerCase()) && !taken.has(p.name.toLowerCase())).map(p => ({ p, o: small(p) })).filter(x => x.o && x.o.price <= cap);
  const top = fits.filter(x => TOP.has(x.p.name.toLowerCase()));
  for (const x of top) if (out.length < ADDONS.max) take(x.p, x.o);
  const lanes = CATS.map(c => fits.filter(x => x.p.cat === c.id && !taken.has(x.p.name.toLowerCase())));   // then take turns between categories
  for (let i = 0; out.length < ADDONS.max && lanes.some(l => l.length > i); i++) for (const l of lanes) if (l[i] && out.length < ADDONS.max) take(l[i].p, l[i].o);
  addonKeys = out;
}
function drawAddons() {
  const ks = addonKeys.filter(k => OPT[k] && !OPT[k].o.out);
  $("addons").hidden = !ks.length;
  if (!ks.length) { $("arow").innerHTML = ""; return; }
  $("addTitle").textContent = ADDONS.title; $("addSub").textContent = ADDONS.sub; $("addSub").hidden = !ADDONS.sub;
  const at = $("arow").scrollLeft;
  redraw($("arow"), () => { $("arow").innerHTML = ks.map(k => {
    const { p, o } = OPT[k], q = cart[k] || 0;
    const top = TOP.has(p.name.toLowerCase()) ? '<span class="topb">Most ordered</span>' : '', full = esc(p.name + " " + o.pack);
    return '<div class="aon" role="listitem"><span class="pic' + (p.photo ? ' ph0' : '') + '">' + pic(p, true) + top + '</span>' +
      (q ? stepper(q, "k:" + k, p.name + " " + o.pack) : '<button class="add" type="button" data-act="k:' + esc(k) + '+" aria-label="Add ' + full + '">' + PLUS + '</button>') +
      '<b>' + inr(o.price) + '</b><div class="an">' + esc(p.name.replace(/ \([^)]*\)$/, "")) + '</div><div class="ap">' + esc((p.types.length > 1 ? o.type + ", " : "") + o.pack) + '</div></div>';
  }).join(""); });
  $("arow").scrollLeft = at;
  arrows($("arow"), $("addArrows"));
}
function drawBill() {
  const s = summary(), b = bill();
  $("bill").innerHTML = '<h4 class="ch">Bill</h4>' + b.rows.map(r => '<div class="brow' + (r.off ? ' off' : '') + '"><span>' + esc(r.label) + '</span><span' + (r.free ? ' class="free"' : '') + '>' + esc(r.text) + '</span></div>').join("") +
    '<div class="tot"><span>To pay' + (b.payLater ? '<small>without delivery charges</small>' : '') + '</span><span>' + esc(b.totalText) + '</span></div>' +
    (b.disc ? '<p class="saved">You save ' + esc(inr(b.disc)) + ' on this order</p>' : '');
  $("nudge").hidden = !b.nudge; $("nudge").className = "fd" + (b.nudgeOk ? " ok" : "");
  $("nudge").innerHTML = b.nudge ? TRUCK + '<span>' + esc(b.nudge) + '</span>' + (b.nudgeOk ? "" : '<span class="fdbar" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(s.total / DELIVERY.freeFrom * 100)) + '%"></i></span>') : "";
  $("delNote").hidden = !b.delNote; $("delNote").textContent = b.delNote ? DELIVERY.note : "";
  $("totalNote").textContent = s.onReq ? s.onReq + (s.onReq === 1 ? " item has" : " items have") + " no price yet. We will send you the price on WhatsApp." : "";
  $("promoBox").hidden = !livePromos.length && !fromSheet.loyalty; if (pmsgCart !== JSON.stringify(cart)) setPmsg(""); drawOffers();
  drawPay(b); drawCta();
}

/* bill: items total, promo, delivery and amount to pay */
let promo = null;   // the offer the customer chose, if any. It counts only while the cart is large enough for it
let pendingCat = "";   // a new price list that arrived while the customer was paying
const SENT_KEY = "rst-sent-cart";   // the cart as it was last sent on WhatsApp
/* what an offer does for a cart. need: rupees missing up to its smallest order; off: the discount in rupees (both 0 while an item has no price yet) */
function offerFit(x, s) {
  if (s.onReq) return { need: 0, off: 0 };
  const need = x.minCart && s.total < x.minCart ? x.minCart - s.total : 0;
  let off = x.type === "percent" ? Math.round(s.total * (Number(x.value) || 0) / 100) : x.type === "flat" ? Number(x.value) || 0 : 0;
  if (x.type === "percent" && x.maxOff) off = Math.min(off, x.maxOff);
  return { need, off: need ? 0 : Math.min(off, s.total) };
}
function bill() {
  const s = summary(), known = !s.onReq;
  const rows = [];
  rows.push({ label: "Items total", text: known ? inr(s.total) : (s.total ? inr(s.total) + " + " + s.onReq + " on request" : "Price on request") });
  let disc = 0, freeDel = false, nudge = "", nudgeOk = false, offShort = 0;
  if (promo) {
    const fit = offerFit(promo, s);
    const pl = (promo.label ? promo.label.split(":")[0] + " (" + promo.code + ")" : "Promo " + promo.code);
    const wl = promo.code + (promo.type === "percent" ? " " + promo.value + "% off" : "");
    if (fit.need) offShort = fit.need;   // too small an order for this offer: not in the bill, the Offers box says what is missing
    else if (promo.type === "freedelivery") { freeDel = true; rows.push({ label: pl, wlabel: wl, text: "free delivery", off: true }); }
    else if (!known) rows.push({ label: pl, wlabel: wl, text: promo.type === "percent" ? promo.value + "% off once the prices are known" : "taken off once the prices are known", wtext: "applies on confirmed prices", off: true });
    else { disc = fit.off; rows.push({ label: pl, wlabel: wl, text: "− " + inr(disc), off: true }); }
  }
  let payLater = false;
  if (freeDel) rows.push({ label: "Delivery", text: "FREE", free: true });
  else if (!known) rows.push({ label: "Delivery", text: "Free from " + inr(DELIVERY.freeFrom) + ". Below that, " + DELIVERY.short });
  else if (s.total >= DELIVERY.freeFrom) rows.push({ label: "Delivery", text: "FREE", free: true });
  else { payLater = true; rows.push({ label: "Delivery charges", text: DELIVERY.payText }); }
  if (known && !freeDel) {
    if (s.total >= DELIVERY.freeFrom) { nudge = "You get free delivery on this order"; nudgeOk = true; }
    else nudge = "Add " + inr(DELIVERY.freeFrom - s.total) + " more for free delivery";
  }
  const delNote = !freeDel && (payLater || !known);
  return { rows, nudge, nudgeOk, payLater, delNote, disc, freeDel, offShort, amount: known ? s.total - disc : 0, totalText: known ? inr(s.total - disc) : "To be confirmed" };
}
/* payment: UPI (pay now) or cash on delivery */
let payTouched = false;
const upiOk = b => !!UPI.id && b.amount > 0;
const payMode = () => COD ? (document.querySelector('input[name="pay"]:checked') || {}).value || "cod" : "upi";
const useUpi = (b = bill()) => upiOk(b) && payMode() === "upi";
const codText = () => COD ? "Cash on delivery" : "UPI after the shop sends the price";
const payText = b => useUpi(b) ? "UPI (customer says paid " + inr(b.amount) + ")" : codText();
/* the payment note has letters, digits and spaces only ("RST 171226 001"), because BHIM refuses any other sign */
const upiLink = (b, id) => "upi://pay?pa=" + UPI.id + "&pn=" + encodeURIComponent(UPI.name) + "&am=" + b.amount.toFixed(2) + "&cu=INR&tn=" + encodeURIComponent(String(id || "Order").replace(/[^A-Za-z0-9]+/g, " "));
function drawPay(b) {
  const ok = upiOk(b), upi = document.querySelector('input[name="pay"][value="upi"]'), cod = document.querySelector('input[name="pay"][value="cod"]');
  $("payBox").hidden = !COD && (ok || !UPI.id);   // nothing to choose, and the big button says "with UPI"
  $("payOpts").hidden = !COD;
  if (COD) {
    upi.disabled = !ok;
    if (!ok && upi.checked) cod.checked = true;
    if (ok && !payTouched) upi.checked = true;
    $("codLabel").textContent = codText();
    $("payNote").textContent = !ok && UPI.id ? "Pay now by UPI opens when every item in your cart has a price. We will send you the price on WhatsApp." : "";
  } else {   // UPI is the only way to pay
    upi.disabled = false; upi.checked = true; cod.checked = false;
    $("payNote").textContent = !ok ? "Some items have no price yet. We will send you the price on WhatsApp, and you pay by UPI then." : "";
  }
  document.querySelectorAll(".popt").forEach(l => l.classList.toggle("on", l.querySelector("input").checked));
}
/* customer details and checks */
function cleanPhone(v) {
  let d = String(v).replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1); else if (d.startsWith("0091")) d = d.slice(2); else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  d = d.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  return /^[6-9]\d{9}$/.test(d) ? d : "";
}
const isMapLink = v => /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)/i.test(v.trim());
const mapUrl = (la, lo) => "https://maps.google.com/?q=" + Number(la).toFixed(6) + "," + Number(lo).toFixed(6);
function mapPoint(u) {   // [latitude, longitude] when the link has them in it, else null (short links do not)
  let t = String(u); try { t = decodeURIComponent(t); } catch (e) {}
  const m = t.match(/(?:[?&](?:q|ll|query|center|destination|coordinate)=(?:loc:)?|@)(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/) || t.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
/* Google Maps shares "Place name https://maps.app.goo.gl/..."; people also paste bare coordinates or, on an iPhone, an Apple Maps link */
function mapClean(v) {
  const t = String(v).trim(), c = t.match(/^\(?(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\)?$/);
  if (c) return mapUrl(c[1], c[2]);
  const m = t.match(/https?:\/\/\S+/i) || t.match(/(?:maps\.app\.goo\.gl|goo\.gl\/maps|(?:www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)\S*/i);
  if (!m) return t;
  const u = /^http/i.test(m[0]) ? m[0] : "https://" + m[0], p = /^https?:\/\/maps\.apple\.com/i.test(u) && mapPoint(u);
  return p ? mapUrl(p[0], p[1]) : u;
}
function kmAway(v) {   // from the centre of the city; 0 when the link does not say where it points
  const p = isMapLink(v) ? mapPoint(v) : null, c = DELIVERY.centre;
  return p ? 111.2 * Math.hypot(p[0] - c[0], (p[1] - c[1]) * Math.cos(c[0] * Math.PI / 180)) : 0;
}
/* The place on the map: the ways to give it or, once it is there, one line that says so.
   locOpen: "Change" was tapped, or a link is being typed. */
let locOpen = false;
function drawFar() {
  const v = $("cmap").value.trim(), km = kmAway(v), far = km > DELIVERY.farKm, set = isMapLink(v) && !far && !locOpen;
  $("locSet").hidden = !set; $("locWay").hidden = $("cmap").hidden = set;
  if (set) { $("locSee").href = v; hideMap(); }
  $("locfar").hidden = !far;
  const other = who === "other";
  $("locfar").textContent = far ? "This place is about " + inr(Math.round(km)).slice(1) + " km from " + DELIVERY.city + "." + (other ? " Please choose a place in the city." : "") +
    (TEST && DELIVERY.farStop ? " (Test mode: a customer would not be able to go on to payment.)" : "") : "";
  if (far && !other) { const b = document.createElement("button"); b.type = "button"; b.textContent = "Order for someone in " + DELIVERY.city; b.addEventListener("click", () => { setWho("other"); $("whoSeg").scrollIntoView({ block: "center" }); $("whereHd").focus({ preventScroll: true }); }); $("locfar").appendChild(b); }
}
/* Checks for details that are plainly made up. The script in the sheet makes the same checks and writes what it finds
   in the "Check" column. A name or an address that looks random is asked about once: if the customer taps the button again
   without changing it, it is accepted, so an unusual but real name never stops an order. */
const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const sideBySide = (a, b) => KEY_ROWS.some(r => r.includes(a) && r.includes(b) && Math.abs(r.indexOf(a) - r.indexOf(b)) === 1);
const NOT_A_NAME = /^(test|testing|tester|abcd?e?f?|xyz|na|nil|none|null|name|your name|my name|full name|customer|user|fake|dummy|demo|hello|hi+|someone|nobody|anonymous|unknown|no name|admin)$/;
function randomWord(w) {
  if (/(.)\1{3}|^(.)\2\2$/.test(w)) return true;   // aaaa
  if (w.length >= 4 && KEY_ROWS.some(r => r.includes(w) || r.split("").reverse().join("").includes(w))) return true;   // asdf
  if (w.length >= 5 && !/[aeiouy]/.test(w)) return true;   // sdfds
  if (w.length >= 4 && /^[asdfghjkl]+$/.test(w) && /[^aeiou]{4}/.test(w)) return true;   // asfsd
  let n = 0; for (let i = 1; i < w.length; i++) if (sideBySide(w[i - 1], w[i])) n++;
  return w.length >= 5 && n >= (w.length - 1) * .8;   // qwerty
}
const wordsOf = v => String(v).toLowerCase().replace(/[^a-z]+/g, " ").trim();
const otherScript = v => /[^\u0000-\u024f\u2000-\u206f]/.test(v);   // Telugu, Hindi: not judged
function junk(v) {   // a name
  if (otherScript(v)) return false;
  const w = wordsOf(v);
  return w.replace(/ /g, "").length < 2 || NOT_A_NAME.test(w) || w.split(" ").some(randomWord);
}
const junkPlace = v => !otherScript(v) && (v.trim().length < 8 || (!/\d/.test(v) && !/\s/.test(v.trim())) || wordsOf(v).split(" ").some(randomWord));   // an address
const fakeDigits = d => /(\d)\1{7}/.test(d) || [1, 9].some(up => { let n = 0; for (let i = 1; i < d.length; i++) if ((d[i] - d[i - 1] + 10) % 10 === up) n++; return n >= d.length - 2; });   // 9999999999, 9876543210
const asked = {}, stood = {};   // what the customer was asked about, and what they then left as it is
function tidyMap() { const f = $("cmap"), v = mapClean(f.value); if (v !== f.value) f.value = v; locOpen = false; drawFar(); }
/* name, phone: the person who receives the order. payName, payPhone: the customer who orders and pays, which is the
   same person unless "Someone else" is chosen. The sheet, the reviews and the coupons go by the customer. */
let who = "me";
const phoneText = p => "+91 " + p.slice(0, 5) + " " + p.slice(5);
function form() {
  const ph = cleanPhone($("cphone").value), other = who === "other", from = other ? "bphone" : "cphone", pay = cleanPhone($(from).value);
  const shown = (p, id) => p ? phoneText(p) : $(id).value.trim();
  return {
    other, payName: $(other ? "bname" : "cname").value.trim(), payRaw: $(from).value.trim(), payPhone: pay, payShown: shown(pay, from),
    name: $("cname").value.trim(), phoneRaw: $("cphone").value.trim(), phone: ph,
    phoneShown: shown(ph, "cphone"),
    addr: $("caddr").value.trim(), map: $("cmap").value.trim(), note: $("cnote").value.trim()
  };
}
let tried = false;   // show errors only after the first Send / Copy attempt
function setErr(id, field, text) {
  $(id).textContent = text || ""; $(id).hidden = !text;
  for (const f of [].concat(field)) { const tel = $(f).closest(".tel"); $(f).classList.toggle("bad", !!text); if (tel) tel.classList.toggle("bad", !!text); $(f).setAttribute("aria-invalid", text ? "true" : "false"); }
}
/* the fields of the Delivery screen, in the order in which they appear there, and the line under each for what is wrong */
const ERR_AT = { cmap: "eaddr", caddr: "ehome", cname: "ename", cphone: "ephone", bname: "ebname", bphone: "ebphone" };
function check(show) {   // the fields that still need something
  const f = form(), e = {}, odd = (k, v, bad) => step === 2 && bad(v) && stood[k] !== v, again = " If this is right, tap the button again.";
  if (!f.map) e.cmap = "Please add " + (f.other ? "their" : "your") + " location.";
  else if (!isMapLink(f.map)) e.cmap = "This does not look like a Google Maps link. Tap Choose on map instead.";
  else if (DELIVERY.farStop && !TEST && kmAway(f.map) > DELIVERY.farKm) e.cmap = "Please choose a location in " + DELIVERY.city + " to go on.";
  if (!f.addr) e.caddr = "Please enter the delivery address, with house or flat number.";
  else if (odd("caddr", f.addr, junkPlace)) e.caddr = "Please write the full address: house or flat number, street and area." + again;
  if (!f.name) e.cname = f.other ? "Please enter the name of the person who receives it." : "Please enter your name.";
  else if (odd("cname", f.name, junk)) e.cname = "Please enter " + (f.other ? "their" : "your") + " full name." + again;
  if (!f.phoneRaw) e.cphone = f.other ? "Please enter their mobile number." : "Please enter your mobile number.";
  else if (!f.phone) e.cphone = "Enter a 10-digit mobile number.";
  else if (fakeDigits(f.phone)) e.cphone = "Please enter a working mobile number.";
  if (f.other) {
    if (!f.payName) e.bname = "Please enter your name."; else if (odd("bname", f.payName, junk)) e.bname = "Please enter your full name." + again;
    if (!f.payRaw) e.bphone = "Please enter your mobile number."; else if (!f.payPhone) e.bphone = "Enter a 10-digit mobile number."; else if (fakeDigits(f.payPhone)) e.bphone = "Please enter a working mobile number.";
  }
  if (show) for (const k in ERR_AT) setErr(ERR_AT[k], k, e[k]);
  return Object.keys(ERR_AT).filter(k => e[k]);
}
const noErrs = () => { tried = false; $("msg").textContent = ""; for (const k in ERR_AT) setErr(ERR_AT[k], k, ""); };
function guard(e, only) {   // only: the fields that matter for this button (all, unless given)
  tidyMap();
  if (!buildText()) { if (e) e.preventDefault(); return false; }
  tried = true;
  for (const [k, bad] of [["cname", junk], ["caddr", junkPlace], ["bname", junk]]) { const v = $(k).value.trim(); if (v && bad(v)) { if (asked[k] === v) stood[k] = v; asked[k] = v; } }
  const errs = check(true).filter(k => !only || only.includes(k));
  $("msg").textContent = "";   // each field says what is missing
  if (errs.length) {
    if (e) e.preventDefault();
    if (saGet(saCur) && !saEditing && errs.some(k => SA_FIELDS.includes(k))) saEdit(saGet(saCur));   // open what is folded away
    if (errs.some(k => !SA_FIELDS.includes(k))) buyOpen = true;
    drawSaved(); drawBuyer();
    const v = $("cmap").value, at = $(errs[0] !== "cmap" || v && !isMapLink(v) ? errs[0] : v || who === "other" ? "cpick" : "cloc");   // a button, so that no keyboard covers the ways to give the place
    at.focus({ preventScroll: true }); at.scrollIntoView({ block: "center", behavior: "smooth" });
    return false;
  }
  return true;
}
/* order ID: RST-DDMMYY-NNN from the Google Sheet counter, or RST-DDMMYY-THHMMSS when it cannot be reached */
const OID_KEY = "rst-order-id";
const istParts = () => { const d = new Date(Date.now() + 330 * 60000), p = n => String(n).padStart(2, "0");
  return { day: p(d.getUTCDate()) + p(d.getUTCMonth() + 1) + String(d.getUTCFullYear()).slice(-2), time: p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()) }; };
const localId = () => { const t = istParts(); return "RST-" + t.day + "-T" + t.time; };
const sameOrder = t => String(t).replace(/^Date: .*$/m, "");
function savedOid() { try { return JSON.parse(tabStore.get(OID_KEY) || "null") || {}; } catch (e) { return {}; } }
function savedId(body) {   // an order that is not finished keeps its ID while nothing in it changes: on the same day, and for three hours when the payment runs past midnight
  const o = savedOid();
  return o.id && sameOrder(o.body) === sameOrder(body) && (o.day === istParts().day || Date.now() - o.t < 3 * 3600e3) ? o.id : "";
}
const orderTime = id => { const o = savedOid(); return o.id === id && o.t ? o.t : Date.now(); };
function orderLog() {
  const f = form(), b = bill();
  /* one line per cart item, "Product, Grade: 500 g x 3 = ₹810"; the sheet counts "Most ordered" from these lines */
  const it = Object.keys(cart).map(k => { const { p, o } = OPT[k], q = cart[k]; return p.name + (p.types.length > 1 ? ", " + o.type : "") + ": " + o.pack + " x " + q + " = " + (o.price ? inr(o.price * q) : "On request"); });
  const to = f.other ? "Deliver to: " + f.name + ", " + f.phoneShown + "\n" : "";
  return { name: f.payName, phone: f.payShown, type: "Home delivery", items: it.join("\n"),
    total: b.totalText + " · " + (useUpi(b) ? "UPI, check payment in PhonePe" : codText()), address: to + f.addr, map: f.map, notes: f.note,
    cart: Object.keys(cart).map(k => [OPT[k].p.name, OPT[k].o.type, OPT[k].o.pack, cart[k]]), amount: b.amount, offer: promo && !b.offShort ? promo.code : "" };
}
async function orderId() {
  const body = buildText(), have = savedId(body);
  if (have) return have;
  let id = "", gift = null;
  if (TEST) id = "RST-TEST-" + istParts().time;   // test mode: no number taken from the sheet
  else if (ORDER_ID_URL) {
    /* an order that is changed before it is paid keeps its ID, and the sheet updates the same row */
    const old = savedOid(), again = old.id && old.id !== sent && old.id !== paying && old.day === istParts().day ? { prev: old.id, was: old.phone || "" } : {};
    const own = promo && ownCoupon(promo.code);
    const r = await post(Object.assign({ act: "start", held: own && own.held || "" }, orderLog(), again), 10000);
    if (r && r.stop) { stopOrder(r); return ""; }
    if (r && r.ok && /^RST-\d{6}-\d{3,}$/.test(r.id)) { id = r.id; gift = r.gift || null; if (own) { own.held = id; keepCoupons(); } }
  }
  if (!id) id = localId();
  tabStore.set(OID_KEY, JSON.stringify({ body, day: istParts().day, id, t: Date.now(), phone: form().payPhone, gift }));
  return id;
}
/* the sheet does not take this order: the number is on the shop's blocked list, or the coupon cannot be used */
let stopText = "";
function stopOrder(r) {
  if (r.stop === "phone") { stopText = "We cannot take this order on the website. Please call the shop on " + SHOP.phoneShown + "."; return; }
  if (promo) { hearCoupon(promo.code, r); clearPromo(); }
  stopText = couponText(r) + " It was taken off, so please check the amount and tap Proceed again.";
}
/* What the sheet says about a coupon. It is asked when the cart opens, when a code is applied, and again at "Proceed to pay". */
const COUPON_WHY = {
  used: "This coupon has already been used.",
  held: "Another order with this coupon is being paid right now. If it is not completed, try again in 15 minutes.",
  date: "This coupon is not valid today. It works from the day after its order until the date in your WhatsApp message.",
  phone: "This coupon works only with the mobile number of the order it came with.",
  unpaid: "This coupon works once the shop has confirmed the payment of the order it came with.",
  none: "This code is not valid."
};
const couponText = r => r.why === "date" && r.from && r.until ? (today > r.until ? "This coupon was valid until " + dayShown(r.until) : "This coupon works from " + dayShown(r.from)) + "." : COUPON_WHY[r.why] || COUPON_WHY.none;
let heard = {};   // the last answers on this visit: { code: { t, why, text } }; why "" means that the coupon can be used
const couponSays = x => x.mine && heard[x.code] && heard[x.code].why ? heard[x.code].text : "";
function hearCoupon(code, r) {
  const own = ownCoupon(code), a = heard[code] = { t: Date.now(), why: r.why || "", text: r.why ? couponText(r) : "" };
  if (own && (a.why === "used" || a.why === "none")) { own.used = true; keepCoupons(); }
  return a;
}
const askedNow = {};   // questions on their way, so that one code is not asked about twice at the same time
function askCoupon(code) {   // the answer as in "heard"; null when there is none
  return askedNow[code] = askedNow[code] || (async () => {
    if (apiV < 2) await catAsked;   // the first answer from the sheet says whether it knows coupons
    const own = ownCoupon(code) || { typed: true };
    const r = apiV < 2 ? null : await post({ act: "coupon", code, phone: form().payPhone, held: own.held || "" }, 10000);
    delete askedNow[code];
    if (!r || !r.coupon && !r.why) return null;
    if (r.coupon) addCoupon(Object.assign({}, own, r.coupon, { used: false }));
    return hearCoupon(code, r);
  })();
}
/* Tells the sheet that the customer has paid and sent the order. The sheet then moves it from "Not paid yet" to
   "Orders". WhatsApp takes over the phone at that moment, so without an answer the note is sent again when the page
   is next in view or opened (for up to three days). */
const PAID_KEY = "rst-paid";
let telling = false;
function paidNote(id, b) {
  const upi = useUpi(b);
  keep.set(PAID_KEY, JSON.stringify(Object.assign({ act: "paid", id, how: upi ? "upi" : COD && payMode() === "cod" ? "cod" : "price", t: Date.now() }, orderLog())));
  tellPaid();
}
async function tellPaid() {
  const n = keep.json(PAID_KEY);
  if (!n || telling || TEST || !ORDER_ID_URL) return;
  if (Date.now() - n.t > 3 * 864e5) { keep.del(PAID_KEY); return; }
  if (apiV < 2) return;   // the older script would log the order a second time
  telling = true;
  const r = await post(n, 20000, true);
  telling = false;
  if (!r || (!r.ok && r.error === "busy")) return;
  const now = keep.json(PAID_KEY); if (now && now.id === n.id) keep.del(PAID_KEY); else if (now) tellPaid();
  if (r.gift) { addCoupon(r.gift); const o = savedOid(); if (o.id === n.id) { o.gift = r.gift; tabStore.set(OID_KEY, JSON.stringify(o)); if (step === 4) drawGift(); } }
}
const waLink = t => "https://wa.me/?text=" + encodeURIComponent(t);   // preview: no shop number, so it cannot go to the shop by itself

/* ================================================================
   Checkout steps: 1 Cart, 2 Delivery, 3 Payment, 4 Done.
   Each step has its own browser history entry, so the phone's back
   button (and a swipe to the right) goes back one step.
   ================================================================ */
let step = 0;   // 0 = checkout closed
let sent = "";  // ID of the order that was sent on WhatsApp, as long as it is still on the screen (see endOrder)
let paying = "";      // ID of the order for which the customer opened a UPI app, copied the UPI ID or saved the QR code
let went = false;     // the same, since this Payment screen was opened: "I have paid" is green. Every new visit to the screen starts with the outline
let tapped = false;   // with "Pay with UPI", so the screen also says what to do if the app refused
const STEP_TITLE = ["", "Your cart", "Delivery details", "Payment", "Order placed"];
const curId = () => { const t = buildText(); return t ? savedId(t) : ""; };
/* The open step, the details typed and the promo are kept in this tab (sessionStorage). A phone
   often drops the page while the customer is in the UPI app; when it loads again it carries on
   from the same step, with the same amount and order ID. Nothing here leaves the phone. */
const CO_KEY = "rst-checkout";
function coStore() {
  const f = {}; for (const k of KEPT) f[k] = $(k).value;
  tabStore.set(CO_KEY, JSON.stringify({ step, sent, paying, went, tapped, who, promo: promo ? promo.code : "", own: promo && promo.mine ? promo : null, f, sa: saCur, t: Date.now() }));   // own: a coupon is off the list once the order is sent
}
/* on a computer the message line and the big button sit under the bill, on a phone at the bottom of the screen */
const WIDE = window.matchMedia ? matchMedia("(min-width:900px)") : { matches: false };
function placeBar() {
  const bar = $("coBar"), to = !WIDE.matches ? $("co") : step === 4 ? $("coDone") : $("coSide");
  if (bar.parentNode === to) return;
  to.insertBefore(bar, to === $("coSide") ? $("bill").nextSibling : null);
}
if (WIDE.addEventListener) WIDE.addEventListener("change", placeBar); else if (WIDE.addListener) WIDE.addListener(placeBar);
function setStep(n) {
  if (n >= 3 && !curId()) n = 2;   // the order changed since its ID was given: details first
  const fresh = n !== step; if (step === 3 && fresh) went = tapped = false;   // not after a reload (step 0): the customer may be coming back from the UPI app
  step = n;
  $("co").dataset.step = n; $("coTrack").style.setProperty("--s", Math.min(n, 3)); $("coTrack").classList.toggle("fin", n === 4); placeBar();
  document.querySelectorAll("#co .cs").forEach(s => s.hidden = Number(s.dataset.step) !== n);
  document.querySelectorAll("#coSteps li").forEach(li => { const k = Number(li.dataset.s); li.classList.toggle("on", k === n); li.classList.toggle("ok", k < n); if (k === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
  $("coTitle").textContent = STEP_TITLE[n];
  $("msg").textContent = "";
  if (n <= 2 && pendingCat) { const t = pendingCat; pendingCat = ""; takeCatalogue(t); }   // prices that arrived while the customer was paying
  if (n === 1 && fresh) { pickAddons(); if (promo && couponSays(promo)) promo = null; }   // the offer says why it cannot be used
  if (n === 2 && fresh) saEnter();
  if (n <= 2) drawCart(); else drawCta();
  if (fresh && step === n) { $("coBody").scrollTop = 0; $("coTitle").focus({ preventScroll: true }); }
  return n;
}
/* each step has its own history entry: { rstCo: step, d: how many entries above the shop page } */
const coDepth = () => { const s = history.state || {}; return s.rstCo ? s.d || s.rstCo : 0; };
let coAt = 0;   // coDepth() of the step on the screen; a smaller one means that the customer went back
function coPush(n) { try { history.pushState({ rstCo: n, d: coDepth() + 1 }, ""); } catch (e) {} coAt = coDepth(); }
function showCo(on) { $("co").hidden = !on; document.body.classList.toggle("co-on", on); }
function openCo() {
  if (!Object.keys(cart).length) return;
  lastFocus = document.activeElement;
  showCo(true); step = 0;
  coPush(setStep(1)); checkCoupons();
}
function goStep(n) { coPush(setStep(n)); }   // forward to step n
function backStep() { if (coDepth()) history.back(); else closeCo(); }
/* A sent order is finished. When the customer leaves it, with the button or by going back, its cart and its ID go too:
   whatever is ordered next, even exactly the same items, is a new order with its own ID and has to be paid. */
function endOrder() {
  cart = {}; save(); promo = null; termsOpen = ""; $("pcode").value = ""; setPmsg("");
  sent = ""; paying = ""; went = tapped = false; $("cnote").value = "";
  tabStore.del(OID_KEY); keep.del(SENT_KEY); drawGrid();
}
function hideCo() {
  showCo(false); step = 0; went = tapped = false; if (sent) endOrder(); coStore(); drawBar();
  if (pendingCat) { const t = pendingCat; pendingCat = ""; takeCatalogue(t); }
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}
function closeCo() {   // from any step straight back to the shop
  if ($("co").hidden) return;
  const d = coDepth(); hideCo();
  if (d) { try { history.go(-d); } catch (e) {} }
}
/* the big button at the bottom of each step */
function drawCta() {
  if (!step) return;
  const t = buildText(), id = t ? savedId(t) : "", b = bill(), upi = useUpi(b), s = summary();
  const next = $("coNext"), send = $("send");
  const ask = step === 3 && upi && !!id;
  next.hidden = step === 3; send.hidden = step !== 3; next.classList.toggle("quiet", step === 4);
  send.classList.toggle("quiet", ask && !went);
  $("sendTx").textContent = ask ? "I have paid" : "Send order on WhatsApp"; $("sendSub").textContent = ask ? "Send order on WhatsApp" : "";
  $("copyRow").hidden = ask && !went;
  $("coSub").textContent = step === 1 ? s.items + (s.items === 1 ? " item" : " items") : step === 3 && id ? "Order ID " + id : "";
  $("ctaL").innerHTML = (step <= 2 || ask) && b.amount ? '<small>' + (b.payLater ? "To pay, delivery extra" : "To pay") + '</small><b>' + esc(inr(b.amount)) + '</b>' : "";
  $("ctaR").textContent = step === 1 ? "Proceed" : step === 4 ? "Start a new order" : busyNext ? "One moment…" : upi ? "Proceed to pay with UPI" : "Proceed";
  if (step === 3) drawPayStep(t, id, b, upi);
  if (step === 4) drawDone(id, b, upi);
  coStore();
}
function drawPayStep(t, id, b, upi) {
  $("send").href = t && id ? waLink(buildText(id)) : "#";
  $("upiPay").hidden = !(upi && id);
  const cod = COD && payMode() === "cod";
  $("payLater").hidden = upi || !id;
  $("payLaterHd").textContent = cod ? "Cash on delivery" : "Pay by UPI after we send the price";
  $("payLaterTx").textContent = cod ? "You pay cash when the order is delivered. Send the order on WhatsApp now." : "Some items have no price yet. Send the order on WhatsApp now. We reply there with the price, and you pay by UPI then.";
  $("sentNote").hidden = !(id && sent === id);
  $("saveQr").hidden = !(upi && id && PHONE);
  if (upi && id) {
    const link = upiLink(b, id);
    $("payAmt").textContent = inr(b.amount) + (PHONE ? "" : " by UPI");
    $("payFor").textContent = b.payLater ? "This is without delivery charges, which you pay to the delivery partner on receipt." : "";
    $("payId").textContent = UPI.id; $("payName").textContent = UPI.name;
    $("payNow").hidden = !PHONE; $("payLink").hidden = IOS; $("payPick").hidden = !IOS;
    $("payLink").href = link;
    $("payList").innerHTML = IOS ? UPI_APPS.map(([n, a]) => '<a href="' + esc(a + link.slice(link.indexOf("?"))) + '">' + esc(n) + '</a>').join("") + '<button type="button">Another app</button>' : "";
    drawTip();
    if ($("qr").dataset.link !== link) {
      $("qr").dataset.link = link; qrFile = null;
      if (typeof qrcode === "function") { $("qr").innerHTML = qrSvg(link); if (PHONE) qrPicture("Pay " + inr(b.amount) + " to " + SHOP.name, "Order " + id + "  |  UPI ID " + UPI.id); }
      else { $("qr").dataset.link = ""; $("qr").innerHTML = '<p class="note">' + (qrTries < 2 ? "Drawing the QR code…" : "The QR code could not load. Please pay to the UPI ID.") + '</p>'; qrFetch(); }
    }
  }
}
/* js/qrcode.js is normally here already; after a reload on this screen, or on a weak network, it is asked for again */
let qrTries = 0;
function qrFetch() {
  if (qrTries >= 2) return;
  const s = document.createElement("script"), next = () => { if (step === 3) drawCta(); };
  qrTries++; s.src = "js/qrcode.js"; s.onload = next; s.onerror = next; document.body.appendChild(s);
}
/* iPhone only: the apps under "Pay with UPI", each with its own link. A upi:// link would open whichever app the
   iPhone picks, sometimes WhatsApp, and a web page cannot see which apps are there. */
const UPI_APPS = [["PhonePe", "phonepe://pay"], ["Google Pay", "gpay://upi/pay"], ["Paytm", "paytmmp://pay"], ["BHIM", "bhim://upi/pay"], ["CRED", "credpay://upi/pay"]];
/* what to do when the app does not open or refuses: after the tap, and from the start where that is likely */
function drawTip() {
  const amt = bill().amount, on = PHONE && (tapped || INAPP || amt > UPI.linkMax);
  $("payTip").hidden = !on;
  $("payTip").textContent = on ? "If the app does not open or refuses, pay " + inr(amt) + " to the UPI ID below." : "";
}
/* the customer goes to pay: "I have paid" turns green at once */
function goesToPay() { paying = curId(); went = true; $("send").classList.remove("quiet"); $("copyRow").hidden = false; coStore(); }
function payTapped() { tapped = true; goesToPay(); setTimeout(() => { if (step === 3) drawTip(); }, 2500); }
$("payLink").addEventListener("click", payTapped);
$("payList").addEventListener("click", e => { if (e.target.closest("a")) payTapped(); else if (e.target.closest("button")) $("copyUpi").click(); });   // "Another app": the UPI ID is copied, to be paid from that app
$("payPick").addEventListener("click", () => { const on = $("payApps").hidden; $("payApps").hidden = !on; $("payPick").setAttribute("aria-expanded", String(on)); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") return; if (went && step === 3) drawCta(); tellPaid(); });
/* UPI QR code laid out around the shop's almond. ALMOND_EDGE is the outline of the almond and its
   leaf with a small margin; the squares of the code that would touch it are left out, so the code
   runs around the almond and nothing is pasted over it. The code uses error correction H, which
   rebuilds up to 14 of the 43 or 44 code words in each block; at 38% of the code's height the
   almond takes 7 at most (checked on 120 orders). Keep it at 38% or less, keep the squares dark
   and the three corner squares unrounded: tested scanners read those best. */
const ALMOND_EDGE = [[-1,84],[3,91],[9,97],[16,101],[23,103],[31,103],[39,101],[55,91],[68,74],[76,53],[78,31],[76,20],[73,14],[67,12],[57,12],[44,17],[31,24],[29,13],[23,4],[11,-2],[3,-3],[-2,-2],[-3,1],[-2,9],[2,21],[10,28],[20,31],[7,45],[-1,59],[-3,72]];
const QR_ALMOND = 0.38;
function qrSvg(link) {
  const q = qrcode(0, "H"); q.addData(link); q.make();
  const n = q.getModuleCount(), m = 4, W = n + 2 * m, k = n * QR_ALMOND / 100, x0 = (n - 75.3 * k) / 2, y0 = (n - 100 * k) / 2;
  const P = ALMOND_EDGE.map(([x, y]) => [x0 + x * k, y0 + y * k]);
  const inside = (x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
  const T = [.12, .5, .88], dark = [];
  for (let r = 0; r < n; r++) { dark.push([]); for (let c = 0; c < n; c++) dark[r].push(q.isDark(r, c) && !T.some(a => T.some(b => inside(c + a, r + b)))); }
  const on = (r, c) => r >= 0 && c >= 0 && r < n && c < n && dark[r][c], corner = (r, c) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7);
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (on(r, c)) {   // free ends of the squares are slightly rounded
    const x = c + m, y = r + m, R = corner(r, c) ? 0 : .25, u = on(r - 1, c), b = on(r + 1, c), l = on(r, c - 1), e = on(r, c + 1);
    const p = u || l ? 0 : R, s = u || e ? 0 : R, t = b || e ? 0 : R, v = b || l ? 0 : R;
    d += "M" + (x + p) + " " + y + "H" + (x + 1 - s) + (s ? "q.25 0 .25 .25" : "") + "V" + (y + 1 - t) + (t ? "q0 .25-.25 .25" : "") + "H" + (x + v) + (v ? "q-.25 0-.25-.25" : "") + "V" + (y + p) + (p ? "q0-.25 .25-.25" : "") + "z";
  }
  const f = v => Math.round(v * 100) / 100;
  return '<svg viewBox="0 0 ' + W + ' ' + W + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="' + W + '" height="' + W + '" fill="#fff"/><path d="' + d + '" fill="#241d16"/>' +
    '<svg x="' + f(x0 + m) + '" y="' + f(y0 + m) + '" width="' + f(75.3 * k) + '" height="' + f(100 * k) + '" viewBox="0 0 75.3 100">' + ALMOND + '</svg></svg>';
}
/* "Save QR picture": the picture is made as soon as the code is shown, because an iPhone opens its share sheet only straight from a tap */
let qrFile = null;
function qrPicture(line1, line2) {
  const link = $("qr").dataset.link, S = 960, im = new Image();
  im.onload = () => {
    if ($("qr").dataset.link !== link) return;
    try {
      const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = S; c.height = S + 130;
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, S, S);
      g.textAlign = "center"; g.fillStyle = "#2d261f"; g.font = "700 40px system-ui,-apple-system,Roboto,sans-serif"; g.fillText(line1, S / 2, S + 34, S - 60);
      g.font = "400 28px system-ui,-apple-system,Roboto,sans-serif"; g.fillText(line2, S / 2, S + 84, S - 60);
      c.toBlob(b => { if (b && $("qr").dataset.link === link) qrFile = b; }, "image/png");
    } catch (e) {}
  };
  im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent($("qr").innerHTML.replace("<svg ", '<svg width="' + S + '" height="' + S + '" '));
}
$("saveQr").addEventListener("click", async () => {
  const name = "Rama-Sai-Traders-" + (curId() || "UPI") + ".png", shot = "Please take a screenshot of the QR code instead, then open it from the scan screen of your UPI app.";
  if (!qrFile) { $("msg").textContent = shot; return; }
  goesToPay();
  try {
    const file = typeof File === "function" ? new File([qrFile], name, { type: "image/png" }) : null;
    if (IOS && file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(qrFile); a.download = name; $("co").appendChild(a); a.click(); $("co").removeChild(a); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    $("msg").textContent = "QR picture saved.";
  } catch (e) { if (e && e.name !== "AbortError") $("msg").textContent = shot; }
});
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  const a = document.createElement("textarea"); let ok = false;   // older phones and browsers inside other apps
  a.value = t; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px"; $("co").appendChild(a); a.select(); a.setSelectionRange(0, t.length);
  try { ok = document.execCommand("copy"); } catch (e) {}
  $("co").removeChild(a); return ok;
}
$("copyUpi").addEventListener("click", async () => {
  const ok = await copyText(UPI.id), b = $("copyUpi"); goesToPay();
  $("msg").textContent = ok ? "UPI ID copied." : "Copy is not allowed here. Press and hold the UPI ID to copy it.";
  if (ok) { b.textContent = "Copied"; setTimeout(() => { b.textContent = "Copy"; }, 2500); }
  b.focus({ preventScroll: true });
});
function drawDone(id, b, upi) {
  const f = form();
  $("doneHead").textContent = "Thank you" + (f.payName ? ", " + f.payName.split(/\s+/)[0] : "") + "!";
  $("doneId").innerHTML = id ? 'Your order ID <b>' + esc(id) + '</b>' : "";
  /* "I have paid" was tapped without opening a UPI app, copying the UPI ID or saving the QR code: a way back to the payment */
  $("payAgain").hidden = !(id && upi && paying !== id); $("payAgain").textContent = "Not paid yet? Pay " + inr(b.amount);
  drawGift();
}
$("payAgain").addEventListener("click", () => goStep(3));
function drawGift() {   // the coupon for the next order, when the shop gives one: the code and Copy; everything else is under the terms
  const g = savedOid().gift;
  $("gift").hidden = !g; if (!g) return;
  const rules = [inr(g.value) + " off one order of " + inr(g.min) + " and above.", "Valid from tomorrow until " + dayShown(g.until) + ".",
    couponFor() === "any" ? "Works once, for you or for someone you give it to." : "Works once, with the mobile number of this order.", "Only one offer can be used on an order.", "The code is saved on this phone and is also in your WhatsApp message."];
  $("gift").innerHTML = '<h4 class="ch">A thank you for your next order</h4><div class="ocard"><div class="otop"><span class="ostub"><b>' + esc(inr(g.value)) + '</b>off</span><div class="otx"><span class="ocode">' + esc(g.code) + '</span></div><button type="button" id="giftCopy">Copy</button></div>' +
    '<div class="ofoot"><button type="button" id="giftTc" aria-expanded="false" aria-controls="giftBox"><span>Terms and conditions</span>' + CHEV + '</button></div><div class="obox" id="giftBox" hidden><ul>' + rules.map(t => '<li>' + esc(t) + '</li>').join("") + '</ul></div></div>';
}
$("gift").addEventListener("click", async e => {
  const t = e.target.closest("#giftTc"), b = e.target.closest("#giftCopy"), g = savedOid().gift;
  if (t) { const open = $("giftBox").hidden; $("giftBox").hidden = !open; t.setAttribute("aria-expanded", String(open)); if (open) $("gift").scrollIntoView({ block: "nearest" }); }
  if (b && g && await copyText(g.code)) b.textContent = "Copied";
});
function newOrder() { endOrder(); closeCo(); drawBar(); window.scrollTo(0, 0); }   // the button on the Done screen
let busyNext = false, doneAt = 0;   // doneAt: when the Done screen came up
$("coNext").addEventListener("click", async () => {
  if (step === 1) { goStep(2); return; }
  if (step === 4) { if (Date.now() - doneAt > 700) newOrder(); return; }   // the second tap of a double tap on "I have paid" lands here
  if (step !== 2 || busyNext) return;
  if (!guard()) return;
  saSaveNow();
  if (curId()) { goStep(3); return; }
  busyNext = true; stopText = ""; $("coNext").setAttribute("aria-busy", "true"); $("ctaR").textContent = "One moment…";
  await orderId();
  busyNext = false; $("coNext").removeAttribute("aria-busy");
  if (step === 2 && curId()) goStep(3); else drawCta();   // still on this step, and nothing was changed while waiting
  if (stopText) $("msg").textContent = stopText;
});
$("coBack").addEventListener("click", backStep);
document.querySelector("[data-coshop]").addEventListener("click", closeCo);

/* open / close */
let lastFocus = null;
const VEILS = ["optVeil", "revVeil", "picVeil"], hist = {};   // hist: true while that sheet has its own history entry (Android back closes it)
function pushSheet(id) { if (hist[id]) return; try { history.pushState({ rstSheet: id, d: Object.values(hist).filter(Boolean).length + 1 }, ""); hist[id] = true; } catch (e) {} }
function behind(id) {   // the page behind the open sheet: no Tab stops, not read out ("" = nothing open)
  for (const el of Array.from(document.body.children)) {
    if (el.id === "co" || el.tagName === "SCRIPT" || el.tagName === "svg") continue;
    if (id && el.id !== id) { el.setAttribute("inert", ""); el.setAttribute("aria-hidden", "true"); } else { el.removeAttribute("inert"); el.removeAttribute("aria-hidden"); }
  }
}
function show(id) { lastFocus = document.activeElement; $(id).hidden = false; document.body.classList.add("lock"); behind(id); $(id).firstElementChild.scrollTop = 0; const b = $(id).querySelector("[data-close]"); if (b) b.focus({ preventScroll: true }); pushSheet(id); }
function hide(id) {
  if (hist[id]) { hist[id] = false; history.back(); }
  $(id).hidden = true; document.body.classList.remove("lock"); behind("");
  const f = lastFocus && document.contains(lastFocus) && lastFocus !== document.body ? lastFocus : id === "optVeil" ? document.querySelector('.card[data-p="' + openP + '"] .foot [data-act]') : document.querySelector("#tst [data-review]");
  if (f) f.focus({ preventScroll: true });
}

/* changing quantities */
function bump(key, d) {
  if (!OPT[key] || (d > 0 && OPT[key].o.out)) return;
  const n = (cart[key] || 0) + d;
  if (n > 0) cart[key] = Math.min(n, 99); else delete cart[key];
  save(); refreshCard(OPT[key].p); drawBar();
  if (!$("optVeil").hidden) drawOpt();
  if (step) { if (step >= 3) setStep(1); else drawCart(); }
}

document.addEventListener("click", e => {
  const r = e.target.closest("[data-review],[data-rate],[data-pic],[data-more],#askNo");
  if (r) {
    if (r.id === "askNo") askDone();
    else if (r.dataset.pic) { if (photos[r.dataset.pic]) openPhoto(r.dataset.pic); }
    else if (r.hasAttribute("data-more")) { r.previousElementSibling.classList.remove("cut"); r.parentNode.removeChild(r); }
    else { if (r.closest("#ask")) askDone(); openReview(Number(r.dataset.rate) || 0); }
    return;
  }
  const t = e.target.closest("[data-tab],[data-act],[data-close]");
  if (!t) { if (e.target.classList.contains("veil")) hide(e.target.id); return; }
  if (t.dataset.tab && PAGE) {
    if (!SHOWN.some(c => c.id === t.dataset.tab)) return;   // the link opens the other page
    e.preventDefault(); if ($("q").value) { $("q").value = ""; drawGrid(); } toSection(t.dataset.tab); return;
  }
  if (t.dataset.tab) { tab = t.dataset.tab; $("q").value = ""; redraw($("tabs"), drawTabs); drawGrid(); const y = $("main").getBoundingClientRect().top + window.scrollY - document.querySelector(".top").offsetHeight; if (window.scrollY > y) window.scrollTo(0, y); return; }
  if (t.hasAttribute("data-close")) { hide(t.closest(".veil").id); return; }
  const act = t.dataset.act, cardEl = t.closest(".card"), p = cardEl ? PRODUCTS[cardEl.dataset.p] : null;
  if (act.startsWith("k:")) return bump(act.slice(2, -1), act.endsWith("+") ? 1 : -1);
  if (!p) return;
  if (act === "open" || act === "sheet+" || act === "sheet-") return openOpt(p.i);
  if (act === "one+" || act === "one-") return bump(p.opts[0].key, act.endsWith("+") ? 1 : -1);
});
const openVeil = () => VEILS.find(id => !$(id).hidden);
document.addEventListener("keydown", e => {
  const id = openVeil(); if (e.key !== "Tab" || !id) return;
  const box = $(id).firstElementChild, a = document.activeElement;
  const f = Array.from(box.querySelectorAll("button,input,textarea,a[href]")).filter(x => x.offsetParent && !(x.type === "radio" && x.name && !x.checked && box.querySelector('input[name="' + x.name + '"]:checked'))), first = f[0], last = f[f.length - 1];
  if (e.shiftKey ? a === first || !box.contains(a) : a === last || !box.contains(a)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
});
document.addEventListener("keydown", e => { if (e.key === "Escape") { const id = openVeil(); if (id) hide(id); else if (step) backStep(); } });
function openPhoto(id) {
  const r = REV.list.find(x => x.id === id); if (!r) return;
  $("picSheet").innerHTML = '<div class="grab" aria-hidden="true"></div><div class="shead"><h3 id="picTitle">Photo from ' + esc(r.n) + '</h3><button class="x" type="button" data-close aria-label="Close">×</button></div><img alt="" src="' + esc(photos[id]) + '">';
  show("picVeil");
}
$("q").addEventListener("input", drawGrid);
$("openCart").addEventListener("click", openCo);

/* option sheet and checkout: Android back button, swipe down to close the sheet, swipe right to go back a step */
window.addEventListener("popstate", () => {
  const st = history.state || {}, cur = st.rstSheet, back = coDepth() < coAt; coAt = coDepth();
  for (const id of VEILS) if (hist[id] && cur !== id) { hist[id] = false; if (!$(id).hidden) hide(id); }
  if (st.rstCo) {
    if (sent && back && st.rstCo < 4) { closeCo(); return; }   // from a sent order straight to the shop, not back through its steps
    if ($("co").hidden) { if (!Object.keys(cart).length) return; showCo(true); step = 0; }   // the browser's Forward button
    const got = setStep(st.rstCo); if (got !== st.rstCo) { try { history.replaceState({ rstCo: got, d: st.d || st.rstCo }, ""); } catch (e) {} }
  } else if (!$("co").hidden) hideCo();
});
(() => {   // swipe right on a checkout step goes back one step (rows that scroll sideways are left alone)
  const co = $("co"); let x0 = 0, y0 = 0, on = false;
  co.addEventListener("touchstart", e => { on = e.touches.length === 1 && !e.target.closest(".arow,.mapwrap,input,textarea") && e.touches[0].clientX > 24; if (on) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
  co.addEventListener("touchend", e => { if (!on) return; on = false; const t = e.changedTouches[0], dx = t.clientX - x0, dy = Math.abs(t.clientY - y0); if (dx > 80 && dx > dy * 2) backStep(); }, { passive: true });
  co.addEventListener("touchcancel", () => { on = false; }, { passive: true });
})();
function swipeClose(sheetId, veilId) {
  const sh = $(sheetId); let y0 = 0, dy = 0, t0 = 0, on = false, drag = false;
  sh.addEventListener("touchstart", e => {
    on = false; drag = false; dy = 0;
    if (e.touches.length !== 1 || sh.scrollTop > 0) return;
    if (e.target.closest("input:not([type=radio]),textarea")) return;
    on = true; y0 = e.touches[0].clientY; t0 = Date.now();
  }, { passive: true });
  sh.addEventListener("touchmove", e => {
    if (!on) return;
    dy = e.touches[0].clientY - y0;
    if (!e.cancelable) { if (drag) { drag = false; sh.classList.remove("drag"); sh.style.transform = ""; } on = false; return; }   // the browser has already started scrolling
    if (!drag) { if (dy > 4 && sh.scrollTop <= 0) { drag = true; sh.classList.remove("snap"); sh.classList.add("drag"); } else if (dy < -4) { on = false; return; } else return; }
    e.preventDefault();
    sh.style.transform = "translateY(" + Math.max(0, dy) + "px)";
  }, { passive: false });
  const end = () => {
    if (!on) return; on = false;
    if (!drag) return; drag = false;
    const fast = dy > 40 && dy / Math.max(1, Date.now() - t0) > 0.5;
    if (dy > Math.min(140, sh.offsetHeight * 0.25) || fast) { sh.classList.remove("drag"); sh.classList.add("snap"); sh.style.transform = "translateY(100%)"; setTimeout(() => { sh.classList.remove("snap"); sh.style.transform = ""; hide(veilId); }, 200); return; }
    sh.classList.remove("drag"); sh.classList.add("snap"); sh.style.transform = "";
    setTimeout(() => sh.classList.remove("snap"), 220);
  };
  sh.addEventListener("touchend", end); sh.addEventListener("touchcancel", end);
}
for (const id of VEILS) swipeClose($(id).firstElementChild.id, id);
for (const id of ["cname", "cphone", "caddr", "cmap", "cnote", "bname", "bphone"]) $(id).addEventListener("input", () => { if (tried) check(true); if (id === "cmap") { locOpen = true; drawFar(); } drawCta(); });
for (const id of ["cphone", "bphone"]) $(id).addEventListener("change", () => { const p = cleanPhone($(id).value); if (p) $(id).value = p; });
const mapTyped = () => { const on = document.activeElement === $("cmap"); tidyMap(); if (tried) check(true); drawCta(); drawSaved(); if (on && $("cmap").hidden) $("locEdit").focus({ preventScroll: true }); };
$("cmap").addEventListener("change", mapTyped);
$("cmap").addEventListener("paste", () => setTimeout(mapTyped, 0));
$("cmap").addEventListener("focus", () => $("cmap").select());   // a pasted link takes the place of the old one
$("locEdit").addEventListener("click", () => { locOpen = true; drawFar(); $(who === "other" ? "cpick" : "cloc").focus({ preventScroll: true }); });
/* a box that starts small and grows with the text in it */
function growBox(t) { t.style.height = "auto"; const h = t.scrollHeight + 3; t.style.height = h + "px"; t.style.overflowY = h > 148 ? "auto" : ""; }
const growAll = () => document.querySelectorAll("textarea.grow").forEach(t => { if (t.offsetParent) growBox(t); });
document.querySelectorAll("textarea.grow").forEach(t => t.addEventListener("input", () => growBox(t)));
window.addEventListener("resize", growAll);
document.querySelectorAll('input[name="pay"]').forEach(r => r.addEventListener("change", () => { payTouched = true; drawPay(bill()); drawCta(); }));
/* ================================================================
   1i. SAVED ADDRESSES (no sign-in)
   Kept in localStorage on the customer's own phone only, never sent to the
   sheet or any server. A new phone, another browser or cleared site data
   starts empty. Up to SA_MAX entries. "Me" and "Someone else" each show
   their own. The Delivery screen opens with the last used one chosen; the
   form is open only for a new address, for Edit, and when something in the
   chosen one has to be corrected. The note for the shop belongs to the
   order, so it is not saved with an address.
   ================================================================ */
const SA_KEY = "rst-addr-v1", SA_MAX = 8, SA_FIELDS = ["cmap", "caddr", "cname", "cphone"], KEPT = SA_FIELDS.concat("cnote", "bname", "bphone");   // KEPT: what comes back when the page loads again
let saData = { list: [], last: "" }, saCur = "", saEditing = false;   // saCur: the chosen one, "" while a new one is typed
let saBack = "", saPick = "", saAll = false, saDelArm = 0;   // the one to go back to on Cancel; the name button tapped; the whole list is shown; the timer that runs once Delete was tapped
try { const d = JSON.parse(localStorage.getItem(SA_KEY) || "null"); if (d && Array.isArray(d.list)) saData = { list: d.list.filter(a => a && a.id && a.label).slice(0, SA_MAX), last: String(d.last || ""), by: d.by || null }; } catch (e) {}
const saStore = () => {};   // preview: addresses are not saved
const saGet = id => saData.list.find(a => a.id === id);
const saVals = () => { const o = {}; for (const f of SA_FIELDS) o[f] = $(f).value.trim(); return o; };
saData.list.forEach(a => { a.cphone = cleanPhone(a.cphone || "") || a.cphone; });   // the field shows +91 by itself
const saSame = a => SA_FIELDS.every(f => (a[f] || "") === $(f).value.trim());
const saMine = () => saData.list.filter(a => (a.who || who) === who);   // those saved before "Someone else" existed fit both
const saBest = () => { const m = saMine(); return m.find(a => a.id === saData.last) || m.sort((a, b) => (b.t || 0) - (a.t || 0))[0]; };   // the last used one
function saFill(a) {
  if (a.who && a.who !== who) turnWho(a.who);
  for (const f of SA_FIELDS) $(f).value = a[f] || "";
  stood.cname = $("cname").value.trim(); stood.caddr = $("caddr").value.trim();   // these were accepted when they were saved
  saCur = a.id; saEditing = false; locOpen = false; $("locmsg").textContent = "";
  if (check(false).some(k => SA_FIELDS.includes(k))) saEdit(a);   // for example a place outside the city: the form says what is wrong
  if (tried) check(true);
  drawFar(); drawSaved(); drawCta();
}
/* the name under which the address is saved */
const saSel = () => who === "other" ? "other" : saPick || (saMine().some(a => a.label === "Home") ? "other" : "Home");
const saTaken = l => saMine().find(a => a.label.toLowerCase() === l.toLowerCase() && !(saEditing && a.id === saCur));
function saLabel() {
  if (saSel() !== "other") return saSel();
  const typed = $("saName").value.trim().replace(/\s+/g, " ").slice(0, 24); if (typed) return typed;
  const base = who === "other" && $("cname").value.trim().slice(0, 24) || "Other"; let l = base;
  for (let n = 2; saTaken(l); n++) l = base.slice(0, 22) + " " + n;
  return l;
}
/* the list: one row for each address; the chosen one is opened up */
const lineIcon = n => '<svg aria-hidden="true"><use href="#i-' + n + '"/></svg>';
const saIcon = a => lineIcon(/^home$/i.test(a.label) ? "home" : /^(work|office|shop)$/i.test(a.label) ? "work" : a.who === "other" ? "me" : "pin");
function saRow(a) {
  const on = a.id === saCur, id = esc(a.id), l = esc(a.label), to = [a.cname === a.label ? "" : a.cname, cleanPhone(a.cphone || "") ? phoneText(cleanPhone(a.cphone)).replace(/ /g, "\u00a0") : a.cphone].filter(Boolean).join(", ");
  return '<div class="adr' + (on ? " on" : "") + '"><button type="button" class="adpick" data-ad="pick ' + id + '" aria-pressed="' + on + '"><span class="adico">' + saIcon(a) + '</span><span class="adtx"><b>' + l + '</b><span>' + esc((a.caddr || "").trim().replace(/,?\s*\n\s*/g, ", ")) + '</span>' + (on ? '<span>' + esc(to) + '</span>' : "") + '</span><i class="adtick" aria-hidden="true"></i></button>' +
    (on ? '<div class="adacts"><button type="button" data-ad="edit ' + id + '" aria-label="Edit ' + l + '">Edit</button><button type="button" data-ad="del ' + id + '" class="del' + (saDelArm ? ' arm">Tap again to delete' : '" aria-label="Delete ' + l + '">Delete') + '</button></div>' : "") + '</div>';
}
function drawSaved() {
  const list = saMine(), cur = saGet(saCur), open = !cur || saEditing, other = who === "other";
  $("whereHd").textContent = !open ? "Deliver to" : saEditing ? "Edit " + cur.label : list.length ? "New address" : other ? "Where do they live?" : "Where should we deliver?";
  $("adCancel").hidden = !open || !list.length;
  $("adForm").hidden = !open; $("adList").hidden = open;
  if (!open) {
    const some = saAll || list.length < 5 ? list : list.filter((a, i) => i < 3 || a === cur);
    redraw($("adList"), () => { $("adList").innerHTML = some.map(saRow).join("") + (some.length < list.length ? '<button type="button" class="admore" data-ad="all">Show ' + (list.length - some.length) + ' more</button>' : "") +
      '<div class="adr"><button type="button" class="adpick" data-ad="new"><span class="adico">' + lineIcon("plus") + '</span><span class="adtx solo">Add a new address</span></button></div>'; });
    return;
  }
  const keepIt = saEditing || $("saKeep").checked, sel = saSel(), old = keepIt && saTaken(saLabel());
  $("saveCk").hidden = saEditing; $("saHd").hidden = $("saDone").hidden = !saEditing;
  $("saLabels").hidden = !keepIt || other;   // Home and Work are the customer's own
  document.querySelectorAll("#saLabels [data-sl]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.sl === sel)));
  $("saName").hidden = !keepIt || sel !== "other";
  $("saName").placeholder = other ? "Name, for example Mom’s house" : "Name, for example Shop";
  $("saWarn").textContent = old ? "This takes the place of your saved address “" + old.label + "”." : "";
  growAll();
}
/* "Your details", when the order is for someone else: one line, unless something is missing or "Change" was tapped */
let buyOpen = false;
function drawBuyer() {
  const f = form();
  if (!f.payName || !f.payPhone) buyOpen = true;
  $("buyBox").hidden = !f.other; $("buyForm").hidden = !buyOpen; $("buyTx").hidden = $("buyEdit").hidden = buyOpen;
  $("buyTx").textContent = buyOpen ? "" : f.payName + ", " + f.payShown;
}
$("buyEdit").addEventListener("click", () => { buyOpen = true; drawBuyer(); $("bname").focus(); });
function saEnter() {   // the Delivery screen opened
  saDelArm = 0; $("saMsg").textContent = ""; buyOpen = false;
  if (!saGet(saCur)) { saCur = ""; saEditing = false; }
  if (!saCur && saData.list.length && SA_FIELDS.every(f => !$(f).value.trim())) saFill(saGet(saData.last) || saBest() || saData.list[0]);
  drawFar(); drawSaved(); drawBuyer(); growAll();
}
function saSaveNow() {   // called once the details pass the checks
  const cur = saGet(saCur);
  if (cur ? saEditing : $("saKeep").checked) {
    const twin = !cur && !saPick && !$("saName").value.trim() && saMine().find(saSame);
    if (twin) saCur = twin.id;   // typed again just as it is saved
    else {
      const label = saLabel(), old = saTaken(label), a = cur || old || { id: "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
      Object.assign(a, saVals(), { label, who }); delete a.cnote;
      saData.list = cur ? saData.list.filter(x => x !== old) : [a].concat(saData.list.filter(x => x !== a)).slice(0, SA_MAX);
      saCur = a.id;
    }
  }
  const now = saGet(saCur);
  if (now) { now.t = Date.now(); saData.last = now.id; if (who === "other") saData.by = { n: $("bname").value.trim(), p: $("bphone").value.trim() }; }
  saEditing = false; saPick = ""; $("saName").value = ""; saStore(); drawSaved();
}
function saEdit(a) {   // the form, with the chosen address in it
  saEditing = true;
  saPick = who === "me" && /^(Home|Work)$/.test(a.label) ? a.label : "other";
  $("saName").value = saPick !== "other" || /^Other( \d+)?$/.test(a.label) || a.label === (a.cname || "").slice(0, 24) ? "" : a.label;
}
function saBlank(all) {   // an empty form; the customer's own name and number stay in it
  saCur = ""; saEditing = false; saPick = ""; $("saName").value = ""; $("saKeep").checked = true; locOpen = false; $("locmsg").textContent = ""; hideMap();
  for (const f of all ? SA_FIELDS : ["cmap", "caddr"]) $(f).value = "";
}
const toWhere = () => { $("whereHd").focus({ preventScroll: true }); $("whereHd").scrollIntoView({ block: "nearest" }); };
$("adList").addEventListener("click", e => {
  const b = e.target.closest("[data-ad]"); if (!b) return;
  const act = b.dataset.ad.split(" ")[0], a = saGet(b.dataset.ad.slice(act.length + 1)), arm = act === "del" && !saDelArm;
  $("saMsg").textContent = ""; clearTimeout(saDelArm); saDelArm = 0;
  if (act === "all") { saAll = true; drawSaved(); }
  else if (act === "new") { saBack = saCur; noErrs(); saBlank(who === "other"); drawFar(); drawSaved(); drawCta(); toWhere(); }
  else if (!a) drawSaved();
  else if (act === "pick") saFill(a);
  else if (act === "edit") { saEdit(a); drawSaved(); toWhere(); }
  else if (arm) { saDelArm = setTimeout(() => { saDelArm = 0; drawSaved(); }, 6000); drawSaved(); }
  else {   // Delete, tapped twice
    saData.list = saData.list.filter(x => x !== a); if (saData.last === a.id) saData.last = "";
    saStore(); saBlank(who === "other");
    const next = saBest(); if (next) saFill(next); else { drawFar(); drawSaved(); drawCta(); }
    $("saMsg").textContent = a.label + " was deleted from this phone.";
    toWhere();
  }
});
$("adCancel").addEventListener("click", () => { const a = saGet(saCur) || saGet(saBack) || saBest(); noErrs(); hideMap(); if (a) saFill(a); saEditing = false; drawSaved(); toWhere(); });   // always back to the list, where an address can also be deleted
$("saDone").addEventListener("click", () => { if (!guard(null, SA_FIELDS)) return; saSaveNow(); $("saMsg").textContent = "Your changes are saved."; drawCta(); toWhere(); });
$("saKeep").addEventListener("change", drawSaved);
$("saLabels").addEventListener("click", e => { const b = e.target.closest("[data-sl]"); if (!b) return; saPick = b.dataset.sl; drawSaved(); if (saPick === "other") $("saName").focus(); });
for (const id of ["cname", "saName"]) $(id).addEventListener("input", drawSaved);   // the name to save under may be taken
/* "Who is this order for?" Each choice keeps its own address on this visit, so the customer's own address is never
   sent by mistake with an order for someone else, and nothing typed is lost by changing the choice. */
const whoWas = {};
function drawWho() {
  const other = who === "other";
  document.querySelectorAll("#whoSeg button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.who === who)));
  $("cnameL").textContent = (other ? "Their" : "Your") + " full name"; $("cphoneL").textContent = (other ? "Their" : "Your") + " mobile number";
  $("cloc").hidden = other;   // it would give the place of the customer
  $("cmap").placeholder = other ? "or paste their Google Maps link" : "or paste a Google Maps link";
  for (const [id, own] of [["cname", "name"], ["cphone", "tel"], ["caddr", "street-address"]]) $(id).setAttribute("autocomplete", other ? "off" : own);
  drawBuyer();
}
function turnWho(w) {   // changes the choice; the address fields are filled by the caller
  const v = saVals(); whoWas[who] = saCur || SA_FIELDS.some(f => v[f]) ? { v, cur: saCur, edit: saEditing } : null;
  if (w === "other") {   // the customer's own details, as far as they are known
    const by = saData.by || {}, me = saData.list.find(a => a.who === "me") || {}, n = $("cname").value.trim();
    if (!$("bname").value) { $("bname").value = n || by.n || me.cname || ""; if (!n || n === stood.cname) stood.bname = $("bname").value.trim(); }
    if (!$("bphone").value) $("bphone").value = $("cphone").value.trim() || by.p || me.cphone || "";
  }
  who = w; locRun++; $("cloc").disabled = false;   // a location still on its way is not for this address
  buyOpen = false; saAll = false; saDelArm = 0; hideMap(); drawWho();
}
function setWho(w) {
  if (w === who) return;
  turnWho(w); noErrs(); $("saMsg").textContent = "";
  const was = whoWas[w], a = was ? saGet(was.cur) : saBest();
  if (a && !(was && was.edit)) { saFill(a); return; }
  saBlank(true);
  if (was) for (const f of SA_FIELDS) $(f).value = was.v[f];
  else if (w === "me") { $("cname").value = $("bname").value; $("cphone").value = $("bphone").value; }
  if (a) { saCur = a.id; saEdit(a); }
  drawFar(); drawSaved(); drawCta();
}
$("whoSeg").addEventListener("click", e => { const b = e.target.closest("[data-who]"); if (b) setWho(b.dataset.who); });
drawWho(); drawSaved();
/* "Choose on map": for an address where the customer is not. The map is OpenStreetMap, drawn by js/leaflet
   (loaded only when the map is opened); the search is OpenStreetMap's Nominatim, asked only when Search is tapped, as
   its rules require. The place goes into the same field as a Google Maps link. Without a network answer the
   customer can still paste a link. */
let map = null, mapAsk = null;
function hideMap() { $("mapBox").hidden = true; $("cpick").setAttribute("aria-expanded", "false"); }
function setPlace(u) {   // a place from the map or from the phone; the keyboard's place moves along, but not away from a field that is being typed in
  const a = document.activeElement, here = !a || a === document.body || $("locWay").contains(a) || $("mapBox").contains(a) || a === $("cmap");
  $("cmap").value = u; locOpen = false; $("locmsg").textContent = "";
  drawFar(); if (tried) check(true); drawCta(); drawSaved();
  if (here) $($("locSet").hidden ? "cpick" : "locEdit").focus({ preventScroll: true });
}
function needLeaflet() {
  return mapAsk = mapAsk || new Promise((ok, no) => {
    const c = document.createElement("link"); c.rel = "stylesheet"; c.href = "js/leaflet/leaflet.css"; document.head.appendChild(c);
    const j = document.createElement("script"); j.src = "js/leaflet/leaflet.js"; j.onload = ok; j.onerror = () => { mapAsk = null; c.remove(); j.remove(); no(); }; document.body.appendChild(j);
  });
}
$("cpick").addEventListener("click", async () => {
  if (!$("mapBox").hidden) { hideMap(); return; }
  $("mapBox").hidden = false; $("cpick").setAttribute("aria-expanded", "true"); $("mapMsg").textContent = "";
  try { await needLeaflet(); } catch (e) { $("mapMsg").textContent = "The map did not open. Try again, or paste a Google Maps link."; return; }
  if (!map) {
    map = L.map("map", { zoomControl: true, scrollWheelZoom: "center", touchZoom: "center", doubleClickZoom: "center" });
    map.attributionControl.setPrefix("");
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' })
      .on("tileerror", () => { if (!$("mapMsg").textContent) $("mapMsg").textContent = "Parts of the map did not load. You can also paste a Google Maps link."; }).addTo(map);
  }
  map.invalidateSize();
  const v = $("cmap").value.trim(), p = isMapLink(v) && kmAway(v) <= DELIVERY.farKm ? mapPoint(v) : null;
  map.setView(p || DELIVERY.centre, p ? 17 : 13, { animate: false });
});
let mapRun = 0;
async function findPlace() {
  const q = $("mapQ").value.trim(); if (!q || !map) return;
  const run = ++mapRun, c = DELIVERY.centre, d = DELIVERY.farKm / 111;
  $("mapRes").innerHTML = ""; $("mapMsg").textContent = "Searching…"; $("mapGo").disabled = true;
  let list = null;
  try {
    const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&bounded=1&viewbox=" + [c[1] - d, c[0] + d, c[1] + d, c[0] - d].map(x => x.toFixed(4)).join(",") + "&q=" + encodeURIComponent(q));
    if (r.ok) list = await r.json();
  } catch (e) {}
  $("mapGo").disabled = false;
  if (run !== mapRun) return;
  if (!Array.isArray(list)) { $("mapMsg").textContent = "The search did not answer. Move the map by hand, or paste a Google Maps link."; return; }
  if (!list.length) { $("mapMsg").textContent = "Nothing found in " + DELIVERY.city + " for this. Try only the area or a well-known place nearby, then move the map."; return; }
  const go = x => { map.setView([Number(x.lat), Number(x.lon)], 17, { animate: false }); $("mapRes").innerHTML = ""; $("mapMsg").textContent = ""; };
  if (list.length === 1) { go(list[0]); return; }
  $("mapMsg").textContent = "Choose the nearest one:";
  for (const x of list) { const b = document.createElement("button"); b.type = "button"; b.textContent = String(x.display_name || "").split(", ").slice(0, 4).join(", "); b.addEventListener("click", () => go(x)); $("mapRes").appendChild(b); }
}
$("mapGo").addEventListener("click", findPlace);
$("mapQ").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); findPlace(); } });
$("mapUse").addEventListener("click", () => {
  if (!map) return;
  if (map.getZoom() < 16) { map.setZoom(16, { animate: false }); $("mapMsg").textContent = "Place the pin on the house, then tap the button again."; $("mapMsg").scrollIntoView({ block: "center" }); return; }
  const c = map.getCenter();
  locRun++; $("cloc").disabled = false;
  hideMap(); setPlace(mapUrl(c.lat, c.lng));
});
/* "Use my location". iPhone needs more care than Android: Safari, Chrome on iPhone and the
   browsers built into other apps can wait for ever, or fail with no reason given. So the
   request is retried once with a quicker, less exact reading, a safety timer always gives
   the button back with a message, and every failure says what to do next. */
function locFailText(code) {
  if (INAPP) return "This app's browser does not share your location. Tap Choose on map instead.";
  if (code === 1) {
    if (IOS) {
      const app = /CriOS/.test(UA) ? "Chrome" : /FxiOS/.test(UA) ? "Firefox" : /EdgiOS/.test(UA) ? "Edge" : "Safari Websites";
      return "Location is off for this page. Tap Choose on map, or turn it on in Settings > Privacy & Security > Location Services > " + app + ".";
    }
    return "Location is not allowed for this site. Tap Choose on map, or allow it in your browser.";
  }
  if (code === 9) return "Your phone did not give the location. Try again, or tap Choose on map.";
  return "Could not get your location. Try again, or tap Choose on map.";
}
let locRun = 0;
$("cloc").addEventListener("click", () => {
  const btn = $("cloc"), msg = $("locmsg");
  if (!navigator.geolocation || !window.isSecureContext) { msg.textContent = "This browser cannot share your location. Tap Choose on map instead."; return; }
  const run = ++locRun; let open = true;
  btn.disabled = true; msg.textContent = "Finding your location…";
  const finish = text => { if (run !== locRun) return; open = false; clearTimeout(guard); btn.disabled = false; msg.textContent = text; };
  const guard = setTimeout(() => { if (open) finish(locFailText(9)); }, 25000);   // the browser never answered
  const got = pos => {   // a late answer after the safety timer still counts, unless the button was tapped again
    if (run !== locRun) return;
    const { latitude: la, longitude: lo } = pos.coords;
    finish(""); setPlace(mapUrl(la, lo));
  };
  const ask = exact => navigator.geolocation.getCurrentPosition(got, err => {
    if (run !== locRun || !open) return;
    if (exact && err.code !== 1) return ask(false);   // GPS timed out or failed: try a quicker reading once
    finish(locFailText(err.code));
  }, exact ? { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 } : { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  try { ask(true); } catch (e) { finish(locFailText(2)); }   // called straight from the tap, as iPhone expects
});
let pmsgCart = "";   // the cart that the line under the code box was written for
function setPmsg(t, cls) { if ($("pmsg").textContent !== t) $("pmsg").textContent = t; $("pmsg").className = "pmsg" + (cls ? " " + cls : ""); pmsgCart = JSON.stringify(cart); }
let termsOpen = "", offerSaid = "";   // the offer whose terms are open; the last thing read out about the chosen offer
const CHEV = '<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
function offerNote(x, s, fit, chosen) {   // the line at the foot of an offer
  if (couponSays(x)) return couponSays(x);
  if (fit.need) return "Not applicable yet: add " + inr(fit.need) + " more" + (chosen ? " and it applies by itself" : "");
  if (x.type === "freedelivery") return chosen ? "Applied. Delivery is free" : !s.onReq && s.total >= DELIVERY.freeFrom ? "This order already has free delivery" : "Makes delivery free on this order";
  if (s.onReq) return (chosen ? "Applied. " : "") + "The discount is worked out once we send you the prices";
  return chosen ? "Applied. You save " + inr(fit.off) + (x.mine && couponFor() === "phone" && !form().payPhone ? ", if you order with the mobile number that this code was given to" : "") : "Saves " + inr(fit.off) + " on this order";
}
function drawOffers() {
  const s = summary(), list = livePromos.filter(x => x.show !== false || promo && promo.code === x.code);
  if (promo && !list.some(x => x.code === promo.code)) list.push(promo);
  $("pcodeBox").hidden = !livePromos.some(x => x.show === false) && !fromSheet.loyalty;
  redraw($("offers"), () => { $("offers").innerHTML = list.map(x => {
    const chosen = !!promo && promo.code === x.code, fit = offerFit(x, s), on = chosen && !fit.need, code = esc(x.code), open = termsOpen === x.code, id = code.replace(/\W/g, "");
    return '<div class="ocard' + (on ? ' on' : fit.need || couponSays(x) ? ' no' : '') + '"><div class="otop"><span class="ostub">' + (x.type === "percent" ? '<b>' + x.value + '%</b>off' : x.type === "flat" ? '<b>' + esc(inr(x.value)) + '</b>off' : TRUCK + 'Free delivery') + '</span>' +
      '<div class="otx"><span class="ocode">' + code + '</span><span class="olab">' + esc(x.label || "") + '</span></div>' +
      '<button type="button" data-offer="' + code + '" aria-label="' + (on ? "Remove code " : "Apply code ") + code + '" aria-describedby="os-' + id + '">' + (asking === x.code ? "Checking…" : on ? "Remove" : "Apply") + '</button></div>' +
      '<div class="ofoot"><span class="ost" id="os-' + id + '">' + esc(offerNote(x, s, fit, chosen)) + '</span><button type="button" data-terms="' + code + '" aria-label="Terms and conditions of ' + code + '" aria-expanded="' + open + '" aria-controls="ot-' + id + '"><b>T&amp;C</b><i>Terms and conditions</i>' + CHEV + '</button></div>' +
      '<div class="obox" id="ot-' + id + '"' + (open ? '' : ' hidden') + '><b>Terms and conditions</b><ul>' + offerRules(x).map(t => '<li>' + esc(t) + '</li>').join("") + '</ul></div></div>'; }).join(""); });
  const say = promo ? promo.code + ": " + offerNote(promo, s, offerFit(promo, s), true) + "." : "";
  if (say !== offerSaid) { offerSaid = say; $("osay").textContent = say; }
}
function pointTo(code) {   // draws the eye to the line at the foot of an offer
  const b = Array.from($("offers").querySelectorAll("[data-offer]")).find(x => x.dataset.offer === code), card = b && b.closest(".ocard");
  if (card) { card.querySelector(".ofoot").classList.add("ping"); card.scrollIntoView({ block: "nearest" }); }
}
let codeRun = 0, asking = "";   // asking: the coupon that the customer has just applied and the sheet is being asked about
function applyPromo(p) { codeRun++; asking = ""; promo = p; drawBill(); if (offerFit(p, summary()).need) pointTo(p.code); }
function clearPromo() { codeRun++; asking = ""; promo = null; setPmsg(""); drawBill(); }
function applyTyped(p) {
  applyPromo(p); $("pcode").value = "";   // from here on the code is one of the offers above
  const need = offerFit(p, summary()).need;
  setPmsg(p.code + (need ? " is not applicable yet: add " + inr(need) + " more." : " is applied."), need ? "wait" : "ok");
}
function refuseCoupon(code, why) {   // the reason stands on the offer itself
  if (promo && promo.code === code) promo = null;
  drawBill(); if (findPromo(code)) { pointTo(code); $("osay").textContent = code + ": " + why; }
}
/* A coupon from an earlier order comes off the bill only after the sheet has said that it can still be used. A good answer
   counts for five minutes. Without an answer, a coupon kept on this phone is taken; "Proceed to pay" asks again. */
async function applyCoupon(code, typed) {
  const run = ++codeRun, last = heard[code];
  let a = last && !last.why && Date.now() - last.t < 5 * 60000 ? last : null;
  if (!a && !TEST) {
    asking = code; if (typed) setPmsg("Checking the code…"); drawOffers();
    a = await askCoupon(code);
    if (run !== codeRun) return;   // another offer was picked in the meantime
    asking = "";
  }
  if (step > 2 || busyNext) { setPmsg(""); drawOffers(); return; }   // the order has gone to the sheet with the amount that was shown
  const p = findPromo(code), why = a && a.why ? a.text : p ? "" : a ? couponText(Object.assign({ why: "date" }, ownCoupon(code))) : TEST ? "Test mode does not check coupons." : "The code could not be checked. Please try again.";
  if (!why) { if (typed) applyTyped(p); else applyPromo(p); }
  else { refuseCoupon(code, why); if (typed) setPmsg(why, a && !/^(used|none|phone)$/.test(a.why) ? "wait" : "bad"); }
}
function checkCoupons() {   // when the cart opens: a coupon that somebody else has used meanwhile must not look usable
  if (TEST) return;
  coupons.filter(c => !c.used && isLive(couponOffer(c)) && !(heard[c.code] && !heard[c.code].why && Date.now() - heard[c.code].t < 5 * 60000)).forEach(async c => {
    const was = JSON.stringify(livePromos), a = await askCoupon(c.code), on = !!promo && promo.code === c.code;
    if (!a || step !== 1) return;   // after the cart, "Proceed to pay" asks again
    if (a.why && on) refuseCoupon(c.code, a.text);
    else if (a.why || JSON.stringify(livePromos) !== was) { if (on) promo = findPromo(c.code) || promo; drawBill(); }
  });
}
$("offers").addEventListener("click", e => {
  const t = e.target.closest("[data-terms]"), b = e.target.closest("[data-offer]");
  if (t) { termsOpen = termsOpen === t.dataset.terms ? "" : t.dataset.terms; drawOffers(); return; }
  if (!b || b.dataset.offer === asking) return;
  const same = promo && promo.code === b.dataset.offer, p = findPromo(b.dataset.offer) || (same ? promo : null); if (!p) return;
  setPmsg("");
  if (same && !offerFit(p, summary()).need) clearPromo(); else if (p.mine) applyCoupon(p.code); else applyPromo(p);
});
$("papply").addEventListener("click", () => {
  const code = $("pcode").value.replace(/\s/g, "").toUpperCase(), p = findPromo(code), own = ownCoupon(code);
  if (!code) { setPmsg("Type a code first.", "bad"); return; }
  if (!p && own) { setPmsg(couponText(Object.assign({ why: "date" }, own)), today > own.until ? "bad" : "wait"); return; }   // kept on this phone, but it has not started yet or has ended
  if (!p && !/^[A-Z0-9]{6,12}$/.test(code)) { setPmsg(COUPON_WHY.none, "bad"); return; }
  if (!p || p.mine) { if (code !== asking) applyCoupon(code, true); return; }
  applyTyped(p);
});
$("pcode").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("papply").click(); } });
let busy = false;
$("send").addEventListener("click", e => {
  const id = curId();
  if (!id || !guard(e)) { e.preventDefault(); if (!id) setStep(2); return; }
  const b = bill(), f = form();
  $("send").href = waLink(buildText(id));   // the tap opens WhatsApp with the order; this page moves on to Done
  const first = sent !== id; sent = id; tapped = false;   // "paying" stays, for the Done screen
  keep.set(SENT_KEY, JSON.stringify(cart));
  if (!TEST) {
    if (first) keep.set(LAST_KEY, JSON.stringify({ id, t: Date.now(), name: f.payName, phone: f.payPhone }));
    if (promo && promo.mine) dropCoupon(promo.code);
    if (savedOid().gift) addCoupon(savedOid().gift);
    paidNote(id, b);
  }
  doneAt = Date.now(); goStep(4);
});
$("copy").addEventListener("click", async () => {
  if (!guard() || busy) return;
  busy = true; $("msg").textContent = "Getting your order ID…";
  const idP = orderId(), textP = idP.then(id => buildText(id));
  let ok = false;
  try {   // a promise in ClipboardItem keeps Safari's permission while the ID loads
    if (window.ClipboardItem && navigator.clipboard.write) { await navigator.clipboard.write([new ClipboardItem({ "text/plain": textP.then(t => new Blob([t], { type: "text/plain" })) })]); ok = true; }
  } catch (err) {}
  if (!ok) ok = await copyText(await textP);
  await idP; drawCta(); busy = false;
  $("msg").textContent = ok ? "Order copied. Paste it in a WhatsApp chat with " + SHOP.phoneShown + "." : "Copy is not allowed here. Use Send order on WhatsApp instead.";
});
let armed = false;
$("clear").addEventListener("click", () => {
  const arm = on => { armed = on; $("clear").textContent = on ? "Tap again to clear" : "Clear cart"; $("clear").classList.toggle("arm", on); };
  if (!armed) { arm(true); setTimeout(() => arm(false), 3000); return; }
  arm(false);
  cart = {}; save(); sent = ""; paying = ""; went = tapped = false; tabStore.del(OID_KEY); drawGrid(); drawBar(); closeCo();
});

/* Page loaded again in the same tab: put back the details typed and the promo, and reopen the
   checkout at the step where it was. A cart that was already sent on WhatsApp comes back only with
   its own Done or Payment screen; otherwise the shop starts with an empty cart, so the same order
   is not placed twice by mistake. */
(() => {
  const st = history.state || {}, back = st.d || st.rstCo || (st.rstSheet || st.rstCart ? 1 : 0); let s = null;
  try { s = JSON.parse(tabStore.get(CO_KEY) || "null"); } catch (e) {}
  if (!s || !s.f || Date.now() - s.t > 12 * 3600e3) s = null;
  if (s) {
    for (const k of KEPT) $(k).value = String(s.f[k] || "");
    who = s.who === "other" ? "other" : "me"; drawWho();
    saCur = saGet(s.sa) ? s.sa : ""; if (saCur && !saSame(saGet(saCur))) saEdit(saGet(saCur));
    sent = String(s.sent || ""); paying = typeof s.paying === "string" ? s.paying : ""; went = s.went === true; tapped = s.tapped === true;
    promo = s.promo && (findPromo(s.promo) || s.own) || null;
  }
  if (!(sent && s.step >= 3 && curId() === sent)) {   // no sent order to show again
    let was = null; try { was = localStorage.getItem(SENT_KEY); } catch (e) {}
    if (was && was === JSON.stringify(cart)) { cart = {}; save(); promo = null; $("cnote").value = ""; tabStore.del(OID_KEY); }
    sent = ""; keep.del(SENT_KEY);
  }
  setReviews(fromSheet.reviews); drawTicker(); drawTabs(); drawGrid(); drawBar(); drawReviews(); drawAsk(); tellPaid();
  const want = s && Object.keys(cart).length ? s.step : 0;
  if (want && (st.rstCo || want >= 3)) {
    showCo(true); step = 0;
    if (!st.rstCo) for (let k = 1; k <= want; k++) coPush(k);
    const got = setStep(want); try { history.replaceState({ rstCo: got, d: coDepth() || want }, ""); } catch (e) {} coAt = coDepth();
    if (got === 1) checkCoupons();
    drawFar();
  } else if (back) { try { history.go(-back); } catch (e) {} }   // entries left over from before the reload
  else if (location.hash === "#review") { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} openReview(0); }   // the link the shop sends to a customer
})();

/* a link to a part of a category page, for example dry-fruits#nuts; after Back or a reload the phone returns to its own place */
if (PAGE && SHOWN.some(c => "#" + c.id === location.hash)) {
  let how = ""; try { how = performance.getEntriesByType("navigation")[0].type; } catch (e) {}
  if (!/back_forward|reload/.test(how)) toSection(location.hash.slice(1));
}

/* The pages share one cart, kept on the phone. It is read again when the customer comes back to a page that the phone had
   kept open, or changes it in another tab; otherwise an older copy here would take the place of what was added there. */
function cartAgain() {
  const c = readCart(); if (step >= 3 || JSON.stringify(c) === JSON.stringify(cart)) return;   // never change the order while the customer is paying
  cart = c; drawGrid(); drawBar(); if (!$("optVeil").hidden) drawOpt();
  if (step) { if (!Object.keys(cart).length) closeCo(); else setStep(step); }
}
window.addEventListener("pageshow", e => { if (e.persisted) cartAgain(); });
window.addEventListener("storage", e => { if (e.key === KEY || e.key === null) cartAgain(); });

/* live catalogue: ask the sheet, apply it if it changed since the last visit */
function takeCatalogue(t) {
  let d; try { d = JSON.parse(t); } catch (e) { return; }
  if (d && d.ok === true && Array.isArray(d.products) && applyCatalogue(d)) { catSeen = t; try { localStorage.setItem(CAT_KEY, t); } catch (e) {} }
}
function applyCatalogue(d) {
  const openName = !$("optVeil").hidden && PRODUCTS[openP] ? PRODUCTS[openP].name : null;
  if (!setCatalogue(d)) return false;
  setLive();
  if (promo) { const p = findPromo(promo.code); if (p) promo = p; else clearPromo(); }
  const gone = [];
  for (const k of Object.keys(cart)) if (!OPT[k] || OPT[k].o.out) { gone.push(k.split("|").slice(0, 2).join(", ")); delete cart[k]; }
  save(); setReviews(fromSheet.reviews); drawTicker(); drawTabs(); drawGrid(); drawBar(); drawOffers(); drawReviews(); tellPaid();
  if (openName) { const p = PRODUCTS.find(x => x.name === openName); if (p) { openP = p.i; drawOpt(); } else hide("optVeil"); }
  if (step) { if (!Object.keys(cart).length) closeCo(); else setStep(step >= 3 ? 1 : step); }
  if (gone.length) $("msg").textContent = "No longer available, removed from your cart: " + gone.join("; ") + ".";
  return true;
}
if (ORDER_ID_URL) {
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = setTimeout(() => ctl && ctl.abort(), 15000);
  catAsked = fetch(ORDER_ID_URL + "?catalogue=1", { cache: "no-store", signal: ctl ? ctl.signal : undefined })
    .then(r => r.text())
    .then(t => {
      clearTimeout(timer);
      if (t === catSeen) return;
      if (step >= 3) pendingCat = t; else takeCatalogue(t);   // never change the order while the customer is paying
    })
    .catch(() => clearTimeout(timer));
}
}
