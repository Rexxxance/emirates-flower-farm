/* ==========================================================
   Emirates Flower Farm: Visit page extras
   (scale, smooth scroll, logo intro and reveals are in page.js)
   1. Farm / Café / Stable slider
   2. FAQ dropdowns
   3. Birds flying across the top
   ========================================================== */

/* 1. FARM / CAFÉ / STABLE SLIDER
   Only one slide has the "active" class. The arrows move
   it along, and it loops round at both ends. */
const slides = document.querySelectorAll(".vslide");
let current = 0;

function showSlide(n) {
  slides[current].classList.remove("active");
  current = (n + slides.length) % slides.length;   // wrap around: 3 -> 0, -1 -> 2
  slides[current].classList.add("active");
}

document.querySelector(".v-prev").addEventListener("click", () => showSlide(current - 1));
document.querySelector(".v-next").addEventListener("click", () => showSlide(current + 1));


/* 2. FAQ DROPDOWNS
   Clicking a question toggles "open" on its item.
   visit.css animates the answer open and turns the + into a −. */
document.querySelectorAll(".faq-q").forEach((question) => {
  question.addEventListener("click", () => {
    const item = question.parentElement;
    const isOpen = item.classList.toggle("open");
    question.setAttribute("aria-expanded", isOpen);
  });
});


/* 3. BIRDS
   Your 9 poses from Artboard 10 are used like a flipbook.
   Each bird flaps for a bit, glides for a bit (wings held out,
   dropping slightly), then flaps again, so it doesn't look robotic.
   A bird (sometimes two) sets off every 2 to 5 seconds,
   and clicking the white part of the page sends one more. */
const birdLayer = document.querySelector(".birds");
const topSection = document.querySelector(".visit-top");

// Each pose: file, size and where the beak is (so every pose
// lines up on the same point and the body doesn't jump around)
const POSES = {
  1: { w: 29.8,  bx: 29.2, by: 17.75 },
  2: { w: 33.33, bx: 28.7, by: 3.0 },
  4: { w: 35.14, bx: 34.5, by: 6.2 },
  5: { w: 28.89, bx: 28.2, by: 16.15 },
  6: { w: 29.51, bx: 26.6, by: 8.8 },
  7: { w: 28.67, bx: 28.0, by: 20.5 },
  8: { w: 29.98, bx: 29.3, by: 7.05 },
  9: { w: 32.34, bx: 31.7, by: 5.7 },
};
// One wing beat: wings up (5) -> down (6) -> back up
const FLAP = [5, 1, 7, 4, 9, 2, 6, 2, 9, 8, 7, 1];
const GLIDE = 4;   // wings held out flat

const birds = [];
const MAX_BIRDS = 7;
let lastBirdTime = performance.now();
let nextBirdIn = 800;          // first bird shows up quickly
let topVisible = true;

// Only send birds while the top of the page is on screen
new IntersectionObserver(([entry]) => { topVisible = entry.isIntersecting; })
  .observe(topSection);

function random(min, max) {
  return min + Math.random() * (max - min);
}

// Make one bird. y is its height in artboard pixels.
function addBird(y, x = -60, size = random(0.85, 1.15), speed = random(95, 140)) {
  if (birds.length >= MAX_BIRDS) return;

  const el = document.createElement("div");
  el.className = "bird";
  const imgs = {};
  for (const n in POSES) {
    const p = POSES[n];
    const img = document.createElement("img");
    img.src = `assets/visit_bird${n}.svg`;
    img.alt = "";
    img.style.width = p.w + "px";
    img.style.left = -p.bx + "px";   // put the beak on the bird's anchor point
    img.style.top = -p.by + "px";
    el.appendChild(img);
    imgs[n] = img;
  }
  birdLayer.appendChild(el);

  birds.push({
    el, imgs, x, y, size, speed,
    baseY: y,
    shown: null,
    flapping: true,
    beat: Math.random(),                 // where in the wing beat it starts
    beatTime: random(0.55, 0.75),        // seconds per wing beat
    switchIn: random(1.5, 3),            // seconds until it starts gliding
    drift: random(0, Math.PI * 2),       // its own slow up and down wave
    sink: 0,                             // height lost while gliding
  });
}

// Sometimes one bird, sometimes two flying together
function sendBirds(y) {
  const speed = random(95, 140);
  addBird(y, -60, random(0.9, 1.15), speed);
  if (Math.random() < 0.35) {
    // the second one is a bit above and behind, about the same speed
    addBird(y - random(16, 30), -60 - random(30, 70), random(0.8, 1), speed * random(0.96, 1.04));
  }
}

let lastFrame = performance.now();

function updateBirds(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);   // seconds since last frame
  lastFrame = now;

  // Time for new birds?
  if (topVisible && !document.hidden && !html.classList.contains("intro") && now - lastBirdTime > nextBirdIn) {
    sendBirds(random(90, 300));                  // anywhere in the sky above the mountains
    lastBirdTime = now;
    nextBirdIn = random(2000, 5000);
  }

  for (let i = birds.length - 1; i >= 0; i--) {
    const b = birds[i];

    // Flap for a while, glide for a while, repeat
    b.switchIn -= dt;
    if (b.switchIn <= 0) {
      b.flapping = !b.flapping;
      b.switchIn = b.flapping ? random(1.5, 3) : random(0.6, 1.6);
      if (b.flapping) b.beat = 0;                // start the next beat from wings up
    }

    let pose;
    let lift = 0;
    if (b.flapping) {
      b.beat = (b.beat + dt / b.beatTime) % 1;
      pose = FLAP[Math.floor(b.beat * FLAP.length)];
      lift = Math.sin(b.beat * Math.PI * 2) * 1.5;   // body bobs a little with each beat
      b.sink = Math.max(0, b.sink - dt * 6);         // flapping wins back height
      b.x += b.speed * dt;
    } else {
      pose = GLIDE;
      b.sink += dt * 7;                              // gliding drops slowly
      b.x += b.speed * 1.05 * dt;
    }

    // Slow wander up and down so the path isn't a straight line
    b.drift += dt * 0.6;
    const wander = Math.sin(b.drift) * 12;
    const newY = b.baseY + wander + b.sink - lift;
    const tilt = (newY - b.y) / Math.max(0.001, dt) / b.speed * 25;   // nose follows the path
    b.y = newY;

    // Show only the current pose
    if (pose !== b.shown) {
      if (b.shown) b.imgs[b.shown].classList.remove("on");
      b.imgs[pose].classList.add("on");
      b.shown = pose;
    }

    b.el.style.transform =
      `translate(${b.x}px, ${b.y}px) rotate(${Math.max(-6, Math.min(6, tilt))}deg) scale(${b.size})`;

    // Gone off the right side: remove it
    if (b.x > 1520) {
      b.el.remove();
      birds.splice(i, 1);
    }
  }
}

// Click the white part (above the brown ground) to send a bird at that height
topSection.addEventListener("click", (e) => {
  if (e.target.closest("button, a")) return;          // not when clicking arrows or links
  const box = topSection.getBoundingClientRect();
  const scale = window.innerWidth / 1440;
  const y = (e.clientY - box.top) / scale;            // click height in artboard pixels
  if (y < 640) sendBirds(Math.max(70, y));
});

// run the birds every frame (page.js calls these)
frameHooks.push(updateBirds);
