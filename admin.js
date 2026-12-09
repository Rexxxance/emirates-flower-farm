/* ==========================================================
   Emirates Flower Farm: Farm dashboard
   Reads the "database" from store.js and shows it to staff.
   1. Login
   2. Tabs + numbers at a glance
   3. The table (search, filter)
   4. One record, opened (change status, reply, delete)
   5. Tools: sample data, export CSV, clear
   ========================================================== */


/* 1. LOGIN
   Demo only: anyone can read this password in the code.
   A real dashboard checks the password on the server. */
const PASSWORD = "lavender";
const loginBox = document.querySelector(".ad-login-box");
const dash = document.querySelector(".ad");

function showDashboard() {
  document.querySelector(".ad-login").hidden = true;
  dash.hidden = false;
  draw();
}
if (sessionStorage.getItem("efmStaff")) showDashboard();

loginBox.addEventListener("submit", (e) => {
  e.preventDefault();
  if (loginBox.elements.pw.value.trim().toLowerCase() === PASSWORD) {
    sessionStorage.setItem("efmStaff", "yes");      // stay logged in until the tab closes
    showDashboard();
  } else {
    loginBox.querySelector(".ad-login-err").hidden = false;
    loginBox.classList.remove("shake");
    void loginBox.offsetWidth;                      // restart the shake
    loginBox.classList.add("shake");
  }
});
document.querySelector(".ad-logout").addEventListener("click", () => {
  sessionStorage.removeItem("efmStaff");
  location.reload();
});


/* 2. TABS + NUMBERS */
const STATUSES = {
  inquiries: ["new", "replied", "booked", "closed"],
  orders: ["paid", "packed", "delivered", "refunded"],
};
const TOPICS = {
  wholesale: "Wholesale blooms", event: "Wedding or event", seeds: "Seeds in bulk",
  shoot: "A shoot", group: "Group visit", other: "Something else",
};
const PAY = { card: "Card", applepay: "Apple Pay", tabby: "Pay in 4" };
const aed = (n) => "AED " + Number(n || 0).toLocaleString("en-US");
const when = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

let tab = new URLSearchParams(location.search).get("tab") || "inquiries";
const tabs = document.querySelectorAll(".ad-tab");
tabs.forEach((t) => t.addEventListener("click", () => { tab = t.dataset.tab; filter.value = ""; draw(); }));

function drawStats() {
  const inq = EFM.all("inquiries");
  const orders = EFM.all("orders").filter((o) => o.status !== "refunded");
  const set = (k, v) => { document.querySelector(`[data-stat="${k}"]`).textContent = v; };
  set("newInq", inq.filter((r) => r.status === "new").length);
  set("inq", inq.length);
  set("orders", orders.length);
  set("revenue", aed(orders.reduce((sum, o) => sum + o.total, 0)));
}


/* 3. THE TABLE */
const tablePanel = document.querySelector(".ad-panel-table");
const dataPanel = document.querySelector(".ad-panel-data");
const thead = document.querySelector(".ad-table thead");
const tbody = document.querySelector(".ad-table tbody");
const search = document.querySelector(".ad-search");
const filter = document.querySelector(".ad-filter");
const empty = document.querySelector(".ad-empty");

// Which columns each table shows: [heading, how to show it]
const COLUMNS = {
  inquiries: [
    ["ID", (r) => `<span class="ad-id">${r.id}</span>`],
    ["Received", (r) => `<span class="ad-muted">${when(r.created)}</span>`],
    ["Name", (r) => esc(r.name)],
    ["Company", (r) => esc(r.company) || `<span class="ad-muted">Personal</span>`],
    ["About", (r) => TOPICS[r.topic] || r.topic],
    ["Budget", (r) => esc(budget(r.budget))],
    ["Email", (r) => esc(r.email)],
    ["Status", (r) => `<span class="ad-pill ${r.status}">${r.status}</span>`],
  ],
  orders: [
    ["Order", (r) => `<span class="ad-id">${r.id}</span>`],
    ["Placed", (r) => `<span class="ad-muted">${when(r.created)}</span>`],
    ["Customer", (r) => esc(r.name)],
    ["Items", (r) => { const n = r.items.reduce((sum, i) => sum + i.qty, 0); return n + (n === 1 ? " item" : " items"); }],
    ["Get it", (r) => r.fulfilment === "delivery" ? "Delivery" : "Pickup"],
    ["Paid with", (r) => PAY[r.payment.method] + (r.payment.last4 ? " ··" + r.payment.last4 : "")],
    ["Total", (r) => aed(r.total)],
    ["Status", (r) => `<span class="ad-pill ${r.status}">${r.status}</span>`],
  ],
};

// Stop anyone's typed text being read as HTML
function esc(s) { return String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function budget(b) {
  return { "under-1000": "Under 1,000", "1000-5000": "1,000 to 5,000", "5000-20000": "5,000 to 20,000",
    "20000-plus": "20,000+", "not-sure": "Not sure" }[b] || b || "";
}

function draw() {
  tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
  drawStats();
  tablePanel.hidden = tab === "data";
  dataPanel.hidden = tab !== "data";
  if (tab === "data") return drawData();

  // Status filter options for this table
  if (filter.dataset.for !== tab) {
    filter.innerHTML = `<option value="">All statuses</option>` +
      STATUSES[tab].map((s) => `<option value="${s}">${s}</option>`).join("");
    filter.dataset.for = tab;
  }

  const q = search.value.trim().toLowerCase();
  const rows = EFM.all(tab).filter((r) =>
    (!filter.value || r.status === filter.value) &&
    (!q || [r.id, r.name, r.email, r.company].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => b.created.localeCompare(a.created));    // newest on top

  thead.innerHTML = "<tr>" + COLUMNS[tab].map((c) => `<th>${c[0]}</th>`).join("") + "</tr>";
  tbody.innerHTML = rows.map((r) =>
    `<tr data-id="${r.id}">` + COLUMNS[tab].map((c) => `<td>${c[1](r)}</td>`).join("") + "</tr>").join("");
  empty.hidden = rows.length > 0;
}
search.addEventListener("input", draw);
filter.addEventListener("change", draw);

// "How the data works" tab: show the newest record as raw JSON
function drawData() {
  const latest = [...EFM.all("inquiries"), ...EFM.all("orders")]
    .sort((a, b) => b.created.localeCompare(a.created))[0];
  document.querySelector(".ad-json").textContent = latest ? JSON.stringify(latest, null, 2) : "Nothing saved yet.";
}


/* 4. ONE RECORD, OPENED */
const detail = document.querySelector(".ad-detail");
const shade = document.querySelector(".ad-shade");
const statusSelect = detail.querySelector(".ad-status");
let openId = null;

function openRecord(id) {
  const r = EFM.all(tab).find((x) => x.id === id);
  if (!r) return;
  openId = id;
  detail.querySelector(".ad-detail-title").textContent = r.id;
  statusSelect.innerHTML = STATUSES[tab].map((s) => `<option ${s === r.status ? "selected" : ""}>${s}</option>`).join("");

  const fields = tab === "inquiries"
    ? [["Received", when(r.created)], ["Name", r.name], ["For", r.who === "business" ? "A business" : "Themselves"],
       ["Company", r.company], ["About", TOPICS[r.topic] || r.topic], ["Date", r.date], ["Budget", budget(r.budget)],
       ["Email", r.email], ["Phone", r.phone], ["Details", r.details], ["Can contact", r.consent ? "Yes" : "No"]]
    : [["Placed", when(r.created)], ["Customer", r.name], ["Email", r.email], ["Phone", r.phone],
       ["Get it", r.fulfilment === "delivery" ? "Delivery" : "Pickup at the farm"], ["Address", r.address],
       ["Items", r.items.map((i) => `${i.qty} × ${i.product}`).join("\n")],
       ["Subtotal", aed(r.subtotal)], ["Delivery", r.delivery ? aed(r.delivery) : "Free"], ["Total", aed(r.total)],
       ["Paid with", PAY[r.payment.method] + (r.payment.last4 ? " ending " + r.payment.last4 : "")],
       ["Transaction", r.payment.txn]];
  detail.querySelector(".ad-fields").innerHTML = fields
    .filter((f) => f[1])
    .map((f) => `<div><dt>${f[0]}</dt><dd>${esc(f[1]).replace(/\n/g, "<br>")}</dd></div>`).join("")
    // Delivery pin from the checkout map: open it in Google Maps for the driver
    + (r.location ? `<div><dt>Map pin</dt><dd><a href="https://www.google.com/maps?q=${r.location.lat},${r.location.lng}" target="_blank" rel="noopener">${r.location.lat}, ${r.location.lng}</a></dd></div>` : "");

  const subject = tab === "inquiries" ? "Your inquiry to Emirates Flower Farm" : "Your order " + r.id;
  detail.querySelector(".ad-reply").href = `mailto:${r.email}?subject=${encodeURIComponent(subject)}`;

  shade.hidden = false;
  requestAnimationFrame(() => detail.classList.add("open"));
  detail.setAttribute("aria-hidden", "false");
}
function closeRecord() {
  detail.classList.remove("open");
  detail.setAttribute("aria-hidden", "true");
  shade.hidden = true;
  openId = null;
}
tbody.addEventListener("click", (e) => {
  const row = e.target.closest("tr");
  if (row) openRecord(row.dataset.id);
});
shade.addEventListener("click", closeRecord);
detail.querySelector(".ad-close").addEventListener("click", closeRecord);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeRecord(); });

statusSelect.addEventListener("change", () => {
  EFM.update(tab, openId, { status: statusSelect.value });
  draw();
});
// Replying marks a new inquiry as "replied"
detail.querySelector(".ad-reply").addEventListener("click", () => {
  if (tab === "inquiries" && statusSelect.value === "new") {
    EFM.update(tab, openId, { status: "replied" });
    statusSelect.value = "replied";
    draw();
  }
});
detail.querySelector(".ad-delete").addEventListener("click", () => {
  if (!confirm("Delete " + openId + "? This can't be undone.")) return;
  EFM.remove(tab, openId);
  closeRecord();
  draw();
});


/* 5. TOOLS */
document.querySelector('[data-do="csv"]').addEventListener("click", () => {
  const rows = EFM.all(tab === "data" ? "inquiries" : tab);
  if (!rows.length) return;
  // Flatten each record into simple columns
  const flat = rows.map((r) => tab === "orders"
    ? { id: r.id, created: r.created, status: r.status, name: r.name, email: r.email, phone: r.phone,
        fulfilment: r.fulfilment, address: r.address,
        items: r.items.map((i) => i.qty + "x " + i.product).join("; "),
        subtotal: r.subtotal, delivery: r.delivery, total: r.total,
        method: r.payment.method, last4: r.payment.last4, txn: r.payment.txn }
    : r);
  const keys = Object.keys(flat[0]);
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [keys.join(","), ...flat.map((r) => keys.map((k) => cell(r[k])).join(","))].join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = `efm-${tab}.csv`;
  link.click();
});

document.querySelector('[data-do="clear"]').addEventListener("click", () => {
  if (!confirm("Clear every inquiry and order saved in this browser?")) return;
  EFM.clear();
  draw();
});

// A few made up records, so the dashboard has something to show in a crit
document.querySelector('[data-do="sample"]').addEventListener("click", () => {
  const ago = (h) => new Date(Date.now() - h * 3600000).toISOString();
  const inq = [
    { name: "Aisha Rahman", who: "business", company: "Bloom & Co Events", topic: "event", date: "2027-02-14",
      budget: "5000-20000", email: "aisha@bloomco.example", phone: "+971 50 123 4567",
      details: "Lavender arch and table flowers for a 120 guest wedding.", status: "new", created: ago(3) },
    { name: "Daniel Okafor", who: "business", company: "Saffron Kitchen", topic: "wholesale", date: "not sure",
      budget: "1000-5000", email: "daniel@saffron.example", phone: "",
      details: "Weekly stems for 3 restaurant tables.", status: "replied", created: ago(26) },
    { name: "Ms. Fatima Al Nuaimi", who: "business", company: "Sharjah English School", topic: "group", date: "2027-01-22",
      budget: "under-1000", email: "fatima@ses.example", phone: "+971 6 555 0101",
      details: "School trip for 40 Grade 4 students.", status: "booked", created: ago(70) },
    { name: "Leo Martins", who: "myself", company: "", topic: "shoot", date: "2027-03-02",
      budget: "not-sure", email: "leo.shoots@example.com", phone: "",
      details: "Golden hour portrait shoot in the lavender rows.", status: "new", created: ago(8) },
  ];
  const ord = [
    { name: "Omar Saeed", email: "omar@example.com", phone: "+971 55 222 3344", fulfilment: "delivery", address: "Villa 12, Al Barsha, Dubai",
      items: [{ product: "Farm mix bouquet", qty: 1, price: 85 }, { product: "Sunflower seeds", qty: 2, price: 15 }],
      subtotal: 115, delivery: 25, total: 140, status: "packed", created: ago(5),
      payment: { method: "card", last4: "4242", status: "paid", txn: "txn_8f2k1mq0zp" } },
    { name: "Priya Nair", email: "priya@example.com", phone: "+971 52 909 1122", fulfilment: "pickup", address: "",
      items: [{ product: "Snapdragon seeds", qty: 3, price: 15 }],
      subtotal: 45, delivery: 0, total: 45, status: "paid", created: ago(1),
      payment: { method: "applepay", last4: "", status: "paid", txn: "txn_3ja9d0w2lc" } },
  ];
  // Oldest first, so the newest ends up on top
  inq.reverse().forEach((r) => EFM.save("inquiries", r));
  ord.reverse().forEach((r) => EFM.save("orders", r));
  draw();
});

// Another tab of the site saved something: refresh
window.addEventListener("storage", (e) => { if (e.key === "efmDB" && !dash.hidden) draw(); });
