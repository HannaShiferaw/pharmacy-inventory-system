// Green Cross Pharmacy — Inventory System (demo)
// Plain JavaScript, no backend. All data lives in the browser (localStorage).
"use strict";

var KEY = "pharmacy_inventory_v1";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
function daysFromNow(dateStr) {
  if (!dateStr) return 9999;
  var ms = new Date(dateStr + "T00:00:00") - new Date(todayISO() + "T00:00:00");
  return Math.round(ms / 86400000);
}
function money(n) {
  return Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 }) + " ETB";
}
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function uid(prefix) {
  return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1000);
}

function seedData() {
  var suppliers = [
    { id: "sup1", name: "Ethio Pharma PLC", phone: "+251 911 234 567", email: "sales@ethiopharma.et", address: "Addis Ababa" },
    { id: "sup2", name: "Addis Medical Supplies", phone: "+251 922 345 678", email: "info@addismedical.et", address: "Addis Ababa" },
    { id: "sup3", name: "Horn Health Distributors", phone: "+251 933 456 789", email: "orders@hornhealth.et", address: "Dire Dawa" }
  ];
  var medicines = [
    { id: "m1", name: "Paracetamol 500mg", category: "Pain Relief", price: 45, stock: 120, lowLevel: 20, expiry: "2027-06-30", supplierId: "sup1", batch: "B-2026-014" },
    { id: "m2", name: "Amoxicillin 500mg", category: "Antibiotics", price: 180, stock: 60, lowLevel: 15, expiry: "2027-03-15", supplierId: "sup1", batch: "B-2026-021" },
    { id: "m3", name: "Ibuprofen 400mg", category: "Pain Relief", price: 95, stock: 8, lowLevel: 20, expiry: "2026-12-20", supplierId: "sup2", batch: "B-2026-009" },
    { id: "m4", name: "Vitamin C 1000mg", category: "Vitamins", price: 220, stock: 45, lowLevel: 10, expiry: "2027-09-01", supplierId: "sup2", batch: "B-2026-030" },
    { id: "m5", name: "ORS (Oral Rehydration Salts)", category: "Digestive", price: 25, stock: 200, lowLevel: 30, expiry: "2027-11-30", supplierId: "sup1", batch: "B-2026-011" },
    { id: "m6", name: "Cetirizine 10mg", category: "Cold & Flu", price: 120, stock: 35, lowLevel: 10, expiry: "2027-02-28", supplierId: "sup3", batch: "B-2026-018" },
    { id: "m7", name: "Amoxicillin-Clavulanate 625mg", category: "Antibiotics", price: 350, stock: 18, lowLevel: 10, expiry: "2027-05-10", supplierId: "sup1", batch: "B-2026-025" },
    { id: "m8", name: "Hydrocortisone Cream 1%", category: "Skin Care", price: 150, stock: 25, lowLevel: 10, expiry: "2027-08-15", supplierId: "sup3", batch: "B-2026-007" },
    { id: "m9", name: "Omeprazole 20mg", category: "Digestive", price: 280, stock: 40, lowLevel: 10, expiry: "2027-04-20", supplierId: "sup2", batch: "B-2026-019" },
    { id: "m10", name: "Bandage Roll 5cm", category: "First Aid", price: 35, stock: 90, lowLevel: 20, expiry: "2028-01-31", supplierId: "sup2", batch: "B-2026-003" },
    { id: "m11", name: "Multivitamin Tablets", category: "Vitamins", price: 300, stock: 12, lowLevel: 15, expiry: "2027-01-15", supplierId: "sup3", batch: "B-2026-027" },
    { id: "m12", name: "Salbutamol Inhaler", category: "Cold & Flu", price: 420, stock: 22, lowLevel: 8, expiry: "2027-07-31", supplierId: "sup1", batch: "B-2026-022" }
  ];
  var sales = [
    { id: "s1", medicineId: "m1", medicineName: "Paracetamol 500mg", qty: 10, price: 45, total: 450, date: todayISO() },
    { id: "s2", medicineId: "m2", medicineName: "Amoxicillin 500mg", qty: 4, price: 180, total: 720, date: todayISO() },
    { id: "s3", medicineId: "m1", medicineName: "Paracetamol 500mg", qty: 6, price: 45, total: 270, date: todayISO() },
    { id: "s4", medicineId: "m4", medicineName: "Vitamin C 1000mg", qty: 2, price: 220, total: 440, date: todayISO() }
  ];
  var stockLog = [
    { id: "l1", medicineId: "m1", medicineName: "Paracetamol 500mg", type: "in", qty: 120, note: "Opening stock", date: todayISO() },
    { id: "l2", medicineId: "m3", medicineName: "Ibuprofen 400mg", type: "out", qty: 5, note: "Damaged box", date: todayISO() }
  ];
  return { medicines: medicines, suppliers: suppliers, sales: sales, stockLog: stockLog };
}

var db = null;
function load() {
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { db = JSON.parse(raw); return; }
  } catch (e) { /* fall through to seed */ }
  db = seedData();
  save();
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(db));
}
function supplierName(id) {
  var s = db.suppliers.find(function (x) { return x.id === id; });
  return s ? s.name : "—";
}
function medById(id) {
  return db.medicines.find(function (m) { return m.id === id; });
}
function isLow(m) { return m.stock <= m.lowLevel; }
function isExpiring(m) { var d = daysFromNow(m.expiry); return d >= 0 && d <= 90; }

var toastTimer = null;
function toast(msg) {
  var t = document.getElementById("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.hidden = true; }, 2500);
}
function $(id) { return document.getElementById(id); }
function openModal(id) { $(id).hidden = false; }
function closeModal(el) {
  var m = el.closest(".modal");
  if (m) m.hidden = true;
}
document.querySelectorAll("[data-close]").forEach(function (b) {
  b.addEventListener("click", function () { closeModal(b); });
});
document.querySelectorAll(".modal").forEach(function (m) {
  m.addEventListener("click", function (e) { if (e.target === m) m.hidden = true; });
});

function showTab(name) {
  document.querySelectorAll(".tab").forEach(function (t) {
    t.classList.toggle("active", t.dataset.tab === name);
  });
  document.querySelectorAll(".panel").forEach(function (p) {
    p.classList.toggle("active", p.id === "tab-" + name);
  });
}
$("tabs").addEventListener("click", function (e) {
  var b = e.target.closest(".tab");
  if (b) showTab(b.dataset.tab);
});

function renderDashboard() {
  var totalValue = db.medicines.reduce(function (s, m) { return s + m.price * m.stock; }, 0);
  var low = db.medicines.filter(isLow);
  var exp = db.medicines.filter(isExpiring);
  var salesTotal = db.sales.reduce(function (s, x) { return s + x.total; }, 0);
  $("statMedicines").textContent = db.medicines.length;
  $("statValue").textContent = money(totalValue);
  $("statLow").textContent = low.length;
  $("statExpiring").textContent = exp.length;
  $("statSales").textContent = money(salesTotal);

  var alerts = [];
  low.forEach(function (m) {
    alerts.push({ cls: "", text: m.name + " is low — only " + m.stock + " left (low level " + m.lowLevel + ")." });
  });
  exp.forEach(function (m) {
    alerts.push({ cls: "danger", text: m.name + " expires in " + daysFromNow(m.expiry) + " days (" + m.expiry + ")." });
  });
  $("alertsList").innerHTML = alerts.length
    ? alerts.map(function (a) { return "<li class='" + a.cls + "'>" + esc(a.text) + "</li>"; }).join("")
    : "<li>All good — nothing needs attention.</li>";

  var recent = db.sales.slice(-5).reverse();
  $("recentSales").innerHTML = recent.length
    ? recent.map(function (s) {
        return "<li><span>" + esc(s.medicineName) + " × " + s.qty + "</span><strong>" + money(s.total) + "</strong></li>";
      }).join("")
    : "<li>No sales yet.</li>";
}

function renderMedicines() {
  var q = ($("medSearch").value || "").toLowerCase();
  var cat = $("medCategory").value;
  var cats = [];
  db.medicines.forEach(function (m) { if (cats.indexOf(m.category) < 0) cats.push(m.category); });
  cats.sort();
  var sel = $("medCategory");
  var current = sel.value;
  sel.innerHTML = '<option value="">All categories</option>' +
    cats.map(function (c) { return "<option" + (c === current ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("");

  var list = db.medicines.filter(function (m) {
    var okQ = !q || m.name.toLowerCase().indexOf(q) >= 0 || (m.batch || "").toLowerCase().indexOf(q) >= 0;
    var okC = !cat || m.category === cat;
    return okQ && okC;
  });
  $("medTable").innerHTML = list.map(function (m) {
    var badges = "";
    if (isLow(m)) badges += ' <span class="badge low">Low stock</span>';
    if (isExpiring(m)) badges += ' <span class="badge exp">Expiring soon</span>';
    return "<tr><td><strong>" + esc(m.name) + "</strong><br><small>" + esc(m.batch || "") + "</small>" + badges +
      "</td><td>" + esc(m.category) + "</td><td>" + money(m.price) + "</td><td>" + m.stock +
      "</td><td>" + esc(m.expiry) + "</td><td>" + esc(supplierName(m.supplierId)) +
      "</td><td><button type='button' class='btn btn-small' data-edit-med='" + m.id + "'>Edit</button>" +
      "<button type='button' class='btn btn-danger' data-del-med='" + m.id + "'>Delete</button></td></tr>";
  }).join("") || "<tr><td colspan='7'>No medicines found.</td></tr>";
  $("medCount").textContent = list.length + " of " + db.medicines.length + " medicines shown.";
}

function renderStock() {
  var low = db.medicines.filter(isLow);
  $("lowStockList").innerHTML = low.length
    ? low.map(function (m) { return "<li><span>" + esc(m.name) + "</span><strong>" + m.stock + " left</strong></li>"; }).join("")
    : "<li>No low-stock medicines.</li>";
  var exp = db.medicines.filter(isExpiring);
  $("expiringList").innerHTML = exp.length
    ? exp.map(function (m) { return "<li><span>" + esc(m.name) + "</span><strong>" + esc(m.expiry) + " (" + daysFromNow(m.expiry) + " days)</strong></li>"; }).join("")
    : "<li>Nothing expiring in the next 90 days.</li>";
  var log = db.stockLog.slice().reverse();
  $("stockLog").innerHTML = log.length
    ? log.map(function (l) {
        return "<li><span>" + (l.type === "in" ? "⬆ Stock in" : "⬇ Stock out") + " — " + esc(l.medicineName) + " × " + l.qty +
          (l.note ? " (" + esc(l.note) + ")" : "") + "</span><span>" + esc(l.date) + "</span></li>";
      }).join("")
    : "<li>No stock movements yet.</li>";
}

function renderSales() {
  var rows = db.sales.slice().reverse();
  $("salesTable").innerHTML = rows.map(function (s) {
    return "<tr><td>" + esc(s.date) + "</td><td>" + esc(s.medicineName) + "</td><td>" + s.qty +
      "</td><td>" + money(s.price) + "</td><td>" + money(s.total) + "</td></tr>";
  }).join("") || "<tr><td colspan='5'>No sales yet.</td></tr>";
  var total = db.sales.reduce(function (s, x) { return s + x.total; }, 0);
  $("salesTotal").textContent = money(total);
}

function renderSuppliers() {
  $("supplierTable").innerHTML = db.suppliers.map(function (s) {
    var count = db.medicines.filter(function (m) { return m.supplierId === s.id; }).length;
    return "<tr><td><strong>" + esc(s.name) + "</strong><br><small>" + esc(s.address || "") + "</small></td><td>" +
      esc(s.phone || "") + "</td><td>" + esc(s.email || "") + "</td><td>" + count +
      "</td><td><button type='button' class='btn btn-small' data-edit-sup='" + s.id + "'>Edit</button>" +
      "<button type='button' class='btn btn-danger' data-del-sup='" + s.id + "'>Delete</button></td></tr>";
  }).join("") || "<tr><td colspan='5'>No suppliers yet.</td></tr>";
}

function renderReports() {
  var byCat = {};
  db.medicines.forEach(function (m) {
    byCat[m.category] = (byCat[m.category] || 0) + m.price * m.stock;
  });
  var cats = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
  $("reportCategory").innerHTML = cats.map(function (c) {
    return "<li><span>" + esc(c) + "</span><strong>" + money(byCat[c]) + "</strong></li>";
  }).join("") || "<li>No stock yet.</li>";

  var sold = {};
  db.sales.forEach(function (s) {
    sold[s.medicineName] = (sold[s.medicineName] || 0) + s.qty;
  });
  var top = Object.keys(sold).sort(function (a, b) { return sold[b] - sold[a]; }).slice(0, 5);
  $("reportTop").innerHTML = top.length
    ? top.map(function (n, i) { return "<li><span>" + (i + 1) + ". " + esc(n) + "</span><strong>" + sold[n] + " sold</strong></li>"; }).join("")
    : "<li>No sales yet.</li>";

  var totalValue = db.medicines.reduce(function (s, m) { return s + m.price * m.stock; }, 0);
  var salesTotal = db.sales.reduce(function (s, x) { return s + x.total; }, 0);
  $("reportTotals").textContent = "Total stock value: " + money(totalValue) + ". Total sales: " + money(salesTotal) +
    ". Medicines: " + db.medicines.length + ". Suppliers: " + db.suppliers.length + ".";
}

function renderAll() {
  renderDashboard();
  renderMedicines();
  renderStock();
  renderSales();
  renderSuppliers();
  renderReports();
}

function fillSelect(selectEl, items, labelFn) {
  selectEl.innerHTML = items.map(function (it) {
    return "<option value='" + it.id + "'>" + esc(labelFn(it)) + "</option>";
  }).join("");
}

// --- Medicines ---
$("addMedicineBtn").addEventListener("click", function () {
  $("medicineForm").reset();
  $("medId").value = "";
  $("medicineFormTitle").textContent = "Add medicine";
  fillSelect($("medSupplier"), [{ id: "", name: "— No supplier —" }].concat(db.suppliers), function (s) { return s.name; });
  openModal("medicineModal");
});
$("medSearch").addEventListener("input", renderMedicines);
$("medCategory").addEventListener("change", renderMedicines);

$("medTable").addEventListener("click", function (e) {
  var editBtn = e.target.closest("[data-edit-med]");
  var delBtn = e.target.closest("[data-del-med]");
  if (editBtn) {
    var m = medById(editBtn.dataset.editMed);
    if (!m) return;
    $("medId").value = m.id;
    $("medName").value = m.name;
    $("medCat").value = m.category;
    $("medPrice").value = m.price;
    $("medStock").value = m.stock;
    $("medLow").value = m.lowLevel;
    $("medExpiry").value = m.expiry;
    $("medBatch").value = m.batch || "";
    fillSelect($("medSupplier"), [{ id: "", name: "— No supplier —" }].concat(db.suppliers), function (s) { return s.name; });
    $("medSupplier").value = m.supplierId || "";
    $("medicineFormTitle").textContent = "Edit medicine";
    openModal("medicineModal");
  }
  if (delBtn) {
    var m2 = medById(delBtn.dataset.delMed);
    if (!m2) return;
    if (!confirm("Delete " + m2.name + "?")) return;
    db.medicines = db.medicines.filter(function (x) { return x.id !== m2.id; });
    save(); renderAll(); toast("Medicine deleted.");
  }
});

$("medicineForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var id = $("medId").value;
  var data = {
    name: $("medName").value.trim(),
    category: $("medCat").value,
    price: Number($("medPrice").value),
    stock: Number($("medStock").value),
    lowLevel: Number($("medLow").value),
    expiry: $("medExpiry").value,
    batch: $("medBatch").value.trim(),
    supplierId: $("medSupplier").value
  };
  if (id) {
    var m = medById(id);
    if (m) Object.assign(m, data);
    toast("Medicine updated.");
  } else {
    data.id = uid("m");
    db.medicines.push(data);
    toast("Medicine added.");
  }
  save(); renderAll(); closeModal(e.target);
});

// --- Stock ---
$("adjustStockBtn").addEventListener("click", function () {
  $("stockForm").reset();
  fillSelect($("stockMed"), db.medicines, function (m) { return m.name + " — " + m.stock + " in stock"; });
  updateStockHint();
  openModal("stockModal");
});
function updateStockHint() {
  var m = medById($("stockMed").value);
  $("stockHint").textContent = m ? "Current stock: " + m.stock : "";
}
$("stockMed").addEventListener("change", updateStockHint);
$("stockForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var m = medById($("stockMed").value);
  if (!m) return;
  var qty = Number($("stockQty").value);
  var type = $("stockType").value;
  if (type === "out" && qty > m.stock) {
    alert("Not enough stock. " + m.name + " has only " + m.stock + " left.");
    return;
  }
  m.stock += type === "in" ? qty : -qty;
  db.stockLog.push({ id: uid("l"), medicineId: m.id, medicineName: m.name, type: type, qty: qty, note: $("stockNote").value.trim(), date: todayISO() });
  save(); renderAll(); closeModal(e.target);
  toast(type === "in" ? "Stock added." : "Stock removed.");
});

// --- Sales ---
$("addSaleBtn").addEventListener("click", function () {
  $("saleForm").reset();
  $("saleQty").value = 1;
  fillSelect($("saleMed"), db.medicines, function (m) { return m.name + " — " + money(m.price) + " (" + m.stock + " in stock)"; });
  updateSaleHint();
  openModal("saleModal");
});
function updateSaleHint() {
  var m = medById($("saleMed").value);
  var qty = Number($("saleQty").value) || 0;
  $("saleHint").textContent = m ? "Total: " + money(m.price * qty) + " — " + m.stock + " in stock." : "";
}
$("saleMed").addEventListener("change", updateSaleHint);
$("saleQty").addEventListener("input", updateSaleHint);
$("saleForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var m = medById($("saleMed").value);
  if (!m) return;
  var qty = Number($("saleQty").value);
  if (qty > m.stock) {
    alert("Not enough stock. " + m.name + " has only " + m.stock + " left.");
    return;
  }
  m.stock -= qty;
  var total = m.price * qty;
  db.sales.push({ id: uid("s"), medicineId: m.id, medicineName: m.name, qty: qty, price: m.price, total: total, date: todayISO() });
  db.stockLog.push({ id: uid("l"), medicineId: m.id, medicineName: m.name, type: "out", qty: qty, note: "Sale", date: todayISO() });
  save(); renderAll(); closeModal(e.target);
  toast("Sale recorded — " + money(total) + ".");
});

// --- Suppliers ---
$("addSupplierBtn").addEventListener("click", function () {
  $("supplierForm").reset();
  $("supId").value = "";
  $("supplierFormTitle").textContent = "Add supplier";
  openModal("supplierModal");
});
$("supplierTable").addEventListener("click", function (e) {
  var editBtn = e.target.closest("[data-edit-sup]");
  var delBtn = e.target.closest("[data-del-sup]");
  if (editBtn) {
    var s = db.suppliers.find(function (x) { return x.id === editBtn.dataset.editSup; });
    if (!s) return;
    $("supId").value = s.id;
    $("supName").value = s.name;
    $("supPhone").value = s.phone || "";
    $("supEmail").value = s.email || "";
    $("supAddress").value = s.address || "";
    $("supplierFormTitle").textContent = "Edit supplier";
    openModal("supplierModal");
  }
  if (delBtn) {
    var s2 = db.suppliers.find(function (x) { return x.id === delBtn.dataset.delSup; });
    if (!s2) return;
    if (!confirm("Delete supplier " + s2.name + "? Medicines from this supplier will keep working, with no supplier shown.")) return;
    db.suppliers = db.suppliers.filter(function (x) { return x.id !== s2.id; });
    db.medicines.forEach(function (m) { if (m.supplierId === s2.id) m.supplierId = ""; });
    save(); renderAll(); toast("Supplier deleted.");
  }
});
$("supplierForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var id = $("supId").value;
  var data = { name: $("supName").value.trim(), phone: $("supPhone").value.trim(), email: $("supEmail").value.trim(), address: $("supAddress").value.trim() };
  if (id) {
    var s = db.suppliers.find(function (x) { return x.id === id; });
    if (s) Object.assign(s, data);
    toast("Supplier updated.");
  } else {
    data.id = uid("sup");
    db.suppliers.push(data);
    toast("Supplier added.");
  }
  save(); renderAll(); closeModal(e.target);
});

// --- Reset ---
$("resetBtn").addEventListener("click", function () {
  if (!confirm("Reset all data back to the demo sample? Your changes will be lost.")) return;
  localStorage.removeItem(KEY);
  db = seedData();
  save(); renderAll();
  toast("Demo data reset.");
});

load();
renderAll();
