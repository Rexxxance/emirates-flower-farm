/* ==========================================================
   Emirates Flower Farm: Inquire page
   (scale, smooth scroll, logo intro and reveals are in page.js)
   0. Hand drawn underlines + one step at a time
   1. Show the company line only for businesses
   2. "Not sure yet" switches the date off
   3. Clicking a point on the left picks it in the form
   4. Checking the form and the thank you screen
   5. The flower patch (click to plant, brush through them)
   ========================================================== */

const form = document.querySelector(".iq-form");
const thanks = document.querySelector(".iq-thanks");
const companyLine = document.querySelector(".iq-company");
const dateInput = form.elements["date"];
const dateUnsure = form.elements["date-unsure"];


/* 0a. HAND DRAWN UNDERLINES
   Every blank gets your stroke from Artboard 11 under it. */
document.querySelectorAll(".iq-field").forEach((field) => {
  field.insertAdjacentHTML("beforeend",
    `<svg class="iq-stroke" viewBox="0 0 387.09 4.08" preserveAspectRatio="none" aria-hidden="true">
       <path d="M.01,3.71C128.99-.4,258.08-.71,387.08,2.77"/></svg>`);
});

/* 0b. ONE STEP AT A TIME
   Only "Hi, I'm ___" shows at first. Each answer shows the next step:
   1 name typed > 2 who > 3 topic > 4 date > 5 budget > 6 email > 7 the rest.
   Steps never hide again once shown. */
const steps = [...form.querySelectorAll(".iq-step")];

function showStep(n) {
  const step = steps[n - 1];
  if (!step || step.classList.contains("shown")) return;
  step.classList.add("shown");
  lenis.resize();                       // the page got taller
}

function checkSteps() {
  const f = form.elements;
  if (f["name"].value.trim()) showStep(2);
  const who = f["who"].value;
  if (who === "myself" || (who === "business" && f["company"].value.trim())) showStep(3);
  if (f["topic"].value) showStep(4);
  if (f["date"].value || dateUnsure.checked) showStep(5);
  if (f["budget"].value) showStep(6);
  if (f["email"].value.trim()) showStep(7);
}
form.addEventListener("input", checkSteps);
form.addEventListener("change", checkSteps);


/* 1. COMPANY LINE
   "for a business" shows "from [company name]",
   "for myself" hides it again (so individuals never get stuck). */
form.querySelectorAll('input[name="who"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    companyLine.hidden = form.elements["who"].value !== "business";
    if (!companyLine.hidden) form.elements["company"].focus();
    lenis.resize();                     // the page got taller or shorter
  });
});


/* 2. DATE: "Not sure yet" clears and greys out the date */
dateUnsure.addEventListener("change", () => {
  dateInput.disabled = dateUnsure.checked;
  if (dateUnsure.checked) dateInput.value = "";
});


/* 3. POINTS ON THE LEFT
   Clicking e.g. "Seeds in bulk" ticks "Seeds in bulk" in the form
   and glides down to the form. */
document.querySelectorAll(".iq-points button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const radio = form.querySelector(`input[name="topic"][value="${btn.dataset.topic}"]`);
    radio.checked = true;
    [1, 2, 3].forEach(showStep);        // open the form up to the topic step
    radio.dispatchEvent(new Event("change", { bubbles: true }));
    lenis.scrollTo(form, { offset: -140, duration: 1.2 });
  });
});

// "Something else" changes the message prompt, since we'll need more detail
form.addEventListener("change", (e) => {
  if (e.target.name !== "topic") return;
  form.elements["details"].placeholder = e.target.value === "other"
    ? "tell us what you're looking for"
    : "dates, quantities, ideas, anything that helps";
  showError("topic", false);
});


/* 4. CHECKING + THANK YOU
   Required: name, company (only for businesses), topic, a valid email,
   details (only for "Something else") and the tick box.
   Each problem shows a short note under its own line. */
function showError(field, on) {
  form.querySelector(`.iq-err[data-for="${field}"]`).classList.toggle("show", on);
}

// Clear a field's note as soon as you start fixing it
form.addEventListener("input", (e) => { if (e.target.name) showError(e.target.name, false); });
form.elements["consent"].addEventListener("change", () => showError("consent", false));

const emailLooksRight = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

form.addEventListener("submit", (e) => {
  e.preventDefault();                   // we check it ourselves, then save it with store.js
  const f = form.elements;
  const isBusiness = f["who"].value === "business";
  const topic = f["topic"].value;       // "" if nothing picked

  const problems = {
    name: !f["name"].value.trim(),
    who: !f["who"].value,
    company: isBusiness && !f["company"].value.trim(),
    topic: !topic,
    email: !emailLooksRight(f["email"].value.trim()),
    details: topic === "other" && !f["details"].value.trim(),
    consent: !f["consent"].checked,
  };
  Object.entries(problems).forEach(([field, bad]) => showError(field, bad));

  // Something's missing: glide to the first note
  const first = form.querySelector(".iq-err.show");
  if (first) {
    lenis.scrollTo(first, { offset: -200, duration: 0.8 });
    return;
  }

  // All good: send it to the "back end" (store.js), which saves it
  // as one row in the inquiries table. The farm sees it in admin.html.
  EFM.save("inquiries", {
    name: f["name"].value.trim(),
    who: f["who"].value,                                   // myself / business
    company: isBusiness ? f["company"].value.trim() : "",
    topic: topic,                                          // wholesale, event, seeds...
    date: f["date-unsure"].checked ? "not sure" : f["date"].value,
    budget: f["budget"].value || "",
    email: f["email"].value.trim(),
    phone: f["phone"].value.trim(),
    details: f["details"].value.trim(),
    consent: true,
  });

  // Swap the form for the thank you message
  thanks.querySelector(".iq-thanks-name").textContent = f["name"].value.trim().split(" ")[0];
  form.hidden = true;
  thanks.hidden = false;
  lenis.resize();
  lenis.scrollTo(".iq", { duration: 0.8 });
});

// "Send another inquiry": empty the form and bring it back
document.querySelector(".iq-again").addEventListener("click", () => {
  form.reset();
  steps.forEach((s, i) => s.classList.toggle("shown", i === 0));   // back to step 1
  companyLine.hidden = true;
  dateInput.disabled = false;
  form.querySelectorAll(".iq-err.show").forEach((el) => el.classList.remove("show"));
  thanks.hidden = true;
  form.hidden = false;
  lenis.resize();
});



/* 5. FLOWER PATCH
   Click to plant one of the farm's flowers (a random drawing from the
   Flowers page). It grows up from the line with a little bounce, then
   sways in the wind. Move the mouse through the patch and the flowers
   you brush past bend away and spring back, like the hero field. */
const patch = document.querySelector(".iq-patch");
const patchPlants = document.querySelector(".iq-patch-plants");
const clearBtn = document.querySelector(".iq-patch-clear");
const planted = [];
const MAX_PLANTS = 14;              // older ones fade away after this

function plantAt(x) {
  const flower = FLOWER_LIBRARY[Math.floor(Math.random() * FLOWER_LIBRARY.length)];
  // the patch's own scale (bigger on phones, see mobile.css), else the page scale
  const s = parseFloat(getComputedStyle(patch).getPropertyValue("--s")) || window.innerWidth / 1440;
  const h = (150 + Math.random() * 70) * s;           // random height
  const w = h * flower.ratio;
  const stemX = flower.stemX ?? 0.5;

  const el = document.createElement("div");
  el.className = "iq-plant";
  el.style.height = h + "px";
  el.style.left = x - w * stemX + "px";              // stem lands where you clicked
  el.style.transformOrigin = `${stemX * 100}% 100%`;
  el.innerHTML = `<img src="${flower.img}" alt="">`;
  patchPlants.appendChild(el);

  planted.push({ el, x, phase: Math.random() * 10, push: 0, pushSpeed: 0 });

  if (planted.length > MAX_PLANTS) {                   // too many: fade the oldest
    const old = planted.shift();
    old.el.classList.add("leaving");
    setTimeout(() => old.el.remove(), 600);
  }
  patch.classList.add("planted");
  clearBtn.hidden = false;
}

patch.addEventListener("click", (e) => {
  if (e.target === clearBtn) return;
  const box = patch.getBoundingClientRect();
  // keep the stem over the bushes (not past either end)
  const x = Math.max(10, Math.min(box.width - 10, e.clientX - box.left));
  plantAt(x);
});
// Keyboard: Enter or Space plants one somewhere random
patch.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  plantAt(Math.random() * patch.clientWidth);
});

clearBtn.addEventListener("click", () => {
  planted.splice(0).forEach((p) => {
    p.el.classList.add("leaving");
    setTimeout(() => p.el.remove(), 600);
  });
  patch.classList.remove("planted");
  clearBtn.hidden = true;
});

// Brushing: flowers near the mouse get pushed the way it's moving
let lastPatchX = null;
patch.addEventListener("pointermove", (e) => {
  const box = patch.getBoundingClientRect();
  const x = e.clientX - box.left;
  if (lastPatchX !== null) {
    const move = Math.max(-40, Math.min(40, x - lastPatchX));
    planted.forEach((p) => {
      const dist = Math.abs(x - p.x);
      if (dist < 60) p.pushSpeed += move * (1 - dist / 60) * 0.05;
    });
  }
  lastPatchX = x;
});
patch.addEventListener("pointerleave", () => { lastPatchX = null; });

// Every frame: gentle wind + the springy push
function updatePatch(now) {
  const t = now / 1000;
  const wind = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 0.37 + 2) * 0.4;
  planted.forEach((p) => {
    p.pushSpeed += -p.push * 0.03;     // spring back
    p.pushSpeed *= 0.9;                // lose energy
    p.push = Math.max(-16, Math.min(16, p.push + p.pushSpeed));
    const sway = Math.sin(t * 1.2 + p.phase) * 2 + wind * 2;
    p.el.style.transform = `rotate(${sway + p.push}deg)`;
  });
}
frameHooks.push(updatePatch);        // page.js runs it every frame
