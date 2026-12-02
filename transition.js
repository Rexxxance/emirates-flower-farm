/* ==========================================================
   Emirates Flower Farm: page dissolve (used on every page)
   Click a link to another page: this page fades out, then the
   new page opens and fades in (the "page-enter" class is set
   in each page's <head>). Opening or reloading a page directly
   plays the logo intro instead.
   ========================================================== */
(() => {
const root = document.documentElement;
const FADE_TIME = 500;   // ms, same as the opacity transition in style.css

// Fade in: wait two frames so the browser has drawn the page
// at opacity 0 first, then remove the class to fade it up.
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("page-enter")));

document.addEventListener("click", (e) => {
  const link = e.target.closest("a");
  if (!link || link.target === "_blank" || e.ctrlKey || e.metaKey || e.shiftKey) return;

  const url = new URL(link.href, location.href);
  if (!url.pathname.endsWith(".html")) return;     // only our own pages (not tel:, Instagram, "#")
  e.preventDefault();

  // "?to=faq" means: scroll to the section with id="faq"
  const section = url.searchParams.get("to");

  // Link to the page we're already on: just glide there, no fade
  if (url.pathname === location.pathname) {
    lenis.scrollTo(section ? "#" + section : 0, { duration: 1.4 });
    return;
  }

  // Another page: remember to fade in there, fade out here, then go
  sessionStorage.setItem("efmFade", "1");
  root.classList.add("page-leave");
  setTimeout(() => { location.href = url.href; }, FADE_TIME);
});

// Pressing the browser's Back button can bring back the faded-out page
// from memory, so make sure it's visible again
window.addEventListener("pageshow", (e) => {
  if (e.persisted) root.classList.remove("page-leave");
});
})();
