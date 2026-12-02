/* ==========================================================
   Emirates Flower Farm: shared code for the inner pages
   (Visit, Flowers). The home page has its own script.js.
   1. Scale the design to the screen
   2. Smooth scroll
   3. Logo intro (on a fresh load)
   4. Text reveals
   Each page adds its own extras in its own file, and can
   run something every frame with: frameHooks.push(myFunction)
   ========================================================== */

const html = document.documentElement;


/* 1. SCALE THE DESIGN
   Same as the home page: the 1440px artboard is scaled
   so it is exactly as wide as the screen. */
const logo = document.querySelector(".logo");

function fitStage() {
  html.style.setProperty("--s", window.innerWidth / 1440);
  placeLogo();
}

// Logo: big in the middle during the intro, otherwise in the menu bar
// (same sizes as the home page)
function placeLogo() {
  const s = window.innerWidth / 1440;
  if (html.classList.contains("intro")) {
    const w = 476 * s;                          // intro logo width (Artboard 3)
    const h = w * (63.67 / 224.5);
    logo.style.width = w + "px";
    logo.style.left = (window.innerWidth - w) / 2 + "px";
    logo.style.top = (window.innerHeight - h) / 2 + "px";
  } else {
    logo.style.width = 224.5 * 0.6 * s + "px";  // 60% size in the menu bar
    logo.style.left = 85.3 * s + "px";
    logo.style.top = (55 - (63.67 * 0.6) / 2) * s + "px";
  }
}
fitStage();
window.addEventListener("resize", fitStage);


/* 2. SMOOTH SCROLL (Lenis, same settings as the home page) */
const lenis = new Lenis({ lerp: 0.08 });
const frameHooks = [];   // functions the page wants run every frame

function loop(now) {
  lenis.raf(now);
  frameHooks.forEach((hook) => hook(now));   // page extras (birds, petals...)
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);


/* 3. LOGO INTRO (only when the page is opened or reloaded directly)
   Same as the home page: write the logo, hold, then glide it into the menu bar. */
const writeTime = 2.4;   // seconds the writing takes
const holdTime = 1;      // seconds the finished logo stays before moving

if (html.classList.contains("intro")) {
  lenis.stop();                                        // no scrolling during the intro
  setTimeout(() => html.classList.add("writing"), 400);

  setTimeout(() => {
    // "FLIP" trick: remember where the logo is (middle of the screen),
    // jump it to the menu bar, then animate from the middle to there
    const before = logo.getBoundingClientRect();
    html.classList.remove("intro", "writing");
    placeLogo();
    const after = logo.getBoundingClientRect();

    logo.style.transition = "none";
    logo.style.transformOrigin = "top left";
    logo.style.transform =
      `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${before.width / after.width})`;
    logo.getBoundingClientRect();                      // make the browser apply it now
    logo.style.transition = "";
    logo.style.transform = "";

    lenis.start();
    pageReady();
  }, 400 + (writeTime + holdTime) * 1000);
} else {
  setTimeout(pageReady, 0);   // wait until the rest of this file has loaded
}

// Runs once the page is showing (after the intro, or straight away)
function pageReady() {
  document.querySelectorAll(".section").forEach((section) => watcher.observe(section));

  // "Tickets and Timings" links open visit.html?to=faq: glide down to the FAQ
  const section = new URLSearchParams(location.search).get("to");
  if (section) setTimeout(() => lenis.scrollTo("#" + section, { duration: 1.6 }), 600);
}


/* 4. TEXT REVEALS
   When a section is 35% on screen, add "in-view". Take it away when
   it scrolls off, so the text animates in every time, both directions.
   visit.css then slides the lines up. */
const watcher = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.intersectionRatio >= 0.35) {
      entry.target.classList.add("in-view");      // 35% on screen: text slides in
    } else if (entry.intersectionRatio < 0.1) {
      entry.target.classList.remove("in-view");   // almost gone: text hides again,
    }                                             // so it plays every time you scroll back
  });
}, { threshold: [0.1, 0.35] });

// (the sections start being watched in pageReady, after the intro)


