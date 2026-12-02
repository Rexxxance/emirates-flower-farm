/* ==========================================================
   Emirates Flower Farm: About page extras
   (scale, smooth scroll, logo intro and reveals are in page.js)
   0. Hero photo parallax
   1. "How 100 roses became 50,000": drag the dot to grow the farm
   2. Numbers counting up in the green band
   3. In the news: endless row of cards
   ========================================================== */


/* 0. HERO PHOTO PARALLAX
   The photo slides a little inside its box as you scroll. */
const abPhoto = document.querySelector(".ab-photo");

frameHooks.push(() => {
  const s = window.innerWidth / 1440;
  const shift = Math.min(60, (lenis.scroll * 0.12) / s);   // never more than the extra height
  abPhoto.style.transform = `translateY(${-shift}px)`;
});


/* 1. HOW IT GREW
   STOPS is the timeline. "count" is how many flowers are in the
   field at that stop. While you drag between two stops the count
   blends between them, so flowers pop up as you move. */
const STOPS = [
  { label: "Roots",       count: 2,  text: "His father was one of the first farmers in Asimah. Mohammed grew up learning beside him." },
  { label: "100 roses",   count: 6,  text: "More than ten years ago, it all began with 100 roses on a small plot." },
  { label: "Rarer blooms", count: 15, text: "Gladiolus bulbs from the Netherlands came next, then rarer flowers every season." },
  { label: "Own seed",    count: 27, text: "From the second season the farm saved its own seed. Now it sells over 4,000 packets a year." },
  { label: "Today",       count: 40, text: "50,000 flowers in open fields, 600m up. No greenhouses, no tents." },
];

// The illustrations used in the field (copied from assets/lib, not redrawn)
const FIELD_ART = [
  "lavender1", "lavender4", "lavender5", "lavender7", "larkspur1", "larkspur3", "larkspur6",
  "foxglove1", "foxglove3", "yarrow1", "yarrow3", "dandelion1", "dill1", "saffron1",
];

// Little bushes that sit at the bottom of each stem (from assets/flowers)
const BUSHES = ["bush_1", "bush_2", "bush_3", "bush_4", "bush_5", "bush_6"];

const grow = document.querySelector(".ab-grow");
const field = document.querySelector(".ab-field");
const track = document.querySelector(".ab-track");
const handle = document.querySelector(".ab-handle");
const stopText = document.querySelector(".ab-stop-text");

// Random numbers that come out the same every time (seeded),
// so the field looks the same on every visit
let seed = 7;
function seeded() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}

// Make the 40 flowers. They're spread along the field, and the
// "rank" decides when each one appears: the middle first (the small
// first plot), then outwards to the edges.
const MAX = STOPS[STOPS.length - 1].count;
const flowers = [];
for (let i = 0; i < MAX; i++) {
  const x = ((i + seeded()) / MAX) * 1200;               // spread evenly, with a little wobble
  const height = 170 + seeded() * 150;                   // 170 to 320 artboard px tall
  const el = document.createElement("div");
  el.className = "ab-flower";
  el.style.left = x + "px";
  el.style.height = height + "px";
  el.style.zIndex = Math.round(400 - height);            // shorter ones in front
  const art = FIELD_ART[Math.floor(seeded() * FIELD_ART.length)];
  const bush = BUSHES[Math.floor(seeded() * BUSHES.length)];
  el.innerHTML =
    `<img class="ab-stem" src="assets/lib/${art}.webp" alt="" style="--d:${(-seeded() * 4).toFixed(2)}s">` +
    `<img class="ab-bush" src="assets/flowers/${bush}.webp" alt="" style="height:${(50 + seeded() * 25).toFixed(0)}px">`;
  field.appendChild(el);
  flowers.push({ el, order: Math.abs(x - 600) + seeded() * 260 });
}
// rank 0 = first to appear
flowers.slice().sort((a, b) => a.order - b.order).forEach((f, rank) => { f.rank = rank; });

// The line. wave(x) gives its height at any point (a soft, slow wave),
// so the stops and the black dot can sit exactly on it.
const TRACK_W = 920;
function wave(x) {
  return 4 * Math.sin(x / 150 + 1) + 1.2 * Math.sin(x / 55 + 2);
}
let lineD = "";
for (let x = 0; x <= TRACK_W; x += 10) lineD += (x ? " L " : "M ") + x + " " + wave(x).toFixed(2);

track.insertAdjacentHTML("afterbegin", `
  <svg class="ab-line" viewBox="0 -20 ${TRACK_W} 40" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <clipPath id="ab-line-clip"><rect class="ab-line-clip" x="0" y="-20" width="0" height="40"/></clipPath>
    </defs>
    <path class="ab-line-base" d="${lineD}"/>
    <path class="ab-line-ink" d="${lineD}" clip-path="url(#ab-line-clip)"/>
  </svg>`);
const lineClip = track.querySelector(".ab-line-clip");

// Stops + labels, sitting on the line
const dots = STOPS.map((stop, i) => {
  const x = (i / (STOPS.length - 1)) * TRACK_W;
  const dot = document.createElement("button");
  dot.className = "ab-dot";
  dot.textContent = stop.label;
  dot.style.left = (x / TRACK_W) * 100 + "%";              // % so the line can be any width (phones)
  dot.style.top = wave(x) + "px";
  dot.addEventListener("click", () => goTo(i));
  track.insertBefore(dot, handle);                    // before the dot you drag, so it stays on top
  return dot;
});

// pos goes from 0 (first stop) to 1 (last stop)
let pos = 0;          // where the dot is drawn
let target = 0;       // where it's heading (it glides there)
let dragging = false;
let currentStop = -1;

function goTo(i) {
  target = i / (STOPS.length - 1);
  grow.classList.add("dragged");
}

// Draw everything for the current position
function drawGrow() {
  const v = pos * (STOPS.length - 1);                    // 0 to 4
  const lo = Math.floor(v);
  const hi = Math.min(lo + 1, STOPS.length - 1);
  const count = Math.round(STOPS[lo].count + (STOPS[hi].count - STOPS[lo].count) * (v - lo));

  flowers.forEach((f) => f.el.classList.toggle("up", f.rank < count));
  const x = pos * TRACK_W;
  handle.style.left = pos * 100 + "%";
  handle.style.top = wave(x) + "px";                  // ride up and down with the line
  lineClip.setAttribute("width", x);                  // ink the line up to the dot
  dots.forEach((dot, i) => dot.classList.toggle("passed", i <= v + 0.01));

  // New stop reached: swap the text (slide down, change, slide up)
  const nearest = Math.round(v);
  if (nearest !== currentStop) {
    const first = currentStop === -1;
    currentStop = nearest;
    handle.setAttribute("aria-valuenow", nearest);
    handle.setAttribute("aria-valuetext", STOPS[nearest].label);
    const span = stopText.querySelector(".line > span");
    if (first) {
      span.textContent = STOPS[nearest].text;
    } else {
      stopText.classList.add("swap");
      clearTimeout(drawGrow.timer);
      drawGrow.timer = setTimeout(() => {
        span.textContent = STOPS[currentStop].text;
        stopText.classList.remove("swap");
      }, 250);
    }
  }
}

// Every frame: glide the dot towards its target (unless you're holding it)
frameHooks.push(() => {
  if (!dragging && Math.abs(target - pos) > 0.0005) {
    pos += (target - pos) * 0.12;
    drawGrow();
  }
});

// Dragging. getBoundingClientRect gives the real (scaled) size on screen.
function posFromPointer(e) {
  const rect = track.getBoundingClientRect();
  return Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
}
handle.addEventListener("pointerdown", (e) => {
  dragging = true;
  grow.classList.add("dragging", "dragged");
  handle.setPointerCapture(e.pointerId);
});
handle.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  pos = target = posFromPointer(e);
  drawGrow();
});
function letGo() {
  if (!dragging) return;
  dragging = false;
  grow.classList.remove("dragging");
  goTo(Math.round(pos * (STOPS.length - 1)));          // snap to the nearest stop
}
handle.addEventListener("pointerup", letGo);
handle.addEventListener("pointercancel", letGo);

// Keyboard: arrow keys move one stop
handle.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowUp") goTo(Math.min(currentStop + 1, STOPS.length - 1));
  else if (e.key === "ArrowLeft" || e.key === "ArrowDown") goTo(Math.max(currentStop - 1, 0));
  else return;
  e.preventDefault();
});

drawGrow();

// First time the section scrolls in: nudge the dot to "100 roses"
// so you can see that something happens. Skipped if you already dragged.
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  setTimeout(() => { if (!grow.classList.contains("dragged")) target = 1 / (STOPS.length - 1); }, 900);
}, { threshold: 0.5 }).observe(grow);


/* 2. COUNTING NUMBERS
   When the green band is in view, each number counts up from 0.
   It resets when the band leaves, so it plays every time (like the text). */
const stats = document.querySelector(".ab-stats");
const numbers = document.querySelectorAll(".ab-stat b");
let countStart = null;

frameHooks.push((now) => {
  if (!stats.classList.contains("in-view")) {
    if (countStart !== null) numbers.forEach((n) => { n.textContent = "0"; n.classList.remove("done"); });
    countStart = null;
    return;
  }
  if (countStart === null) countStart = now;
  const k = Math.min(1, (now - countStart) / 1800);
  const eased = 1 - (1 - k) ** 3;                        // fast then slow
  numbers.forEach((n) => {
    const value = Math.round(Number(n.dataset.to) * eased);
    n.textContent = value.toLocaleString("en-US");
    n.classList.toggle("done", k === 1);               // shows the "+" (about.css)
  });
});


/* 3. IN THE NEWS: ENDLESS ROW
   The cards are copied 3 times in a row. We always show the middle copy;
   when you step past either end, the row jumps (with no animation) to the
   same card in the middle copy, so it never runs out.
   Arrows move one card. You can also drag or swipe it. */
const row = document.querySelector(".ab-media-row");
const prevBtn = document.querySelector(".ab-prev");
const nextBtn = document.querySelector(".ab-next");
const phone = () => window.innerWidth <= 760;
const CARD_STEP_DESK = 300 + 24;                       // card width + gap
let CARD_STEP = CARD_STEP_DESK;
let ROW_LEFT = 125;                                    // where the first fully shown card starts
function measureRow() {                                // phones: smaller cards, less margin (mobile.css)
  CARD_STEP = phone() ? 250 + 24 : CARD_STEP_DESK;
  ROW_LEFT = phone() ? 22 : 125;
}
measureRow();
window.addEventListener("resize", () => { measureRow(); placeRow(); });

// No article photo saved yet? Show the outlet name in the box instead (about.css)
row.querySelectorAll(".ab-card-img img").forEach((img) => {
  const missing = () => img.parentElement.classList.add("no-img");
  if (img.complete && !img.naturalWidth) missing();
  img.addEventListener("error", missing);
});

const originals = [...row.children];
const COUNT = originals.length;
// one copy before and one after the originals
originals.forEach((card) => row.appendChild(card.cloneNode(true)));
originals.forEach((card) => row.insertBefore(card.cloneNode(true), row.firstChild));
row.querySelectorAll(".ab-card").forEach((card, i) => {
  if (i < COUNT || i >= COUNT * 2) card.setAttribute("tabindex", "-1");   // copies: skip with the keyboard
});

let index = COUNT;                                     // start on the first card of the middle copy

function placeRow(extra = 0) {
  row.style.transform = `translateX(${ROW_LEFT - index * CARD_STEP + extra}px)`;
}
// If we're outside the middle copy, jump (no animation) to the same card inside it
function backToMiddle() {
  if (index >= COUNT && index < COUNT * 2) return;
  index = COUNT + (((index - COUNT) % COUNT) + COUNT) % COUNT;
  row.classList.add("jump");
  placeRow();
  row.getBoundingClientRect();                         // make the browser apply the jump now
}
function slideTo(i) {
  const step = i - index;
  backToMiddle();                                      // also covers fast clicking
  index += step;
  row.classList.remove("jump");
  placeRow();
}
row.addEventListener("transitionend", backToMiddle);
prevBtn.addEventListener("click", () => slideTo(index - 1));
nextBtn.addEventListener("click", () => slideTo(index + 1));
row.classList.add("jump");
placeRow();

// Drag / swipe
let dragX = null, moved = 0;
row.addEventListener("pointerdown", (e) => {
  dragX = e.clientX;
  moved = 0;
});
row.addEventListener("pointermove", (e) => {
  if (dragX === null) return;
  const s = phone() ? 1 : window.innerWidth / 1440;
  moved = (e.clientX - dragX) / s;                     // screen pixels back to artboard pixels
  if (Math.abs(moved) > 6 && !row.classList.contains("dragging")) {
    row.setPointerCapture(e.pointerId);                // only grab the pointer once it's really a drag,
    row.classList.add("dragging");                     // so a plain click still opens the article
  }
  if (row.classList.contains("dragging")) placeRow(moved);
});
function endDrag() {
  if (dragX === null) return;
  dragX = null;
  if (!row.classList.contains("dragging")) return;
  row.classList.remove("dragging");
  slideTo(index - Math.round(moved / CARD_STEP));      // snap to the nearest card
}
row.addEventListener("pointerup", endDrag);
row.addEventListener("pointercancel", endDrag);
// After a real drag, don't open the article
row.addEventListener("click", (e) => { if (Math.abs(moved) > 6) e.preventDefault(); });
row.addEventListener("dragstart", (e) => e.preventDefault());
