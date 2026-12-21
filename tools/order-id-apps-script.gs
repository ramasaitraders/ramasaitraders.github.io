/**
 * Rama Sai Traders: order ID counter and order log.
 *
 * A Google Apps Script web app, kept inside the Google Sheet that logs
 * the orders. The website calls it once when a customer taps
 * "Send order on WhatsApp" (or "Copy order text") and gets back the next
 * order ID for the day, in India time:
 *
 *   RST-DDMMYY-NNN   e.g. RST-171226-001, RST-171226-002, ...
 *
 * The count starts again at 001 every day. LockService makes sure two
 * customers ordering at the same moment never get the same number.
 * Each order is also written as one row in the "Orders" tab.
 *
 * The same script also serves the shop catalogue (prices, stock, offers and the
 * "Most ordered" badge) from the Catalogue, Offers and Settings tabs of this sheet.
 * Run setupCatalogue() once to create those tabs.
 *
 * Deploy steps: see tools/ORDER-ID-SETUP.md and tools/CATALOGUE-SETUP.md in the
 * website repository.
 */

var TZ = 'Asia/Kolkata';
var PREFIX = 'RST';
var SHEET = 'Orders';
var HEADER = ['Time (IST)', 'Order ID', 'Name', 'Phone', 'Order type', 'Items',
              'Total', 'Address', 'Map link', 'Notes'];

/* Website call: issues the next ID and logs the order. */
function doPost(e) {
  var data = {};
  try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { data = {}; }
  var now = new Date();
  var day = Utilities.formatDate(now, TZ, 'ddMMyy');
  var id;
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (err) {
    return json_({ ok: false, error: 'busy' });   // the site then uses its own fallback ID
  }
  try {
    var props = PropertiesService.getScriptProperties();
    var key = 'count-' + day;
    var n = Number(props.getProperty(key) || 0) + 1;
    props.setProperty(key, String(n));
    id = PREFIX + '-' + day + '-' + ('00' + n).slice(-3);
    try {
      sheet_().appendRow([
        Utilities.formatDate(now, TZ, 'dd-MM-yyyy HH:mm:ss'), id,
        cut_(data.name, 100), cut_(data.phone, 30), cut_(data.type, 40),
        cut_(data.items, 4000), cut_(data.total, 100), cut_(data.address, 500),
        cut_(data.map, 300), cut_(data.notes, 1000)
      ]);
    } catch (err) {
      console.error('Order ' + id + ' not logged: ' + err);   // the ID is still given out
    }
  } finally {
    lock.releaseLock();
  }
  cleanup_(day);
  return json_({ ok: true, id: id });
}

/* Website call with ?catalogue=1: products, offers and "Most ordered" list from the
   Catalogue, Offers and Settings tabs. Without it, opening the web app URL only shows
   today's order count; it never issues an ID. */
function doGet(e) {
  if (e && e.parameter && e.parameter.catalogue) {
    try { return json_(catalogue_()); }
    catch (err) { console.error('Catalogue not read: ' + err); return json_({ ok: false, error: 'catalogue unavailable' }); }
  }
  var day = Utilities.formatDate(new Date(), TZ, 'ddMMyy');
  var n = Number(PropertiesService.getScriptProperties().getProperty('count-' + day) || 0);
  return json_({ ok: true, service: 'Rama Sai Traders order IDs', today: day, ordersToday: n });
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.appendRow(HEADER);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADER.length).setFontWeight('bold');
  }
  return sh;
}

/* Removes day counters older than about 10 days so the store stays small. */
function cleanup_(day) {
  var props = PropertiesService.getScriptProperties();
  var all = props.getKeys();
  if (all.length < 15) return;
  var keep = {};
  for (var i = 0; i < 10; i++) {
    keep['count-' + Utilities.formatDate(new Date(Date.now() - i * 86400000), TZ, 'ddMMyy')] = true;
  }
  all.forEach(function (k) { if (k.indexOf('count-') === 0 && !keep[k]) props.deleteProperty(k); });
}

function cut_(v, max) {
  var s = v == null ? '' : String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s;   // keep the sheet from reading customer text as a formula
  return s.length > max ? s.slice(0, max) : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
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
var PAIRS_COL = 'Pairs with';   // optional column: products to suggest in the cart's "Add a little more" row
var OFFER_COLS = ['Code', 'Offer text', 'Type', 'Value', 'Max discount ₹', 'Minimum items total ₹',
                  'Start date', 'End date', 'Active', 'Show in cart'];
var OFFER_TYPES = { 'percent off': 'percent', 'flat ₹ off': 'flat', 'free delivery': 'freedelivery' };
var TOP_CACHE_SECONDS = 300;

function catalogue_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(CATALOGUE);
  if (!sh) return { ok: false, error: 'no Catalogue tab' };
  var v = sh.getDataRange().getValues();
  var head = v[0].map(function (h) { return String(h).trim(); });
  var col = function (name) { return head.map(lc_).indexOf(lc_(name)); };
  var iCat = col('Category'), iName = col('Product'), iTe = col('Telugu name'), iGrade = col('Grade'),
      iStock = col('Stock'), iShow = col('Show on website'), iPhoto = col('Photo file'), iPairs = col(PAIRS_COL);
  if (iCat < 0 || iName < 0) return { ok: false, error: 'Catalogue tab needs Category and Product columns' };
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

  var shown = {};
  products.forEach(function (p) { if (p.show) shown[p.name] = true; });
  var set = settings_(ss);
  var top = set.badge ? topProducts_(ss, Object.keys(shown), set) : [];
  return { ok: true, products: products, offers: offers_(ss), top: top };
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

function settings_(ss) {
  var s = { badge: true, count: 3, days: 30, min: 1 };
  var sh = ss.getSheetByName(SETTINGS);
  if (!sh) return s;
  sh.getDataRange().getValues().forEach(function (row) {
    var k = lc_(row[0]), x = row[1];
    if (k.indexOf('show most ordered badge') === 0) s.badge = lc_(x) !== 'no';
    else if (k.indexOf('number of products') === 0) s.count = Math.max(0, Math.min(20, Math.round(num_(x))));
    else if (k.indexOf('days of orders') === 0) s.days = Math.max(1, Math.min(365, Math.round(num_(x)) || 30));
    else if (k.indexOf('minimum orders') === 0) s.min = Math.max(1, Math.round(num_(x)) || 1);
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
  var iTime = head.indexOf('time (ist)'), iItems = head.indexOf('items');
  if (iTime < 0 || iItems < 0) return [];
  var first = Math.max(2, sh.getLastRow() - 4999);
  var v = sh.getRange(first, 1, sh.getLastRow() - first + 1, sh.getLastColumn()).getValues();
  var since = now - set.days * 86400000;
  var sorted = names.slice().sort(function (a, b) { return b.length - a.length; });
  var low = sorted.map(lc_);
  var count = {}, last = {};
  v.forEach(function (row) {
    var t = when_(row[iTime]);
    if (!t || t < since) return;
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

/* The Orders tab stores time as text "dd-MM-yyyy HH:mm:ss" (India time); a cell the sheet turned into a date also works. */
function when_(x) {
  if (x instanceof Date) return x.getTime();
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
  if (!ss.getSheetByName(SETTINGS)) { makeSettings_(ss); made.push(SETTINGS); }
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
   Those products are then suggested first in the cart's "Add a little more"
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
