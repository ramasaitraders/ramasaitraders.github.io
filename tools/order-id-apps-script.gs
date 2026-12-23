/**
 * Rama Sai Traders: orders, reviews and shop catalogue.
 *
 * A Google Apps Script web app, kept inside the "RST Orders" Google Sheet. The website
 * (index.html, ORDER_ID_URL) talks to it; nothing else has to run anywhere.
 *
 * ORDERS
 *   1. The customer taps "Proceed to pay". The script gives the order its ID and writes it in
 *      the tab "Not paid yet":
 *          RST-DDMMYY-NNN   e.g. RST-171226-001, RST-171226-002, ... (India time, 001 again each day)
 *   2. The customer pays, enters the 12-digit UPI reference number and sends the order on
 *      WhatsApp. The script then moves the row to the tab "Orders" with Payment = "To check".
 *   3. The shop finds the payment in PhonePe and sets Payment to "Paid" (or "Not received").
 *   So an order that nobody paid for never reaches "Orders". If a customer paid but could not
 *   find the number, set Payment to "Paid" in "Not paid yet": the row moves by itself.
 *   Unpaid rows are deleted after 30 days (Settings tab); rows marked "Says paid" are kept.
 *   The column "Check" lists what looks wrong with an order: a reference number that was used
 *   before, a made-up name, a place far from Vijayawada, a total that does not match the prices.
 *   Columns are found by their names, so they may be moved, and the shop may add its own.
 *
 * REVIEWS
 *   The tab "Reviews" keeps what customers write on the website. "Show on website" is set to Yes
 *   by itself only when the mobile number belongs to an order marked "Paid" and nothing looks
 *   like spam. Everything else says "Waiting" until the shop picks Yes or No. Photos always wait.
 *
 * NEXT-ORDER COUPON (off until the Settings tab says Yes)
 *   Each order comes with a code that takes money off one later order. Whoever has the code can use
 *   it, once: it is reserved while an order with it is being paid, and used up when that order is
 *   sent. An order that is never paid, or is marked "Not received", gives the code back.
 *
 * CATALOGUE
 *   Prices, stock, offers and the "Most ordered" badge come from the Catalogue, Offers and
 *   Settings tabs.
 *
 * LockService makes sure two customers ordering at the same moment never get the same number.
 * Deploy steps: see tools/ORDER-ID-SETUP.md and tools/CATALOGUE-SETUP.md in the website repository.
 */

var VERSION = 2;   // the website uses payments, reviews and coupons only when this is 2 or more
var TZ = 'Asia/Kolkata';
var PREFIX = 'RST';
var SHEET = 'Orders';
var UNPAID = 'Not paid yet';
var REVIEWS = 'Reviews';
var PHOTOS = 'Review photos';   // hidden tab: the pictures as text, for the website
var HEADER = ['Time (IST)', 'Order ID', 'Payment', 'UPI ref no.', 'Check', 'Name', 'Phone', 'Order type', 'Items',
              'Total', 'Address', 'Map link', 'Notes', 'Offer used', 'Next-order coupon'];
var REVIEW_HEADER = ['Time (IST)', 'Show on website', 'Check', 'Stars', 'Review', 'Name', 'Phone', 'Order ID',
                     'Photo', 'Show photo', 'Shop reply', 'Review ID', 'Key'];
var CHOICES = {};   // drop-down lists: tab, column, choices
CHOICES[SHEET] = { 'Payment': ['To check', 'Paid', 'Not received'] };
CHOICES[UNPAID] = { 'Payment': ['Not paid', 'Says paid', 'Price asked', 'Paid'] };
CHOICES[REVIEWS] = { 'Show on website': ['Yes', 'No', 'Waiting'], 'Show photo': ['Yes', 'No', 'Waiting'] };
var SHOP_PHONES = ['9440582082', '9629606785'];
var SHOP_AT = [16.51, 80.63], FAR_KM = 25;   // delivery area: distance from this point in Vijayawada
var MAX_PER_HOUR = { start: 40, paid: 40, review: 15, coupon: 120 };   // stops a flood of made-up entries; far above what the shop gets
var HOLD_MIN = 15;   // minutes a coupon stays reserved for an order that is at the payment page (index.html, COUPON_WHY.held, says so too)

/* ---------------------------------------------------------------------
   Calls from the website
   --------------------------------------------------------------------- */
function doPost(e) {
  var d = {};
  try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {}; } catch (err) { d = {}; }
  var act = { start: start_, paid: paid_, review: review_ }[String(d.act || 'start')], ss = SpreadsheetApp.getActiveSpreadsheet();
  var out;
  try { out = d.act === 'coupon' ? couponAsk_(ss, d) : act ? locked_(function () { return act(ss, d); }) : { ok: false, error: 'unknown' }; }   // a coupon check only reads, so it does not wait for its turn
  catch (err) { console.error(String(d.act || 'start') + ' failed: ' + (err && err.stack || err)); out = { ok: false, error: 'failed' }; }
  out.v = VERSION;
  return json_(out);
}

/* ?catalogue=1: products, offers, "Most ordered" list and reviews. ?photos=ID,ID: review photos.
   Without these, opening the web app URL only shows today's order count; it never issues an ID. */
function doGet(e) {
  var q = (e && e.parameter) || {};
  if (q.catalogue) {
    try { return json_(catalogue_()); }
    catch (err) { console.error('Catalogue not read: ' + err); return json_({ ok: false, error: 'catalogue unavailable' }); }
  }
  if (q.photos) {
    try { return json_({ ok: true, v: VERSION, photos: photos_(SpreadsheetApp.getActiveSpreadsheet(), String(q.photos)) }); }
    catch (err) { console.error('Photos not read: ' + err); return json_({ ok: false, error: 'photos unavailable' }); }
  }
  var day = Utilities.formatDate(new Date(), TZ, 'ddMMyy');
  var n = Number(PropertiesService.getScriptProperties().getProperty('count-' + day) || 0);
  return json_({ ok: true, v: VERSION, service: 'Rama Sai Traders order IDs', today: day, ordersToday: n });
}

function locked_(fn) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (err) { return { ok: false, error: 'busy' }; }   // the site then uses its own fallback ID
  try { var r = fn(); SpreadsheetApp.flush(); return r; } finally { lock.releaseLock(); }
}

/* True while fewer than the allowed number of calls of this kind came in this hour. */
function allowed_(kind) {
  var cache = CacheService.getScriptCache(), key = 'n-' + kind + '-' + Utilities.formatDate(new Date(), TZ, 'ddHH');
  var n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), 3700);
  return n <= MAX_PER_HOUR[kind];
}

/* ---------------------------------------------------------------------
   Orders
   --------------------------------------------------------------------- */

/* "Proceed to pay": gives the ID and writes the order in "Not paid yet". */
function start_(ss, d) {
  var set = settings_(ss), phone = phone_(d.phone), now = new Date();
  if (!phone || !String(d.items || '').trim()) return { ok: false, error: 'details' };
  if (set.blocked.indexOf(phone) >= 0) return { ok: false, stop: 'phone' };
  var sh = tab_(ss, UNPAID), row = 0, id = '';
  if (d.prev) {   // the same order, changed before it was paid: same row, same ID
    row = find_(sh, 'Order ID', d.prev);
    var was = row ? get_(sh, row) : {};
    if (phone_(was['Phone']) !== phone_(d.was) || String(was['Payment']) !== 'Not paid') row = 0;
    if (row) id = String(d.prev);
  }
  var code = String(d.offer || '').trim().toUpperCase(), coupon = null;
  if (code && !offerOf_(ss, code)) {   // not one of the shop's offers: a coupon from an earlier order
    coupon = coupon_(ss, set, code, phone, id, d.held);
    if (coupon.why) return { ok: false, stop: 'coupon', why: coupon.why, from: coupon.from, until: coupon.until };
  }
  if (!id) {
    if (!allowed_('start')) return { ok: false, error: 'busy' };
    id = nextId_(now);
  }
  var o = order_(ss, d, set, now, id, coupon);
  o['Payment'] = 'Not paid';
  if (row && was['Next-order coupon']) o['Next-order coupon'] = was['Next-order coupon'];
  try { put_(sh, o, row); } catch (err) { console.error('Order ' + id + ' not logged: ' + err); }   // the ID is still given out
  try { tidy_(ss, set, now); } catch (err) { console.error('Clean-up failed: ' + err); }
  return { ok: true, id: id, gift: giftOut_(o['Next-order coupon']) };
}

/* The customer sent the order on WhatsApp. how: "upi" (says paid, with or without the reference
   number), "price" (items without a price: nothing to pay yet) or "cod" (cash on delivery). */
function paid_(ss, d) {
  var id = String(d.id || ''), phone = phone_(d.phone), now = new Date();
  if (!/^RST-\d{6}-(\d{3,}|T\d{6})$/.test(id) || !phone) return { ok: false, error: 'details' };
  var orders = tab_(ss, SHEET), sh = tab_(ss, UNPAID), ref = String(d.utr || '').replace(/\D/g, '');
  if (ref.length !== 12 || fakeDigits_(ref)) ref = '';
  var mine = function (tab, x) { var r = find_(tab, 'Order ID', x); return r && phone_(get_(tab, r)['Phone']) === phone ? r : 0; };
  if (!mine(orders, id) && !mine(sh, id) && (find_(orders, 'Order ID', id) || find_(sh, 'Order ID', id))) id += '-' + phone.slice(-3);   // two orders with one ID (made on two phones in the same second)
  var done = mine(orders, id);
  if (done) {   // told twice; the customer may have corrected the reference number in between
    var was = get_(orders, done), old = ref_(was['UPI ref no.']);
    if (ref && ref !== old && String(was['Payment']) === 'To check') {
      put_(orders, { 'UPI ref no.': ref, 'Check': split_(was['Check']).concat('Customer changed the UPI ref no. (before: ' + (old || 'none') + ')').join('; ') }, done);
    }
    return { ok: true, id: id, listed: true, gift: giftOut_(was['Next-order coupon']) };
  }
  if (!allowed_('paid')) return { ok: false, error: 'busy' };
  var set = settings_(ss), row = mine(sh, id), o = row ? get_(sh, row) : null, c = String(d.offer || '').trim().toUpperCase();
  var coupon = c && !offerOf_(ss, c) ? coupon_(ss, set, c, phone, id) : null;
  if (!o) o = order_(ss, d, set, now, id, coupon);   // the sheet was out of reach when the order was started, so it is written now
  var why = split_(o['Check']).filter(function (x) { return !/^(No )?UPI ref no\.|^Total should be|^Prices could|^\d+ earlier order/.test(x); }), hold = '';   // these are checked again now
  why = why.concat(more_(ss, d, phone, coupon));
  if (ref) {
    var at = find_(orders, 'UPI ref no.', ref);
    if (at) { why.push('UPI ref no. was already used for ' + get_(orders, at)['Order ID']); hold = 'Says paid'; }
  } else if (d.how === 'price') hold = 'Price asked';
  else if (d.how !== 'cod') { why.push('No UPI ref no.: ask for a screenshot and look in PhonePe'); hold = 'Says paid'; }
  if (d.how === 'cod') why.push('Cash on delivery');
  if (coupon && coupon.why === 'used') why.push('Coupon ' + c + ' was already used');
  var news = { 'Payment': hold || 'To check', 'UPI ref no.': ref, 'Check': unique_(why).join('; ') };
  for (var k in news) o[k] = news[k];
  if (hold) put_(sh, row ? news : o, row);
  else { put_(orders, o, 0); if (row) drop_(sh, row, 1); }
  try { markCoupon_(ss, o['Offer used']); } catch (err) { console.error('Coupon not marked as used: ' + err); }
  return { ok: true, id: id, listed: !hold, gift: giftOut_(o['Next-order coupon']) };
}

/* One order as { column name: value }. */
function order_(ss, d, set, now, id, coupon) {
  var why = [];
  if (!d.v) why.push('Sent from an older copy of the page: look in WhatsApp for the payment');
  if (junk_(d.name)) why.push('Name looks made up');
  if (junkPlace_(d.address)) why.push('Address looks incomplete');
  var km = kmAway_(d.map);
  if (km > FAR_KM) why.push('Location is about ' + Math.round(km) + ' km from Vijayawada');
  if (coupon && coupon.note) why.push(coupon.note);
  if (coupon && coupon.why && coupon.why !== 'used' && coupon.why !== 'held') why.push('Coupon ' + d.offer + ' could not be used (' + coupon.why + ')');
  return {
    'Time (IST)': Utilities.formatDate(now, TZ, 'dd-MM-yyyy HH:mm:ss'), 'Order ID': id,
    'Name': cut_(d.name, 100), 'Phone': cut_(d.phone, 30), 'Order type': cut_(d.type, 40),
    'Items': cut_(d.items, 4000), 'Total': cut_(d.total, 100), 'Address': cut_(d.address, 500),
    'Map link': cut_(d.map, 300), 'Notes': cut_(d.notes, 1000),
    'Payment': '', 'UPI ref no.': '', 'Check': cut_(why.join('; '), 500),
    'Offer used': cut_(String(d.offer || '').trim().toUpperCase(), 20), 'Next-order coupon': set.coupon ? newCoupon_(set, now) : ''
  };
}

/* Checks that read other tabs. They are left until the order is sent, because at "Proceed to pay" the customer is
   waiting for the answer. */
function more_(ss, d, phone, coupon) {
  var why = [], bad = countOrders_(ss, phone, 'Not received');
  if (bad) why.push(bad + (bad === 1 ? ' earlier order' : ' earlier orders') + ' from this number: payment not received');
  try { var sum = priceCheck_(ss, d, coupon); if (sum) why.push(sum); } catch (err) { console.error('Prices not compared: ' + err); }
  return why;
}

function nextId_(now) {
  var day = Utilities.formatDate(now, TZ, 'ddMMyy'), props = PropertiesService.getScriptProperties(), key = 'count-' + day;
  var n = Number(props.getProperty(key) || 0) + 1;
  props.setProperty(key, String(n));
  return PREFIX + '-' + day + '-' + (n < 1000 ? ('00' + n).slice(-3) : n);
}

/* Compares the amount the page asked for with today's prices and offers in the sheet. */
function priceCheck_(ss, d, coupon) {
  if (!Array.isArray(d.cart) || !d.cart.length || d.cart.length > 200 || !(Number(d.amount) > 0)) return '';
  var list = products_(ss), price = {}, sum = 0;
  list.forEach(function (p) { Object.keys(p.packs).forEach(function (k) { price[[p.name, p.grade || 'Standard', k].join('|')] = p.packs[k]; }); });
  for (var i = 0; i < d.cart.length; i++) {
    var c = d.cart[i], x = price[[c[0], c[1], c[2]].join('|')], n = Math.round(Number(c[3]));
    if (!(x > 0) || !(n > 0)) return 'Prices could not be compared with the Catalogue tab';
    sum += x * n;
  }
  var code = String(d.offer || '').trim().toUpperCase(), o = code ? offerOf_(ss, code) : null, off = 0;
  if (o && sum >= o.minCart) { off = o.type === 'percent' ? Math.round(sum * o.value / 100) : o.type === 'flat' ? o.value : 0; if (o.type === 'percent' && o.maxOff) off = Math.min(off, o.maxOff); }
  else if (coupon && coupon.value && sum >= coupon.min) off = coupon.value;
  var want = Math.max(0, sum - Math.min(off, sum)), got = Number(d.amount);
  return Math.abs(want - got) > 1 ? 'Total should be ₹' + Math.round(want * 100) / 100 + ' at the prices in this sheet, the page asked for ₹' + got : '';
}

function countOrders_(ss, phone, status) {
  var sh = ss.getSheetByName(SHEET); if (!sh) return 0;
  return rows_(sh).filter(function (r) { return phone_(r['Phone']) === phone && String(r['Payment']) === status; }).length;
}

/* Once a day: deletes unpaid orders older than the days in the Settings tab, and old day counters. */
function tidy_(ss, set, now) {
  var props = PropertiesService.getScriptProperties(), day = Utilities.formatDate(now, TZ, 'ddMMyy');
  if (props.getProperty('tidied') === day) return;
  props.setProperty('tidied', day);
  var sh = ss.getSheetByName(UNPAID);
  if (sh && set.keepDays > 0) {
    var since = now.getTime() - set.keepDays * 86400000;
    var old = rows_(sh).filter(function (r) { var t = when_(r['Time (IST)']); return t && t < since && String(r['Payment']) !== 'Says paid'; });
    old.forEach(function (r) {   // a price was asked and never paid: the coupon can be used again
      if (String(r['Payment']) === 'Price asked' && r['Offer used']) { put_(sh, { 'Payment': 'Not paid' }, r.row); markCoupon_(ss, r['Offer used']); }
    });
    for (var i = old.length - 1, n = 1; i >= 0; i--, n++) {   // neighbouring rows go in one step, from the bottom up
      if (i && old[i - 1].row === old[i].row - 1) continue;
      drop_(sh, old[i].row, n); n = 0;
    }
  }
  var keep = {};
  for (var k = 0; k < 10; k++) keep['count-' + Utilities.formatDate(new Date(now.getTime() - k * 86400000), TZ, 'ddMMyy')] = true;
  props.getKeys().forEach(function (x) { if (x.indexOf('count-') === 0 && !keep[x]) props.deleteProperty(x); });
}

/* Runs by itself when someone edits the sheet by hand.
   "Not paid yet": Payment set to Paid moves the row to "Orders".
   "Orders": Payment set to Paid shows the review that this customer has already written.
   A coupon taken off the order is marked as used, or free again after "Not received". */
function onEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet(), name = sh.getName();
  if (name !== UNPAID && name !== SHEET) return;
  var c = cols_(sh)['Payment'], from = Math.max(2, e.range.getRow()), to = e.range.getRow() + e.range.getNumRows() - 1;
  if (!c || c < e.range.getColumn() || c > e.range.getColumn() + e.range.getNumColumns() - 1) return;
  var ss = SpreadsheetApp.getActiveSpreadsheet(), lock = null;
  try { lock = LockService.getScriptLock(); lock.waitLock(8000); } catch (err) { lock = null; }
  try {
    for (var r = Math.min(to, sh.getLastRow()); r >= from; r--) {
      var o = get_(sh, r);
      if (!o['Order ID']) continue;
      if (String(o['Payment']) === 'Paid') {
        if (name === UNPAID) {
          o['UPI ref no.'] = ref_(o['UPI ref no.']);
          put_(tab_(ss, SHEET), o, 0); drop_(sh, r, 1);
        }
        releaseReview_(ss, phone_(o['Phone']), String(o['Order ID']));
      }
      markCoupon_(ss, o['Offer used']);
    }
  } finally { if (lock) lock.releaseLock(); }
}

/* ---------------------------------------------------------------------
   Next-order coupon. The cell holds the terms the customer was given, so a later change in the
   Settings tab does not alter coupons that are already out:
       K7M2QXA: ₹50 off from ₹500, 2026-12-24 to 2027-03-23
   Once it is used, the cell also says ", used in RST-241226-002".
   --------------------------------------------------------------------- */
function newCoupon_(set, now) {
  var abc = 'ACDEFGHJKMNPQRTUVWXY34679', code = '';
  for (var i = 0; i < 7; i++) code += abc.charAt(Math.floor(Math.random() * abc.length));
  var day = function (n) { return Utilities.formatDate(new Date(now.getTime() + n * 86400000), TZ, 'yyyy-MM-dd'); };
  return code + ': ₹' + set.couponValue + ' off from ₹' + set.couponMin + ', ' + day(1) + ' to ' + day(set.couponDays);
}
function giftOut_(cell) {
  var m = /^([A-Z0-9]{7}): ₹(\d+) off from ₹(\d+), (\d{4}-\d{2}-\d{2}) to (\d{4}-\d{2}-\d{2})(, used in .+)?$/.exec(String(cell || ''));
  return m ? { code: m[1], value: Number(m[2]), min: Number(m[3]), from: m[4], until: m[5] } : null;
}
/* All that the sheet knows about a code. home: the order it came with. uses: the orders it was taken off; sent = the customer
   sent that order, open = still at the payment page. A row that somebody deleted from the sheet later still counts, because the
   coupon's own cell names it. */
function couponRows_(ss, code) {
  var out = { home: null, uses: [] }, ids = {};
  [SHEET, UNPAID].forEach(function (name) {
    var sh = ss.getSheetByName(name); if (!sh) return;
    rows_(sh).forEach(function (r) {
      var g = giftOut_(r['Next-order coupon']), pay = String(r['Payment']);
      ids[r['Order ID']] = true;
      if (g && g.code === code && !out.home) out.home = { gift: g, sh: sh, r: r };
      if (String(r['Offer used']) !== code) return;
      var sent = name === SHEET ? pay !== 'Not received' : /^(Says paid|Price asked|Paid)$/.test(pay);
      out.uses.push({ id: String(r['Order ID']), phone: phone_(r['Phone']), at: when_(r['Time (IST)']), sent: sent, open: name === UNPAID && !sent });
    });
  });
  if (out.home) (String(out.home.r['Next-order coupon']).split(', used in ')[1] || '').split(' and ').forEach(function (id) {
    if (id && !ids[id]) out.uses.push({ id: id, phone: '', at: 0, sent: true, open: false });
  });
  return out;
}
/* The coupon with this code: { code, value, min, from, until, note }, with why when it cannot be used now.
   phone: "" = not known yet. id: the order that asks. held: the order that this phone started with the code before. */
function coupon_(ss, set, code, phone, id, held) {
  var all = couponRows_(ss, code), home = all.home, now = new Date();
  var others = all.uses.filter(function (u) { return u.id !== id; });
  if (!home || String(home.r['Payment']) === 'Not received') return { why: 'none' };
  if (others.some(function (u) { return u.sent; })) return { why: 'used' };
  if (home.sh.getName() === UNPAID) return { why: 'unpaid' };
  if (set.couponSame && phone && phone_(home.r['Phone']) !== phone) return { why: 'phone' };
  var c = home.gift, today = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
  if (today < c.from || today > c.until) c.why = 'date';
  else if (others.some(function (u) { return u.open && now.getTime() - u.at < HOLD_MIN * 60000 && u.id !== String(held || '') && !(phone && u.phone === phone); })) c.why = 'held';
  if (String(home.r['Payment']) !== 'Paid') c.note = 'Coupon is from ' + home.r['Order ID'] + ', which is not marked Paid yet';
  return c;
}
function couponAsk_(ss, d) {
  if (!allowed_('coupon')) return { ok: false, error: 'busy' };
  var c = coupon_(ss, settings_(ss), String(d.code || '').trim().toUpperCase(), phone_(d.phone), '', d.held);
  if (c.why) return { ok: false, why: c.why, from: c.from, until: c.until };
  delete c.note;
  return { ok: true, coupon: c };
}
/* Writes next to a coupon which order used it, in grey, for the person who reads the sheet. Whether a code still works is
   decided in coupon_() from the orders themselves. */
function markCoupon_(ss, code) {
  code = String(code || ''); if (!/^[A-Z0-9]{7}$/.test(code)) return;
  var all = couponRows_(ss, code); if (!all.home) return;
  var by = all.uses.filter(function (u) { return u.sent; }).map(function (u) { return u.id; });
  var was = String(all.home.r['Next-order coupon']), cell = was.split(', used in ')[0] + (by.length ? ', used in ' + by.join(' and ') : '');
  if (cell === was) return;
  put_(all.home.sh, { 'Next-order coupon': cell }, all.home.r.row);
  all.home.sh.getRange(all.home.r.row, cols_(all.home.sh)['Next-order coupon']).setFontColor(by.length ? '#999999' : '#000000');
}

/* ---------------------------------------------------------------------
   Reviews
   --------------------------------------------------------------------- */
function review_(ss, d) {
  var stars = Math.round(Number(d.stars)), phone = phone_(d.phone);
  var name = String(d.name || '').replace(/\s+/g, ' ').trim().slice(0, 40), text = String(d.text || '').trim().slice(0, 500);
  if (!(stars >= 1 && stars <= 5) || !phone || name.length < 2) return { ok: false, error: 'details' };
  if (!allowed_('review')) return { ok: false, error: 'busy' };
  var photo = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(String(d.photo || '')) && d.photo.length <= 90000 ? d.photo : '';
  var set = settings_(ss), sh = tab_(ss, REVIEWS), all = rows_(sh), now = new Date();
  var own = all.filter(function (r) { return d.rid && d.key && r['Review ID'] === d.rid && String(r['Key']) === String(d.key); })[0];   // changed on the phone that wrote it
  var o = orderFor_(ss, phone, String(d.order || '')), paid = !!o && String(o['Payment']) === 'Paid';
  var why = spam_(name, text, phone, all.filter(function (r) { return r !== own; }), now);
  if (!o) why.unshift('No paid order found for this number');
  else if (!paid) why.unshift(o['Order ID'] + ' is not marked Paid yet');
  var live = !why.length && set.autoReviews;
  var rid = own ? own['Review ID'] : 'R' + now.getTime().toString(36).toUpperCase(), key = own ? String(own['Key']) : Utilities.getUuid().slice(0, 13);
  var row = {
    'Time (IST)': Utilities.formatDate(now, TZ, 'dd-MM-yyyy HH:mm:ss'), 'Show on website': live ? 'Yes' : 'Waiting', 'Stars': stars,
    'Review': text, 'Name': name, 'Phone': '+91 ' + phone.slice(0, 5) + ' ' + phone.slice(5),
    'Order ID': paid ? o['Order ID'] : '', 'Check': why.join('; '), 'Review ID': rid, 'Key': key
  };
  if (photo) row['Show photo'] = 'Waiting';   // without a new photo, the one sent before stays
  var at = put_(sh, row, own ? own.row : 0);
  if (photo) { savePhoto_(ss, rid, photo); showInCell_(sh, at, photo); }
  return { ok: true, live: live, verified: paid, id: rid, key: key };
}

/* The order this review belongs to: the one sent from the same phone if the number matches, else the newest paid one, else the newest. */
function orderFor_(ss, phone, id) {
  var sh = ss.getSheetByName(SHEET); if (!sh) return null;
  var mine = rows_(sh).filter(function (r) { return phone_(r['Phone']) === phone && String(r['Payment']) !== 'Not received'; }).reverse();
  var paid = mine.filter(function (r) { return String(r['Payment']) === 'Paid'; });
  return paid.filter(function (r) { return r['Order ID'] === id; })[0] || paid[0] || mine.filter(function (r) { return r['Order ID'] === id; })[0] || mine[0] || null;
}

/* Reasons to let the shop look before a review is shown. The number of stars is never one of them. */
function spam_(name, text, phone, others, now) {
  var why = [], t = text.toLowerCase(), bare = function (x) { return String(x).toLowerCase().replace(/[^a-z0-9\u0900-\u0dff]+/g, ''); };
  if (/https?:|www\.|\.(com|net|org|shop|store|xyz|co\.in)\b|\.in\//.test(t)) why.push('Has a link');
  if (/(\d[\s-]?){8,}/.test(t) || /\S+@\S+/.test(t)) why.push('Has a phone number or an address to contact');
  if (/\b(fuck\w*|shit\w*|bitch\w*|bastard\w*|asshole\w*|chutiya\w*|madarchod\w*|bh?en?h?e?n?chod\w*|gandu|harami|lanja\w*|modda\w*|erripuk\w*|nakodaka)\b/.test(t + ' ' + name.toLowerCase())) why.push('Rude words');
  if (text && junkText_(text)) why.push('Words look random');
  if (junk_(name)) why.push('Name looks made up');
  if (SHOP_PHONES.indexOf(phone) >= 0) why.push('This is the shop’s own number');
  if (fakeDigits_(phone)) why.push('Number looks made up');
  others.forEach(function (r) {
    if (String(r['Show on website']) === 'No') return;
    if (phone_(r['Phone']) === phone) why.push('This number already has a review (' + r['Review ID'] + '): keep only one of them');
    else if (bare(text).length >= 15 && bare(r['Review']) === bare(text)) why.push('Same words as ' + r['Review ID']);
  });
  if (others.filter(function (r) { return now.getTime() - when_(r['Time (IST)']) < 3600000; }).length >= 5) why.push('Many reviews within an hour');
  return unique_(why);
}

/* A waiting review is shown as soon as its order is marked Paid, unless something else was found in it. */
function releaseReview_(ss, phone, id) {
  var sh = ss.getSheetByName(REVIEWS); if (!sh || !phone || !settings_(ss).autoReviews) return;
  rows_(sh).forEach(function (r) {
    if (phone_(r['Phone']) !== phone || String(r['Show on website']) !== 'Waiting') return;
    var left = split_(r['Check']).filter(function (x) { return !/ is not marked Paid yet$|^No paid order found/.test(x); });
    put_(sh, { 'Order ID': id, 'Check': left.join('; '), 'Show on website': left.length ? 'Waiting' : 'Yes' }, r.row);
  });
}

/* What the website shows: only rows with Yes, newest first, never the phone number. */
function reviewsOut_(ss) {
  var sh = ss.getSheetByName(REVIEWS), out = { n: 0, avg: 0, ok: 0, list: [] };
  if (!sh) return out;
  var all = rows_(sh).filter(function (r) { return lc_(r['Show on website']) === 'yes' && Number(r['Stars']) >= 1 && Number(r['Stars']) <= 5 && r['Name']; });
  if (!all.length) return out;
  all.sort(function (a, b) { return when_(b['Time (IST)']) - when_(a['Time (IST)']); });
  var tag = function (r) { return /^RST-/.test(String(r['Order ID'])) ? 'order' : lc_(r['Order ID']) === 'shop' ? 'shop' : ''; };
  out.n = all.length;
  out.avg = Math.round(all.reduce(function (s, r) { return s + Number(r['Stars']); }, 0) / all.length * 100) / 100;
  out.ok = all.filter(function (r) { return tag(r) === 'order'; }).length;
  out.list = all.slice(0, 40).map(function (r) {
    var t = when_(r['Time (IST)']);
    return { id: String(r['Review ID'] || 'row' + r.row), n: String(r['Name']), s: Number(r['Stars']), t: String(r['Review'] || ''), v: tag(r),
             d: t ? Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd') : '', p: lc_(r['Show photo']) === 'yes', r: String(r['Shop reply'] || '') };
  });
  return out;
}

/* Photos are kept as text in the hidden tab "Review photos" (a cell holds up to 50,000 characters, so in two parts). */
function savePhoto_(ss, rid, data) {
  var sh = ss.getSheetByName(PHOTOS);
  if (!sh) { sh = ss.insertSheet(PHOTOS, ss.getNumSheets()); sh.appendRow(['Review ID', 'Part 1', 'Part 2']); sh.setFrozenRows(1); sh.hideSheet(); }
  var row = find_(sh, 'Review ID', rid) || sh.getLastRow() + 1;
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 20);
  sh.getRange(row, 1, 1, 3).setValues([[rid, data.slice(0, 45000), data.slice(45000)].map(cell_)]);
}
function showInCell_(sh, row, data) {   // the shop sees the picture in the Photo column
  try {
    var c = cols_(sh)['Photo'];
    sh.getRange(row, c).setValue(SpreadsheetApp.newCellImage().setSourceUrl(data).setAltTextTitle('Customer photo').build());
    sh.setRowHeight(row, 110);
  } catch (err) { put_(sh, { 'Photo': 'Photo received' }, row); console.error('Photo not shown in the sheet: ' + err); }
}
function photos_(ss, ids) {
  var out = {}, sh = ss.getSheetByName(PHOTOS), rv = ss.getSheetByName(REVIEWS);
  if (!sh || !rv) return out;
  var want = ids.split(',').slice(0, 6), ok = {};
  rows_(rv).forEach(function (r) { if (lc_(r['Show on website']) === 'yes' && lc_(r['Show photo']) === 'yes') ok[r['Review ID']] = true; });
  want.forEach(function (id) {
    var row = ok[id] ? find_(sh, 'Review ID', id) : 0;
    if (row) { var v = sh.getRange(row, 2, 1, 2).getValues()[0]; out[id] = String(v[0]) + String(v[1]); }
  });
  return out;
}

/* ---------------------------------------------------------------------
   Checks for made-up details (the website asks the customer about the same things)
   --------------------------------------------------------------------- */
var KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
function randomWord_(w) {
  if (/(.)\1{3}|^(.)\2\2$/.test(w)) return true;                                             // aaaa
  if (w.length >= 4 && KEY_ROWS.some(function (r) { return r.indexOf(w) >= 0 || r.split('').reverse().join('').indexOf(w) >= 0; })) return true;   // asdf
  if (w.length >= 5 && !/[aeiouy]/.test(w)) return true;                                      // sdfds
  if (w.length >= 4 && /^[asdfghjkl]+$/.test(w) && /[^aeiou]{4}/.test(w)) return true;        // asfsd
  var n = 0;
  for (var i = 1; i < w.length; i++) KEY_ROWS.forEach(function (r) { var a = r.indexOf(w.charAt(i - 1)), b = r.indexOf(w.charAt(i)); if (a >= 0 && b >= 0 && Math.abs(a - b) === 1) n++; });
  return w.length >= 5 && n >= (w.length - 1) * 0.8;                                          // qwerty
}
function otherScript_(v) { return /[^\u0000-\u024f\u2000-\u206f]/.test(String(v)); }          // Telugu, Hindi: not judged
function words_(v) { return String(v == null ? '' : v).toLowerCase().replace(/[^a-z]+/g, ' ').trim(); }
function junk_(v) {
  if (otherScript_(v)) return false;
  var w = words_(v);
  return w.replace(/ /g, '').length < 2 || w.split(' ').some(randomWord_) ||
    /^(test|testing|tester|abcd?e?f?|xyz|na|nil|none|null|name|your name|my name|full name|customer|user|fake|dummy|demo|hello|hi+|someone|nobody|anonymous|unknown|no name|admin)$/.test(w);
}
function junkPlace_(v) {
  var t = String(v == null ? '' : v).trim();
  return !otherScript_(t) && (t.length < 8 || (!/\d/.test(t) && !/\s/.test(t)) || words_(t).split(' ').some(randomWord_));
}
function junkText_(v) { return !otherScript_(v) && words_(v).split(' ').filter(randomWord_).length > words_(v).split(' ').length / 4; }
function fakeDigits_(d) {                                                                     // 9999999999, 9876543210
  if (/(\d)\1{7}/.test(d)) return true;
  return [1, 9].some(function (up) { var n = 0; for (var i = 1; i < d.length; i++) if ((d.charAt(i) - d.charAt(i - 1) + 10) % 10 === up) n++; return n >= d.length - 2; });
}
function kmAway_(url) {   // 0 when the link does not say where it points (short links)
  var t = String(url || ''); try { t = decodeURIComponent(t); } catch (err) {}
  var m = t.match(/(?:[?&](?:q|ll|query|center|destination|coordinate)=(?:loc:)?|@)(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/) || t.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (!m) return 0;
  var a = Number(m[1]) - SHOP_AT[0], b = (Number(m[2]) - SHOP_AT[1]) * Math.cos(SHOP_AT[0] * Math.PI / 180);
  return 111.2 * Math.sqrt(a * a + b * b);
}
function phone_(v) {   // 10 digits, or "" when it is not an Indian mobile number
  var d = String(v == null ? '' : v).replace(/\D/g, '');
  if (d.length > 10) d = d.replace(/^(0091|91|0)/, '');
  return /^[6-9]\d{9}$/.test(d) ? d : '';
}
function ref_(v) { var d = String(v == null ? '' : v).replace(/\D/g, ''); return d && d.length < 12 ? ('000000000000' + d).slice(-12) : d; }   // a number cell drops zeros in front
function split_(v) { return String(v || '').split('; ').filter(Boolean); }
function unique_(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }

/* ---------------------------------------------------------------------
   Reading and writing rows by column name
   --------------------------------------------------------------------- */

/* The tab, made on first use. A column that an older tab does not have yet is put in its place. */
function tab_(ss, name) {
  var head = name === REVIEWS ? REVIEW_HEADER : HEADER, sh = ss.getSheetByName(name), made = !sh;
  if (made) {
    sh = ss.insertSheet(name, ss.getNumSheets());
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#fff0e3');
    sh.setFrozenRows(1);
  }
  var added = false;
  head.forEach(function (h, i) {
    var at = cols_(sh);
    if (at[h]) return;
    var after = i ? at[head[i - 1]] : 0;
    if (after) sh.insertColumnAfter(after); else sh.insertColumnBefore(1);
    sh.getRange(1, after + 1).setValue(h).setFontWeight('bold').setBackground('#fff0e3');
    delete COLS[name]; added = true;
  });
  if (made || added) { try { dress_(sh, name); } catch (err) { console.error('Tab ' + name + ' not formatted: ' + err); } }
  return sh;
}

/* Lists, colours, notes and widths; only for the person who reads the sheet. */
function dress_(sh, name) {
  var at = cols_(sh), rules = sh.getConditionalFormatRules() || [], last = sh.getLastRow();
  var paint = function (h, text, colour) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(text).setBackground(colour)
      .setRanges([sh.getRange(2, at[h], Math.max(1, sh.getMaxRows() - 1), 1)]).build());
  };
  var wide = function (h, px) { sh.setColumnWidth(at[h], px); sh.getRange(1, at[h], sh.getMaxRows(), 1).setWrap(true); };
  if (last > 1) lists_(sh, 2, last - 1);
  if (name === REVIEWS) {
    paint('Show on website', 'Waiting', '#fde9c4'); paint('Show on website', 'Yes', '#d5edda'); paint('Show photo', 'Waiting', '#fde9c4');
    wide('Check', 240); wide('Review', 340); wide('Shop reply', 220); sh.setColumnWidth(at['Photo'], 120);
    sh.hideColumns(at['Review ID']); sh.hideColumns(at['Key']);
  } else {
    paint('Payment', 'To check', '#fde9c4'); paint('Payment', 'Says paid', '#fde9c4'); paint('Payment', 'Paid', '#d5edda'); paint('Payment', 'Not received', '#e6e6e6');
    wide('Check', 240); sh.setColumnWidth(at['UPI ref no.'], 110);
  }
  sh.setConditionalFormatRules(rules);
  notes_(sh, name);
}
function notes_(sh, name) {   // explanations on the column names
  var at = cols_(sh), all = name === REVIEWS ? {
    'Show on website': 'Yes: on the website. Waiting: please read it and pick Yes or No. Use No only for spam or abuse, not for a low rating.',
    'Check': 'Why the review is waiting.',
    'Order ID': 'Filled in when the number matches a paid order; the website then says "Verified order". For someone who bought at the counter, type Shop: the website says "Shop customer".',
    'Show photo': 'Look at the photo, then pick Yes or No.',
    'Shop reply': 'Optional. What you type here is shown under the review.'
  } : {
    'Payment': name === SHEET
      ? 'To check: the customer typed a UPI reference number. Look for the money in PhonePe, then pick Paid or Not received.'
      : 'Orders without a payment. Says paid: the customer could not find the reference number. When the money is in PhonePe, pick Paid and the row moves to Orders. Rows marked Not paid or Price asked are deleted after the days in the Settings tab.',
    'UPI ref no.': '12 digits, typed by the customer. PhonePe calls it UTR.',
    'Check': 'What looks wrong with this order. Empty: nothing found.',
    'Offer used': 'The offer or coupon code taken off this order.',
    'Next-order coupon': 'The code this order came with, for one later order. It works once; after that, this cell names the order that used it. It does not work if this order is marked Not received. To switch off a single code, clear its cell.'
  };
  for (var h in all) if (at[h]) sh.getRange(1, at[h]).setNote(all[h]);
}

function lists_(sh, row, n) {   // drop-down lists for these rows
  var at = cols_(sh), all = CHOICES[sh.getName()] || {};
  Object.keys(all).forEach(function (h) {
    if (at[h]) sh.getRange(row, at[h], n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(all[h], true).setAllowInvalid(true).build());
  });
}

var COLS = {};   // { tab: { column name: number } }, read once per call
function cols_(sh) {
  var name = sh.getName();
  if (!COLS[name]) {
    var n = sh.getLastColumn(), at = COLS[name] = {};
    if (n) sh.getRange(1, 1, 1, n).getValues()[0].forEach(function (h, i) { h = String(h).trim(); if (h && !at[h]) at[h] = i + 1; });
  }
  return COLS[name];
}
function read_(sh, first, n) {   // rows as { column name: value, row: number }
  var at = cols_(sh), wide = sh.getLastColumn();
  return sh.getRange(first, 1, n, wide).getValues().map(function (v, i) {
    var o = { row: first + i };
    for (var h in at) o[h] = v[at[h] - 1];
    return o;
  });
}
function rows_(sh) {   // the last 5000 rows
  var last = sh.getLastRow(), first = Math.max(2, last - 4999);
  return last < 2 ? [] : read_(sh, first, last - first + 1);
}
function get_(sh, row) { return read_(sh, row, 1)[0]; }
function find_(sh, col, value) {   // newest row with this value, 0 when there is none
  var c = cols_(sh)[col], last = sh.getLastRow(); if (!c || last < 2 || value === '' || value == null) return 0;
  var same = col === 'UPI ref no.' ? ref_ : String, want = same(value), v = sh.getRange(2, c, last - 1, 1).getValues();
  for (var i = v.length - 1; i >= 0; i--) if (same(v[i][0]) === want) return i + 2;
  return 0;
}

/* Writes { column name: value } in a row (0: a new row at the end) and returns its number. Other columns are not touched. */
function put_(sh, o, row) {
  var at = cols_(sh), h;
  if (row) {
    for (h in at) if (h in o) sh.getRange(row, at[h]).setValue(cell_(o[h]));
    return row;
  }
  var line = [];
  for (var i = sh.getLastColumn(); i > 0; i--) line.push('');
  for (h in at) if (h in o) line[at[h] - 1] = cell_(o[h]);
  row = sh.getLastRow() + 1;
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  sh.getRange(row, 1, 1, line.length).setValues([line]);
  lists_(sh, row, 1);
  return row;
}
function drop_(sh, row, n) {
  if (sh.getMaxRows() - n < 3) sh.insertRowsAfter(sh.getMaxRows(), 20);   // Sheets does not delete the last free row
  sh.deleteRows(row, n);
}

/* The mark ' in front makes Sheets keep text as it is. Without it "=..." would run as a formula, and "5/5", "12-3-45"
   or a time on the 1st to 12th of a month would become a date. */
function cell_(v) {
  if (v instanceof Date) v = clock_(v);
  return typeof v === 'string' && v && !choice_(v) ? "'" + v : v == null ? '' : v;
}
function choice_(v) {   // a word from one of the drop-down lists
  for (var t in CHOICES) for (var h in CHOICES[t]) if (CHOICES[t][h].indexOf(v) >= 0) return true;
  return false;
}
function clock_(x) { return Utilities.formatDate(x, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'dd-MM-yyyy HH:mm:ss'); }   // the clock time that a date cell shows
function cut_(v, max) { return String(v == null ? '' : v).slice(0, max); }

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------------------------------------------------------------
   Run once from the Apps Script editor after pasting a new version (select setupOrders, press
   Run). Makes the tabs "Not paid yet" and "Reviews", adds the new columns to "Orders" and the new
   rows to "Settings". What is already there stays as it is. (The script also does this by itself
   when the first order or review comes in.)
   --------------------------------------------------------------------- */
function setupOrders() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  [SHEET, UNPAID, REVIEWS].forEach(function (n) { var sh = tab_(ss, n); fit_(sh); notes_(sh, n); });
  addSettings_(ss);
  console.log('Tabs and settings are ready.');
}
/* Columns that still have the standard width get one that fits what is in them. */
var WIDTHS = { 'Time (IST)': 135, 'Order ID': 120, 'Name': 140, 'Phone': 125, 'Order type': 105, 'Items': 260, 'Total': 230,
               'Address': 240, 'Map link': 170, 'Notes': 180, 'Next-order coupon': 200, 'Show on website': 125 };
function fit_(sh) {
  var at = cols_(sh), rows = sh.getMaxRows() - 1;
  for (var h in WIDTHS) if (at[h] && sh.getColumnWidth(at[h]) === 100) sh.setColumnWidth(at[h], WIDTHS[h]);
  ['Address', 'Notes', 'Next-order coupon'].forEach(function (h) { if (at[h]) sh.getRange(2, at[h], rows, 1).setWrap(true); });
  sh.getRange(2, 1, rows, sh.getLastColumn()).setVerticalAlignment('top');
}
var NEW_SETTINGS = [
  ['Blocked phone numbers', '', 'Mobile numbers whose orders the website does not take, separated by commas.'],
  ['Days to keep unpaid orders', 30, 'Older rows in "Not paid yet" are deleted, except those marked Says paid. 0 keeps all.'],
  ['Show verified reviews at once', 'Yes', 'Yes: a review from the number of a paid order is shown at once if nothing looks like spam. No: every review waits for you.'],
  ['Next-order coupon', 'No', 'Yes: every order from now on comes with a coupon for the customer’s next order. No: no new coupons; those already given still work.'],
  ['Coupon discount ₹', 50, 'Money off the next order.'],
  ['Coupon minimum items total ₹', 500, 'The next order must reach this items total.'],
  ['Coupon valid for days', 90, 'Counted from the day of the order.'],
  ['Coupon only for the same phone number', 'No', 'No: whoever has the code can use it, once. Yes: only an order with the mobile number that the code was given to can use it.']
];
function addSettings_(ss) {
  var sh = ss.getSheetByName(SETTINGS); if (!sh) return;
  var have = sh.getDataRange().getValues().map(function (r) { return lc_(r[0]); });
  NEW_SETTINGS.forEach(function (s) {
    if (have.indexOf(lc_(s[0])) >= 0) return;
    var row = sh.getLastRow() + 1;
    if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 10);
    sh.getRange(row, 1, 1, 2).setValues([[s[0], s[1]]]);
    sh.getRange(row, 1).setNote(s[2]);
    if (s[1] === 'Yes' || s[1] === 'No') sh.getRange(row, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No'], true).setAllowInvalid(false).build());
  });
  sh.autoResizeColumns(1, 2);
}

/* =====================================================================
   SHOP CATALOGUE
   The website asks for  <web app URL>?catalogue=1  on every page load and
   shows what these tabs say. If the tabs are missing or unreadable, the site
   keeps its own built-in list, so the shop never goes empty.
   ===================================================================== */

var CATALOGUE = 'Catalogue';
var OFFERS = 'Offers';
var SETTINGS = 'Settings';
var CAT_NAMES = ['Dry fruits', 'Nuts and seeds', 'Whole spices', 'Masala and more'];
var FIXED_COLS = ['Category', 'Product', 'Telugu name', 'Grade'];
var END_COLS = ['Stock', 'Show on website', 'Photo file'];
var PAIRS_COL = 'Pairs with';   // optional column: products to suggest in the cart's "You may also like" row
var OFFER_COLS = ['Code', 'Offer text', 'Type', 'Value', 'Max discount ₹', 'Minimum items total ₹',
                  'Start date', 'End date', 'Active', 'Show in cart'];
var OFFER_TYPES = { 'percent off': 'percent', 'flat ₹ off': 'flat', 'free delivery': 'freedelivery' };
var TOP_CACHE_SECONDS = 300;

function catalogue_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var products = products_(ss);
  if (!products) return { ok: false, error: 'no Catalogue tab, or it has no Category and Product columns' };
  var shown = {};
  products.forEach(function (p) { if (p.show) shown[p.name] = true; });
  var set = settings_(ss);
  var top = set.badge ? topProducts_(ss, Object.keys(shown), set) : [];
  var reviews = null;
  try { reviews = reviewsOut_(ss); } catch (err) { console.error('Reviews not read: ' + err); }   // the shop still opens
  return { ok: true, v: VERSION, products: products, offers: offers_(ss), top: top, reviews: reviews,
           loyalty: set.coupon ? { value: set.couponValue, min: set.couponMin, days: set.couponDays, any: !set.couponSame } : null };
}

function products_(ss) {
  var sh = ss.getSheetByName(CATALOGUE);
  if (!sh) return null;
  var v = sh.getDataRange().getValues();
  var head = v[0].map(function (h) { return String(h).trim(); });
  var col = function (name) { return head.map(lc_).indexOf(lc_(name)); };
  var iCat = col('Category'), iName = col('Product'), iTe = col('Telugu name'), iGrade = col('Grade'),
      iStock = col('Stock'), iShow = col('Show on website'), iPhoto = col('Photo file'), iPairs = col(PAIRS_COL);
  if (iCat < 0 || iName < 0) return null;
  var known = FIXED_COLS.concat(END_COLS, [PAIRS_COL]).map(lc_);
  var packCols = [];
  head.forEach(function (h, i) { if (h && known.indexOf(lc_(h)) < 0) packCols.push(i); });

  var products = [];
  for (var r = 1; r < v.length; r++) {
    var row = v[r], name = String(row[iName]).trim();
    if (!name) continue;
    var packs = {}, any = false;
    packCols.forEach(function (i) {
      var x = row[i], t = String(x).trim();
      if (t === '') return;
      if (typeof x === 'number') { packs[head[i]] = x; any = true; }
      else if (lc_(t) === 'on request') { packs[head[i]] = 0; any = true; }
      else if (/^\d+(\.\d+)?$/.test(t.replace(/[₹,\s]/g, ''))) { packs[head[i]] = Number(t.replace(/[₹,\s]/g, '')); any = true; }
    });
    if (!any) continue;
    products.push({
      cat: String(row[iCat]).trim(), name: name,
      te: iTe < 0 ? '' : String(row[iTe]).trim(),
      grade: iGrade < 0 ? '' : String(row[iGrade]).trim(),
      packs: packs,
      stock: iStock < 0 ? true : lc_(row[iStock]) !== 'out of stock',
      show: iShow < 0 ? true : lc_(row[iShow]) !== 'no',
      photo: iPhoto < 0 ? '' : String(row[iPhoto]).trim(),
      pairs: iPairs < 0 ? '' : String(row[iPairs]).trim().slice(0, 500)
    });
  }
  return products;
}

function offers_(ss) {
  var sh = ss.getSheetByName(OFFERS);
  if (!sh) return [];
  var v = sh.getDataRange().getValues();
  var head = v[0].map(lc_);
  var col = function (start) { for (var i = 0; i < head.length; i++) if (head[i].indexOf(start) === 0) return i; return -1; };
  var c = { code: col('code'), text: col('offer text'), type: col('type'), value: col('value'), max: col('max discount'),
            min: col('minimum'), from: col('start'), until: col('end'), active: col('active'), show: col('show') };
  var out = [];
  for (var r = 1; r < v.length; r++) {
    var row = v[r], code = String(row[c.code] || '').trim().toUpperCase();
    if (!code || c.active < 0 || lc_(row[c.active]) !== 'yes') continue;
    var type = OFFER_TYPES[lc_(row[c.type])];
    if (!type) continue;
    var value = num_(row[c.value]);
    if (type === 'percent' && value > 0 && value < 1) value = Math.round(value * 10000) / 100;   // typed as 10% in the sheet
    out.push({
      code: code, label: c.text < 0 ? '' : String(row[c.text]).trim(), type: type,
      value: value, maxOff: c.max < 0 ? 0 : num_(row[c.max]), minCart: c.min < 0 ? 0 : num_(row[c.min]),
      from: c.from < 0 ? '' : day_(row[c.from]), until: c.until < 0 ? '' : day_(row[c.until]),
      show: c.show < 0 ? true : lc_(row[c.show]) !== 'no'
    });
  }
  return out;
}

function offerOf_(ss, code) { return offers_(ss).filter(function (o) { return o.code === code; })[0] || null; }

function settings_(ss) {
  var s = { badge: true, count: 3, days: 30, min: 1, blocked: [], keepDays: 30, autoReviews: true,
            coupon: false, couponValue: 50, couponMin: 500, couponDays: 90, couponSame: false };
  var sh = ss.getSheetByName(SETTINGS);
  if (!sh) return s;
  sh.getDataRange().getValues().forEach(function (row) {
    var k = lc_(row[0]), x = row[1];
    if (k.indexOf('show most ordered badge') === 0) s.badge = lc_(x) !== 'no';
    else if (k.indexOf('number of products') === 0) s.count = Math.max(0, Math.min(20, Math.round(num_(x))));
    else if (k.indexOf('days of orders') === 0) s.days = Math.max(1, Math.min(365, Math.round(num_(x)) || 30));
    else if (k.indexOf('minimum orders') === 0) s.min = Math.max(1, Math.round(num_(x)) || 1);
    else if (k.indexOf('blocked phone') === 0) s.blocked = String(x).split(/[,;\n]/).map(phone_).filter(Boolean);
    else if (k.indexOf('days to keep unpaid') === 0) s.keepDays = Math.round(num_(x));
    else if (k.indexOf('show verified reviews') === 0) s.autoReviews = lc_(x) !== 'no';
    else if (k.indexOf('next-order coupon') === 0) s.coupon = lc_(x) === 'yes';
    else if (k.indexOf('coupon discount') === 0) s.couponValue = Math.round(num_(x)) || 50;
    else if (k.indexOf('coupon minimum') === 0) s.couponMin = Math.round(num_(x));
    else if (k.indexOf('coupon valid') === 0) s.couponDays = Math.max(1, Math.round(num_(x)) || 90);
    else if (k.indexOf('coupon only for') === 0) s.couponSame = lc_(x) === 'yes';
  });
  return s;
}

/* Counts, for each product, how many orders in the last N days included it.
   Reads the "Items" lines the website writes, e.g. "Almonds, Premium: 500 g x 2 = ₹1,110". */
function topProducts_(ss, names, set) {
  if (!set.count || !names.length) return [];
  var cache = CacheService.getScriptCache();
  var key = 'top|' + set.days + '|' + set.count + '|' + set.min + '|' + Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, names.join('|')).join('');
  var hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  var top = countTop_(ss.getSheetByName(SHEET), names, set, Date.now());
  cache.put(key, JSON.stringify(top), TOP_CACHE_SECONDS);
  return top;
}

function countTop_(sh, names, set, now) {
  if (!sh || sh.getLastRow() < 2) return [];
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(lc_);
  var iTime = head.indexOf('time (ist)'), iItems = head.indexOf('items'), iPay = head.indexOf('payment');
  if (iTime < 0 || iItems < 0) return [];
  var first = Math.max(2, sh.getLastRow() - 4999);
  var v = sh.getRange(first, 1, sh.getLastRow() - first + 1, sh.getLastColumn()).getValues();
  var since = now - set.days * 86400000;
  var sorted = names.slice().sort(function (a, b) { return b.length - a.length; });
  var low = sorted.map(lc_);
  var count = {}, last = {};
  v.forEach(function (row) {
    var t = when_(row[iTime]);
    if (!t || t < since || (iPay >= 0 && lc_(row[iPay]) === 'not received')) return;
    var seen = {};
    String(row[iItems] || '').split('\n').forEach(function (line) {
      var l = lc_(line).replace(/^[\d.\s\u2007\u2008]+/, '');
      for (var k = 0; k < low.length; k++) {
        var nx = l.charAt(low[k].length);
        if (l.indexOf(low[k]) === 0 && (nx === ',' || nx === ':' || nx === '')) { seen[sorted[k]] = true; break; }
      }
    });
    Object.keys(seen).forEach(function (n) { count[n] = (count[n] || 0) + 1; last[n] = Math.max(last[n] || 0, t); });
  });
  return Object.keys(count)
    .filter(function (n) { return count[n] >= set.min; })
    .sort(function (a, b) { return count[b] - count[a] || last[b] - last[a]; })
    .slice(0, set.count);
}

/* Times are kept as text "dd-MM-yyyy HH:mm:ss" (India time); a cell the sheet turned into a date also works. */
function when_(x) {
  if (x instanceof Date) x = clock_(x);
  var m = String(x).match(/^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})$/);
  if (!m) return 0;
  return Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +m[6]) - 330 * 60000;
}

function lc_(x) { return String(x == null ? '' : x).trim().toLowerCase(); }
function num_(x) { var n = Number(String(x == null ? '' : x).replace(/[₹,%\s]/g, '')); return isFinite(n) && n > 0 ? n : 0; }
function day_(x) {
  if (x instanceof Date) return Utilities.formatDate(x, TZ, 'yyyy-MM-dd');
  var t = String(x == null ? '' : x).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : '';
}

/* ---------------------------------------------------------------------
   Run once from the Apps Script editor (select setupCatalogue, press Run).
   Creates the Catalogue, Offers and Settings tabs with today's website prices
   and offer. A tab that already exists is left exactly as it is.
   --------------------------------------------------------------------- */
function setupCatalogue() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var made = [];
  if (!ss.getSheetByName(CATALOGUE)) { makeCatalogue_(ss); made.push(CATALOGUE); }
  if (!ss.getSheetByName(OFFERS)) { makeOffers_(ss); made.push(OFFERS); }
  if (!ss.getSheetByName(SETTINGS)) { makeSettings_(ss); addSettings_(ss); made.push(SETTINGS); }
  console.log(made.length ? 'Created tabs: ' + made.join(', ') : 'All three tabs already exist; nothing changed.');
}

function makeCatalogue_(ss) {
  var sh = ss.insertSheet(CATALOGUE);
  var head = FIXED_COLS.concat(SEED_PACKS, END_COLS);
  var rows = SEED_ROWS.length + 300;   // room for new products
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#fff0e3');
  sh.getRange(2, 1, SEED_ROWS.length, head.length).setValues(SEED_ROWS);
  var p0 = FIXED_COLS.length + 1, np = SEED_PACKS.length, s0 = p0 + np;
  var list = function (vals) { return SpreadsheetApp.newDataValidation().requireValueInList(vals, true).setAllowInvalid(false).build(); };
  sh.getRange(2, 1, rows, 1).setDataValidation(list(CAT_NAMES));
  sh.getRange(2, s0, rows, 1).setDataValidation(list(['In stock', 'Out of stock']));
  sh.getRange(2, s0 + 1, rows, 1).setDataValidation(list(['Yes', 'No']));
  var a1 = sh.getRange(2, p0).getA1Notation();
  sh.getRange(2, p0, rows, np).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireFormulaSatisfied('=OR(ISBLANK(' + a1 + '),AND(ISNUMBER(' + a1 + '),' + a1 + '>=0),' + a1 + '="On request")')
    .setAllowInvalid(false).setHelpText('Price in ₹, or On request, or leave blank if this size is not sold.').build());
  sh.getRange(2, p0, rows, np).setNumberFormat('#,##0').setHorizontalAlignment('right');
  sh.getRange(1, 1).setNote('Pick one of the four website categories.');
  sh.getRange(1, 2).setNote('Rows with the same Product name show as one product with several grades.');
  sh.getRange(1, 4).setNote('Grade or type, e.g. Classic, Premium, Royal. Leave blank if there is only one.');
  sh.getRange(1, p0).setNote('Pack size columns: price in ₹ for that size, "On request", or blank if not sold. You can add a new size by adding a column with its name before Stock.');
  sh.getRange(1, s0).setNote('Out of stock: shown on the website but cannot be added to the cart.');
  sh.getRange(1, s0 + 1).setNote('No: hidden from the website.');
  sh.getRange(1, s0 + 2).setNote('Photo file name in the website images folder, e.g. images/almonds.webp. Leave blank for the drawn icon.');
  sh.setFrozenRows(1);
  sh.setFrozenColumns(FIXED_COLS.length);
  sh.autoResizeColumns(1, head.length);
}

function makeOffers_(ss) {
  var sh = ss.insertSheet(OFFERS);
  var rows = [
    ['LAUNCH10', 'Launching offer: 10% off', 'Percent off', 10, '', '', '', '', 'Yes', 'Yes'],
    ['INTRO10', 'Intro offer: 10% off', 'Percent off', 10, 100, '', '', '', 'No', 'Yes'],
    ['FLAT50', '₹50 off on orders above ₹500', 'Flat ₹ off', 50, '', 500, '', '', 'No', 'Yes'],
    ['FREEDEL', 'Free delivery on any order', 'Free delivery', '', '', '', '', '', 'No', 'Yes']
  ];
  var n = 100;
  sh.getRange(1, 1, 1, OFFER_COLS.length).setValues([OFFER_COLS]).setFontWeight('bold').setBackground('#fff0e3');
  sh.getRange(2, 1, rows.length, OFFER_COLS.length).setValues(rows);
  var list = function (vals) { return SpreadsheetApp.newDataValidation().requireValueInList(vals, true).setAllowInvalid(false).build(); };
  sh.getRange(2, 3, n, 1).setDataValidation(list(['Percent off', 'Flat ₹ off', 'Free delivery']));
  sh.getRange(2, 9, n, 2).setDataValidation(list(['Yes', 'No']));
  sh.getRange(2, 4, n, 3).setDataValidation(SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).build());
  sh.getRange(2, 7, n, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build()).setNumberFormat('yyyy-mm-dd');
  sh.getRange(1, 1).setNote('The code customers type or tap: letters, numbers, - or _, 2 to 20 characters.');
  sh.getRange(1, 4).setNote('Percent off: the percent. Flat ₹ off: the rupees. Free delivery: leave blank.');
  sh.getRange(1, 5).setNote('Largest discount in ₹ for Percent off. Blank = no limit.');
  sh.getRange(1, 6).setNote('Offer works only when the items total reaches this. Blank = any order.');
  sh.getRange(1, 7).setNote('Optional. The offer starts on this date (India time).');
  sh.getRange(1, 8).setNote('Optional. The offer ends after this date.');
  sh.getRange(1, 9).setNote('Yes: offer is on. No: offer is off.');
  sh.getRange(1, 10).setNote('No: the offer is not listed in the cart and works only when the customer types the code.');
  sh.setFrozenRows(1);
  sh.autoResizeColumns(1, OFFER_COLS.length);
}

function makeSettings_(ss) {
  var sh = ss.insertSheet(SETTINGS);
  var rows = [
    ['Setting', 'Value'],
    ['Show Most ordered badge', 'Yes'],
    ['Number of products with the badge', 3],
    ['Days of orders counted', 30],
    ['Minimum orders for the badge', 1]
  ];
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  sh.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#fff0e3');
  sh.getRange(2, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No'], true).setAllowInvalid(false).build());
  sh.getRange(3, 2, 3, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(0, 365).setAllowInvalid(false).build());
  sh.getRange(2, 1).setNote('The badge goes on the products found in the most orders. Out of stock products never get it.');
  sh.setFrozenRows(1);
  sh.autoResizeColumns(1, 2);
}

/* =====================================================================
   Run once from the Apps Script editor (select addPairsColumn, press Run).
   Adds a "Pairs with" column at the end of the Catalogue tab, if it is not
   there yet. In it, write product names separated by commas, for example
   on the Cloves row:  Cashews, Raisins
   Those products are then suggested first in the cart's "You may also like"
   row when Cloves is in the cart. Running it again changes nothing.
   ===================================================================== */
function addPairsColumn() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CATALOGUE);
  if (!sh) { console.log('No Catalogue tab. Run setupCatalogue first.'); return; }
  var last = sh.getLastColumn();
  var head = sh.getRange(1, 1, 1, last).getValues()[0].map(lc_);
  if (head.indexOf(lc_(PAIRS_COL)) >= 0) { console.log('The Pairs with column is already there; nothing changed.'); return; }
  var c = last + 1;
  sh.getRange(1, c).setValue(PAIRS_COL).setFontWeight('bold').setBackground('#fff0e3')
    .setNote('Optional. Products to suggest in the cart when this product is in it, separated by commas, e.g. Cashews, Raisins. Use the names exactly as in the Product column.');
  sh.autoResizeColumn(c);
  console.log('Added the Pairs with column (column ' + c + ').');
}

/* Today's website prices and offer, used only by setupCatalogue(). */
var SEED_PACKS = ["100 g","250 g","500 g","750 g","1 kg","1 g","2 g","5 g","1 bottle","1 packet"];
/* Category, Product, Telugu name, Grade, one price per pack size (blank = size not sold), Stock, Show on website, Photo file */
var SEED_ROWS = [
  ["Dry fruits","Almonds","బాదం","Classic",120,280,535,770,960,"","","","","","In stock","Yes","images/almonds.webp"],
  ["Dry fruits","Almonds","బాదం","Premium",125,290,555,800,1000,"","","","","","In stock","Yes","images/almonds.webp"],
  ["Dry fruits","Almonds","బాదం","Royal",155,360,695,1000,1250,"","","","","","In stock","Yes","images/almonds.webp"],
  ["Dry fruits","Cashews","జీడిపప్పు","Classic",110,260,500,720,900,"","","","","","In stock","Yes","images/cashews.webp"],
  ["Dry fruits","Cashews","జీడిపప్పు","Premium",120,285,545,785,980,"","","","","","In stock","Yes","images/cashews.webp"],
  ["Dry fruits","Cashews","జీడిపప్పు","Royal",150,350,665,960,1200,"","","","","","In stock","Yes","images/cashews.webp"],
  ["Dry fruits","Pistachios","పిస్తా","Salted, in shell",225,520,1000,1440,1800,"","","","","","In stock","Yes","images/pistachios.webp"],
  ["Dry fruits","Pistachios","పిస్తా","Plain, Classic",340,785,1500,2160,2700,"","","","","","In stock","Yes","images/pistachios.webp"],
  ["Dry fruits","Pistachios","పిస్తా","Plain, Premium",355,825,1580,2280,2850,"","","","","","In stock","Yes","images/pistachios.webp"],
  ["Dry fruits","Walnuts","అక్రోట్","Classic",210,495,945,1360,1700,"","","","","","In stock","Yes","images/walnuts.webp"],
  ["Dry fruits","Walnuts","అక్రోట్","Premium",240,550,1050,1520,1900,"","","","","","In stock","Yes","images/walnuts.webp"],
  ["Dry fruits","Raisins","కిస్మిస్","Classic",58,135,255,370,460,"","","","","","In stock","Yes","images/raisins.webp"],
  ["Dry fruits","Raisins","కిస్మిస్","Premium",61,140,270,390,490,"","","","","","In stock","Yes","images/raisins.webp"],
  ["Dry fruits","Raisins","కిస్మిస్","Royal",65,150,290,415,520,"","","","","","In stock","Yes","images/raisins.webp"],
  ["Dry fruits","Dates","ఖర్జూరం","Classic",40,93,180,255,320,"","","","","","In stock","Yes","images/dates.webp"],
  ["Dry fruits","Dates","ఖర్జూరం","Premium",88,205,390,560,700,"","","","","","In stock","Yes","images/dates.webp"],
  ["Dry fruits","Dates","ఖర్జూరం","Royal",110,260,500,720,900,"","","","","","In stock","Yes","images/dates.webp"],
  ["Dry fruits","Dry dates (Chuhara)","ఎండు ఖర్జూరం","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/dry-dates.webp"],
  ["Dry fruits","Anjeer (dry figs)","అంజీర్","Classic",140,320,610,880,1100,"","","","","","In stock","Yes","images/anjeer.webp"],
  ["Dry fruits","Anjeer (dry figs)","అంజీర్","Premium",150,350,665,960,1200,"","","","","","In stock","Yes","images/anjeer.webp"],
  ["Dry fruits","Dry apricots","","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/dry-apricots.webp"],
  ["Dry fruits","Prunes","","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/prunes.webp"],
  ["Dry fruits","Dried cranberries","","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/dried-cranberries.webp"],
  ["Dry fruits","Dry coconut","ఎండు కొబ్బరి","Classic",28,64,120,175,220,"","","","","","In stock","Yes","images/dry-coconut.webp"],
  ["Dry fruits","Dry coconut","ఎండు కొబ్బరి","Premium",30,70,135,190,240,"","","","","","In stock","Yes","images/dry-coconut.webp"],
  ["Dry fruits","Makhana (fox nuts)","మఖానా","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/makhana.webp"],
  ["Dry fruits","Mixed dry fruits","","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/mixed-dry-fruits.webp"],
  ["Nuts and seeds","Peanuts","వేరుశనగ పప్పు","Raw","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/peanuts.webp"],
  ["Nuts and seeds","Peanuts","వేరుశనగ పప్పు","Roasted","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/peanuts.webp"],
  ["Nuts and seeds","Chironji (Sara pappu)","సార పప్పు","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/chironji.webp"],
  ["Nuts and seeds","Melon seeds (Magaz)","కర్బూజ గింజలు","Classic",45,105,200,290,360,"","","","","","In stock","Yes","images/melon-seeds.webp"],
  ["Nuts and seeds","Melon seeds (Magaz)","కర్బూజ గింజలు","Premium",50,115,220,320,400,"","","","","","In stock","Yes","images/melon-seeds.webp"],
  ["Nuts and seeds","Melon seeds (Magaz)","కర్బూజ గింజలు","Royal",56,130,250,360,450,"","","","","","In stock","Yes","images/melon-seeds.webp"],
  ["Nuts and seeds","Pumpkin seeds","గుమ్మడి గింజలు","Classic",82,190,365,530,660,"","","","","","In stock","Yes","images/pumpkin-seeds.webp"],
  ["Nuts and seeds","Pumpkin seeds","గుమ్మడి గింజలు","Premium",85,195,375,545,680,"","","","","","In stock","Yes","images/pumpkin-seeds.webp"],
  ["Nuts and seeds","Sunflower seeds","పొద్దుతిరుగుడు గింజలు","Classic",22,52,100,145,180,"","","","","","In stock","Yes","images/sunflower-seeds.webp"],
  ["Nuts and seeds","Sunflower seeds","పొద్దుతిరుగుడు గింజలు","Premium",25,58,110,160,200,"","","","","","In stock","Yes","images/sunflower-seeds.webp"],
  ["Nuts and seeds","Watermelon seeds","పుచ్చ గింజలు","Classic",81,190,360,520,650,"","","","","","In stock","Yes","images/watermelon-seeds.webp"],
  ["Nuts and seeds","Watermelon seeds","పుచ్చ గింజలు","Premium",85,195,375,545,680,"","","","","","In stock","Yes","images/watermelon-seeds.webp"],
  ["Nuts and seeds","Flax seeds","అవిసె గింజలు","Classic",20,46,89,130,160,"","","","","","In stock","Yes","images/flax-seeds.webp"],
  ["Nuts and seeds","Flax seeds","అవిసె గింజలు","Premium",22,52,100,145,180,"","","","","","In stock","Yes","images/flax-seeds.webp"],
  ["Nuts and seeds","Chia seeds","చియా గింజలు","Classic",32,75,145,210,260,"","","","","","In stock","Yes","images/chia-seeds.webp"],
  ["Nuts and seeds","Chia seeds","చియా గింజలు","Premium",38,87,165,240,300,"","","","","","In stock","Yes","images/chia-seeds.webp"],
  ["Nuts and seeds","Sabja (basil seeds)","సబ్జా గింజలు","Classic",35,81,155,225,280,"","","","","","In stock","Yes","images/sabja.webp"],
  ["Nuts and seeds","Sabja (basil seeds)","సబ్జా గింజలు","Premium",38,87,165,240,300,"","","","","","In stock","Yes","images/sabja.webp"],
  ["Nuts and seeds","Sesame seeds","నువ్వులు","White","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/sesame-seeds.webp"],
  ["Nuts and seeds","Sesame seeds","నువ్వులు","Black","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/sesame-seeds.webp"],
  ["Nuts and seeds","Mixed seeds","","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/mixed-seeds.webp"],
  ["Nuts and seeds","Areca nut (Vakkalu)","వక్కలు","Classic",75,175,335,480,600,"","","","","","In stock","Yes",""],
  ["Nuts and seeds","Areca nut (Vakkalu)","వక్కలు","Premium",86,200,385,550,690,"","","","","","In stock","Yes",""],
  ["Nuts and seeds","Areca nut (Vakkalu)","వక్కలు","Royal",98,225,435,625,780,"","","","","","In stock","Yes",""],
  ["Nuts and seeds","Halim seeds (garden cress)","హలీమ్ గింజలు","Classic",20,46,89,130,160,"","","","","","In stock","Yes",""],
  ["Nuts and seeds","Halim seeds (garden cress)","హలీమ్ గింజలు","Premium",22,52,100,145,180,"","","","","","In stock","Yes",""],
  ["Whole spices","Green cardamom","యాలకులు","Classic",400,930,1780,2560,3200,"","","","","","In stock","Yes","images/green-cardamom.webp"],
  ["Whole spices","Green cardamom","యాలకులు","Premium",440,1010,1940,2800,3500,"","","","","","In stock","Yes","images/green-cardamom.webp"],
  ["Whole spices","Green cardamom","యాలకులు","Royal",490,1130,2160,3120,3900,"","","","","","In stock","Yes","images/green-cardamom.webp"],
  ["Whole spices","Black cardamom","పెద్ద యాలకులు","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/black-cardamom.webp"],
  ["Whole spices","Cinnamon","దాల్చిన చెక్క","Classic",38,87,165,240,300,"","","","","","In stock","Yes","images/cinnamon.webp"],
  ["Whole spices","Cinnamon","దాల్చిన చెక్క","Premium",44,100,195,280,350,"","","","","","In stock","Yes","images/cinnamon.webp"],
  ["Whole spices","Cinnamon","దాల్చిన చెక్క","Royal",60,140,265,385,480,"","","","","","In stock","Yes","images/cinnamon.webp"],
  ["Whole spices","Cloves","లవంగాలు","Classic",145,335,640,920,1150,"","","","","","In stock","Yes","images/cloves.webp"],
  ["Whole spices","Cloves","లవంగాలు","Premium",155,360,695,1000,1250,"","","","","","In stock","Yes","images/cloves.webp"],
  ["Whole spices","Cloves","లవంగాలు","Royal",170,390,750,1080,1350,"","","","","","In stock","Yes","images/cloves.webp"],
  ["Whole spices","Bay leaf (Biryani leaf)","బిర్యానీ ఆకు","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/bay-leaf.webp"],
  ["Whole spices","Star anise","అనాస పువ్వు","Classic",62,145,280,400,500,"","","","","","In stock","Yes","images/star-anise.webp"],
  ["Whole spices","Star anise","అనాస పువ్వు","Premium",75,175,335,480,600,"","","","","","In stock","Yes","images/star-anise.webp"],
  ["Whole spices","Star anise","అనాస పువ్వు","Royal",85,195,375,545,680,"","","","","","In stock","Yes","images/star-anise.webp"],
  ["Whole spices","Mace (Japatri)","జాపత్రి","Classic",340,785,1500,2160,2700,"","","","","","In stock","Yes","images/mace.webp"],
  ["Whole spices","Mace (Japatri)","జాపత్రి","Premium",375,870,1670,2400,3000,"","","","","","In stock","Yes","images/mace.webp"],
  ["Whole spices","Mace (Japatri)","జాపత్రి","Royal",400,930,1780,2560,3200,"","","","","","In stock","Yes","images/mace.webp"],
  ["Whole spices","Nutmeg","జాజికాయ","Classic",105,245,470,680,850,"","","","","","In stock","Yes","images/nutmeg.webp"],
  ["Whole spices","Nutmeg","జాజికాయ","Premium",110,260,500,720,900,"","","","","","In stock","Yes","images/nutmeg.webp"],
  ["Whole spices","Black stone flower","రాతి పువ్వు","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/black-stone-flower.webp"],
  ["Whole spices","Marathi moggu","మరాఠీ మొగ్గ","Classic",75,175,335,480,600,"","","","","","In stock","Yes","images/marathi-moggu.webp"],
  ["Whole spices","Marathi moggu","మరాఠీ మొగ్గ","Premium",82,190,365,530,660,"","","","","","In stock","Yes","images/marathi-moggu.webp"],
  ["Whole spices","Shahi jeera","షాజీరా","Classic",35,81,155,225,280,"","","","","","In stock","Yes","images/shahi-jeera.webp"],
  ["Whole spices","Shahi jeera","షాజీరా","Premium",44,100,195,280,350,"","","","","","In stock","Yes","images/shahi-jeera.webp"],
  ["Whole spices","Cumin (Jeera)","జీలకర్ర","Classic",41,96,185,265,330,"","","","","","In stock","Yes","images/cumin.webp"],
  ["Whole spices","Cumin (Jeera)","జీలకర్ర","Premium",45,105,200,290,360,"","","","","","In stock","Yes","images/cumin.webp"],
  ["Whole spices","Cumin (Jeera)","జీలకర్ర","Royal",50,115,220,320,400,"","","","","","In stock","Yes","images/cumin.webp"],
  ["Whole spices","Fennel (Sompu)","సోంపు","Classic",31,72,140,200,250,"","","","","","In stock","Yes","images/fennel.webp"],
  ["Whole spices","Fennel (Sompu)","సోంపు","Premium",62,145,280,400,500,"","","","","","In stock","Yes","images/fennel.webp"],
  ["Whole spices","Mustard seeds (Aavalu)","ఆవాలు","Classic",16,38,72,105,130,"","","","","","In stock","Yes",""],
  ["Whole spices","Mustard seeds (Aavalu)","ఆవాలు","Premium",20,46,89,130,160,"","","","","","In stock","Yes",""],
  ["Whole spices","Fenugreek seeds (Menthulu)","మెంతులు","Classic",14,32,61,88,110,"","","","","","In stock","Yes",""],
  ["Whole spices","Fenugreek seeds (Menthulu)","మెంతులు","Premium",18,41,78,110,140,"","","","","","In stock","Yes",""],
  ["Whole spices","Fenugreek seeds (Menthulu)","మెంతులు","Royal",20,46,89,130,160,"","","","","","In stock","Yes",""],
  ["Whole spices","Ajwain (Vaamu)","వాము","Classic",34,78,150,215,270,"","","","","","In stock","Yes",""],
  ["Whole spices","Ajwain (Vaamu)","వాము","Premium",38,87,165,240,300,"","","","","","In stock","Yes",""],
  ["Whole spices","Ajwain (Vaamu)","వాము","Royal",52,120,235,335,420,"","","","","","In stock","Yes",""],
  ["Whole spices","Black pepper","మిరియాలు","Classic",110,255,490,705,880,"","","","","","In stock","Yes","images/black-pepper.webp"],
  ["Whole spices","Black pepper","మిరియాలు","Premium",120,275,525,760,950,"","","","","","In stock","Yes","images/black-pepper.webp"],
  ["Whole spices","Black pepper","మిరియాలు","Royal",125,290,555,800,1000,"","","","","","In stock","Yes","images/black-pepper.webp"],
  ["Whole spices","Coriander seeds","ధనియాలు","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/coriander-seeds.webp"],
  ["Whole spices","Poppy seeds (Khus khus)","గసగసాలు","Classic",180,420,805,1160,1450,"","","","","","In stock","Yes","images/poppy-seeds.webp"],
  ["Whole spices","Poppy seeds (Khus khus)","గసగసాలు","Premium",200,465,890,1280,1600,"","","","","","In stock","Yes","images/poppy-seeds.webp"],
  ["Whole spices","Poppy seeds (Khus khus)","గసగసాలు","Royal",210,495,945,1360,1700,"","","","","","In stock","Yes","images/poppy-seeds.webp"],
  ["Whole spices","Dry red chillies","ఎండు మిరపకాయలు","Guntur","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/dry-red-chillies.webp"],
  ["Whole spices","Dry red chillies","ఎండు మిరపకాయలు","Kashmiri","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/dry-red-chillies.webp"],
  ["Whole spices","Kasuri methi","కసూరి మేతి","Classic",50,115,220,320,400,"","","","","","In stock","Yes","images/kasuri-methi.webp"],
  ["Whole spices","Kasuri methi","కసూరి మేతి","Premium",56,130,250,360,450,"","","","","","In stock","Yes","images/kasuri-methi.webp"],
  ["Whole spices","Saffron (Kesar)","కుంకుమ పువ్వు","Iranian","","","","","","On request","On request","On request","","","In stock","Yes","images/saffron.webp"],
  ["Whole spices","Saffron (Kesar)","కుంకుమ పువ్వు","Kashmiri","","","","","","On request","On request","On request","","","In stock","Yes","images/saffron.webp"],
  ["Masala and more","Biryani masala powder","బిర్యానీ మసాలా","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/biryani-masala-powder.webp"],
  ["Masala and more","Garam masala powder","గరం మసాలా","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/garam-masala-powder.webp"],
  ["Masala and more","Chicken masala","చికెన్ మసాలా","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/chicken-masala.webp"],
  ["Masala and more","Mutton masala","మటన్ మసాలా","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/mutton-masala.webp"],
  ["Masala and more","Turmeric powder","పసుపు","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/turmeric-powder.webp"],
  ["Masala and more","Red chilli powder (Karam)","కారం","Standard",54,125,240,345,430,"","","","","","In stock","Yes","images/red-chilli-powder.webp"],
  ["Masala and more","Coriander powder","ధనియాల పొడి","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/coriander-powder.webp"],
  ["Masala and more","Cumin powder","జీలకర్ర పొడి","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/cumin-powder.webp"],
  ["Masala and more","Ginger garlic paste","అల్లం వెల్లుల్లి పేస్ట్","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/ginger-garlic-paste.webp"],
  ["Masala and more","Fried onions (Birista)","వేయించిన ఉల్లిపాయలు","Standard","On request","On request","On request","On request","On request","","","","","","In stock","Yes","images/fried-onions.webp"],
  ["Masala and more","Patika bellam chips (rock sugar)","పటిక బెల్లం చిప్స్","Classic",10,23,44,64,80,"","","","","","In stock","Yes",""],
  ["Masala and more","Patika bellam chips (rock sugar)","పటిక బెల్లం చిప్స్","Premium",11,26,50,72,90,"","","","","","In stock","Yes",""],
  ["Masala and more","Kewra water","కేవడా నీళ్ళు","Regular","","","","","","","","","On request","","In stock","Yes","images/kewra-water.webp"],
  ["Masala and more","Rose water","రోజ్ వాటర్","Regular","","","","","","","","","On request","","In stock","Yes","images/rose-water.webp"],
  ["Masala and more","Food colour (biryani orange)","","Regular","","","","","","","","","","On request","In stock","Yes","images/food-colour.webp"],
  ["Masala and more","Biryani whole spice kit","","Regular","","","","","","","","","","On request","In stock","Yes","images/biryani-whole-spice-kit.webp"]
];
