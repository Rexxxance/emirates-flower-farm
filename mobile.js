/* ==========================================================
   Emirates Flower Farm: phone extras (every page)
   Everything here is hidden on desktop by mobile.css,
   so the desktop site works exactly as before.
   1. Top bar: bag + burger, full screen menu
   2. Live text: the SVG text lines become real text on phones
   3. Home: swipe strips for Blooming Now and A Day at the Farm
   4. Footer column order
   ========================================================== */
(() => {

/* 1. TOP BAR + MENU */
const bar = document.createElement("div");
bar.className = "m-bar";
bar.innerHTML = `
  <a class="m-bag" href="shop.html?bag=1" aria-label="Shopping bag"><img src="assets/nav/bag.svg" alt=""><span class="m-count"></span></a>
  <button class="m-burger" aria-label="Menu" aria-expanded="false"><span></span><span></span></button>`;
document.body.appendChild(bar);

const menu = document.createElement("nav");
menu.className = "m-menu";
menu.setAttribute("aria-label", "Menu");
menu.innerHTML = `
  <a href="index.html">Home</a>
  <a href="visit.html">Visit</a>
  <a href="flowers.html">Flowers</a>
  <a href="shop.html">Shop</a>
  <a href="about.html">About</a>
  <a href="inquire.html">Inquire</a>
  <p class="m-menu-small">Open daily in season, December to April<br>
    <a href="tel:+971559923601">+971 55 992 3601</a> &middot;
    <a href="https://www.instagram.com/uae_flower_farm/" target="_blank" rel="noopener">Instagram</a></p>`;
document.body.appendChild(menu);

const burger = bar.querySelector(".m-burger");
function setMenu(open) {
  document.documentElement.classList.toggle("m-open", open);
  burger.setAttribute("aria-expanded", open);
  if (typeof lenis !== "undefined") open ? lenis.stop() : lenis.start();
}
burger.addEventListener("click", () => setMenu(!document.documentElement.classList.contains("m-open")));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });

// On the shop page the bag opens the drawer (shop.js listens on the desktop bag icon),
// and the number on it follows the desktop one
const mBag = bar.querySelector(".m-bag");
const deskBag = document.querySelector('.nav-item[aria-label="Shopping bag"]');
mBag.addEventListener("click", (e) => {
  if (document.querySelector(".sh-bag") && deskBag) {
    e.preventDefault();
    e.stopPropagation();
    deskBag.click();
  }
});
function syncCount() {
  let n = "";
  const deskCount = document.querySelector(".sh-count.show");
  if (deskCount) n = deskCount.textContent;
  else {
    // other pages: count what's saved in the bag
    try {
      const bag = JSON.parse(localStorage.getItem("efmBag")) || {};
      const k = Object.keys(bag).length;
      if (k) n = String(k);
    } catch (e) {}
  }
  mBag.querySelector(".m-count").textContent = n;
}
syncCount();
setInterval(syncCount, 800);


/* 2. LIVE TEXT
   Each block of SVG text lines has its words in aria-label.
   On phones we show those words as real text instead, so they
   wrap to the screen and stay readable. */
document.querySelectorAll(".reveal[aria-label]").forEach((block) => {
  if (!block.querySelector(".line img")) return;
  const text = document.createElement("span");
  text.className = "m-text";
  text.setAttribute("aria-hidden", "true");          // screen readers already read the aria-label
  text.textContent = block.getAttribute("aria-label");
  block.appendChild(text);
});
// The green status band: set line breaks, "open" in the light green from the desktop design
const statusText = document.querySelector(".status .m-text");
if (statusText) statusText.innerHTML =
  'The farm is <span style="color:#b4d83a">open</span> to<br>visitors for this season<br>from December 1st 2026<br>to April 1st 2027.';


/* 3. HOME: SWIPE STRIPS */
// Makes a horizontal strip that snaps card by card, with dots and arrows under it
function makeStrip(parent, cards) {
  const strip = document.createElement("div");
  strip.className = "m-strip";
  cards.forEach((c) => strip.appendChild(c));
  const nav = document.createElement("div");
  nav.className = "m-strip-nav";
  nav.innerHTML = `<div class="m-dots">${cards.map(() => "<i></i>").join("")}</div>
    <div class="m-arrows"><button aria-label="Previous"><img src="assets/s2/arrow.svg" alt=""></button>
    <button aria-label="Next"><img src="assets/s2/arrow.svg" alt=""></button></div>`;
  parent.appendChild(strip);
  parent.appendChild(nav);

  const dots = nav.querySelectorAll(".m-dots i");
  const step = () => cards[0].getBoundingClientRect().width + 14;
  const current = () => Math.round(strip.scrollLeft / step());
  const markDot = () => dots.forEach((d, i) => d.classList.toggle("on", i === current()));
  strip.addEventListener("scroll", markDot, { passive: true });
  markDot();
  const [prev, next] = nav.querySelectorAll(".m-arrows button");
  // loops round at the ends
  prev.addEventListener("click", () => strip.scrollTo({ left: (current() > 0 ? current() - 1 : cards.length - 1) * step(), behavior: "smooth" }));
  next.addEventListener("click", () => strip.scrollTo({ left: (current() < cards.length - 1 ? current() + 1 : 0) * step(), behavior: "smooth" }));
}

// Blooming Now: one grass patch in the middle. Swiping moves the flowers
// along behind the grass (like the desktop carousel) and the text underneath changes.
const bloomStage = document.querySelector(".blooming .section-stage");
if (bloomStage && typeof SPECIES !== "undefined" && typeof FLOWER_LIBRARY !== "undefined") {
  const picks = ["saffron1", "yarrow1", "dandelion2", "foxglove2", "larkspur6", "larkspur1", "lavender1", "dill4"];
  const flowers = picks.map((id) => FLOWER_LIBRARY.find((x) => x.id === id)).filter(Boolean);

  const box = document.createElement("div");
  box.className = "m-bloom";
  box.innerHTML = `
    <div class="m-bloom-track m-strip">${flowers.map((f) =>
      `<div class="m-bloom-slot"><img class="m-plant" src="${f.img}" alt="${SPECIES[f.species].name}" style="animation-delay:${(-Math.random() * 3).toFixed(1)}s"></div>`).join("")}</div>
    <div class="m-bloom-grass" aria-hidden="true">
      <img src="assets/s2/grass_f.webp" alt="" style="left:0; width:46%">
      <img src="assets/s2/grass_d.webp" alt="" style="left:30%; width:34%">
      <img src="assets/s2/grass_c.webp" alt="" style="left:52%; width:48%">
    </div>
    <div class="m-bloom-text">
      <p class="m-bloom-name"></p>
      <div class="m-bloom-dots"></div>
      <p class="m-bloom-desc"></p>
    </div>
    <div class="m-strip-nav">
      <div class="m-dots">${flowers.map(() => "<i></i>").join("")}</div>
      <div class="m-arrows"><button aria-label="Previous flower"><img src="assets/s2/arrow.svg" alt=""></button>
      <button aria-label="Next flower"><img src="assets/s2/arrow.svg" alt=""></button></div>
    </div>`;
  bloomStage.appendChild(box);

  const track = box.querySelector(".m-bloom-track");
  const textBox = box.querySelector(".m-bloom-text");
  const pageDots = box.querySelectorAll(".m-dots i");
  let shown = -1;
  function showText(i) {
    if (i === shown) return;
    shown = i;
    const f = flowers[i];
    const sp = SPECIES[f.species];
    const seen = new Set();
    textBox.classList.add("swap");                       // quick fade between flowers
    setTimeout(() => {
      textBox.querySelector(".m-bloom-name").innerHTML = `${sp.name}<span>${sp.latin}</span>`;
      textBox.querySelector(".m-bloom-dots").innerHTML = FLOWER_LIBRARY
        .filter((x) => x.species === f.species && !seen.has(x.group) && seen.add(x.group))
        .map((x) => `<i style="background:${x.dot}"></i>`).join("");
      textBox.querySelector(".m-bloom-desc").textContent = sp.short;
      textBox.classList.remove("swap");
    }, shown === i && textBox.dataset.ready ? 180 : 0);
    textBox.dataset.ready = 1;
    pageDots.forEach((d, k) => d.classList.toggle("on", k === i));
  }
  const current = () => Math.round(track.scrollLeft / track.clientWidth);
  track.addEventListener("scroll", () => showText(current()), { passive: true });
  showText(0);
  const [prev, next] = box.querySelectorAll(".m-arrows button");
  const go = (i) => track.scrollTo({ left: ((i + flowers.length) % flowers.length) * track.clientWidth, behavior: "smooth" });
  prev.addEventListener("click", () => go(current() - 1));
  next.addEventListener("click", () => go(current() + 1));
}

// A Day at the Farm: the same 7 photos, swiped
const dayStage = document.querySelector(".day .section-stage");
if (dayStage) {
  const cards = [...document.querySelectorAll(".day-photo")].map((p) => {
    const img = document.createElement("img");
    img.className = "m-photo";
    img.src = p.getAttribute("src");
    img.alt = p.alt;
    img.loading = "lazy";
    return img;
  });
  if (cards.length) makeStrip(dayStage, cards);
}


/* 4. FOOTER FLOWER PATCH (phones)
   Instead of the windmill: grass from edge to edge. Tap it and one of
   the farm's flowers grows up out of the bushes, then sways. */
const footStage = document.querySelector(".footer .section-stage");
if (footStage) {
  const FOOT_ART = ["lavender1", "lavender7", "larkspur1", "larkspur6", "foxglove2", "foxglove3",
    "yarrow1", "yarrow3", "dandelion2", "saffron1", "dill4", "lavender4"];
  const patch = document.createElement("div");
  patch.className = "m-foot-patch";
  patch.setAttribute("role", "button");
  patch.setAttribute("aria-label", "Tap to plant a flower");
  patch.innerHTML = `<p class="m-foot-hint">Tap the grass to plant something</p><div class="m-foot-plants"></div>`;
  footStage.appendChild(patch);
  const layer = patch.querySelector(".m-foot-plants");
  const grown = [];
  patch.addEventListener("click", (e) => {
    const box = patch.getBoundingClientRect();
    const x = Math.max(16, Math.min(box.width - 16, e.clientX - box.left));
    const plant = document.createElement("div");
    plant.className = "m-foot-plant";
    plant.style.left = x + "px";
    plant.style.height = 170 + Math.random() * 60 + "px";          // about as tall as the windmill was
    plant.style.animationDelay = (-Math.random() * 3).toFixed(1) + "s";
    plant.innerHTML = `<img src="assets/lib/${FOOT_ART[Math.floor(Math.random() * FOOT_ART.length)]}.webp" alt="">`;
    layer.appendChild(plant);
    grown.push(plant);
    if (grown.length > 10) grown.shift().remove();                  // keep it to 10 flowers
    patch.classList.add("planted");
  });
}


/* 5. FOOTER ORDER on phones: Explore + Contact, Visit + Hours, then Directions */
const ORDER = { Explore: 1, Contact: 2, Visit: 3, Hours: 4, Directions: 5 };
document.querySelectorAll(".foot-col").forEach((col) => {
  const h = col.querySelector("h3");
  if (h && ORDER[h.textContent.trim()]) col.style.order = ORDER[h.textContent.trim()];
});

})();
