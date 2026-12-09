/* ==========================================================
   Emirates Flower Farm: Bag, checkout and payment
   On every page, so the bag opens wherever you are
   (needs products.js and store.js before it).
   4. Bag (saved in this browser, so it stays when you leave the page)
   5. Checkout details
   6. Payment gateway (test mode) + "Order placed", saved via store.js
   7. Delivery map: drop a pin, the address fills in
   ========================================================== */

// Everything sits inside this (() => { ... })() wrapper so its names
// (bag, form, map...) can't clash with other scripts on the page.
// Only addToBag and openBag are shared, for shop.js.
(() => {

// The drawer's HTML, added to the end of the page
const BAG_HTML = `
  <div class="sh-bag-shade" hidden></div>
  <aside class="sh-bag" aria-label="Your bag" aria-hidden="true">
    <div class="sh-bag-head">
      <h2 class="sh-bag-title">Your bag</h2>
      <button class="sh-close sh-bag-close" aria-label="Close bag"></button>
    </div>

    <!-- 1. Items -->
    <div class="sh-view sh-view-bag active">
      <div class="sh-bag-items" data-lenis-prevent></div>
      <p class="sh-bag-empty">Your bag is empty. Go pick something.</p>
      <div class="sh-bag-foot">
        <p class="sh-row"><span>Subtotal</span><span class="sh-subtotal">AED 0</span></p>
        <button class="sh-btn sh-to-checkout">Checkout</button>
      </div>
    </div>

    <!-- 2. Checkout details (then 3. payment) -->
    <form class="sh-view sh-view-checkout" data-lenis-prevent novalidate>
      <label>Full name<input name="name" required autocomplete="name"></label>
      <label>Phone<input name="phone" type="tel" required autocomplete="tel"></label>
      <label>Email<input name="email" type="email" required autocomplete="email"></label>

      <fieldset class="sh-get">
        <legend>How do you want it?</legend>
        <label class="sh-radio"><input type="radio" name="get" value="pickup" checked> Pick up at the farm <span>Free</span></label>
        <label class="sh-radio"><input type="radio" name="get" value="delivery"> Delivery in the UAE <span>AED 25</span></label>
      </fieldset>
      <!-- Delivery: drop a pin, then the address fills in (part 7) -->
      <div class="sh-address" hidden>
        <p class="sh-label">Delivery location</p>
        <div class="sh-map-search">
          <input name="search" placeholder="Search your area or building" autocomplete="off">
          <button class="sh-locate" type="button">Use my location</button>
        </div>
        <ul class="sh-map-results" hidden></ul>
        <div class="sh-map" data-lenis-prevent></div>
        <p class="sh-map-hint">Tap the map or drag the pin to your door.</p>
        <label>Address<textarea name="address" rows="2" autocomplete="street-address"></textarea></label>
        <label>Flat or villa number<input name="unit" autocomplete="address-line2"></label>
      </div>

      <p class="sh-error" hidden>Fill in the highlighted fields.</p>

      <div class="sh-bag-foot">
        <p class="sh-row"><span>Subtotal</span><span class="sh-subtotal">AED 0</span></p>
        <p class="sh-row"><span>Delivery</span><span class="sh-delivery">Free</span></p>
        <p class="sh-row sh-total"><span>Total</span><span class="sh-total-num">AED 0</span></p>
        <button class="sh-btn" type="submit">Continue to payment</button>
        <button class="sh-back" type="button">Back to bag</button>
      </div>
    </form>

    <!-- 3. Payment gateway (test mode: no real money moves, see shop.js part 6) -->
    <form class="sh-view sh-view-pay" data-lenis-prevent novalidate>
      <p class="sh-test">Test mode</p>
      <div class="sh-methods" role="radiogroup" aria-label="Pay with">
        <label class="sh-method"><input type="radio" name="method" value="card" checked><span>Card</span></label>
        <label class="sh-method"><input type="radio" name="method" value="applepay"><span>Apple Pay</span></label>
        <label class="sh-method"><input type="radio" name="method" value="tabby"><span>Pay in 4</span></label>
      </div>

      <!-- Card -->
      <div class="sh-pay-panel" data-for="card">
        <label>Card number<input name="card" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" maxlength="19"></label>
        <div class="sh-pay-two">
          <label>Expiry<input name="exp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM / YY" maxlength="7"></label>
          <label>CVC<input name="cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4"></label>
        </div>
        <label>Name on card<input name="cardname" autocomplete="cc-name"></label>
        <p class="sh-pay-hint">Test cards: 4242 4242 4242 4242 works, 4000 0000 0000 0002 gets declined. Any future date, any CVC.</p>
      </div>

      <!-- Apple Pay -->
      <div class="sh-pay-panel" data-for="applepay" hidden>
        <p class="sh-pay-hint">You'll confirm with Face ID or Touch ID on your device.</p>
      </div>

      <!-- Pay in 4 (like Tabby / Tamara in the UAE) -->
      <div class="sh-pay-panel" data-for="tabby" hidden>
        <p class="sh-row"><span>Today</span><span class="sh-split"></span></p>
        <p class="sh-pay-hint">Then the same amount every 2 weeks, 3 more times. No interest.</p>
      </div>

      <p class="sh-error" hidden></p>

      <div class="sh-bag-foot">
        <p class="sh-row sh-total"><span>To pay</span><span class="sh-total-num">AED 0</span></p>
        <button class="sh-btn sh-pay-btn" type="submit">Pay</button>
        <button class="sh-back" type="button">Back to details</button>
        <p class="sh-secure">Secured by EFM Pay. Your card details never touch our server.</p>
      </div>
    </form>

    <!-- 4. Done -->
    <div class="sh-view sh-view-done">
      <p class="sh-done-title">Order placed</p>
      <p class="sh-done-text"></p>
      <button class="sh-btn sh-done-close">Keep browsing</button>
      <a class="sh-back sh-admin-link" href="admin.html?tab=orders">See this order in the farm's dashboard</a>
    </div>
  </aside>
`;


/* 4. BAG
   Saved as { productId: quantity } in localStorage ("efmBag"). */
let bag = {};
try { bag = JSON.parse(localStorage.getItem("efmBag")) || {}; } catch (e) { bag = {}; }
const saveBag = () => { try { localStorage.setItem("efmBag", JSON.stringify(bag)); } catch (e) {} };

document.body.insertAdjacentHTML("beforeend", BAG_HTML);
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
  if (typeof lenis !== "undefined") lenis.stop();     // no page scrolling behind the drawer
}
function closeBag() {
  shade.classList.remove("open");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  setTimeout(() => { shade.hidden = true; }, 400);
  if (typeof lenis !== "undefined") lenis.start();
}

// The bag icon opens the drawer on any page (stopPropagation keeps transition.js from treating it as a page link)
bagLink.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); openBag(); });
shade.addEventListener("click", closeBag);
drawer.querySelector(".sh-bag-close").addEventListener("click", closeBag);
drawer.querySelector(".sh-to-checkout").addEventListener("click", () => showView("checkout"));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && drawer.classList.contains("open") && !document.querySelector(".sh-modal.open")) closeBag();
});

drawBag();
// Old links (shop.html?bag=1) still open the bag straight away
if (new URLSearchParams(location.search).get("bag")) setTimeout(openBag, 600);


/* 5. CHECKOUT */
function isDelivery() { return form.elements.get.value === "delivery"; }
function drawTotal() {
  const fee = isDelivery() ? DELIVERY : 0;
  form.querySelector(".sh-delivery").textContent = fee ? aed(fee) : "Free";
  form.querySelector(".sh-total-num").textContent = aed(subtotal() + fee);
}
form.addEventListener("change", (e) => {
  if (e.target.name !== "get") return;
  addressBox.hidden = !isDelivery();
  if (isDelivery()) startMap();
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
  if (isDelivery() && !pin) bad.push(mapBox);              // no pin dropped yet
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
    address: isDelivery() ? [f.unit.value.trim(), f.address.value.trim()].filter(Boolean).join(", ") : "",
    location: isDelivery() && pin ? { lat: +pin.lat.toFixed(6), lng: +pin.lng.toFixed(6) } : null,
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
  clearPin();
  showView("done");
}
drawMethod();
drawer.querySelector(".sh-done-close").addEventListener("click", closeBag);


/* 7. DELIVERY MAP
   Leaflet draws the map (free, no key). The tiles come from
   OpenStreetMap, and Nominatim turns a pin into an
   address (and a search into a pin). Leaflet only loads the
   first time someone picks delivery. */
const mapBox = addressBox.querySelector(".sh-map");
const searchInput = addressBox.querySelector('input[name="search"]');
const results = addressBox.querySelector(".sh-map-results");
const hint = addressBox.querySelector(".sh-map-hint");
let map = null, marker = null, pin = null;

// Add Leaflet's files to the page, then run done()
function loadLeaflet(done) {
  if (window.L) return done();
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "libs/leaflet.css";
  document.head.appendChild(css);
  const js = document.createElement("script");
  js.src = "libs/leaflet.js";
  js.onload = done;
  document.head.appendChild(js);
}

function startMap() {
  if (map) { setTimeout(() => map.invalidateSize(), 50); return; }
  loadLeaflet(() => {
    // Start over the UAE, and don't let people wander off to another country
    map = L.map(mapBox, {
      center: [25.2, 55.6], zoom: 8, minZoom: 7,
      maxBounds: [[22.4, 51.4], [26.4, 56.6]], zoomControl: false, attributionControl: true,
    });
    L.control.zoom({ position: "bottomright" }).addTo(map);
    // OpenStreetMap's own tiles: free, no key. bag.css tints them to match the site.
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap", maxZoom: 19,
    }).addTo(map);
    map.on("click", (e) => dropPin(e.latlng));
    setTimeout(() => map.invalidateSize(), 50);
  });
}

// Our own pin: an ink drop with a lavender dot
function pinIcon() {
  return L.divIcon({ className: "sh-pin", html: "<span></span>", iconSize: [30, 40], iconAnchor: [15, 38] });
}

function dropPin(latlng, zoomIn) {
  pin = latlng;
  if (!marker) {
    marker = L.marker(latlng, { icon: pinIcon(), draggable: true }).addTo(map);
    marker.on("dragend", () => { pin = marker.getLatLng(); fillAddress(); });
  } else marker.setLatLng(latlng);
  marker.getElement().classList.remove("drop");
  void marker.getElement().offsetWidth;          // replay the drop
  marker.getElement().classList.add("drop");
  if (zoomIn) map.setView(latlng, 16);
  mapBox.classList.remove("bad");
  fillAddress();
}

function clearPin() {
  if (marker) { marker.remove(); marker = null; }
  pin = null;
  hint.textContent = "Tap the map or drag the pin to your door.";
}

// Pin -> written address
function fillAddress() {
  const box = form.elements.address;
  hint.textContent = "Finding the address...";
  fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=en&lat=${pin.lat}&lon=${pin.lng}`)
    .then((r) => r.json())
    .then((data) => {
      const a = data.address || {};
      // Keep the useful parts: building, street, area, city
      const parts = [a.building || a.house_number, a.road, a.neighbourhood || a.suburb || a.quarter, a.city || a.town || a.village || a.state];
      box.value = parts.filter(Boolean).join(", ") || data.display_name || "";
      box.classList.remove("bad");
      hint.textContent = "Pinned. Drag the pin if it's not quite right.";
    })
    .catch(() => { hint.textContent = "Pinned. Type the address below."; });
}

// "Use my location": the browser asks permission, then we pin it
addressBox.querySelector(".sh-locate").addEventListener("click", () => {
  if (!navigator.geolocation || !map) return;
  hint.textContent = "Finding you...";
  navigator.geolocation.getCurrentPosition(
    (pos) => dropPin(L.latLng(pos.coords.latitude, pos.coords.longitude), true),
    () => { hint.textContent = "Couldn't get your location. Tap the map instead."; },
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

// Search box: type a place, pick a result, the pin jumps there
let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  const q = searchInput.value.trim();
  if (q.length < 3) { results.hidden = true; return; }
  searchTimer = setTimeout(() => {          // wait till they stop typing
    fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=ae&limit=5&accept-language=en&q=${encodeURIComponent(q)}`)
      .then((r) => r.json())
      .then((list) => {
        results.innerHTML = list.map((p) =>
          `<li><button type="button" data-lat="${p.lat}" data-lng="${p.lon}">${p.display_name.split(",").slice(0, 3).join(",")}</button></li>`).join("")
          || "<li class='sh-none'>Nothing found</li>";
        results.hidden = false;
      })
      .catch(() => { results.hidden = true; });
  }, 400);
});
searchInput.addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
results.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || !map) return;
  dropPin(L.latLng(+b.dataset.lat, +b.dataset.lng), true);
  searchInput.value = b.textContent;
  results.hidden = true;
});

window.addToBag = addToBag;
window.openBag = openBag;
})();
