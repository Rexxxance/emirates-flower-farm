/* ==========================================================
   Emirates Flower Farm: the "back end" (demo)

   GitHub Pages can only host files, it can't run a server.
   So this file plays the part of the server + database:

     website form  ->  EFM.save()  ->  "database"  ->  admin.html

   The "database" is the browser's localStorage, with one
   table (list) per kind of record:
     efmDB.inquiries   one row per Inquire form sent
     efmDB.orders      one row per paid shop order

   On a real site, EFM.save() would send the same object to a
   server (fetch("/api/inquiries", { method: "POST", ... }))
   and the server would write it into a real database.
   Nothing else on the page would need to change.
   ========================================================== */

const EFM = (() => {
  const KEY = "efmDB";

  // Read the whole database (or start an empty one)
  function load() {
    try {
      const db = JSON.parse(localStorage.getItem(KEY));
      if (db && db.inquiries && db.orders) return db;
    } catch (e) {}
    return { inquiries: [], orders: [] };
  }
  function write(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }

  // A short readable id, like INQ-7K2P or EFM-4821
  function makeId(prefix) {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return prefix + "-" + s;
  }

  return {
    // Add a new row. The "server" adds id, created time and status.
    save(table, data) {
      const db = load();
      const row = Object.assign({
        id: makeId(table === "orders" ? "EFM" : "INQ"),
        created: new Date().toISOString(),
        status: "new",
      }, data);
      db[table].unshift(row);          // newest first
      write(db);
      return row;
    },
    all(table) { return load()[table]; },
    update(table, id, changes) {
      const db = load();
      const row = db[table].find((r) => r.id === id);
      if (row) Object.assign(row, changes);
      write(db);
    },
    remove(table, id) {
      const db = load();
      db[table] = db[table].filter((r) => r.id !== id);
      write(db);
    },
    clear() { write({ inquiries: [], orders: [] }); },
  };
})();
