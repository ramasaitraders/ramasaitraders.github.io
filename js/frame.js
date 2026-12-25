/* The parts that every page of the site shares: the colour theme, the top of the page and the foot of the page.
   Each page loads this file as the first thing in its <body>. The shop itself (products, cart, checkout) is js/shop.js. */

/* ================================================================
   COLOUR THEME: change the word below to switch the whole page.
   Choices: orange, green, forest, marigold, maroon, teal, almond, royal
   (all flat colours, no gradients; "almond" is the shop's chosen theme)
   To preview a theme without changing anything, add ?theme=NAME to
   the page address, e.g. /?theme=forest
   ================================================================ */
var THEME = "almond";
(function () {
  var T = {
    orange:   {hd1:"#fc8019",hd2:"#f26a10",hd3:"#e25a06",glow1:"255,226,140",glow2:"255,190,120",tsh:"120,40,0",chipbg:"rgba(120,40,0,.16)",chipline:"rgba(255,255,255,.55)",brand:"#fc8019",go:"#c94f06",gorgb:"201,79,6",brandsoft:"#fff0e3",deep:"#8a3603",exptx:"#a84204",tile:"#fff6ea",bgtop:"#ffeedd",bg:"#fff7f0",bgend:"#fffaf5",topbg:"rgba(255,247,240,.95)",line:"#f1e2d5",cardline:"#f3e6da",shrgb:"140,70,10",cart1:"#e8650a",cart2:"#c24a04",veil:"rgba(40,20,5,.45)",dash:"#e6c9b0",field:"#fffdfb",ink:"#282c3f",mute:"#686b78",meta:"#fc8019"},
    green:    {hd1:"#07612f",hd2:"#0b7a3e",hd3:"#0f8444",glow1:"255,214,102",glow2:"160,240,170",tsh:"0,50,20",chipbg:"rgba(255,255,255,.14)",chipline:"rgba(255,255,255,.4)",brand:"#0b7a3e",go:"#0a7f3f",gorgb:"10,127,63",brandsoft:"#e3f5e8",deep:"#0b5c30",exptx:"#0b6b37",tile:"#fff6e6",bgtop:"#e6f6ea",bg:"#f1f9f2",bgend:"#f7fbf3",topbg:"rgba(241,249,242,.95)",line:"#dcebdf",cardline:"#e6f0e8",shrgb:"20,90,45",cart1:"#0b8a43",cart2:"#07612f",veil:"rgba(5,30,15,.45)",dash:"#bcd9c4",field:"#fbfefb",ink:"#1d2a20",mute:"#5d6b60",meta:"#0b7a3e"},
    forest:   {hd1:"#0b3d24",hd2:"#11552f",hd3:"#176b3a",glow1:"240,196,90",glow2:"212,160,23",tsh:"0,30,12",chipbg:"rgba(255,255,255,.1)",chipline:"rgba(240,200,110,.6)",brand:"#d4a017",go:"#14633a",gorgb:"20,99,58",brandsoft:"#fbf4df",deep:"#6b4d00",exptx:"#0f5a33",tile:"#fbf5e8",bgtop:"#efe9d6",bg:"#f8f5ea",bgend:"#fbfaf4",topbg:"rgba(248,245,234,.95)",line:"#e8e0c8",cardline:"#ece4cf",shrgb:"60,50,10",cart1:"#176b3a",cart2:"#0b3d24",veil:"rgba(10,25,15,.5)",dash:"#d9c99a",field:"#fffef9",ink:"#1f2a22",mute:"#5f665c",meta:"#0b3d24"},
    marigold: {hd1:"#ffb627",hd2:"#f99a0c",hd3:"#ef7f00",glow1:"255,240,170",glow2:"255,220,120",tsh:"110,50,0",chipbg:"rgba(110,50,0,.16)",chipline:"rgba(255,255,255,.6)",brand:"#f59e0b",go:"#a84f00",gorgb:"168,79,0",brandsoft:"#fff4dc",deep:"#7a3d00",exptx:"#9a4a00",tile:"#fff8e8",bgtop:"#fff0cc",bg:"#fffaee",bgend:"#fffcf5",topbg:"rgba(255,250,238,.95)",line:"#f3e5c4",cardline:"#f4e8cc",shrgb:"130,85,0",cart1:"#c26100",cart2:"#9a4600",veil:"rgba(40,25,0,.45)",dash:"#e8cf9a",field:"#fffef8",ink:"#2c2a22",mute:"#6b675c",meta:"#f99a0c"},
    maroon:   {hd1:"#5e1220",hd2:"#7c1d2c",hd3:"#962738",glow1:"240,196,90",glow2:"212,160,23",tsh:"40,0,8",chipbg:"rgba(255,255,255,.1)",chipline:"rgba(240,200,110,.6)",brand:"#d4a017",go:"#8a1c2e",gorgb:"138,28,46",brandsoft:"#fbf0e6",deep:"#6e1424",exptx:"#7c1d2c",tile:"#fbf4ea",bgtop:"#f6e6df",bg:"#fbf5f1",bgend:"#fdfaf7",topbg:"rgba(251,245,241,.95)",line:"#eedfd6",cardline:"#f1e4dc",shrgb:"90,30,30",cart1:"#962738",cart2:"#5e1220",veil:"rgba(35,5,10,.5)",dash:"#dfc2b3",field:"#fffdfb",ink:"#2b2224",mute:"#6d6264",meta:"#5e1220"},
    teal:     {hd1:"#0b5f59",hd2:"#0f766e",hd3:"#138a80",glow1:"255,214,120",glow2:"130,230,215",tsh:"0,40,36",chipbg:"rgba(255,255,255,.13)",chipline:"rgba(255,255,255,.45)",brand:"#14a090",go:"#0f716a",gorgb:"15,113,106",brandsoft:"#e3f5f2",deep:"#0b524c",exptx:"#0d655e",tile:"#fdf6e8",bgtop:"#e0f3f0",bg:"#f1faf8",bgend:"#f7fcfb",topbg:"rgba(241,250,248,.95)",line:"#d6ebe7",cardline:"#e0efec",shrgb:"10,80,70",cart1:"#138a80",cart2:"#0b5f59",veil:"rgba(0,30,28,.45)",dash:"#b5d9d2",field:"#fbfefd",ink:"#1d2a29",mute:"#5c6a68",meta:"#0f766e"},
    almond:   {hd1:"#6e4523",hd2:"#6e4523",hd3:"#6e4523",glow1:"255,222,150",glow2:"240,200,140",tsh:"50,25,5",chipbg:"rgba(255,255,255,.08)",chipline:"rgba(224,187,115,.75)",brand:"#c8913f",go:"#7f4d22",gorgb:"127,77,34",brandsoft:"#f8eedf",deep:"#5e3a1a",exptx:"#6e4523",tile:"#fbf3e6",bgtop:"#faf5ec",bg:"#faf5ec",bgend:"#faf5ec",topbg:"rgba(250,245,236,.96)",line:"#eadfcd",cardline:"#eee4d4",shrgb:"100,65,25",cart1:"#6e4523",cart2:"#6e4523",veil:"rgba(35,20,5,.5)",dash:"#dcc5a3",field:"#fffdf9",ink:"#2d261f",mute:"#6b6259",gold:"#e0bb73",golddk:"#a97c34",meta:"#6e4523"},
    royal:    {hd1:"#3d1a6e",hd2:"#55278f",hd3:"#6a35a8",glow1:"240,196,90",glow2:"190,150,255",tsh:"25,5,50",chipbg:"rgba(255,255,255,.12)",chipline:"rgba(240,200,110,.6)",brand:"#e0a526",go:"#5a2a95",gorgb:"90,42,149",brandsoft:"#f2ecfa",deep:"#45207a",exptx:"#55278f",tile:"#fbf6ec",bgtop:"#ece4f6",bg:"#f7f4fb",bgend:"#fbfafd",topbg:"rgba(247,244,251,.95)",line:"#e4dcef",cardline:"#e9e2f2",shrgb:"60,30,100",cart1:"#6a35a8",cart2:"#3d1a6e",veil:"rgba(20,5,40,.5)",dash:"#cdbde3",field:"#fdfcff",ink:"#26222d",mute:"#66606e",meta:"#3d1a6e"}
  };
  try { var q = new URLSearchParams(location.search).get("theme"); if (q && T[q]) THEME = q; } catch (e) {}
  var t = T[THEME] || T.orange, r = document.documentElement.style;
  for (var k in t) if (k !== "meta") r.setProperty("--" + k, t[k]);
  var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", t.meta);
  document.documentElement.setAttribute("data-theme", THEME);
})();

/* ================================================================
   TOP OF THE PAGE: icons, header, moving offer strip, search box and category row. It goes in before the page's own text.
   ================================================================ */
var RST_PAGE = document.body.getAttribute("data-page") || "";   // "" on the home page
document.body.insertAdjacentHTML("afterbegin", `<p style="margin:0;padding:7px 14px;background:#1f2937;color:#fff;font-size:13px;line-height:1.35;font-weight:600;text-align:center">Preview, not the live site. Orders and payments here are not real.</p><!-- the WhatsApp logo as WhatsApp draws it (Simple Icons, CC0); used by every WhatsApp button -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="i-wa" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></symbol>
<!-- line icons of the Delivery screen, 24 x 24; the colour and the line come from the style of the svg that uses them -->
<symbol id="i-me" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M4.8 19.6c.9-3.6 3.7-5.4 7.2-5.4s6.3 1.8 7.2 5.4"/></symbol>
<symbol id="i-two" viewBox="0 0 24 24"><circle cx="9" cy="8.4" r="3.2"/><path d="M2.8 19c.7-3.3 3-5 6.2-5s5.5 1.7 6.2 5M15.6 5.6a3.2 3.2 0 0 1 0 5.7M17.3 14.4c2 .6 3.4 2.1 3.9 4.6"/></symbol>
<symbol id="i-home" viewBox="0 0 24 24"><path d="M4 11.2 12 4.5l8 6.7V19a1 1 0 0 1-1 1h-4.6v-5.2H9.6V20H5a1 1 0 0 1-1-1z"/></symbol>
<symbol id="i-work" viewBox="0 0 24 24"><rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M8.8 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3.4A1.5 1.5 0 0 1 15.2 6v1.5M3.5 12.6h17"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-6.5-6.2-6.5-11.3a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.7" r="2.3"/></symbol>
<symbol id="i-gps" viewBox="0 0 24 24"><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3"/></symbol>
<symbol id="i-map" viewBox="0 0 24 24"><path d="m3.5 6.5 5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13"/></symbol>
<symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5.5v13M5.5 12h13"/></symbol></svg>
<header>
  <img class="art art-t" src="images/art-top.webp" alt="" aria-hidden="true" loading="lazy">
  <img class="art art-s" src="images/art-sprig-bottom.webp" alt="" aria-hidden="true" loading="lazy">
  <img class="art art-b" src="images/art-bottom-clear.webp" alt="" aria-hidden="true" loading="lazy">
  <img class="art art-ph" src="images/art-phone-rest.webp" alt="" aria-hidden="true" loading="lazy">
  <img class="art art-pbr" src="images/art-phone-leaf.webp" alt="" aria-hidden="true" loading="lazy">
  <div class="wrap hd">
    ${RST_PAGE ? '<a class="brand" href="index.html" aria-label="Rama Sai Traders, home page">' : '<div class="brand">'}
      <div class="logo" id="logo" aria-hidden="true"></div>
      ${RST_PAGE ? '<p class="sname" id="shopName">Rama Sai Traders</p>' : '<h1 class="sname" id="shopName">Rama Sai Traders</h1>'}
    ${RST_PAGE ? '</a>' : '</div>'}
    <div class="badge" id="badge" hidden></div>
  </div>
</header>
${RST_PAGE ? "" : `
<!-- home page only: what the shop is and where, with directions and a call button. js/shop.js fills in the two addresses (SHOP.maps, SHOP.phone) -->
<section class="wrap shopline" aria-label="Our shop"><p>Dry fruits shop in One&nbsp;Town, Vijayawada</p><span class="slbtns"><a id="slMap" href="#" target="_blank" rel="noopener"></a><a id="slCall" href="#"></a></span></section>
`}
<section class="wrap ticker" aria-label="Offers"><button class="tick" id="tick" type="button" aria-pressed="false" title="Tap to pause or play"><span class="trail" id="trail"></span></button></section>

<section class="wrap" aria-label="Rate your last order"><div class="ask" id="ask" hidden></div></section>

<nav class="top" aria-label="Search and categories">
  <div class="wrap">
    <input class="search" type="search" id="q" placeholder="Search badam, kaju, బాదం…" aria-label="Search products" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">
    <div class="tabs" id="tabs" role="group" aria-label="Categories"></div>
  </div>
</nav>`);

/* ================================================================
   FOOT OF THE PAGE: reviews, about us, contact us, small print, cart button, pack and review sheets, checkout.
   js/shop.js puts it at the end of the page.
   ================================================================ */
var RST_FOOT = `<section class="wrap tst" id="tst" aria-labelledby="tstTitle"><h2 id="tstTitle">Customer reviews</h2><div id="tstBody"></div></section>

<section class="wrap about" id="about" aria-labelledby="aboutTitle" hidden><h2 id="aboutTitle">About us</h2><div class="acard" id="aboutBody"></div></section>

<section class="wrap about" id="contactUs" aria-labelledby="contactTitle"><h2 id="contactTitle">Contact us</h2><div class="acard" id="contactBody"></div></section>

<div class="wrap"><footer>Packaging may vary depending on stock availability and the time of ordering. Product quality remains the same. Stock is confirmed on WhatsApp before delivery. Pictures are for illustration purposes only.</footer></div>

<aside aria-label="Cart and WhatsApp">
<div class="bar" id="bar" hidden>
  <div class="wrap">
    <button class="cartbtn" id="openCart" type="button">
      <span class="cpics" id="barPics" aria-hidden="true"></span>
      <span class="ctx"><strong>View cart</strong><small id="barCount" role="status"></small></span>
      <span class="cgo" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M9.5 5.5 16 12l-6.5 6.5"/></svg></span>
    </button>
  </div>
</div>

<a class="wafab" id="waFab" href="#" aria-label="Chat with us on WhatsApp"><svg aria-hidden="true"><use href="#i-wa"/></svg></a>
</aside>

<div class="veil" id="optVeil" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="optTitle" id="optSheet"></div></div>
<div class="veil" id="picVeil" hidden><div class="sheet picbox" role="dialog" aria-modal="true" aria-labelledby="picTitle" id="picSheet"></div></div>
<div class="veil" id="revVeil" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="revTitle" id="revSheet">
  <div class="grab" aria-hidden="true"></div>
  <div class="shead"><h3 id="revTitle">Write a review</h3><button class="x" type="button" data-close aria-label="Close">×</button></div>
  <form id="revForm" novalidate>
    <fieldset class="rate"><legend class="sr">Your rating</legend><div class="pick" id="revStars"></div><p id="revWord" aria-live="polite">Tap a star to rate us</p></fieldset>
    <p class="err" id="estar" hidden></p>
    <label for="rname">Your name</label>
    <input class="in" id="rname" autocomplete="name" maxlength="40" aria-describedby="ername">
    <p class="err" id="ername" hidden></p>
    <label for="rphone">Mobile number <span class="soft">(never shown on the page)</span></label>
    <div class="tel"><span aria-hidden="true">+91</span><input class="in" id="rphone" type="tel" inputmode="tel" autocomplete="tel" placeholder="The number you ordered with" aria-describedby="erphone"></div>
    <p class="err" id="erphone" hidden></p>
    <label for="rtext">A few words <span class="soft">(optional)</span></label>
    <textarea class="in" id="rtext" rows="3" maxlength="500" placeholder="Quality, packing, delivery, anything others should know"></textarea>
    <div class="addpic"><input type="file" id="rpic" accept="image/*"><label for="rpic"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9.2 4 7.6 6H4.5A2.5 2.5 0 0 0 2 8.5v9A2.5 2.5 0 0 0 4.5 20h15a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 19.5 6h-3.1L14.8 4H9.2Zm2.8 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"/></svg><span id="rpicTx">Add a photo</span></label><img id="rpicImg" alt="Your photo" hidden><button type="button" class="link" id="rpicDel" hidden>Remove</button></div>
    <p class="err" id="erev" role="alert" hidden></p>
    <button class="done" type="submit" id="revSend">Post review</button>
    <p class="note">We match your number to your order, so that readers can see which reviews come from real customers. Good and bad reviews are both welcome.</p>
  </form>
  <div class="revok" id="revOk" hidden></div>
</div></div>

<div class="co" id="co" data-step="1" hidden role="dialog" aria-modal="true" aria-labelledby="coTitle">
  <div class="cotop">
    <div class="cowrap cohead">
      <button class="coback" id="coBack" type="button" data-coback aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M14.5 5.5 8 12l6.5 6.5"/></svg></button>
      <div class="cotitle"><h3 id="coTitle" tabindex="-1">Your cart</h3><small id="coSub"></small></div>
      <div class="track" id="coTrack">
        <span class="tline" aria-hidden="true"><i></i></span>
        <ol id="coSteps" aria-label="Checkout steps"><li data-s="1"><span>Cart</span></li><li data-s="2"><span>Delivery</span></li><li data-s="3"><span>Payment</span></li></ol>
        <span class="tmark" id="coMark" aria-hidden="true"></span>
      </div>
    </div>
  </div>
  <div class="cobody" id="coBody">
    <div class="cowrap cogrid">
      <div class="comain">
      <!-- step 1: cart, suggestions, offers -->
      <section class="cs" data-step="1">
        <div class="cocard cart">
          <div id="lines"></div>
          <div class="cfoot">
            <button class="more" type="button" data-coshop><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M8 3v10M3 8h10"/></svg>Add items</button>
            <button class="clear" type="button" id="clear">Clear cart</button>
          </div>
        </div>
        <p class="fd" id="nudge" hidden></p>
        <div class="addons" id="addons" hidden>
          <div class="ahead">
            <div><h4 class="ch" id="addTitle">You may also like</h4><p class="asub" id="addSub" hidden></p></div>
            <span class="arrows" id="addArrows" hidden></span>
          </div>
          <div class="arow" id="arow" role="list" aria-labelledby="addTitle"></div>
        </div>
        <div class="cocard" id="promoBox" hidden>
          <h4 class="ch">Offers</h4>
          <div id="offers"></div>
          <div id="pcodeBox"><label for="pcode">Have a coupon code?</label>
          <div class="promo"><input class="in" id="pcode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Enter code"><button type="button" id="papply">Apply</button></div></div>
          <p class="pmsg" id="pmsg" aria-live="polite"></p>
          <p class="sr" id="osay" aria-live="polite"></p>
        </div>
      </section>
      <!-- step 2: delivery details. The first card says who the order is for, then shows the saved addresses or, for a new one, the form -->
      <section class="cs" data-step="2" hidden>
        <div class="cocard">
          <h4 class="ch" id="whoHd">Who is this order for?</h4>
          <div class="whoseg" id="whoSeg" role="group" aria-labelledby="whoHd">
            <button type="button" data-who="me" aria-pressed="true"><svg aria-hidden="true"><use href="#i-me"/></svg>Me</button>
            <button type="button" data-who="other" aria-pressed="false"><svg aria-hidden="true"><use href="#i-two"/></svg>Someone else</button>
          </div>
          <div class="hrow adhead"><h4 class="ch" id="whereHd" tabindex="-1">Where should we deliver?</h4><button type="button" class="link" id="adCancel" hidden>Cancel</button></div>
          <p class="note" id="saMsg" role="status"></p>
          <div class="adlist" id="adList" role="group" aria-labelledby="whereHd" hidden></div>
          <div class="adform" id="adForm">
            <p class="note" id="areaNote"></p>
            <label for="cmap">Location on the map <span class="req" aria-hidden="true">*</span></label>
            <div class="locset" id="locSet" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="m7.3 12.5 3.2 3.2 6.3-7"/></svg><span><b id="locOk">Location added</b><a id="locSee" target="_blank" rel="noopener">See it on Google Maps</a></span><button type="button" class="link" id="locEdit" aria-describedby="locOk">Change</button></div>
            <div class="locway" id="locWay">
              <button type="button" class="locbtn" id="cloc"><svg aria-hidden="true"><use href="#i-gps"/></svg><span>Use my location</span></button>
              <button type="button" class="locbtn" id="cpick" aria-expanded="false" aria-controls="mapBox"><svg aria-hidden="true"><use href="#i-map"/></svg><span>Choose on map</span></button>
            </div>
            <div class="mapbox" id="mapBox" hidden>
              <div class="promo"><input class="in" id="mapQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="Area or landmark" aria-label="Find an area, street or landmark on the map"><button type="button" id="mapGo">Search</button></div>
              <div class="mapres" id="mapRes"></div>
              <p class="note" id="mapMsg" aria-live="polite"></p>
              <div class="mapwrap"><div id="map"></div><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg></div>
              <p class="note">Move the map to place the pin.</p>
              <button type="button" class="locbtn" id="mapUse">Deliver to this place</button>
            </div>
            <input class="in" id="cmap" type="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="or paste a Google Maps link" required aria-required="true" aria-describedby="eaddr locfar">
            <p class="note" id="locmsg" aria-live="polite"></p>
            <p class="nudge" id="locfar" role="status" hidden></p>
            <p class="err" id="eaddr" hidden></p>
            <label for="caddr">House or flat number, street and area <span class="req" aria-hidden="true">*</span></label>
            <textarea class="in grow" id="caddr" rows="2" autocomplete="street-address" required aria-required="true" aria-describedby="ehome"></textarea>
            <p class="err" id="ehome" hidden></p>
            <div class="f2">
              <div><label for="cname"><span id="cnameL">Your full name</span> <span class="req" aria-hidden="true">*</span></label>
              <input class="in" id="cname" autocomplete="name" maxlength="60" required aria-required="true" aria-describedby="ename">
              <p class="err" id="ename" hidden></p></div>
              <div><label for="cphone"><span id="cphoneL">Your mobile number</span> <span class="req" aria-hidden="true">*</span></label>
              <div class="tel"><span aria-hidden="true">+91</span><input class="in" id="cphone" type="tel" inputmode="tel" autocomplete="tel" placeholder="10 digits" required aria-required="true" aria-describedby="ephone"></div>
              <p class="err" id="ephone" hidden></p></div>
            </div>
            <div class="savebox">
              <label class="ck" id="saveCk"><input type="checkbox" id="saKeep" checked>Save this address for next time</label>
              <p class="sahd" id="saHd" hidden>Save it as</p>
              <div class="salabels" id="saLabels" role="group" aria-label="Save this address as">
                <button type="button" data-sl="Home" aria-pressed="false"><svg aria-hidden="true"><use href="#i-home"/></svg>Home</button>
                <button type="button" data-sl="Work" aria-pressed="false"><svg aria-hidden="true"><use href="#i-work"/></svg>Work</button>
                <button type="button" data-sl="other" aria-pressed="false"><svg aria-hidden="true"><use href="#i-pin"/></svg>Other</button>
              </div>
              <input class="in" id="saName" maxlength="24" autocomplete="off" aria-label="Name for this address" hidden>
              <p class="note" id="saWarn" aria-live="polite"></p>
              <button type="button" class="locbtn" id="saDone" hidden>Save changes</button>
            </div>
          </div>
        </div>
        <div class="cocard" id="buyBox" hidden>
          <div class="hrow"><h4 class="ch">Your details</h4><button type="button" class="link" id="buyEdit" aria-label="Change your details">Change</button></div>
          <p class="buytx" id="buyTx"></p>
          <div class="f2" id="buyForm">
            <div><label for="bname">Your full name <span class="req" aria-hidden="true">*</span></label>
            <input class="in" id="bname" autocomplete="name" maxlength="60" required aria-required="true" aria-describedby="ebname">
            <p class="err" id="ebname" hidden></p></div>
            <div><label for="bphone">Your mobile number <span class="req" aria-hidden="true">*</span></label>
            <div class="tel"><span aria-hidden="true">+91</span><input class="in" id="bphone" type="tel" inputmode="tel" autocomplete="tel" placeholder="10 digits" required aria-required="true" aria-describedby="ebphone"></div>
            <p class="err" id="ebphone" hidden></p></div>
          </div>
        </div>
        <div class="cocard">
          <label for="cnote">Note for the shop <span class="soft">(optional)</span></label>
          <textarea class="in grow" id="cnote" rows="1" placeholder="Other items, brand, delivery time"></textarea>
        </div>
        <fieldset class="cocard" id="payBox" hidden>
          <legend class="ch">Payment</legend>
          <div class="payopts" id="payOpts">
            <label class="popt on"><input type="radio" name="pay" value="upi" checked><span><b>Pay with UPI</b><small>Any UPI app. You pay on the next screen.</small></span></label>
            <label class="popt" id="codOpt"><input type="radio" name="pay" value="cod"><span><b id="codLabel">Cash on delivery</b></span></label>
          </div>
          <p class="note" id="payNote"></p>
        </fieldset>
      </section>
      <!-- step 3: pay by UPI, then "I have paid" sends the order on WhatsApp -->
      <section class="cs" data-step="3" hidden>
        <p class="nudge ok" id="sentNote" hidden>We have your order.</p>
        <div class="cocard upi" id="upiPay" hidden>
          <h4 class="ch"><span>Pay <span id="payAmt"></span></span></h4>
          <p class="note" id="payFor"></p>
          <div class="pgrid">
            <div class="qrside">
              <p id="qrTip">Scan with any UPI app</p>
              <div class="qr" id="qr" role="img" aria-label="UPI payment QR code"></div>
              <button type="button" class="link" id="saveQr" hidden><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M10 3v9.5M6 9l4 4 4-4M3.5 16.5h13"/></svg>Save QR picture</button>
            </div>
            <div class="payside">
              <div class="paynow" id="payNow" hidden>
                <p class="or"><span>or on this phone</span></p>
                <a class="cta" id="payLink" href="#">Pay with UPI</a>
                <button type="button" class="cta" id="payPick" aria-expanded="false" aria-controls="payApps">Pay with UPI</button>
                <div class="payapps" id="payApps" hidden><p id="payAsk">Choose your UPI app</p><div id="payList" role="group" aria-labelledby="payAsk"></div></div>
                <p class="nudge" id="payTip" role="status" hidden></p>
              </div>
              <p class="or"><span>or pay to this UPI ID</span></p>
              <div class="upirow"><span><small>UPI ID</small><b id="payId"></b><small id="payName"></small></span><button type="button" id="copyUpi" aria-label="Copy the UPI ID">Copy</button></div>
            </div>
          </div>
        </div>
        <div class="cocard" id="payLater" hidden>
          <h4 class="ch" id="payLaterHd">Pay by UPI after we send the price</h4>
          <p class="note" id="payLaterTx" style="font-size:14px"></p>
        </div>
        <div class="row2" id="copyRow"><button type="button" id="copy">Copy order text</button></div>
      </section>
      <!-- step 4: done -->
      <section class="cs" data-step="4" id="coDone" hidden>
        <div class="cocard donebox">
          <div class="donetick" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="m5.5 12.5 4.3 4.3 8.7-9.3"/></svg></div>
          <h4 id="doneHead">Thank you</h4>
          <p class="donesub">Your order has been placed</p>
          <p class="doneid" id="doneId"></p>
          <button type="button" class="link" id="payAgain" hidden></button>
        </div>
        <div class="cocard gift" id="gift" hidden></div>
      </section>
      </div>
      <aside class="coside" id="coSide" aria-label="Bill">
        <div class="bill" id="bill" aria-live="polite"></div>
        <p class="note" id="totalNote"></p>
        <p class="note" id="delNote" hidden></p>
        <p class="note">Packaging may vary depending on stock availability and the time of ordering. Product quality remains the same.</p>
      </aside>
    </div>
  </div>
  <div class="cobar" id="coBar">
    <div class="cowrap">
      <p class="msg" id="msg" aria-live="polite"></p>
      <div class="corow">
        <span class="ctal" id="ctaL"></span>
        <button class="cta" id="coNext" type="button"><span id="ctaR"></span></button>
        <a class="cta send" id="send" href="#" hidden><svg aria-hidden="true"><use href="#i-wa"/></svg><span><span id="sendTx">Send order on WhatsApp</span><small id="sendSub"></small></span></a>
      </div>
    </div>
  </div>
</div>`;
