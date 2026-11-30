"use strict";

const API_CONFIG = {
  BASE_URL: "https://dummyjson.com",
  API_KEY: "",

  ENDPOINTS: {
    PRODUCTS: "/products",
    CATEGORIES: "/products/categories",
    SEARCH: "/products/search",
    CARTS: "/carts",
  },
};

const IMAGES = {
  hero: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1600&q=70",
  fallback:
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=70",
};

function normalize(p) {
  const disc = Math.round(p.discountPercentage || 0);
  return {
    id: p.id,
    title: p.title,
    brand: p.brand || "NOVAMART",
    category: p.category || "general",
    price: +p.price,
    old: disc ? +(p.price / (1 - disc / 100)).toFixed(2) : null,
    disc,
    rating: p.rating || 4,
    reviews: (p.reviews || []).length || p.reviewCount || 0,
    stock: p.stock ?? 20,
    img: p.thumbnail || (p.images || [])[0] || IMAGES.fallback,
    images:
      p.images && p.images.length ? p.images : [p.thumbnail || IMAGES.fallback],
    desc: p.description || "",
    date: (p.meta && p.meta.createdAt) || "2024-01-01",
  };
}
const DEMO_PRODUCTS = [
  {
    id: 1,
    title: "Classic Leather Watch",
    brand: "Chronos",
    category: "mens-watches",
    price: 149,
    discountPercentage: 12,
    rating: 4.6,
    stock: 14,
    thumbnail: IMAGES.fallback,
    description: "Demo item shown when the API is unavailable.",
  },
  {
    id: 2,
    title: "Wireless Headphones",
    brand: "SoundWave",
    category: "mobile-accessories",
    price: 89,
    discountPercentage: 20,
    rating: 4.4,
    stock: 30,
    thumbnail: IMAGES.fallback,
    description: "Demo item shown when the API is unavailable.",
  },
  {
    id: 3,
    title: "Running Shoes",
    brand: "Stride",
    category: "mens-shoes",
    price: 120,
    discountPercentage: 8,
    rating: 4.7,
    stock: 0,
    thumbnail: IMAGES.fallback,
    description: "Demo item shown when the API is unavailable.",
  },
  {
    id: 4,
    title: "Modern Desk Lamp",
    brand: "Lumen",
    category: "home-decoration",
    price: 45,
    discountPercentage: 5,
    rating: 4.2,
    stock: 8,
    thumbnail: IMAGES.fallback,
    description: "Demo item shown when the API is unavailable.",
  },
];
const DEFAULT_COUPONS = [
  {
    code: "WELCOME10",
    type: "pct",
    value: 10,
    min: 0,
    expires: "2030-12-31",
    limit: 1000,
    used: 0,
  },
  {
    code: "SAVE20",
    type: "fixed",
    value: 20,
    min: 100,
    expires: "2030-12-31",
    limit: 500,
    used: 0,
  },
  {
    code: "NOVAMART15",
    type: "pct",
    value: 15,
    min: 50,
    expires: "2030-12-31",
    limit: 500,
    used: 0,
  },
];
const DELIVERY = {
  home: ["Home Delivery (3-5 days)", 6],
  standard: ["Standard Delivery (5-7 days)", 4],
  express: ["Express Delivery (1-2 days)", 15],
};
const store = {
  get(k, d) {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      return v ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};
const saveCart = () => store.set("nm_cart", state.cart),
  loadCart = () => store.get("nm_cart", {});
const saveWishlist = () => store.set("nm_wish", state.wish),
  loadWishlist = () => store.get("nm_wish", []);
const saveOrders = () => store.set("nm_orders", state.orders),
  loadOrders = () => store.get("nm_orders", []);
const saveCoupons = () => store.set("nm_coupons", state.coupons),
  loadCoupons = () => store.get("nm_coupons", DEFAULT_COUPONS);
const saveStock = () =>
  store.set(
    "nm_stock",
    Object.fromEntries(state.products.map((p) => [p.id, p.stock])),
  );
function resetDemoData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith("nm_"))
    .forEach((k) => localStorage.removeItem(k));
  location.reload();
}

const state = {
  products: [],
  cart: loadCart(),
  wish: loadWishlist(),
  orders: loadOrders(),
  coupons: loadCoupons(),
  coupon: null,
  page: 1,
  per: 12,
  cats: [],
};
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (n) => "$" + (+n).toFixed(2);
const prod = (id) => state.products.find((p) => p.id === id);
const stars = (r) => "★".repeat(Math.round(r)) + "☆".repeat(5 - Math.round(r));
const imgTag = (src, alt, cls = "") =>
  `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" onerror="this.onerror=null;this.src='${IMAGES.fallback}'">`;
function toast(m) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = m;
  $("#toasts").append(t);
  setTimeout(() => t.remove(), 2600);
}

async function apiGet(path) {
  const headers = API_CONFIG.API_KEY
    ? { Authorization: "Bearer " + API_CONFIG.API_KEY }
    : {};
  const res = await fetch(API_CONFIG.BASE_URL + path, { headers });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}
async function fetchProducts() {
  return (
    await apiGet(API_CONFIG.ENDPOINTS.PRODUCTS + "?limit=100")
  ).products.map(normalize);
}
async function fetchProductDetails(id) {
  return normalize(await apiGet(API_CONFIG.ENDPOINTS.PRODUCTS + "/" + id));
}
async function fetchCategories() {
  const c = await apiGet(API_CONFIG.ENDPOINTS.CATEGORIES);
  return c.map((x) => (typeof x === "string" ? x : x.slug));
}
async function searchProducts(q) {
  return (
    await apiGet(API_CONFIG.ENDPOINTS.SEARCH + "?q=" + encodeURIComponent(q))
  ).products.map(normalize);
}
async function createCart() {
  return fetch(API_CONFIG.BASE_URL + API_CONFIG.ENDPOINTS.CARTS + "/add", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: 1,
      products: Object.entries(state.cart).map(([id, quantity]) => ({
        id: +id,
        quantity,
      })),
    }),
  }).then((r) => r.json());
}
async function getCartDetails(id = 1) {
  return apiGet(API_CONFIG.ENDPOINTS.CARTS + "/" + id);
}
const fetchRelatedProducts = (p) =>
  state.products
    .filter((x) => x.category === p.category && x.id !== p.id)
    .slice(0, 4);

function filterProducts() {
  const q = $("#q").value.trim().toLowerCase(),
    cat = $("#cat").value,
    max = +$("#price").value,
    inStock = $("#stock").checked;
  return state.products.filter(
    (p) =>
      (!q ||
        [p.title, p.brand, p.category].join(" ").toLowerCase().includes(q)) &&
      (cat === "all" || p.category === cat) &&
      p.price <= max &&
      (!inStock || p.stock > 0),
  );
}
function sortProducts(list) {
  const s = $("#sort").value,
    a = [...list];
  if (s === "lo") a.sort((x, y) => x.price - y.price);
  else if (s === "hi") a.sort((x, y) => y.price - x.price);
  else if (s === "new") a.sort((x, y) => y.date.localeCompare(x.date));
  else a.sort((x, y) => y.rating * 1 - x.rating * 1);
  return a;
}
function renderGrid() {
  const all = sortProducts(filterProducts()),
    list = all.slice(0, state.page * state.per);
  $("#count").textContent = all.length + " results";
  $("#msg").textContent = all.length
    ? ""
    : "No products match. Try clearing a filter.";
  $("#more").style.display = list.length < all.length ? "inline-block" : "none";
  $("#grid").innerHTML = list
    .map(
      (p) => `
    <article class="card">
      ${p.disc ? `<span class="badge">-${p.disc}%</span>` : ""}
      <button class="heart" data-wish="${p.id}" aria-label="Toggle wishlist">${state.wish.includes(p.id) ? "♥" : "♡"}</button>
      <div class="im" data-view="${p.id}">${imgTag(p.img, p.title)}</div>
      <div class="in"><span class="brand">${esc(p.brand)} · ${esc(p.category)}</span><h3>${esc(p.title)}</h3>
        <span class="small" title="${p.rating}">${stars(p.rating)} (${p.reviews})</span>
        <span class="price">${money(p.price)}${p.old ? `<s>${money(p.old)}</s>` : ""}</span>
        <span class="small ${p.stock ? (p.stock < 5 ? "bad" : "ok") : "bad"}">${p.stock ? (p.stock < 5 ? "Only " + p.stock + " left" : "In stock") : "Out of stock"}</span>
        <div class="row"><button data-add="${p.id}" ${p.stock ? "" : "disabled"}>Add to cart</button><button class="alt" data-view="${p.id}">Quick view</button></div>
      </div></article>`,
    )
    .join("");
}

function addToCart(id, n = 1) {
  const p = prod(id);
  if (!p) return;
  const cur = state.cart[id] || 0;
  if (cur + n > p.stock) return toast("Only " + p.stock + " in stock");
  state.cart[id] = cur + n;
  saveCart();
  updateBadges();
  renderCart();
  toast(p.title + " added to cart");
  const d = $("#cart");
  d.classList.remove("bump");
  void d.offsetWidth;
  if (d.classList.contains("open")) d.classList.add("bump");
}
function setQty(id, n) {
  const p = prod(id);
  if (n <= 0) delete state.cart[id];
  else if (n > p.stock) {
    toast("Only " + p.stock + " in stock");
    return;
  } else state.cart[id] = n;
  saveCart();
  updateBadges();
  renderCart();
}
function totals(deliveryKey = "standard") {
  const items = Object.entries(state.cart)
    .map(([id, q]) => ({ p: prod(+id), q }))
    .filter((i) => i.p);
  const sub = items.reduce((s, i) => s + i.p.price * i.q, 0);
  let disc = 0;
  if (state.coupon && sub >= state.coupon.min)
    disc =
      state.coupon.type === "pct"
        ? (sub * state.coupon.value) / 100
        : Math.min(state.coupon.value, sub);
  const fee = items.length ? DELIVERY[deliveryKey][1] : 0;
  return { items, sub, disc, fee, total: sub - disc + fee };
}
function applyCoupon() {
  const code = $("#cin").value.trim().toUpperCase(),
    c = state.coupons.find((x) => x.code === code),
    t = totals();
  if (!c) return toast("Invalid coupon code");
  if (new Date(c.expires) < new Date()) return toast("Coupon expired");
  if (c.used >= c.limit) return toast("Coupon usage limit reached");
  if (t.sub < c.min)
    return toast("Minimum purchase " + money(c.min) + " required");
  state.coupon = c;
  renderCart();
  toast("Coupon " + c.code + " applied");
}
function renderCart() {
  const t = totals();
  $("#cart").innerHTML =
    `<button class="x" data-close="cart" aria-label="Close cart">×</button><h2>Your cart</h2>` +
    (t.items.length
      ? t.items
          .map(
            ({
              p,
              q,
            }) => `<div class="line">${imgTag(p.img, p.title)}<div class="t"><strong>${esc(p.title)}</strong><br>${money(p.price)} · ${money(p.price * q)}</div>
      <div class="qty"><button data-dec="${p.id}" aria-label="Decrease">−</button><span>${q}</span><button data-inc="${p.id}" aria-label="Increase">+</button></div>
      <button class="qty" data-rm="${p.id}" aria-label="Remove" style="border:0;background:none">🗑</button></div>`,
          )
          .join("")
      : `<p class="msg">Your cart is empty. Add something you like.</p>`) +
    `<div class="coupon"><input id="cin" placeholder="Coupon code" aria-label="Coupon code" value="${state.coupon ? state.coupon.code : ""}">
      ${state.coupon ? `<button class="pbtn alt" data-rmcoupon>Remove</button>` : `<button class="pbtn" data-coupon>Apply</button>`}</div>
    <div class="tot"><span>Subtotal</span><span>${money(t.sub)}</span></div><div class="tot"><span>Discount</span><span>-${money(t.disc)}</span></div>
    <div class="tot"><span>Delivery (standard)</span><span>${money(t.fee)}</span></div><div class="tot g"><span>Total</span><span>${money(t.total)}</span></div>
    <div class="row" style="margin-top:14px"><button class="alt" data-clear>Clear cart</button><button data-checkout ${t.items.length ? "" : "disabled"}>Checkout</button></div>`;
}
function updateBadges() {
  $("#cc").textContent = Object.values(state.cart).reduce((a, b) => a + b, 0);
  $("#wc").textContent = state.wish.length;
}

function toggleWish(id) {
  const i = state.wish.indexOf(id);
  i < 0
    ? (state.wish.push(id), toast("Added to wishlist"))
    : (state.wish.splice(i, 1), toast("Removed from wishlist"));
  saveWishlist();
  updateBadges();
  renderGrid();
}
function showWishlist() {
  const l = state.wish.map(prod).filter(Boolean);
  openModal(
    `<h2>Wishlist</h2>${
      l.length
        ? l
            .map(
              (
                p,
              ) => `<div class="line">${imgTag(p.img, p.title)}<div class="t"><strong>${esc(p.title)}</strong><br>${money(p.price)}</div>
    <button class="pbtn" style="flex:none" data-add="${p.id}" ${p.stock ? "" : "disabled"}>Move to cart</button><button class="pbtn alt" style="flex:none" data-wish="${p.id}" data-rewish>Remove</button></div>`,
            )
            .join("")
        : `<p class="msg">Nothing saved yet. Tap ♡ on a product.</p>`
    }`,
  );
}

function openModal(html) {
  $("#box").innerHTML =
    `<button class="x" data-close="modal" aria-label="Close">×</button>` + html;
  $("#modal").classList.add("open");
}
function closeModal() {
  $("#modal").classList.remove("open");
}
function showProduct(id) {
  const p = prod(id);
  if (!p) return;
  const rel = fetchRelatedProducts(p),
    seen = store.get("nm_seen", []).filter((x) => x !== id);
  store.set("nm_seen", [id, ...seen].slice(0, 5));
  openModal(`<div class="two"><div>${imgTag(p.images[0], p.title, "big")}<div class="gal">${p.images
    .slice(0, 5)
    .map(
      (i) =>
        `<img src="${esc(i)}" alt="${esc(p.title)} view" data-gal="${esc(i)}" loading="lazy">`,
    )
    .join("")}</div></div>
    <div><span class="brand">${esc(p.brand)} · ${esc(p.category)}</span><h2>${esc(p.title)}</h2><div>${stars(p.rating)} ${p.rating} (${p.reviews} reviews, demo data)</div>
    <p class="price">${money(p.price)}${p.old ? `<s>${money(p.old)}</s> -${p.disc}%` : ""}</p><p>${esc(p.desc)}</p>
    <p class="${p.stock ? "ok" : "bad"}">${p.stock ? p.stock + " in stock" : "Out of stock"}</p>
    <label>Quantity <input id="pq" type="number" min="1" max="${p.stock}" value="1" style="width:80px"></label>
    <div class="row" style="margin-top:12px"><button data-addq="${p.id}" ${p.stock ? "" : "disabled"}>Add to cart</button><button class="alt" data-buy="${p.id}" ${p.stock ? "" : "disabled"}>Buy now</button><button class="alt" data-wish="${p.id}" data-keep>♡</button></div></div></div>
    ${rel.length ? `<h3>Related products</h3><div class="gal">${rel.map((r) => `<img src="${esc(r.img)}" alt="${esc(r.title)}" data-view="${r.id}" title="${esc(r.title)}">`).join("")}</div>` : ""}
    ${
      seen.length
        ? `<h3>Recently viewed</h3><div class="gal">${seen
            .map(prod)
            .filter(Boolean)
            .map(
              (r) =>
                `<img src="${esc(r.img)}" alt="${esc(r.title)}" data-view="${r.id}">`,
            )
            .join("")}</div>`
        : ""
    }`);
}

function showCheckout() {
  const t = totals();
  if (!t.items.length) return toast("Your cart is empty");
  $("#cart").classList.remove("open");
  openModal(`<h2>Checkout</h2><div class="note"><strong>Demo payment.</strong> No real money moves and no card data is collected or stored. In production, replace the payment step with a hosted gateway (Stripe Checkout, PayPal, PayHere) driven by your secure backend.</div>
  <form id="cf" novalidate><div class="grid2">
  ${[
    ["name", "Full name"],
    ["email", "Email", "email"],
    ["phone", "Phone number"],
    ["address", "Address"],
    ["city", "City"],
    ["postal", "Postal code"],
    ["country", "Country"],
  ]
    .map(
      ([k, l, ty]) =>
        `<div><label for="f_${k}">${l}</label><input id="f_${k}" name="${k}" type="${ty || "text"}"><div class="err" id="e_${k}"></div></div>`,
    )
    .join("")}
  <div><label for="f_delivery">Delivery method</label><select id="f_delivery">${Object.entries(
    DELIVERY,
  )
    .map(([k, v]) => `<option value="${k}">${v[0]} – ${money(v[1])}</option>`)
    .join("")}</select></div>
  <div><label for="f_pay">Payment method</label><select id="f_pay"><option>Credit Card (demo)</option><option>Debit Card (demo)</option><option>Bank Transfer (demo)</option><option>Cash on Delivery</option><option>Demo Online Payment</option></select></div></div>
  <div id="sum"></div><button class="pbtn" style="margin-top:12px;width:100%" type="submit">Place demo order</button></form>`);
  const upd = () => {
    const x = totals($("#f_delivery").value);
    $("#sum").innerHTML =
      `<h3>Order summary</h3>${x.items.map((i) => `<div class="tot"><span>${esc(i.p.title)} × ${i.q}</span><span>${money(i.p.price * i.q)}</span></div>`).join("")}<div class="tot"><span>Subtotal</span><span>${money(x.sub)}</span></div><div class="tot"><span>Discount</span><span>-${money(x.disc)}</span></div><div class="tot"><span>Delivery</span><span>${money(x.fee)}</span></div><div class="tot g"><span>Total</span><span>${money(x.total)}</span></div>`;
  };
  upd();
  $("#f_delivery").onchange = upd;
  $("#cf").onsubmit = placeOrder;
}
function placeOrder(e) {
  e.preventDefault();
  const v = (k) => $("#f_" + k).value.trim(),
    errs = {};
  ["name", "address", "city", "country"].forEach((k) => {
    if (v(k).length < 2) errs[k] = "Required";
  });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v("email")))
    errs.email = "Enter a valid email";
  if (!/^[+\d][\d\s-]{6,14}$/.test(v("phone")))
    errs.phone = "Enter a valid phone number";
  if (!/^[\w\s-]{3,10}$/.test(v("postal")))
    errs.postal = "Enter a valid postal code";
  ["name", "email", "phone", "address", "city", "postal", "country"].forEach(
    (k) => ($("#e_" + k).textContent = errs[k] || ""),
  );
  if (Object.keys(errs).length) return;
  const dk = v("delivery"),
    t = totals(dk);
  for (const i of t.items)
    if (i.q > i.p.stock)
      return toast(i.p.title + " is no longer available in that quantity");
  const order = {
    id: "NM-" + Date.now().toString(36).toUpperCase(),
    date: new Date().toISOString(),
    status: "Pending",
    customer: {
      name: v("name"),
      email: v("email"),
      phone: v("phone"),
      address: `${v("address")}, ${v("city")} ${v("postal")}, ${v("country")}`,
    },
    payment: v("pay"),
    delivery: DELIVERY[dk][0],
    items: t.items.map((i) => ({ title: i.p.title, price: i.p.price, q: i.q })),
    sub: t.sub,
    disc: t.disc,
    fee: t.fee,
    total: t.total,
  };
  t.items.forEach((i) => {
    i.p.stock -= i.q;
    if (i.p.stock < 5) toast("Low stock: " + i.p.title);
  });
  if (state.coupon) {
    state.coupon.used++;
    saveCoupons();
  }
  state.orders.unshift(order);
  saveOrders();
  saveStock();
  state.cart = {};
  state.coupon = null;
  saveCart();
  updateBadges();
  renderCart();
  renderGrid();
  toast("Order placed successfully");
  showReceipt(order, true);
}
function showReceipt(o, fresh) {
  const eta = new Date(new Date(o.date).getTime() + 5 * 864e5).toDateString();
  openModal(`<h2>${fresh ? "Thank you! Order confirmed" : "Order " + o.id}</h2><p><strong>${o.id}</strong> · ${new Date(o.date).toLocaleString()} · <span class="status">${o.status}</span></p>
  <p>${esc(o.customer.name)} · ${esc(o.customer.email)} · ${esc(o.customer.phone)}<br>Ship to: ${esc(o.customer.address)}<br>Payment: ${esc(o.payment)} (demo)<br>Delivery: ${esc(o.delivery)} · Estimated by ${eta}</p>
  ${o.items.map((i) => `<div class="tot"><span>${esc(i.title)} × ${i.q}</span><span>${money(i.price * i.q)}</span></div>`).join("")}
  <div class="tot"><span>Subtotal</span><span>${money(o.sub)}</span></div><div class="tot"><span>Discount</span><span>-${money(o.disc)}</span></div><div class="tot"><span>Delivery</span><span>${money(o.fee)}</span></div><div class="tot g"><span>Total</span><span>${money(o.total)}</span></div>
  <button class="pbtn noprint" style="margin-top:12px" onclick="window.print()">Print receipt</button>`);
}
function showOrders() {
  openModal(`<h2>My orders</h2>${state.orders.length ? state.orders.map((o) => `<div class="line"><div class="t"><strong>${o.id}</strong> <span class="status">${o.status}</span><br><span class="small">${new Date(o.date).toLocaleDateString()} · ${money(o.total)}</span></div><button class="pbtn alt" style="flex:none" data-order="${o.id}">View</button></div>`).join("") : `<p class="msg">No orders yet.</p>`}
  <button class="pbtn alt noprint" style="margin-top:14px" onclick="if(confirm('Reset all demo data?'))resetDemoData()">Reset demo data</button>`);
}

document.addEventListener("click", (e) => {
  const t = e.target,
    d = (k) => {
      const el = t.closest(`[data-${k}]`);
      return el ? el.dataset[k] : null;
    };
  if (t.id === "btnCart") return $("#cart").classList.toggle("open");
  if (t.closest("#btnWish")) return showWishlist();
  if (t.id === "btnOrders") return showOrders();
  if (t.id === "more") {
    state.page++;
    return renderGrid();
  }
  if (d("close") === "cart") return $("#cart").classList.remove("open");
  if (d("close") === "modal" || t.id === "modal") return closeModal();
  if (d("addq")) {
    addToCart(+d("addq"), Math.max(1, +$("#pq").value || 1));
    return;
  }
  if (d("buy")) {
    addToCart(+d("buy"), Math.max(1, +$("#pq").value || 1));
    closeModal();
    return showCheckout();
  }
  if (d("add")) return addToCart(+d("add"));
  if (d("view")) return showProduct(+d("view"));
  if (d("wish")) {
    const keep = t.closest("[data-wish]").hasAttribute("data-keep"),
      re = t.closest("[data-wish]").hasAttribute("data-rewish");
    toggleWish(+d("wish"));
    if (re) showWishlist();
    if (keep) showProduct(+d("wish"));
    return;
  }
  if (d("gal")) {
    const b = document.querySelector(".big");
    if (b) b.src = d("gal");
    return;
  }
  if (d("inc")) return setQty(+d("inc"), state.cart[d("inc")] + 1);
  if (d("dec")) return setQty(+d("dec"), state.cart[d("dec")] - 1);
  if (d("rm")) return setQty(+d("rm"), 0);
  if (t.closest("[data-coupon]")) return applyCoupon();
  if (t.closest("[data-rmcoupon]")) {
    state.coupon = null;
    renderCart();
    return toast("Coupon removed");
  }
  if (t.closest("[data-clear]")) {
    state.cart = {};
    saveCart();
    updateBadges();
    return renderCart();
  }
  if (t.closest("[data-checkout]")) return showCheckout();
  if (d("order"))
    return showReceipt(state.orders.find((o) => o.id === d("order")));
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal();
    $("#cart").classList.remove("open");
  }
});
let debounce;
$("#q").addEventListener("input", () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => {
    state.page = 1;
    renderGrid();
    suggest();
  }, 200);
});
$("#q").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const r = store.get("nm_recent", []).filter((x) => x !== e.target.value);
    store.set("nm_recent", [e.target.value, ...r].slice(0, 5));
  }
});
["cat", "sort", "stock"].forEach((i) =>
  $("#" + i).addEventListener("change", () => {
    state.page = 1;
    renderGrid();
  }),
);
$("#price").addEventListener("input", (e) => {
  $("#pv").textContent = e.target.value;
  state.page = 1;
  renderGrid();
});
function suggest() {
  const q = $("#q").value.toLowerCase();
  $("#sug").innerHTML = (
    q
      ? state.products
          .filter((p) => p.title.toLowerCase().includes(q))
          .slice(0, 6)
          .map((p) => p.title)
      : store.get("nm_recent", [])
  )
    .map((s) => `<option value="${esc(s)}">`)
    .join("");
}

async function init() {
  $("#hero").style.setProperty("--heroimg", `url("${IMAGES.hero}")`);
  $("#grid").innerHTML = '<div class="skel"></div>'.repeat(8);
  try {
    state.products = await fetchProducts();
  } catch (err) {
    console.warn("API unavailable, using demo data:", err);
    state.products = DEMO_PRODUCTS.map(normalize);
    toast("Offline: showing demo products");
  }
  const stock = store.get("nm_stock", {});
  state.products.forEach((p) => {
    if (stock[p.id] !== undefined) p.stock = stock[p.id];
  });
  try {
    state.cats = await fetchCategories();
  } catch {
    state.cats = [...new Set(state.products.map((p) => p.category))];
  }
  state.cats = [...new Set(state.products.map((p) => p.category))].sort();
  $("#cat").innerHTML =
    '<option value="all">All categories</option>' +
    state.cats
      .map(
        (c) =>
          `<option value="${esc(c)}">${esc(c.replace(/-/g, " "))}</option>`,
      )
      .join("");
  state.cart = Object.fromEntries(
    Object.entries(state.cart).filter(([id]) => prod(+id)),
  );
  updateBadges();
  renderCart();
  renderGrid();
  suggest();
}
init();
