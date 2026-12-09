/* ==========================================================
   Emirates Flower Farm: products
   Used by the shop grid (shop.js) and the bag (bag.js).
   Prices are placeholders.
   ========================================================== */

/* PRODUCTS
   cat: seeds / bouquets / lavender
   perStem: priced per stem, the stepper counts stems (min 5) */
const PRODUCTS = [
  { id: "seed-snapdragon", cat: "seeds", name: "Snapdragon seeds", price: 15,
    desc: "Tall spikes in every colour. Saved from our own fields.", note: "Sow September to November" },
  { id: "seed-rainbow-rose", cat: "seeds", name: "Rainbow rose seeds", price: 15,
    desc: "One of the first seeds the farm ever saved. Mixed colours.", note: "Sow September to November" },
  { id: "seed-larkspur", cat: "seeds", name: "Larkspur seeds", price: 15,
    desc: "Blue and purple spires that love the cool months.", note: "Sow September to November" },
  { id: "seed-sunflower", cat: "seeds", name: "Sunflower seeds", price: 15,
    desc: "Big heads, quick to grow. A good first pack for kids.", note: "Sow September to November" },
  { id: "seed-hollyhock", cat: "seeds", name: "Hollyhock seeds", price: 15,
    desc: "Tall and old fashioned, in soft pinks and reds.", note: "Sow September to November" },
  { id: "seed-marigold", cat: "seeds", name: "Marigold seeds", price: 15,
    desc: "Bright orange and yellow, and tough in the heat.", note: "Sow September to November" },

  { id: "bq-farm-mix", cat: "bouquets", name: "Farm mix bouquet", price: 85,
    desc: "Whatever is blooming best that week, wrapped by the farm team." },
  { id: "bq-snapdragon", cat: "bouquets", name: "Snapdragon bunch", price: 60,
    desc: "A full bunch of snapdragons in mixed colours." },
  { id: "bq-own", cat: "bouquets", name: "Build your own bouquet", price: 5, perStem: true,
    desc: "Choose how many stems you want and the team picks the best of the rows for you.",
    note: "AED 5 a stem, at least 5 stems" },

  { id: "lav-oil", cat: "lavender", name: "Lavender oil, 10ml", price: 65,
    desc: "Essential oil from the farm's first lavender harvest." },
  { id: "lav-soap", cat: "lavender", name: "Lavender soap", price: 30,
    desc: "Handmade bar with lavender from the farm." },
  { id: "lav-dried", cat: "lavender", name: "Dried lavender bunch", price: 35,
    desc: "Dried on the farm. Hang it up or tuck it in a drawer." },
];
const CAT_NAMES = { seeds: "Seed pack", bouquets: "Bouquet", lavender: "Lavender" };
const findProduct = (id) => PRODUCTS.find((p) => p.id === id);
const aed = (n) => "AED " + n.toLocaleString("en-US");
const minQty = (p) => (p.perStem ? 5 : 1);
