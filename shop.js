/* ==========================================================
   Emirates Flower Farm: Shop page
   (scale, smooth scroll, logo intro and reveals are in page.js)
   Products are in products.js, the bag + checkout in bag.js
   (so the bag works on every page).
   2. Grid + category tabs (with a quick Add button on each card)
   3. Product popup
   ========================================================== */


/* 2. GRID + TABS */
const grid = document.querySelector(".sh-grid");

PRODUCTS.forEach((p) => {
  const card = document.createElement("div");
  card.className = "sh-card";
  card.dataset.id = p.id;
  card.dataset.cat = p.cat;
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", p.name + ", view details");
  card.innerHTML = `
    <span class="sh-card-img sh-ph"></span>
    <span class="sh-card-info">
      <span class="sh-card-text">
        <span class="sh-card-cat">${CAT_NAMES[p.cat]}</span>
        <span class="sh-card-name">${p.name}</span>
        <span class="sh-card-price">${p.perStem ? aed(p.price) + " a stem" : aed(p.price)}</span>
      </span>
      <button class="sh-quick" type="button" aria-label="Add ${p.name} to bag">
        <span class="sh-quick-add">${p.perStem ? "Add 5" : "Add"}</span><span class="sh-quick-done">Added</span>
      </button>
    </span>`;

  // Click the card: open the popup. Click "Add": straight in the bag, no popup.
  card.addEventListener("click", (e) => {
    if (e.target.closest(".sh-quick")) return;
    openProduct(p);
  });
  card.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target === card) { e.preventDefault(); openProduct(p); }
  });
  const quick = card.querySelector(".sh-quick");
  quick.addEventListener("click", () => {
    addToBag(p.id, minQty(p));                 // bag.js: adds it and bumps the number on the bag
    quick.classList.add("added");              // "Add" flips to "Added" for a moment
    clearTimeout(quick.timer);
    quick.timer = setTimeout(() => quick.classList.remove("added"), 1400);
  });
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

// Escape closes the popup (bag.js handles the bag)
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeProduct(); });
