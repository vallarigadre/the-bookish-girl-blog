// Storefront: shop home with rotating banners, category sidebar, category pages and full product pages.
// Data lives in shop.json: categories, collections, banners, announcements and products (with images[], category, details).
module.exports = function shopPages({ shop, layout, write, esc, newsletter }) {
  if (!shop) return;
  const live = (p) => p.status === "live" && (p.kind === "beacons" ? !!p.url : !!p.price);
  const money = (n) => "$" + Number(n).toFixed(2);
  const products = shop.products;
  const cats = (shop.categories || []).map((c) => ({ ...c, items: products.filter((p) => p.category === c.id) }));
  const cols = (shop.collections || []).map((c) => ({ ...c, items: products.filter((p) => (p.collections || []).includes(c.id)) }));
  const url = (p) => (p.kind === "beacons" ? (live(p) ? p.url : "") : `/shop/${p.id}/`);
  const imgs = (p) => (p.images && p.images.length ? p.images : p.image ? [{ src: p.image, alt: p.title }] : []);
  const fromPrice = (p) => {
    const extra = Math.max(0, ...(p.options || []).map((o) => Math.max(0, ...Object.values(o.extra || {}))));
    return (extra ? "From " : "") + money(p.price);
  };

  // Product card (two images: the second shows on hover, like a boutique grid)
  const card = (p) => {
    const im = imgs(p);
    const href = url(p);
    const ext = p.kind === "beacons";
    const pics = im.length
      ? `<span class="sp-card__media"><img src="${esc(im[0].src)}" alt="${esc(im[0].alt || p.title)}" loading="lazy" width="600" height="600">${im[1] ? `<img class="sp-card__alt" src="${esc(im[1].src)}" alt="" loading="lazy" width="600" height="600">` : ""}${p.badge ? `<span class="sp-badge">${esc(p.badge)}</span>` : ""}${!live(p) ? `<span class="sp-badge sp-badge--soon">Coming soon</span>` : ""}</span>`
      : `<span class="sp-card__media sp-card__media--ph"><span>${esc(p.title)}</span>${!live(p) ? `<span class="sp-badge sp-badge--soon">Coming soon</span>` : ""}</span>`;
    const inner = `${pics}<span class="sp-card__title">${esc(p.title)}</span><span class="sp-card__price">${live(p) ? (p.price ? fromPrice(p) : "Get it") : "Coming soon"}</span>`;
    return href && (live(p) || !ext)
      ? `<a class="sp-card" href="${esc(href)}" data-price="${esc(p.price || 999)}" data-order="${products.indexOf(p)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${inner}</a>`
      : `<div class="sp-card sp-card--soon" data-price="999" data-order="${products.indexOf(p)}">${inner}</div>`;
  };

  // Rotating announcement bar
  const ann = (shop.announcements || []).length
    ? `<div class="sp-ann" data-rotate aria-live="polite">${shop.announcements.map((a, i) => `<p class="sp-ann__item${i ? "" : " is-on"}">${esc(a)}</p>`).join("")}<button class="sp-ann__btn sp-ann__prev" aria-label="Previous message" data-dir="-1">&#8249;</button><button class="sp-ann__btn sp-ann__next" aria-label="Next message" data-dir="1">&#8250;</button></div>`
    : "";

  // Rotating hero banners
  const hero = (shop.banners || []).length
    ? `<section class="sp-hero" data-rotate data-interval="5500" aria-roledescription="carousel" aria-label="Featured">
  ${shop.banners.map((b, i) => `<a class="sp-hero__slide${i ? "" : " is-on"}" href="${esc(b.link || "/shop/")}" aria-hidden="${i ? "true" : "false"}">
    <img src="${esc(b.image)}" alt="${esc(b.alt || b.title)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} width="1600" height="700" style="object-position:${esc(b.position || "center")}">
    <span class="sp-hero__text${b.light ? " sp-hero__text--light" : ""}">${b.kicker ? `<span class="sp-hero__kicker">${esc(b.kicker)}</span>` : ""}<span class="sp-hero__title">${esc(b.title)}</span>${b.text ? `<span class="sp-hero__dek">${esc(b.text)}</span>` : ""}<span class="sp-hero__btn">${esc(b.button || "Shop now")}</span></span>
  </a>`).join("\n  ")}
  <button class="sp-hero__arrow sp-hero__prev" data-dir="-1" aria-label="Previous slide">&#8249;</button>
  <button class="sp-hero__arrow sp-hero__next" data-dir="1" aria-label="Next slide">&#8250;</button>
  <div class="sp-hero__dots">${shop.banners.map((b, i) => `<button class="sp-dot${i ? "" : " is-on"}" data-go="${i}" aria-label="Slide ${i + 1}"></button>`).join("")}</div>
</section>`
    : "";

  const sidebar = (activeId) => `<aside class="sp-side" aria-label="Shop categories">
    <details class="sp-side__box" open>
      <summary>Categories</summary>
      <ul>
        <li><a href="/shop/"${activeId === "all" ? ' aria-current="page"' : ""}>Shop all <span>${products.length}</span></a></li>
        ${cats.filter((c) => c.items.length).map((c) => `<li><a href="/shop/${c.id}/"${activeId === c.id ? ' aria-current="page"' : ""}>${esc(c.name)} <span>${c.items.length}</span></a></li>`).join("")}
      </ul>
    </details>
    ${cols.filter((c) => c.items.length).length ? `<details class="sp-side__box" open>
      <summary>Collections</summary>
      <ul>${cols.filter((c) => c.items.length).map((c) => `<li><a href="/shop/${c.id}/"${activeId === c.id ? ' aria-current="page"' : ""}>${esc(c.name)} <span>${c.items.length}</span></a></li>`).join("")}</ul>
    </details>` : ""}
    <div class="sp-side__note"><strong>Made to order</strong><p>${esc(shop.note || "")}</p><a href="/shipping-and-returns/">Shipping and returns</a></div>
  </aside>`;

  const grid = (title, dek, list) => `<div class="sp-main">
    <div class="sp-main__head">
      <div><h1>${esc(title)}</h1>${dek ? `<p>${esc(dek)}</p>` : ""}</div>
      <div class="sp-tools"><span class="sp-count">${list.length} product${list.length === 1 ? "" : "s"}</span>
        <label class="sp-sort">Sort <select data-sort><option value="order">Featured</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select></label></div>
    </div>
    <div class="sp-grid" data-grid>${list.map(card).join("")}</div>
  </div>`;

  const script = `<script>
(function(){
  document.querySelectorAll("[data-rotate]").forEach(function(box){
    var items=box.querySelectorAll(".sp-ann__item,.sp-hero__slide"),dots=box.querySelectorAll(".sp-dot"),i=0,ms=Number(box.getAttribute("data-interval"))||4000,t;
    if(items.length<2){box.querySelectorAll("button").forEach(function(b){b.hidden=true});return}
    function show(n){items[i].classList.remove("is-on");items[i].setAttribute("aria-hidden","true");if(dots[i])dots[i].classList.remove("is-on");i=(n+items.length)%items.length;items[i].classList.add("is-on");items[i].setAttribute("aria-hidden","false");if(dots[i])dots[i].classList.add("is-on")}
    function go(){clearInterval(t);if(!matchMedia("(prefers-reduced-motion: reduce)").matches)t=setInterval(function(){show(i+1)},ms)}
    box.querySelectorAll("[data-dir]").forEach(function(b){b.addEventListener("click",function(e){e.preventDefault();show(i+Number(b.getAttribute("data-dir")));go()})});
    dots.forEach(function(d){d.addEventListener("click",function(e){e.preventDefault();show(Number(d.getAttribute("data-go")));go()})});
    box.addEventListener("mouseenter",function(){clearInterval(t)});box.addEventListener("mouseleave",go);go();
  });
  var s=document.querySelector("[data-sort]"),g=document.querySelector("[data-grid]");
  if(s&&g)s.addEventListener("change",function(){var c=[].slice.call(g.children);c.sort(function(a,b){var pa=Number(a.dataset.price),pb=Number(b.dataset.price);return s.value==="low"?pa-pb:s.value==="high"?(pb>=999?-1:pa>=999?1:pb-pa):a.dataset.order-b.dataset.order});c.forEach(function(x){g.appendChild(x)})});
})();
</script>`;

  const page = (title, dek, active, list, withHero) => `${ann}<div class="sp">
  ${withHero ? hero : ""}
  <div class="wrap sp-layout">
    ${sidebar(active)}
    ${grid(title, dek, list)}
  </div>
</div>${newsletter}${script}`;

  write("shop/index.html", layout({ title: "Shop", description: "Bookish merch for cozy readers: mugs, glass cans, sweatshirts, puzzles and more from The Bookish Girl.", path: "/shop/", body: page("Shop all", "Cozy things for readers, made to order.", "all", products, true) }));
  [...cats, ...cols].filter((c) => c.items.length).forEach((c) => {
    write(`shop/${c.id}/index.html`, layout({ title: c.name + " | Shop", description: c.description || `${c.name} from The Bookish Girl shop.`, path: `/shop/${c.id}/`, image: (imgs(c.items[0])[0] || {}).src || "", body: page(c.name, c.description || "", c.id, c.items, false) }));
  });

  // Product pages
  const catName = (id) => (cats.find((c) => c.id === id) || {}).name || "Shop";
  products.filter((p) => p.kind !== "beacons").forEach((p) => {
    const im = imgs(p);
    const related = products.filter((x) => x.id !== p.id && x.kind !== "beacons" && live(x)).slice(0, 4);
    const optHtml = (p.options || []).map((o) => `<fieldset class="sp-opt" data-opt="${esc(o.name)}">
        <legend>${esc(o.name)}: <span data-picked>${esc(o.values[0])}</span></legend>
        <div class="sp-pills">${o.values.map((v, i) => `<label class="sp-pill"><input type="radio" name="opt-${esc(o.name)}" value="${esc(v)}"${i ? "" : " checked"}><span>${esc(v)}${o.extra && o.extra[v] ? ` <small>+${money(o.extra[v])}</small>` : ""}</span></label>`).join("")}</div>
      </fieldset>`).join("");
    const acc = (t, h, open) => `<details class="sp-acc"${open ? " open" : ""}><summary>${esc(t)}</summary><div>${h}</div></details>`;
    const list = (a) => `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    const ld = { "@context": "https://schema.org", "@type": "Product", name: p.title, description: p.blurb, image: im.map((x) => x.src), brand: { "@type": "Brand", name: "The Bookish Girl" }, offers: { "@type": "Offer", price: p.price, priceCurrency: shop.currency || "USD", availability: live(p) ? "https://schema.org/InStock" : "https://schema.org/PreOrder", url: `https://blog.thebookishgirl.in/shop/${p.id}/` } };
    const body = `${ann}<div class="sp">
<div class="wrap">
  <nav class="sp-crumbs" aria-label="Breadcrumb"><a href="/shop/">Shop</a> <span>/</span> <a href="/shop/${esc(p.category || "")}/">${esc(catName(p.category))}</a> <span>/</span> <span aria-current="page">${esc(p.title)}</span></nav>
  <div class="sp-product">
    <div class="sp-gallery">
      <div class="sp-gallery__main"><img id="sp-main" src="${esc((im[0] || {}).src || "")}" alt="${esc((im[0] || {}).alt || p.title)}" width="1000" height="1000"></div>
      ${im.length > 1 ? `<div class="sp-thumbs">${im.map((x, i) => `<button class="sp-thumb${i ? "" : " is-on"}"${x.color ? ` data-color="${esc(x.color)}"` : ""} data-src="${esc(x.src)}" data-alt="${esc(x.alt || p.title)}" aria-label="Show image ${i + 1}"><img src="${esc(x.src)}" alt="" loading="lazy" width="160" height="160"></button>`).join("")}</div>` : ""}
    </div>
    <div class="sp-info">
      <p class="sp-info__brand">The Bookish Girl</p>
      <h1 class="sp-info__title">${esc(p.title)}</h1>
      <p class="sp-info__price"><span data-price>${money(p.price || 0)}</span> <span class="sp-info__ship">+ ${money(p.shipping || 0)} US shipping</span></p>
      ${p.badge ? `<p class="sp-info__tag">${esc(p.badge)}</p>` : ""}
      <p class="sp-info__blurb">${esc(p.blurb || "")}</p>
      <div id="sp-buy" data-id="${esc(p.id)}" data-price="${esc(p.price || 0)}" data-ship="${esc(p.shipping || 0)}">
        ${optHtml}
        <div class="sp-qty"><span>Quantity</span><div class="sp-qty__box"><button type="button" data-q="-1" aria-label="Decrease quantity">&minus;</button><input id="sp-q" type="number" min="1" max="4" value="1" aria-label="Quantity"><button type="button" data-q="1" aria-label="Increase quantity">+</button></div></div>
        <p class="sp-total">Total: <strong data-total></strong> <span>including shipping</span></p>
        ${live(p) ? `<div id="pp" class="sp-pp"><p class="sp-pp__loading">Loading secure checkout...</p></div>` : `<p class="sp-soon">Coming soon</p>`}
        <p id="co-msg" class="checkout__msg" role="status"></p>
      </div>
      <ul class="sp-perks"><li>Made to order just for you</li><li>Secure checkout with PayPal or card</li><li>Ships within the US</li></ul>
      ${p.description ? `<div class="sp-desc">${p.description.map((d) => `<p>${esc(d)}</p>`).join("")}</div>` : ""}
      ${p.details ? acc("Product details", list(p.details), true) : ""}
      ${p.care ? acc("Care", list(p.care), false) : ""}
      ${acc("Shipping and returns", `<p>${esc(p.shippingNote || "Every piece is printed to order. Most orders ship within 2 to 5 business days, then arrive in 3 to 7 business days in the US.")}</p><p><a href="/shipping-and-returns/">Read the full shipping and returns policy</a></p>`, false)}
    </div>
  </div>
  ${related.length ? `<section class="sp-related" aria-labelledby="rel-h"><h2 id="rel-h">You may also like</h2><div class="sp-grid sp-grid--4">${related.map(card).join("")}</div></section>` : ""}
</div>
</div>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
<script>
(function(){
  var main=document.getElementById("sp-main");
  document.querySelectorAll(".sp-thumb").forEach(function(b){b.addEventListener("click",function(){main.src=b.dataset.src;main.alt=b.dataset.alt;document.querySelectorAll(".sp-thumb").forEach(function(x){x.classList.toggle("is-on",x===b)})})});
  var buy=document.getElementById("sp-buy"),q=document.getElementById("sp-q"),base=Number(buy.dataset.price),ship=Number(buy.dataset.ship),opts=${JSON.stringify(p.options || [])};
  function money(n){return "$"+Number(n).toFixed(2)}
  function chosen(){var c={};buy.querySelectorAll(".sp-opt").forEach(function(f){var r=f.querySelector("input:checked");c[f.dataset.opt]=r?r.value:""});return c}
  function unit(){var c=chosen(),e=0;opts.forEach(function(o){e+=Number((o.extra||{})[c[o.name]]||0)});return base+e}
  function qty(){var n=Math.min(4,Math.max(1,parseInt(q.value,10)||1));q.value=n;return n}
  function upd(){var n=qty(),u=unit();document.querySelector("[data-price]").textContent=money(u);document.querySelector("[data-total]").textContent=money(u*n+ship*n);buy.querySelectorAll(".sp-opt").forEach(function(f){var r=f.querySelector("input:checked");f.querySelector("[data-picked]").textContent=r?r.value:""})}
  var thumbs=[].slice.call(document.querySelectorAll(".sp-thumb"));
  function pick(b){main.src=b.dataset.src;main.alt=b.dataset.alt;thumbs.forEach(function(x){x.classList.toggle("is-on",x===b)})}
  function colorSync(){var f=buy.querySelector('.sp-opt[data-opt="Color"] input:checked');if(!f||!thumbs.some(function(t){return t.dataset.color}))return;var c=f.value,first=null;thumbs.forEach(function(t){var ok=!t.dataset.color||t.dataset.color===c;t.hidden=!ok;if(ok&&!first&&t.dataset.color)first=t});if(first)pick(first)}
  buy.addEventListener("change",function(e){if(e.target.name==="opt-Color")colorSync()});
  colorSync();
  buy.addEventListener("change",upd);q.addEventListener("input",upd);
  buy.querySelectorAll("[data-q]").forEach(function(b){b.addEventListener("click",function(){q.value=qty()+Number(b.dataset.q);upd()})});
  upd();
  var pp=document.getElementById("pp");if(!pp)return;
  fetch("/api/paypal/config").then(function(r){return r.json()}).then(function(cfg){
    if(!cfg.clientId){pp.innerHTML='<p class="sp-soon">Checkout opens soon.</p>';return}
    var s=document.createElement("script");
    s.src="https://www.paypal.com/sdk/js?client-id="+encodeURIComponent(cfg.clientId)+"&currency=${esc(shop.currency || "USD")}&intent=capture";
    s.onload=function(){pp.innerHTML="";paypal.Buttons({
      style:{color:"gold",shape:"pill",label:"pay",height:48},
      createOrder:function(){return fetch("/api/paypal/order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:buy.dataset.id,qty:qty(),options:chosen()})}).then(function(r){return r.json()}).then(function(j){if(!j.id)throw new Error(j.error||"order");return j.id})},
      onApprove:function(d){return fetch("/api/paypal/capture",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderID:d.orderID})}).then(function(r){return r.json()}).then(function(j){if(j.status==="COMPLETED"){location.href="/order-complete/?o="+encodeURIComponent(d.orderID)}else{document.getElementById("co-msg").textContent="Something went wrong with the payment. Please try again or contact me."}})},
      onError:function(){document.getElementById("co-msg").textContent="PayPal couldn’t complete the payment. Please try again."}
    }).render("#pp")};
    document.head.appendChild(s);
  })["catch"](function(){pp.innerHTML='<p class="sp-soon">Checkout couldn’t load. Please refresh the page.</p>'});
})();
</script>`;
    write(`shop/${p.id}/index.html`, layout({ title: p.title, description: p.blurb, path: `/shop/${p.id}/`, image: (im[0] || {}).src || "", type: "product", body }));
  });
};
