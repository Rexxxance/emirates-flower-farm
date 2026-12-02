/* ==========================================================
   Emirates Flower Farm: logo hover (used on every page)
   Hovering the logo replays the pen writing from the intro.
   ========================================================== */
(() => {
const logoEl = document.querySelector(".logo");
const WRITE_TIME = 2700;   // ms: the 2.4s writing plus the final fade
let busy = false;          // don't restart while it's still writing

logoEl.addEventListener("pointerenter", () => {
  if (busy || document.documentElement.classList.contains("intro")) return;
  busy = true;

  // 1. Hide the letters instantly (pens back to "not drawn", no transition)
  logoEl.classList.add("rewrite-reset");
  logoEl.getBoundingClientRect();   // make the browser apply it now

  // 2. Next frame: let the pens draw again with their normal timing
  requestAnimationFrame(() => logoEl.classList.remove("rewrite-reset"));

  setTimeout(() => { busy = false; }, WRITE_TIME);
});
})();
