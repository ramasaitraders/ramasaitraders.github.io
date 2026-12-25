/* Run after a change to js/shop.js, js/frame.js or css/shop.css:   node tools/update-pages.mjs
   1. Writes the section names and product names of the built-in list (js/shop.js) into the category pages, between the lines
      <!-- products --> and <!-- /products -->, so that search engines find them in the page itself. The shop draws
      the live cards, with prices from the sheet, over them.
   2. Gives the shared files a new number (?v=...) in every page when they have changed, so that phones take the new ones at once.
   If it is not run, the site still works: only the names for search engines and the phones' copies are up to ten minutes to one edit old. */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";

const root = new URL("../", import.meta.url), read = f => readFileSync(new URL(f, root), "utf8");
const shop = read("js/shop.js");
const list = name => Function("return " + shop.match(new RegExp("\\nconst " + name + " = (\\[\\n[\\s\\S]*?\\n\\]);"))[1])();
const CATS = list("CATS"), PRODUCTS = list("PRODUCTS");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* the same shape as card() in js/shop.js, so that nothing moves when the live cards come */
function card(p) {
  const packs = new Set(p.types.flatMap(t => Object.keys(t.packs))), n = p.types.length;
  const opt = n * packs.size > 1 ? (n > 1 ? "<b>" + n + " types</b> · " : "") + packs.size + " sizes ▾" : esc([...packs][0]);
  return '<article class="card"><div class="pic' + (p.photo ? ' ph0"><img src="' + esc(p.photo) + '" alt="' + esc(p.name) + '" loading="lazy">' : '">') + '</div><div class="nm">' + esc(p.name) + "</div>" +
    (p.te ? '<div class="te" lang="te">' + esc(p.te) + "</div>" : "") + '<span class="opt">' + opt + '</span><div class="foot"></div></article>';
}
function products(page) {
  const cats = CATS.filter(c => c.page === page);
  if (!cats.length) throw new Error("No category in js/shop.js has page: \"" + page + "\"");
  return cats.map((c, i) => "<h" + (i ? 2 : 1) + ' id="' + c.id + '" data-sec="' + c.id + '">' + esc(c.name) + "</h" + (i ? 2 : 1) + ">\n" + '<div class="grid">\n' + PRODUCTS.filter(p => p.cat === c.id).map(card).join("\n") + "\n</div>").join("\n");
}

for (const f of readdirSync(root).filter(f => f.endsWith(".html"))) {
  const old = read(f), page = (old.match(/<body data-page="([^"]+)"/) || [])[1];
  let html = old.replace(/(href|src)="((?:css|js)\/(?:shop|frame)\.(?:css|js))(?:\?v=\w+)?"/g, (_, a, file) => a + '="' + file + "?v=" + createHash("md5").update(read(file)).digest("hex").slice(0, 8) + '"');
  if (page) html = html.replace(/(<!-- products -->\n)[\s\S]*?(<!-- \/products -->)/, (_, a, b) => a + products(page) + "\n" + b);
  if (html !== old) { writeFileSync(new URL(f, root), html); console.log("updated", f); } else console.log("no change", f);
}
