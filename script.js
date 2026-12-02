/* ==========================================================
   Emirates Flower Farm: hero
   1. Scale the design to the screen
   2. Logo intro (write the letters, hold, move to the top)
   3. Flower field (wind sway + cursor push)
   4. Smooth scroll, menu bar and text reveals
   ========================================================== */

const html = document.documentElement;
const field = document.querySelector(".field");


/* ----------------------------------------------------------
   1. SCALE THE DESIGN
   The artboards are 1440px wide. We shrink or grow the whole design
   so it is exactly as wide as the screen, like scaling the artboard.
   The hero, menu and sections all use this same scale.
   ---------------------------------------------------------- */
let scale = 1;        // one scale for the whole page, so everything stays in proportion
let fieldScale = 1;   // the flower field can be smaller so it fits under the text

function fitStage() {
  scale = window.innerWidth / 1440;
  html.style.setProperty("--s", scale);

  // The flowers fill the artboard from y = 416 down to 900 (484px tall).
  // Room left under the buttons (they end at y = 340):
  const room = window.innerHeight - 360 * scale;
  fieldScale = Math.min(scale, room / 484);
  // Phones: the flowers fill the bottom half of the screen (mobile.css re-stacks the rest)
  if (window.innerWidth <= 760) fieldScale = (window.innerHeight * 0.52) / 484;
  html.style.setProperty("--f", fieldScale);

}
fitStage();
window.addEventListener("resize", fitStage);


/* ----------------------------------------------------------
   2. LOGO INTRO (plays on every load)
   ---------------------------------------------------------- */
// The pen strokes for every letter are in index.html (inside #logo-mask),
// each with its own delay, so Arabic and English finish together.
// style.css draws them when we add the "writing" class.
const writeTime = 2.4;   // seconds the writing takes (same as in index.html)

const holdTime = 1;   // seconds the finished logo stays before moving

// Smooth scrolling (Lenis library). It makes the mouse wheel glide.
const lenis = new Lenis({ lerp: 0.08 });   // lower = smoother / slower

if (html.classList.contains("intro")) {
  lenis.stop();   // no scrolling while the intro plays

  // Small pause, then start writing
  setTimeout(() => html.classList.add("writing"), 400);

  // After writing + hold: remove the intro.
  // CSS transitions then fade the background and slide the logo to the top.
  setTimeout(() => {
    // "FLIP" trick: remember where the logo is (middle of the screen),
    // jump it to its real spot, then animate from the middle to there.
    const before = logo.getBoundingClientRect();
    html.classList.remove("intro", "writing");
    updateMenu();                                   // real spot (hero or menu bar)
    const after = logo.getBoundingClientRect();

    logo.style.transition = "none";
    logo.style.transformOrigin = "top left";
    logo.style.transform =
      `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${before.width / after.width})`;
    logo.getBoundingClientRect();                   // make the browser apply it now
    logo.style.transition = "";                     // back to the bouncy CSS transition
    logo.style.transform = "";                      // ...and glide to the real spot

    lenis.start();
  }, 400 + (writeTime + holdTime) * 1000);
}


/* ----------------------------------------------------------
   3. FLOWER FIELD
   ---------------------------------------------------------- */
const plants = [];

// The artboard is 1440px wide, but wide screens show more than that.
// So we repeat the field once on the left and once on the right
// (shifted by 1440px), and only keep the copies that fill the gaps.
const centers = FLOWERS.map((f) => f.x + f.w * (f.base || 0.5));
const leftEdge = Math.min(...centers);    // left-most plant in the design
const rightEdge = Math.max(...centers);   // right-most plant in the design

// Build every flower and bush from flowers-data.js.
// FLOWERS is listed back to front, so the layering stays the same.
FLOWERS.forEach((f) => {
  [-1440, 0, 1440].forEach((shift) => {
    const center = f.x + shift + f.w * (f.base || 0.5);
    const isOriginal = shift === 0;
    const fillsLeftGap = shift < 0 && center < leftEdge && center > -800;
    const fillsRightGap = shift > 0 && center > rightEdge && center < 2240;
    if (isOriginal || fillsLeftGap || fillsRightGap) {
      addPlant(f, shift);
    }
  });
});

// Makes one plant (div + images) and remembers it for the animation
function addPlant(f, shift) {
  const el = document.createElement("div");
  el.className = "plant";
  el.style.left = f.x + shift + "px";
  el.style.top = f.y + "px";
  el.style.width = f.w + "px";
  el.style.height = f.h + "px";
  el.style.opacity = f.opacity;

  let head = null;

  if (f.kind === "lav") {
    // Lavender = stem image + head image (so they can move differently)
    el.innerHTML = `<img src="assets/flowers/${f.img}_stem.webp" alt="">`;
    head = document.createElement("div");
    head.className = "head";
    head.style.left = f.hx + "px";
    head.style.top = f.hy + "px";
    head.style.width = f.hw + "px";
    head.style.height = f.hh + "px";
    head.innerHTML = `<img src="assets/flowers/${f.img}_head.webp" alt="">`;
    el.appendChild(head);
    el.style.transformOrigin = f.base * 100 + "% 100%";   // bend from where the stem meets the ground
  } else {
    // Bush = one image that bends from the bottom
    el.innerHTML = `<img src="assets/flowers/${f.img}.webp" alt="">`;
    el.style.transformOrigin = "50% 100%";
  }

  field.appendChild(el);

  plants.push({
    el: el,
    head: head,
    isBush: f.kind === "bush",
    centerX: f.x + shift + f.w * (f.base || 0.5),   // where the plant stands
    top: f.y,
    bottom: f.y + f.h,
    // A bit of randomness so no two plants move exactly the same
    amp: 1.2 + Math.random() * 1.3,          // how far it sways (degrees)
    speed: 0.7 + Math.random() * 0.35,       // how fast it sways
    // Phase follows the x position, so the wind rolls across the field
    // like a wave (the rhythm), plus a little random offset
    phase: (f.x + shift) * 0.006 + Math.random() * 0.8,
    push: 0,      // extra bend from the cursor
    pushSpeed: 0, // how fast that bend is changing
  });
}


/* ---------- Cursor push ----------
   When the mouse moves across the flowers, nearby plants get
   pushed in the same direction the mouse is moving. */
let lastMouseX = null;

document.querySelector(".hero").addEventListener("mousemove", (e) => {
  if (html.classList.contains("intro")) return;

  // Mouse position in field pixels (same units as the artboard)
  const box = field.getBoundingClientRect();
  const x = (e.clientX - box.left) / fieldScale;
  const y = (e.clientY - box.top) / fieldScale;

  if (lastMouseX === null) lastMouseX = x;
  let moveX = x - lastMouseX;                 // how far the mouse moved sideways
  moveX = Math.max(-40, Math.min(40, moveX)); // limit really fast flicks
  lastMouseX = x;

  const reach = 120; // how close (in px) the mouse must be to push a plant

  plants.forEach((p) => {
    const distance = Math.abs(x - p.centerX);
    const isOverPlant = y > p.top && y < p.bottom + 40;
    if (distance < reach && isOverPlant) {
      const strength = 1 - distance / reach;   // closer = stronger push
      p.pushSpeed += moveX * strength * 0.05;
    }
  });
});

document.querySelector(".hero").addEventListener("mouseleave", () => {
  lastMouseX = null;
});


/* ---------- Saffron: push it with the cursor too ---------- */
const saffron = document.querySelector(".saffron");
const saffronFlowers = document.querySelector(".saffron-flowers");
let saffronPush = 0;
let saffronPushSpeed = 0;
let lastBloomX = null;

document.querySelector(".blooming").addEventListener("mousemove", (e) => {
  if (lastBloomX === null) lastBloomX = e.clientX;
  const moveX = Math.max(-40, Math.min(40, e.clientX - lastBloomX));
  lastBloomX = e.clientX;

  const box = saffron.getBoundingClientRect();
  const centerX = box.left + box.width / 2;
  const reach = box.width * 1.2;
  const distance = Math.abs(e.clientX - centerX);
  const isOver = e.clientY > box.top && e.clientY < box.bottom;
  if (distance < reach && isOver) {
    saffronPushSpeed += moveX * (1 - distance / reach) * 0.04;
  }
});
document.querySelector(".blooming").addEventListener("mouseleave", () => {
  lastBloomX = null;
});

function updateSaffron() {
  // same spring as the hero flowers
  saffronPushSpeed += -saffronPush * 0.03;
  saffronPushSpeed *= 0.9;
  saffronPush = Math.max(-14, Math.min(14, saffronPush + saffronPushSpeed));
  // "rotate" adds on top of the CSS sway animation
  saffron.style.rotate = saffronPush + "deg";
  saffronFlowers.style.rotate = saffronPush * 0.6 + "deg";
}


/* ---------- Blooming Now: one flower per variety ----------
   Slide 1 is the saffron already in index.html. Here we add one slide
   per other variety (data from flowers-library.js). The arrow swipes
   the current flower and text out to the left, and the next one in. */
const bloomPlant = document.querySelector(".bslides-plants");   // plants go here (behind the grass)
const bloomCard = document.querySelector(".bslides-text");      // text goes here
const nextArrow = document.querySelector(".next-arrow");

// Which drawing to show for each variety
const BLOOM_PICKS = {
  yarrow: "yarrow1", dandelion: "dandelion2", foxglove: "foxglove2", larkspur: "larkspur6",
  delphinium: "larkspur1", lavender: "lavender1", dill: "dill4",
};
const PLANT_H = 280;          // about as tall as the saffron
const PLANT_CENTER = 797;     // the saffron's middle (artboard px)
const PLANT_BOTTOM = 404.7;   // where the saffron meets the grass

const bloomSlides = [{
  plant: document.querySelector('.bslide-plant[data-slide="0"]'),
  text: document.querySelector('.bslide-text[data-slide="0"]'),
}];
const bloomSwayers = [];      // the added plants, for the hover sway

Object.entries(BLOOM_PICKS).forEach(([key, id]) => {
  const sp = SPECIES[key];
  const f = FLOWER_LIBRARY.find((x) => x.id === id);
  const w = PLANT_H * f.ratio;
  const stemX = f.stemX ?? 0.5;

  // The plant, standing on the grass with its stem where the saffron's is
  const plant = document.createElement("div");
  plant.className = "bslide-plant";
  plant.innerHTML = `<img class="bs-art" src="${f.img}" alt="${sp.name}"
    style="left:${PLANT_CENTER - stemX * w}px; top:${PLANT_BOTTOM - PLANT_H}px; height:${PLANT_H}px;
           transform-origin:${stemX * 100}% 100%">`;
  bloomPlant.appendChild(plant);

  // One colour dot per colour this variety comes in
  const seen = new Set();
  const dots = FLOWER_LIBRARY
    .filter((x) => x.species === key && !seen.has(x.group) && seen.add(x.group))
    .map((x) => `<span class="dot" style="background:${x.dot}"></span>`).join("");

  // Name (Latin name), dots, short description
  const text = document.createElement("div");
  text.className = "bslide-text";
  text.innerHTML = `
    <p class="bs-title"><span class="bs-name">${sp.name}</span><span class="bs-latin">(${sp.latin})</span></p>
    <div class="bs-dots">${dots}</div>
    <p class="bs-desc">${sp.short}</p>`;
  bloomCard.appendChild(text);

  bloomSlides.push({ plant, text });

  // Hover sway
  const img = plant.querySelector("img");
  const sway = { img, amount: 0.35, phase: Math.random() * 10, hover: false };
  img.addEventListener("pointerenter", () => { sway.hover = true; });
  img.addEventListener("pointerleave", () => { sway.hover = false; });
  bloomSwayers.push(sway);
});

let bloomIndex = 0;
nextArrow.addEventListener("click", () => {
  const out = bloomSlides[bloomIndex];
  bloomIndex = (bloomIndex + 1) % bloomSlides.length;   // loops back to saffron
  const next = bloomSlides[bloomIndex];

  // Old one slides out to the left
  [out.plant, out.text].forEach((el) => {
    el.classList.remove("is-current");
    el.classList.add("is-out");
  });
  // New one: jump it to the right (no animation), then slide it in
  [next.plant, next.text].forEach((el) => {
    el.style.transition = "none";
    el.classList.remove("is-out");
    el.getBoundingClientRect();          // apply the jump now
    el.style.transition = "";
    el.classList.add("is-current");
  });
});

// Hover sway for the added plants (same wind as everywhere else)
let lastBloomFrame = performance.now();
function updateBloomSway(now) {
  const dt = Math.min(0.05, (now - lastBloomFrame) / 1000);
  lastBloomFrame = now;
  const t = now / 1000;
  const wind = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 0.37 + 2) * 0.4;
  bloomSwayers.forEach((s) => {
    // always a gentle sway (0.35), full sway while hovered (1)
    s.amount += ((s.hover ? 1 : 0.35) - s.amount) * Math.min(1, dt * 3);
    s.img.style.transform = `rotate(${(Math.sin(t * 1.3 + s.phase) * 3 + wind * 2.5) * s.amount}deg)`;
  });
}


/* ---------- Animation loop (runs every frame) ---------- */
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function animate(now) {
  const t = now / 1000; // time in seconds

  lenis.raf(now);   // move the smooth scroll forward
  updateMenu();     // logo position, menu links, menu colour
  updateSaffron();  // cursor push on the saffron
  updateBloomSway(now);   // hover sway on the Blooming Now plants
  drawCarousel();   // Day at the Farm photos

  // Shared wind: two slow waves mixed together = gentle gusts
  const wind = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 0.37 + 2) * 0.4;

  plants.forEach((p) => {
    // Spring: the push slowly returns to 0 with a soft wobble
    p.pushSpeed += -p.push * 0.03;  // pull back to normal
    p.pushSpeed *= 0.9;             // lose energy (so it settles)
    p.push += p.pushSpeed;
    p.push = Math.max(-14, Math.min(14, p.push));

    // Normal sway = its own wave + the shared wind
    let sway = Math.sin(t * p.speed + p.phase) * p.amp + wind * p.amp * 0.8;
    if (calm) sway *= 0.2;

    const angle = sway + p.push;

    if (p.isBush) {
      // Bushes bend (skew) instead of rotating, like grass
      p.el.style.transform = `skewX(${-angle * 0.8}deg)`;
    } else {
      p.el.style.transform = `rotate(${angle}deg)`;
      // The head moves a little on its own, slightly out of step with
      // the stem, so the flower looks loose and natural
      const headAngle = Math.sin(t * p.speed * 1.6 + p.phase + 1.2) * p.amp * 0.6 + p.push * 0.35;
      p.head.style.transform = `rotate(${headAngle}deg)`;
    }
  });

  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);


/* ----------------------------------------------------------
   4. MENU BAR
   ---------------------------------------------------------- */
const logo = document.querySelector(".logo");
const navItems = document.querySelectorAll(".nav-item");
const darkSections = document.querySelectorAll("[data-nav='dark']");

// Goes from a to b. amount 0 = a, amount 1 = b
function mix(a, b, amount) {
  return a + (b - a) * amount;
}
// Keeps a number between 0 and 1
function clamp01(n) {
  return Math.max(0, Math.min(1, n));
}

function updateMenu() {
  // During the intro the logo always sits big in the middle of the screen,
  // no matter where the page is scrolled to.
  // 476 = the intro logo width in Artboard 3
  if (html.classList.contains("intro")) {
    const introWidth = 476 * scale;
    const introHeight = introWidth * (63.67 / 224.5);
    logo.style.width = introWidth + "px";
    logo.style.left = (window.innerWidth - introWidth) / 2 + "px";
    logo.style.top = (window.innerHeight - introHeight) / 2 + "px";
    return;
  }

  // How far we are from the hero to the menu bar (0 to 1).
  // It finishes after scrolling 30% of the screen height.
  let progress = clamp01(window.scrollY / (window.innerHeight * 0.3));
  progress = progress * progress * (3 - 2 * progress);   // ease in and out

  // Where the logo sits in the hero (it scrolls up with the page)
  const heroLeft = 607.7 * scale;
  const heroTop = 38.4 * scale - window.scrollY;
  const heroWidth = 224.5 * scale;

  // Where the logo sits in the menu bar: 60% of its artboard size,
  // centred on the same line as the menu links (y = 55)
  const navWidth = 224.5 * 0.6 * scale;
  const navLeft = 85.3 * scale;
  const navTop = (55 - (63.67 * 0.6) / 2) * scale;

  logo.style.left = mix(heroLeft, navLeft, progress) + "px";
  logo.style.top = mix(heroTop, navTop, progress) + "px";
  logo.style.width = mix(heroWidth, navWidth, progress) + "px";

  // Menu links fade and slide in one after another
  navItems.forEach((item, i) => {
    // the last item (i = 5) finishes exactly when progress reaches 1
    const appear = clamp01((progress - 0.5 - i * 0.05) / 0.25);
    item.style.opacity = appear;
    item.style.transform = `translateY(${(1 - appear) * 20}px)`;
    item.style.pointerEvents = appear > 0.5 ? "auto" : "none";
  });

  // Menu colour: white if a dark section is behind the menu, black otherwise
  const menuMiddle = 55 * scale;
  let overDark = false;
  darkSections.forEach((section) => {
    const box = section.getBoundingClientRect();
    if (box.top <= menuMiddle && box.bottom >= menuMiddle) overDark = true;
  });
  html.classList.toggle("nav-dark", overDark);
}


/* ----------------------------------------------------------
   TEXT REVEALS
   When a section scrolls into view, add "in-view", and take it away
   again when it scrolls off, so the text animates every time.
   style.css then slides the lines up and fades the buttons in.
   ---------------------------------------------------------- */
const watcher = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.intersectionRatio >= 0.35) {
      entry.target.classList.add("in-view");      // 35% on screen: text slides in
    } else if (entry.intersectionRatio < 0.1) {
      entry.target.classList.remove("in-view");   // almost gone: text hides again,
    }                                             // so it plays every time you scroll back
  });
}, { threshold: [0.1, 0.35] });

document.querySelectorAll(".section").forEach((section) => watcher.observe(section));



/* ----------------------------------------------------------
   5. A DAY AT THE FARM: PHOTO CAROUSEL
   The photos move between fixed "slots" taken from Artboards 6 and 7.
   Slot 0 is the big photo, slot -1 peeks in on the left,
   slots 1 to 3 are the smaller photos on the right.
   Between two slots the size and position blend smoothly.
   ---------------------------------------------------------- */
const SLOTS = {
  "-2": { x: -1400, y: 330, w: 370 },  // hidden far off the left (so it never nudges the others)
  "-1": { x: -226, y: 300, w: 377 },   // peeking on the left
  "0":  { x: 178,  y: 100, w: 543 },   // the big one
  "1":  { x: 749,  y: 366, w: 370 },
  "2":  { x: 1148, y: 343, w: 370 },
  "3":  { x: 1569, y: 346, w: 370 },   // just off the right edge
  "4":  { x: 2000, y: 346, w: 370 },   // hidden off the right
};
const BIG_WIDTH = 543;   // every photo is really this big; smaller ones are scaled down
const GAP = 28;          // space kept between photos (same as the artboards)
const SLOT_GAP = 571;    // px between the big slot and the next one

const day = document.querySelector(".day");
const photos = [...document.querySelectorAll(".day-photo")];
// Start like Artboard 6: photo 2 big, photo 1 peeking on the left (counting from 0)
let carouselPos = 1;      // where the carousel is right now (can be 2.37 etc)
let carouselTarget = 1;   // where it is heading (always a whole number when you let go)

// Blend two numbers: amount 0 = a, amount 1 = b
function blend(a, b, amount) {
  return a + (b - a) * amount;
}

let carouselSpeed = 0;     // how fast the carousel is moving right now

function drawCarousel() {
  // Spring towards the target: it speeds up gently, then slows down,
  // so nothing jumps on the first frame (ease in and out)
  carouselSpeed += (carouselTarget - carouselPos) * 0.02;   // pull
  carouselSpeed *= 0.8;                                     // friction
  carouselPos += carouselSpeed;

  // 1. Work out where each photo wants to be
  const count = photos.length;
  const items = photos.map((photo) => {
    const i = photos.indexOf(photo);
    // How many slots this photo is away from the big slot.
    // The % wraps it around so the carousel loops forever.
    let offset = (((i - carouselPos) % count) + count) % count;   // 0 to 7
    if (offset > 4.5) offset -= count;                           // -2.5 to 4.5
    offset = Math.max(-2, Math.min(4, offset));

    const from = SLOTS[Math.floor(offset)];
    const to = SLOTS[Math.ceil(offset)];
    const amount = offset - Math.floor(offset);   // 0 = left slot, 1 = right slot

    // Curved path: moving right to left, a photo slides sideways first
    // and only rises and grows at the end, so it swoops under the text.
    // (1.6 is a softer curve than 2, so the first move isn't a jump)
    const sideways = Math.pow(amount, 1.6);
    const upAndSize = 1 - Math.pow(1 - amount, 1.6);

    return {
      photo: photo,
      offset: offset,
      x: blend(from.x, to.x, sideways),
      y: blend(from.y, to.y, upAndSize),
      w: blend(from.w, to.w, upAndSize),
    };
  });

  // 2. Keep the gap: going left to right, no photo may start
  //    before the one on its left has ended (plus the gap)
  items.sort((a, b) => a.offset - b.offset);
  for (let k = 1; k < items.length; k++) {
    const left = items[k - 1];
    const minX = left.x + left.w + GAP;
    if (items[k].x < minX) items[k].x = minX;
  }

  // 3. Move them. transform is much smoother than changing left/top/width.
  items.forEach((item) => {
    const size = item.w / BIG_WIDTH;
    item.photo.style.transform = `translate(${item.x}px, ${item.y}px) scale(${size})`;
    // 10px rounded corners at every size (undo the scale for the corners)
    item.photo.style.borderRadius = 10 / size + "px";
    item.photo.style.zIndex = 10 - Math.round(Math.abs(item.offset));
  });
}

// Go to a whole photo: any small move counts as one step in that direction
function snapCarousel(start, moved) {
  if (Math.abs(moved) < 0.02) {           // basically no move
    carouselTarget = start;
    return;
  }
  const direction = moved > 0 ? 1 : -1;
  const steps = Math.max(1, Math.round(Math.abs(moved)));
  carouselTarget = start + direction * steps;
}

/* ---------- Drag / swipe (mouse and touch) ---------- */
let dragStartX = null;
let dragStartTarget = 0;

day.addEventListener("pointerdown", (e) => {
  dragStartX = e.clientX;
  dragStartTarget = Math.round(carouselTarget);
  day.classList.add("dragging");
  day.setPointerCapture(e.pointerId);
});

day.addEventListener("pointermove", (e) => {
  if (dragStartX === null) return;
  // dragging left moves to the next photo
  const moved = (e.clientX - dragStartX) / (SLOT_GAP * scale);
  carouselTarget = dragStartTarget - moved;
});

function endDrag(e) {
  if (dragStartX === null) return;
  const movedPixels = e.clientX - dragStartX;
  dragStartX = null;
  day.classList.remove("dragging");
  if (Math.abs(movedPixels) < 6) {        // just a click, stay put
    carouselTarget = dragStartTarget;
    return;
  }
  snapCarousel(dragStartTarget, carouselTarget - dragStartTarget);
}
day.addEventListener("pointerup", endDrag);
day.addEventListener("pointercancel", endDrag);

/* ---------- Trackpad sideways scroll ---------- */
let snapTimer = null;
let wheelStart = null;   // where the carousel was when this swipe began

day.addEventListener("wheel", (e) => {
  // only react when the scroll is mostly sideways
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
  e.preventDefault();
  e.stopPropagation();   // don't let the smooth scroll library move the page

  if (wheelStart === null) wheelStart = Math.round(carouselTarget);
  carouselTarget += e.deltaX / 600;

  // when the swipe stops, settle on a whole photo
  clearTimeout(snapTimer);
  snapTimer = setTimeout(() => {
    snapCarousel(wheelStart, carouselTarget - wheelStart);
    wheelStart = null;
  }, 120);
}, { passive: false });

/* ---------- Autoplay ----------
   The carousel moves on one photo by itself, and each photo stays
   put for 4 seconds. Dragging, swiping or scrolling the page pauses it,
   and it carries on 4 seconds after you stop. */
const AUTO_DELAY = 4000;              // ms each photo stays still
let lastTouch = performance.now();    // last time you moved the carousel or the page
let settledAt = null;                 // when the carousel last came to a stop
let dayVisible = false;

// Only autoplay while the section is on screen
new IntersectionObserver(([entry]) => { dayVisible = entry.isIntersecting; }).observe(day);

function touchCarousel() { lastTouch = performance.now(); }
day.addEventListener("pointerdown", touchCarousel);
day.addEventListener("pointermove", () => { if (dragStartX !== null) touchCarousel(); });
day.addEventListener("wheel", touchCarousel);
lenis.on("scroll", touchCarousel);    // page scrolling counts too

setInterval(() => {
  const now = performance.now();
  const stopped = Math.abs(carouselTarget - carouselPos) < 0.01 && Math.abs(carouselSpeed) < 0.001;

  // Remember when it stopped moving
  if (!stopped) settledAt = null;
  else if (settledAt === null) settledAt = now;

  const busy = dragStartX !== null || wheelStart !== null;
  if (dayVisible && !busy && stopped &&
      now - settledAt > AUTO_DELAY && now - lastTouch > AUTO_DELAY) {
    carouselTarget = Math.round(carouselTarget) + 1;   // next photo (same as swiping left)
  }
}, 100);

// Place the logo and menu once right away, before the page is first drawn,
// so the logo starts in its spot instead of jumping there
updateMenu();

/* Parts 6 (footer windmill + plants) and the footer column gaps
   now live in footer.js, so the Visit page can use them too. */


/* ----------------------------------------------------------
   SCROLL TO A SECTION from another page's link
   (e.g. the footer's "A Day at the Farm" opens index.html?to=day).
   Waits for the logo intro to finish first.
   ---------------------------------------------------------- */
const goToSection = new URLSearchParams(location.search).get("to");
if (goToSection && document.getElementById(goToSection)) {
  const waitThenScroll = () => {
    if (html.classList.contains("intro")) return setTimeout(waitThenScroll, 200);
    setTimeout(() => lenis.scrollTo("#" + goToSection, { duration: 1.6 }), 400);
  };
  waitThenScroll();
}
