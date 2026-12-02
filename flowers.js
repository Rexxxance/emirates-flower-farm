/* ==========================================================
   Emirates Flower Farm: Flowers page
   (scale, smooth scroll, logo intro and reveals are in page.js,
    the flower facts are in flowers-library.js)
   1. Build the cards
   2. Search + filter
   3. Popup with the flower's details
   4. Falling petals
   ========================================================== */

const grid = document.querySelector(".fl-grid");
const emptyNote = document.querySelector(".fl-empty");


/* 1. BUILD THE CARDS
   One card per illustration: coloured box, the drawing,
   the photo (shows on hover), the name and the colour dot. */
const BOX_W = 256.15;            // card size from the artboard
const BOX_H = 316.56;

const swayers = [];              // one entry per card, for the hover sway (part 1b)

FLOWER_LIBRARY.forEach((flower, i) => {
  const sp = SPECIES[flower.species];

  // Size the drawing: about as tall as the box, starting 15% down
  // (breathing room on top, stem runs off the bottom like your yarrow).
  // Wide drawings are shrunk so they never touch the sides.
  let h = BOX_H * 1.02;
  if (h * flower.ratio > BOX_W * 0.9) h = (BOX_W * 0.9) / flower.ratio;

  // Put the stem (not the middle of the drawing) in the centre of the card
  const stemX = flower.stemX ?? 0.5;
  const tilt = flower.tilt ?? 0;

  const card = document.createElement("button");
  card.className = "fl-card";
  card.dataset.id = flower.id;
  card.setAttribute("aria-label", `${sp.name}, ${flower.colour}`);
  card.innerHTML = `
    <div class="fl-box" style="background:${flower.bg}">
      <img class="fl-art" src="${flower.img}" alt="" loading="lazy"
           style="height:calc(${h.toFixed(1)}px * var(--s));
                  transform:translateX(-${(stemX * 100).toFixed(1)}%) rotate(${tilt}deg)">
    </div>
    <div class="fl-label">
      <span>${sp.name}</span>
      <span class="fl-dot" style="background:${flower.dot}"></span>
    </div>`;
  card.addEventListener("click", () => openFlower(flower));
  grid.appendChild(card);

  // Remember what the hover sway needs for this card
  swayers.push({
    card,
    art: card.querySelector(".fl-art"),
    base: `translateX(-${(stemX * 100).toFixed(1)}%)`,
    tilt,
    amount: 0,                    // 0 = still, 1 = full sway (eases in and out)
    phase: Math.random() * 10,    // each flower moves a bit differently
  });
  card.addEventListener("pointerenter", () => { swayers[i].hover = true; });
  card.addEventListener("pointerleave", () => { swayers[i].hover = false; });
});

const cards = [...grid.querySelectorAll(".fl-card")];


/* 1b. HOVER SWAY
   Hover a card and its flower sways in the wind, like the plants on
   the home page and in the footer. It eases in, and when you leave
   it eases back to standing still. The flower bends from the bottom. */
let lastSwayFrame = performance.now();

function updateSway(now) {
  const dt = Math.min(0.05, (now - lastSwayFrame) / 1000);
  lastSwayFrame = now;
  const t = now / 1000;
  const wind = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 0.37 + 2) * 0.4;   // shared gusts

  swayers.forEach((s) => {
    const target = s.hover ? 1 : 0;
    s.amount += (target - s.amount) * Math.min(1, dt * 3);   // ease towards the target
    if (s.amount < 0.001 && !s.hover) {
      if (s.moving) { s.art.style.transform = `${s.base} rotate(${s.tilt}deg)`; s.moving = false; }
      return;                                                // standing still, nothing to do
    }
    s.moving = true;
    const sway = (Math.sin(t * 1.3 + s.phase) * 3 + wind * 2.5) * s.amount;
    s.art.style.transform = `${s.base} rotate(${s.tilt + sway}deg)`;
  });
}
frameHooks.push(updateSway);      // page.js runs it every frame

// Cards fade up as they scroll into view (and again when you come back)
const cardWatcher = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    // small stagger across each row of 4
    entry.target.style.setProperty("--i", cards.indexOf(entry.target) % 4);
    entry.target.classList.toggle("shown", entry.isIntersecting);
  });
}, { threshold: 0.15 });
cards.forEach((card) => cardWatcher.observe(card));


/* 2. SEARCH + FILTER
   A card shows only if it matches the search text AND
   at least one ticked option in every group that has a tick. */
const searchBox = document.querySelector(".fl-search input");
const filterBtn = document.querySelector(".fl-filter-btn");
const panel = document.querySelector(".fl-panel");
const filterCount = document.querySelector(".fl-filter-count");

const HEIGHTS = {
  "Short (under 50 cm)": (cm) => cm < 50,
  "Medium (50 to 100 cm)": (cm) => cm >= 50 && cm <= 100,
  "Tall (over 100 cm)": (cm) => cm > 100,
};
const COLOUR_DOTS = {
  white: "#efeee4", yellow: "#f3cf3a", orange: "#f58232", red: "#e4464f",
  pink: "#f06a9b", purple: "#9157c9", blue: "#4a7fe6",
};

// The options in each group (built from the data, so they stay in sync)
const groups = {
  Colour: Object.keys(COLOUR_DOTS).filter((c) => FLOWER_LIBRARY.some((f) => f.group === c)),
  Height: Object.keys(HEIGHTS),
  Type: [...new Set(Object.values(SPECIES).map((s) => s.type))],
  "Bloom season": ["Spring", "Summer", "Autumn"],
};
const picked = { Colour: new Set(), Height: new Set(), Type: new Set(), "Bloom season": new Set() };

// Build the panel: a group title + a row of chips for each group
panel.innerHTML =
  Object.entries(groups).map(([group, options]) => `
    <div class="fl-group">
      <h4>${group}</h4>
      <div class="fl-chips">
        ${options.map((opt) => `
          <button class="fl-chip" data-group="${group}" data-value="${opt}">
            ${group === "Colour" ? `<i style="background:${COLOUR_DOTS[opt]}"></i>` : ""}${opt[0].toUpperCase() + opt.slice(1)}
          </button>`).join("")}
      </div>
    </div>`).join("") +
  `<div class="fl-panel-foot"><span class="fl-result"></span><button class="fl-clear">Clear all</button></div>`;

const resultText = panel.querySelector(".fl-result");

function matches(flower) {
  const sp = SPECIES[flower.species];

  // Search: look through name, colour, variety, Latin name and type
  const text = searchBox.value.trim().toLowerCase();
  const haystack = `${sp.name} ${flower.colour} ${flower.group} ${flower.variety} ${flower.latin || sp.latin} ${sp.type} ${sp.family}`.toLowerCase();
  if (text && !text.split(/\s+/).every((word) => haystack.includes(word))) return false;

  // Filters (an empty group means "anything")
  if (picked.Colour.size && !picked.Colour.has(flower.group)) return false;
  if (picked.Type.size && !picked.Type.has(sp.type)) return false;
  if (picked.Height.size && ![...picked.Height].some((h) => HEIGHTS[h](sp.hmax))) return false;
  if (picked["Bloom season"].size && !sp.season.some((s) => picked["Bloom season"].has(s))) return false;
  return true;
}

function applyFilters() {
  let shown = 0;
  cards.forEach((card) => {
    const ok = matches(FLOWER_LIBRARY.find((f) => f.id === card.dataset.id));
    card.classList.toggle("gone", !ok);
    if (ok) shown++;
  });
  emptyNote.hidden = shown > 0;
  resultText.textContent = `${shown} flower${shown === 1 ? "" : "s"}`;

  const ticks = Object.values(picked).reduce((n, set) => n + set.size, 0);
  filterCount.textContent = ticks || "";                // little number badge on the button
  lenis.resize();                                       // page got shorter or longer
}

searchBox.addEventListener("input", applyFilters);

panel.addEventListener("click", (e) => {
  const chip = e.target.closest(".fl-chip");
  if (chip) {
    const set = picked[chip.dataset.group];
    set.has(chip.dataset.value) ? set.delete(chip.dataset.value) : set.add(chip.dataset.value);
    chip.classList.toggle("on");
    applyFilters();
  }
  if (e.target.closest(".fl-clear")) {
    Object.values(picked).forEach((set) => set.clear());
    panel.querySelectorAll(".fl-chip.on").forEach((c) => c.classList.remove("on"));
    applyFilters();
  }
});

// Open / close the panel
function togglePanel(open) {
  panel.hidden = !open;
  filterBtn.setAttribute("aria-expanded", open);
}
filterBtn.addEventListener("click", () => togglePanel(panel.hidden));
document.addEventListener("click", (e) => {          // click anywhere else to close it
  if (!panel.hidden && !e.target.closest(".fl-filter")) togglePanel(false);
});

applyFilters();


/* 3. POPUP
   Fills the popup with one flower's details and fades it in. */
const modal = document.querySelector(".fl-modal");
const m = (sel) => modal.querySelector(sel);

function openFlower(flower) {
  const sp = SPECIES[flower.species];

  m(".fl-modal-photo").src = flower.photo;
  m(".fl-modal-photo").alt = sp.name;
  m(".fl-modal-eyebrow").textContent = `${sp.family} · ${sp.type}`;
  m(".fl-modal-name").textContent = sp.name;
  m(".fl-modal-variety .fl-dot").style.background = flower.dot;
  m(".fl-modal-variety span:last-child").textContent =
    flower.variety ? `${flower.colour}, ${flower.variety}` : flower.colour;
  m(".fl-modal-latin").textContent = flower.latin || sp.latin;
  m(".fl-modal-desc").textContent = sp.desc;

  const facts = [
    ["Height", sp.height],
    ["Blooms", sp.season.join(" and ")],
    ["Sun", sp.sun],
    ["Water", sp.water],
    ["When to sow", sp.sow],
    ["Sprouts in", sp.germ],
    ["Time to flower", sp.bloom],
    ["Spacing", sp.spacing],
    ["Soil", sp.soil],
  ];
  m(".fl-modal-facts").innerHTML =
    facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");

  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add("open"));   // next frame, so it fades
  lenis.stop();                                               // page stays put behind it
}

function closeFlower() {
  modal.classList.remove("open");
  lenis.start();
  setTimeout(() => { modal.hidden = true; }, 350);            // after the fade
}

// No close button: click anywhere outside the card (or press Esc) to close
modal.addEventListener("click", (e) => { if (e.target === modal) closeFlower(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal.hidden) closeFlower();
  if (e.key === "Escape" && !panel.hidden) togglePanel(false);
});


/* 4. FALLING PETALS
   Your two yarrow petals (plus a pink one) drift down the top of the
   page, never more than 3 at once. Each one sways side to side and
   tumbles (it flips like a real petal by squashing its width). */
const petalLayer = document.querySelector(".petals");
const PETAL_FILES = ["assets/petal_yellow.svg", "assets/petal_orange.svg", "assets/petal_pink.svg"];
const MAX_PETALS = 3;
const FALL_TO = 410;              // stop just above the search bar (artboard px)
const petals = [];
let nextPetalAt = performance.now() + 600;
let lastPetalFrame = performance.now();

function rand(min, max) { return min + Math.random() * (max - min); }

function addPetal() {
  const img = document.createElement("img");
  img.className = "petal";
  img.src = PETAL_FILES[Math.floor(Math.random() * PETAL_FILES.length)];
  img.alt = "";
  img.style.width = rand(20, 30) + "px";      // same size range as the artboard petals
  petalLayer.appendChild(img);

  petals.push({
    el: img,
    x: rand(150, 1300),           // where it starts across the page
    y: -40,
    fall: rand(28, 45),           // px per second downwards
    swayAmount: rand(25, 55),     // how far it drifts side to side
    swaySpeed: rand(0.5, 0.9),
    turn: rand(-40, 40),          // spin, degrees per second
    flipSpeed: rand(1.2, 2.2),    // how fast it tumbles
    t: rand(0, 10),               // its own starting point in the sway
    angle: rand(0, 360),
  });
}

function updatePetals(now) {
  const dt = Math.min(0.05, (now - lastPetalFrame) / 1000);
  lastPetalFrame = now;

  // Every 2 to 4 seconds, send a new one if there's room
  if (now > nextPetalAt && petals.length < MAX_PETALS && !html.classList.contains("intro")) {
    addPetal();
    nextPetalAt = now + rand(2000, 4000);
  }

  for (let i = petals.length - 1; i >= 0; i--) {
    const p = petals[i];
    p.t += dt;
    p.y += p.fall * dt;
    p.angle += p.turn * dt;

    const sway = Math.sin(p.t * p.swaySpeed * Math.PI) * p.swayAmount;   // side to side
    const flip = Math.cos(p.t * p.flipSpeed);                             // -1 to 1
    const fade = Math.min(1, (FALL_TO - p.y) / 70, (p.y + 40) / 40);      // fade in, fade out

    p.el.style.opacity = Math.max(0, fade);
    p.el.style.transform =
      `translate(${p.x + sway}px, ${p.y}px) rotate(${p.angle + sway * 0.4}deg) scaleX(${Math.max(0.2, Math.abs(flip))})`;

    if (p.y > FALL_TO) {          // reached the search bar: remove it
      p.el.remove();
      petals.splice(i, 1);
    }
  }
}

frameHooks.push(updatePetals);    // page.js runs it every frame
