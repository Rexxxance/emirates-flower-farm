# Emirates Flower Farm

Website for the Emirates Flower Farm in Wadi Asimah, UAE (Satvik's vibe coding assignment).

Live site: https://rexxxance.github.io/emirates-flower-farm/

Plain HTML, CSS and JavaScript. Pages: Home, Visit, Flowers, Shop, About, Inquire.
Phones get their own layout (mobile.css + mobile.js), laptops get the scaled artboard design.

## Payments + back end (demo)

- **Shop checkout** now has a payment step (Card, Apple Pay, Pay in 4) in test mode, like Stripe's.
  Test cards: `4242 4242 4242 4242` pays, `4000 0000 0000 0002` gets declined.
- **store.js** acts as the server + database. Every inquiry and paid order is saved as one record.
  GitHub Pages can't run a server, so the records live in the browser (localStorage).
- **admin.html** is the farm's staff dashboard (demo password: `lavender`): inquiries, orders,
  statuses, search, CSV export, and a "How the data works" tab with the data flow and table layouts.
