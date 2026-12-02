/* ==========================================================
   Emirates Flower Farm: footer (used on every page)
   Windmill, swaying plants and the equal column gaps.
   Everything is wrapped in ( ) => { } so its names don't clash
   with the page's own script.
   ========================================================== */
(() => {
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ----------------------------------------------------------
   6. FOOTER WINDMILL
   The sails always turn clockwise. Hovering speeds them up,
   and dragging around the hub (clockwise) flings them faster.
   ---------------------------------------------------------- */
const sails = document.querySelector(".windmill-sails");
const footPlants = document.querySelectorAll(".foot-plant");
const windHit = document.querySelector(".windmill-hit");

const BASE_SPEED = 22;    // degrees per second when nobody touches it
const HOVER_SPEED = 45;   // degrees per second while the mouse is over it
const MAX_SPEED = 300;    // the fastest you can spin it
const HOLD_TIME = 300;    // press and hold this long (ms) to stop it

let sailAngle = 0;
let sailSpeed = BASE_SPEED;
let hovering = false;
let lastPointerAngle = null;   // pointer angle around the hub
let lastPointerTime = 0;
let lastSailTime = performance.now();

// Angle of the pointer around the hub, in degrees (clockwise is positive)
function pointerAngle(e) {
  const box = windHit.getBoundingClientRect();
  const x = e.clientX - (box.left + box.width / 2);
  const y = e.clientY - (box.top + box.height / 2);
  return Math.atan2(y, x) * 180 / Math.PI;
}

let holding = false;   // true while a long press is stopping the sails
let holdTimer = null;

windHit.addEventListener("pointerenter", () => { hovering = true; });
// Long press: stop the sails until you let go
windHit.addEventListener("pointerdown", () => {
  holdTimer = setTimeout(() => { holding = true; }, HOLD_TIME);
});
function letGo() { clearTimeout(holdTimer); holding = false; }
window.addEventListener("pointerup", letGo);
window.addEventListener("pointercancel", letGo);
windHit.addEventListener("pointerleave", () => { hovering = false; lastPointerAngle = null; });

// Moving the mouse around the hub pushes the sails (like a flick)
windHit.addEventListener("pointermove", (e) => {
  const a = pointerAngle(e);
  const now = performance.now();
  if (lastPointerAngle !== null) {
    let turn = a - lastPointerAngle;
    if (turn > 180) turn -= 360;     // take the short way round
    if (turn < -180) turn += 360;
    const dt = Math.max(16, now - lastPointerTime) / 1000;
    const pointerSpeed = turn / dt;  // degrees per second
    // only clockwise movement adds speed; pressing the button pushes harder
    if (pointerSpeed > sailSpeed && !holding) {
      if (e.buttons) clearTimeout(holdTimer);   // dragging, not holding
      const grip = e.buttons ? 0.25 : 0.06;
      sailSpeed += (pointerSpeed - sailSpeed) * grip;
    }
  }
  lastPointerAngle = a;
  lastPointerTime = now;
});

function spinSails(now) {
  const dt = Math.min(0.05, (now - lastSailTime) / 1000);
  lastSailTime = now;

  // Friction: settle back to the resting speed (or brake to a stop while held)
  if (holding) {
    sailSpeed += (0 - sailSpeed) * Math.min(1, dt * 6);
  } else {
    const rest = hovering ? HOVER_SPEED : BASE_SPEED;
    sailSpeed += (rest - sailSpeed) * Math.min(1, dt * 1.2);
  }
  sailSpeed = Math.min(MAX_SPEED, Math.max(0, sailSpeed));

  sailAngle = (sailAngle + sailSpeed * (calm ? 0.25 : 1) * dt) % 360;
  sails.style.transform = `rotate(${sailAngle}deg)`;   // positive = clockwise

  // Footer plants: the same gentle wind as the hero flowers
  const t = now / 1000;
  const wind = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 0.37 + 2) * 0.4;
  footPlants.forEach((el, i) => {
    let sway = Math.sin(t * (1.1 + i * 0.17) + i * 1.7) * 3 + wind * 2.5;
    if (calm) sway *= 0.2;
    el.style.transform = `rotate(${sway}deg)`;
  });
  requestAnimationFrame(spinSails);
}
requestAnimationFrame(spinSails);


/* ----------------------------------------------------------
   Footer: equal gaps between the text columns
   Contact + Hours sit halfway between Explore + Visit (right
   edge 735) and the map / Directions, so both gaps come out the same.
   We wait for the fonts so the widths are measured correctly.
   ---------------------------------------------------------- */
document.fonts.ready.then(() => {
  const mids = document.querySelectorAll('.foot-mid');            // Contact + Hours
  const directions = document.querySelector('.foot-right');

  const midWidth = Math.max(...[...mids].map(el => el.offsetWidth)); // widest of the two
  const map = document.querySelector('.foot-map');
  // Measure from whichever starts further left: the Directions text or the map,
  // so Contact + Hours never sits too close to the map
  const dirLeft = Math.min(directions.offsetLeft, map.offsetLeft);
  const leftEdge = 735;                                           // Explore + Visit right edge

  // Right edge that makes: gap 1 (735 to Contact) = gap 2 (Contact to Directions)
  const midRight = (dirLeft + midWidth + leftEdge) / 2;
  mids.forEach(el => { el.style.right = (1440 - midRight) + 'px'; });
});
})();
