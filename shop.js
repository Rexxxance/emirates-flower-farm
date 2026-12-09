/* ==========================================================
   Emirates Flower Farm: Shop page
   (scale, smooth scroll, logo intro and reveals are in page.js)
   1. Products
   2. Grid + category tabs
   3. Product popup
   4. Bag (saved in this browser, so it stays when you leave the page)
   5. Checkout details
   6. Payment gateway (test mode) + "Order placed", saved via store.js
   Prices are placeholders.
   ========================================================== */


/* 1. PRODUCTS
   cat: seeds / bouquets / lavender
   perStem: priced per stem, the stepper counts stems (min 5) */
const PRODUCTS = [
  { id: "seed-snapdragon", cat: "seeds", name: "Snapdragon seeds", price: 15,
    desc: "Tall spikes in every colour. Saved from our own fields.", note: "Sow September to November" },
  { id: "seed-rainbow-rose", cat: "seeds", name: "Rainbow rose seeds", price: 15,
    desc: "One of the first seeds the farm ever saved. Mixed colours.", note: "Sow September to November" },
  { id: "seed-larkspur", cat: "seeds", name: "Larkspur seeds", price: 15,
    desc: "Blue and purple spires that love the cool months.", note: "Sow September to November" },
  { id: "seed-sunflower", cat: "seeds", name: "Sunflower seeds", price: 15,
    desc: "Big heads, quick to grow. A good first pack for kids.", note: "Sow September to November" },
  { id: "seed-hollyhock", cat: "seeds", name: "Hollyhock seeds", price: 15,
    desc: "Tall and old fashioned, in soft pinks and reds.", note: "Sow September to November" },
  { id: "seed-marigold", cat: "seeds", name: "Marigold seeds", price: 15,
    desc: "Bright orange and yellow, and tough in the heat.", note: "Sow September to November" },

  { id: "bq-farm-mix", cat: "bouquets", name: "Farm mix bouquet", price: 85,
    desc: "Whatever is blooming best that week, wrapped by the farm team." },
  { id: "bq-snapdragon", cat: "bouquets", name: "Snapdragon bunch", price: 60,
    desc: "A full bunch of snapdragons in mixed colours." },
  { id: "bq-own", cat: "bouquets", name: "Build your own bouquet", price: 5, perStem: true,
    desc: "Choose how many stems you want and the team picks the best of the rows for you.",
    note: "AED 5 a stem, at least 5 stems" },

  { id: "lav-oil", cat: "lavender", name: "Lavender oil, 10ml", price: 65,
    desc: "Essential oil from the farm's first lavender harvest." },
  { id: "lav-soap", cat: "lavender", name: "Lavender soap", price: 30,
    desc: "Handmade bar with lavender from the farm." },
  { id: "lav-dried", cat: "lavender", name: "Dried lavender bunch", price: 35,
    desc: "Dried on the farm. Hang it up or tuck it in a drawer." },
];
const CAT_NAMES = { seeds: "Seed pack", bouquets: "Bouquet", lavender: "Lavender" };
const findProduct = (id) => PRODUCTS.find((p) => p.id === id);
const aed = (n) => "AED " + n.toLocaleString("en-US");
const minQty = (p) => (p.perStem ? 5 : 1);


/* 2. GRID + TABS */
const grid = document.querySelector(".sh-grid");

PRODUCTS.forEach((p) => {
  const card = document.createElement("button");
  card.className = "sh-card";
  card.dataset.id = p.id;
  card.dataset.cat = p.cat;
  card.innerHTML = `
    <span class="sh-card-img sh-ph"><span class="sh-card-add">View</span></span>
    <span class="sh-card-cat">${CAT_NAMES[p.cat]}</span>
    <span class="sh-card-name">${p.name}</span>
    <span class="sh-card-price">${p.perStem ? aed(p.price) + " a stem" : aed(p.price)}</span>`;
  card.addEventListener("click", () => openProduct(p));
  grid.appendChild(card);
});

// Cards fade up one after another
function showCards() {
  const visible = [...grid.querySelectorAll(".sh-card:not(.gone)")];
  grid.querySelectorAll(".sh-card").forEach((c) => c.classList.remove("shown"));
  visible.forEach((c, i) => setTimeout(() => c.classList.add("shown"), 60 + i * 60));
}

const tabs = document.querySelectorAll(".sh-tab");
function pickTab(cat) {
  tabs.forEach((t) => {
    const on = t.dataset.cat === cat;
    t.classList.toggle("active", on);
    t.setAttribute("aria-selected", on);
  });
  grid.querySelectorAll(".sh-card").forEach((c) => {
    c.classList.toggle("gone", cat !== "all" && c.dataset.cat !== cat);
  });
  showCards();
}
tabs.forEach((t) => t.addEventListener("click", () => pickTab(t.dataset.cat)));

// shop.html?cat=seeds (from the home page) opens on that tab
const startCat = new URLSearchParams(location.search).get("cat");
// wait for the logo intro to finish before the cards come in
const waitForIntro = () => (html.classList.contains("intro") ? setTimeout(waitForIntro, 200) : pickTab(CAT_NAMES[startCat] ? startCat : "all"));
waitForIntro();


/* 3. PRODUCT POPUP */
const modal = document.querySelector(".sh-modal");
const qtyNum = modal.querySelector(".sh-qty-num");
const qtyMinus = modal.querySelector(".sh-qty-minus");
let openP = null;
let qty = 1;

function setQty(n) {
  qty = Math.max(minQty(openP), Math.min(99, n));
  qtyNum.textContent = qty;
  qtyMinus.disabled = qty <= minQty(openP);
  modal.querySelector(".sh-qty-label").textContent = openP.perStem ? `stems, ${aed(qty * openP.price)}` : "";
}

function openProduct(p) {
  openP = p;
  modal.querySelector(".sh-modal-cat").textContent = CAT_NAMES[p.cat];
  modal.querySelector(".sh-modal-name").textContent = p.name;
  modal.querySelector(".sh-modal-price").textContent = p.perStem ? aed(p.price) + " a stem" : aed(p.price);
  modal.querySelector(".sh-modal-desc").textContent = p.desc;
  modal.querySelector(".sh-modal-note").textContent = p.note || "";
  setQty(minQty(p));
  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add("open"));
  lenis.stop();
  modal.querySelector(".sh-add").focus();
}
function closeProduct() {
  modal.classList.remove("open");
  setTimeout(() => { modal.hidden = true; }, 350);
  lenis.start();
}

qtyMinus.addEventListener("click", () => setQty(qty - 1));
modal.querySelector(".sh-qty-plus").addEventListener("click", () => setQty(qty + 1));
modal.querySelector(".sh-modal-close").addEventListener("click", closeProduct);
modal.addEventListener("click", (e) => { if (e.target === modal) closeProduct(); });   // click outside the card
modal.querySelector(".sh-add").addEventListener("click", () => {
  addToBag(openP.id, qty);
  closeProduct();
  setTimeout(openBag, 300);
});


/* 4. BAG
   Saved as { productId: quantity } in localStorage ("efmBag"). */
let bag = {};
try { bag = JSON.parse(localStorage.getItem("efmBag")) || {}; } catch (e) { bag = {}; }
const saveBag = () => { try { localStorage.setItem("efmBag", JSON.stringify(bag)); } catch (e) {} };

const drawer = document.querySelector(".sh-bag");
const shade = document.querySelector(".sh-bag-shade");
const itemsBox = drawer.querySelector(".sh-bag-items");
const form = drawer.querySelector(".sh-view-checkout");     // checkout form (part 5)
const addressBox = form.querySelector(".sh-address");
const DELIVERY = 25;                                         // placeholder delivery fee

// Number on the bag icon in the menu
const bagLink = document.querySelector('.nav-item[aria-label="Shopping bag"]');
const count = document.createElement("span");
count.className = "sh-count";
bagLink.appendChild(count);

function subtotal() {
  return Object.entries(bag).reduce((sum, [id, n]) => sum + (findProduct(id) ? findProduct(id).price * n : 0), 0);
}

function drawBag(bump) {
  const ids = Object.keys(bag).filter(findProduct);
  itemsBox.innerHTML = ids.map((id) => {
    const p = findProduct(id);
    return `
      <div class="sh-item" data-id="${id}">
        <div class="sh-item-img sh-ph"></div>
        <div>
          <p class="sh-item-name">${p.name}</p>
          <div class="sh-qty">
            <button data-step="-1" aria-label="Less" ${bag[id] <= minQty(p) ? "disabled" : ""}>&minus;</button>
            <span>${bag[id]}</span>
            <button data-step="1" aria-label="More">+</button>
          </div>
          ${p.perStem ? '<span class="sh-qty-label"> stems</span>' : ""}
        </div>
        <div class="sh-item-price">
          ${aed(p.price * bag[id])}
          <button class="sh-item-remove">Remove</button>
        </div>
      </div>`;
  }).join("");

  const items = ids.reduce((n, id) => n + (findProduct(id).perStem ? 1 : bag[id]), 0);   // a bouquet of stems counts as 1
  drawer.classList.toggle("has-items", items > 0);
  count.textContent = items;
  count.classList.toggle("show", items > 0);
  if (bump) { count.classList.remove("bump"); void count.offsetWidth; count.classList.add("bump"); }
  drawer.querySelectorAll(".sh-subtotal").forEach((el) => { el.textContent = aed(subtotal()); });
  drawTotal();
}

function addToBag(id, n) {
  bag[id] = (bag[id] || 0) + n;
  saveBag();
  drawBag(true);
}

// + / − / Remove inside the bag
itemsBox.addEventListener("click", (e) => {
  const row = e.target.closest(".sh-item");
  if (!row) return;
  const id = row.dataset.id;
  const p = findProduct(id);
  if (e.target.closest(".sh-item-remove")) delete bag[id];
  else if (e.target.dataset.step) bag[id] = Math.max(minQty(p), bag[id] + Number(e.target.dataset.step));
  else return;
  saveBag();
  drawBag();
});

function showView(name) {
  drawer.querySelectorAll(".sh-view").forEach((v) => v.classList.toggle("active", v.classList.contains("sh-view-" + name)));
  drawer.querySelector(".sh-bag-title").textContent =
    name === "checkout" ? "Checkout" : name === "pay" ? "Payment" : name === "done" ? "Thank you" : "Your bag";
}

function openBag() {
  showView("bag");
  shade.hidden = false;
  requestAnimationFrame(() => { shade.classList.add("open"); drawer.classList.add("open"); });
  drawer.setAttribute("aria-hidden", "false");
  lenis.stop();
}
function closeBag() {
  shade.classList.remove("open");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  setTimeout(() => { shade.hidden = true; }, 400);
  lenis.start();
}

// The bag icon opens the drawer here (stopPropagation keeps transition.js from treating it as a page link)
bagLink.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); openBag(); });
shade.addEventListener("click", closeBag);
drawer.querySelector(".sh-bag-close").addEventListener("click", closeBag);
drawer.querySelector(".sh-to-checkout").addEventListener("click", () => showView("checkout"));
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!modal.hidden) closeProduct();
  else if (drawer.classList.contains("open")) closeBag();
});

drawBag();
// Came from another page's bag icon (shop.html?bag=1): open it straight away
if (new URLSearchParams(location.search).get("bag")) setTimeout(openBag, 600);


/* 5. CHECKOUT */
function isDelivery() { return form.elements.get.value === "delivery"; }
function drawTotal() {
  const fee = isDelivery() ? DELIVERY : 0;
  form.querySelector(".sh-delivery").textContent = fee ? aed(fee) : "Free";
  form.querySelector(".sh-total-num").textContent = aed(subtotal() + fee);
}
form.addEventListener("change", () => {
  addressBox.hidden = !isDelivery();
  drawTotal();
});
form.querySelector(".sh-back").addEventListener("click", () => showView("bag"));

form.addEventListener("submit", (e) => {
  e.preventDefault();
  // Simple checks: filled in, email has an @, phone has at least 7 digits
  const f = form.elements;
  const bad = [];
  if (!f.name.value.trim()) bad.push(f.name);
  if ((f.phone.value.match(/\d/g) || []).length < 7) bad.push(f.phone);
  if (!/^\S+@\S+\.\S+$/.test(f.email.value)) bad.push(f.email);
  if (isDelivery() && !f.address.value.trim()) bad.push(f.address);
  form.querySelectorAll(".bad").forEach((el) => el.classList.remove("bad"));
  bad.forEach((el) => el.classList.add("bad"));
  form.querySelector(".sh-error").hidden = bad.length === 0;
  if (bad.length) { bad[0].focus(); return; }

  // Details look good: on to the payment step
  payForm.querySelector(".sh-total-num").textContent = aed(orderTotal());
  payForm.querySelector(".sh-split").textContent = aed(Math.ceil(orderTotal() / 4));
  drawMethod();
  showView("pay");
});


/* 6. PAYMENT GATEWAY (test mode)
   Works like Stripe's test mode: special test card numbers decide
   what happens, and no real money moves. A real gateway would take
   the card details on its own secure page/frame and only tell us
   "paid" or "declined" plus a transaction id. */
const payForm = drawer.querySelector(".sh-view-pay");
const payBtn = payForm.querySelector(".sh-pay-btn");
const payError = payForm.querySelector(".sh-error");
const orderTotal = () => subtotal() + (isDelivery() ? DELIVERY : 0);
const method = () => payForm.elements.method.value;

// Show the panel for the picked method, and the right button text
function drawMethod() {
  payForm.querySelectorAll(".sh-pay-panel").forEach((p) => { p.hidden = p.dataset.for !== method(); });
  payBtn.textContent = method() === "applepay" ? "Pay with Apple Pay"
    : method() === "tabby" ? "Pay " + aed(Math.ceil(orderTotal() / 4)) + " today"
    : "Pay " + aed(orderTotal());
  payError.hidden = true;
}
payForm.addEventListener("change", (e) => { if (e.target.name === "method") drawMethod(); });
payForm.querySelector(".sh-back").addEventListener("click", () => showView("checkout"));

// Tidy the card fields while typing: "4242424242424242" -> "4242 4242 4242 4242", "1228" -> "12 / 28"
const card = payForm.elements.card, exp = payForm.elements.exp, cvc = payForm.elements.cvc;
card.addEventListener("input", () => { card.value = card.value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 "); });
exp.addEventListener("input", () => {
  const d = exp.value.replace(/\D/g, "").slice(0, 4);
  exp.value = d.length > 2 ? d.slice(0, 2) + " / " + d.slice(2) : d;
});
cvc.addEventListener("input", () => { cvc.value = cvc.value.replace(/\D/g, "").slice(0, 4); });

// The Luhn check: the maths every real card number passes (catches typos)
function luhnOk(num) {
  let sum = 0;
  [...num].reverse().forEach((d, i) => {
    let n = Number(d);
    if (i % 2) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  });
  return num.length >= 13 && sum % 10 === 0;
}
function expiryOk(v) {
  const [mm, yy] = v.split(" / ").map(Number);
  if (!mm || mm > 12 || yy === undefined || isNaN(yy)) return false;
  const now = new Date();
  return yy + 2000 > now.getFullYear() || (yy + 2000 === now.getFullYear() && mm >= now.getMonth() + 1);
}
function fail(msg, field) {
  payError.textContent = msg;
  payError.hidden = false;
  payForm.querySelectorAll(".bad").forEach((el) => el.classList.remove("bad"));
  if (field) { field.classList.add("bad"); field.focus(); }
}

payForm.addEventListener("submit", (e) => {
  e.preventDefault();
  payForm.querySelectorAll(".bad").forEach((el) => el.classList.remove("bad"));
  payError.hidden = true;
  const num = card.value.replace(/\s/g, "");

  if (method() === "card") {
    if (!luhnOk(num)) return fail("That card number doesn't look right.", card);
    if (!expiryOk(exp.value)) return fail("Check the expiry date.", exp);
    if (cvc.value.length < 3) return fail("Check the CVC.", cvc);
    if (!payForm.elements.cardname.value.trim()) return fail("Add the name on the card.", payForm.elements.cardname);
  }

  // "Talk to the bank": a short wait, like a real gateway
  payBtn.disabled = true;
  payBtn.classList.add("busy");
  payBtn.textContent = method() === "applepay" ? "Confirm on your device" : "Processing";

  setTimeout(() => {
    payBtn.disabled = false;
    payBtn.classList.remove("busy");
    if (method() === "card" && num === "4000000000000002") {
      drawMethod();
      return fail("Your bank declined this card. Try another one.", card);
    }
    placeOrder();
  }, method() === "applepay" ? 1800 : 1400);
});

// Paid: save the order to the "database", empty the bag, say thanks
function placeOrder() {
  const f = form.elements;
  const ids = Object.keys(bag).filter(findProduct);
  const order = EFM.save("orders", {
    name: f.name.value.trim(),
    email: f.email.value.trim(),
    phone: f.phone.value.trim(),
    fulfilment: isDelivery() ? "delivery" : "pickup",
    address: isDelivery() ? f.address.value.trim() : "",
    items: ids.map((id) => ({ product: findProduct(id).name, qty: bag[id], price: findProduct(id).price })),
    subtotal: subtotal(),
    delivery: isDelivery() ? DELIVERY : 0,
    total: orderTotal(),
    payment: {
      method: method(),
      last4: method() === "card" ? card.value.replace(/\s/g, "").slice(-4) : "",   // never the full number
      status: "paid",
      txn: "txn_" + Math.random().toString(36).slice(2, 12),
    },
    status: "paid",
  });

  const firstName = f.name.value.trim().split(" ")[0];
  drawer.querySelector(".sh-done-text").textContent = isDelivery()
    ? `Thanks ${firstName}, payment received. Order ${order.id} is on its way, we'll call you on ${f.phone.value.trim()} before delivery.`
    : `Thanks ${firstName}, payment received. Order ${order.id} will be ready at the farm gate. Just give your name when you arrive.`;
  bag = {};
  saveBag();
  drawBag();
  form.reset();
  payForm.reset();
  drawMethod();
  addressBox.hidden = true;
  showView("done");
}
drawMethod();
drawer.querySelector(".sh-done-close").addEventListener("click", closeBag);
