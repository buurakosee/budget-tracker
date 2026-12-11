const $ = (id) => document.getElementById(id);
const KEY = "budget-tracker:v1";
let items = JSON.parse(localStorage.getItem(KEY) || "[]");
let pieChart, barChart;

const fmt = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });
const save = () => localStorage.setItem(KEY, JSON.stringify(items));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const monthOf = (d) => d.slice(0, 7);

// ---------- CSV ----------
function parseCSV(text) {
  text = text.replace(/^\uFEFF/, "");
  const first = text.split(/\r?\n/)[0] || "";
  const delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

function toISODate(s) {
  s = s.trim();
  let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  if ((m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/))) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return null;
}

function toNumber(s) {
  s = s.trim().replace(/[^\d,.\-]/g, "");
  if (s.includes(",") && s.includes(".")) {
    s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (s.includes(",")) s = s.replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // 45.000 -> 45000
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

function importCSV(text) {
  const rows = parseCSV(text);
  if (!rows.length) return alert("CSV boş görünüyor.");
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const find = (...names) => head.findIndex((h) => names.includes(h));
  let iDate = find("tarih", "date"), iDesc = find("açıklama", "aciklama", "description", "desc");
  let iCat = find("kategori", "category"), iAmt = find("tutar", "amount"), iType = find("tür", "tur", "type");
  const hasHeader = iDate >= 0 && iAmt >= 0;
  if (!hasHeader) { iDate = 0; iDesc = 1; iCat = 2; iAmt = 3; iType = 4; }
  let ok = 0, bad = 0;
  for (const r of hasHeader ? rows.slice(1) : rows) {
    const date = toISODate(r[iDate] || ""), amt = toNumber(r[iAmt] || "");
    if (!date || amt === null || amt === 0) { bad++; continue; }
    const t = (r[iType] || "").trim().toLowerCase();
    const type = ["gelir", "income", "in"].includes(t) ? "income" : ["gider", "expense", "out"].includes(t) ? "expense" : amt < 0 ? "expense" : "income";
    items.push({ id: uid(), date, desc: (r[iDesc] || "").trim() || "-", cat: (r[iCat] || "").trim() || "Diğer", amount: Math.abs(amt), type });
    ok++;
  }
  save(); render();
  alert(`${ok} işlem aktarıldı${bad ? `, ${bad} satır atlandı` : ""}.`);
}

function exportCSV() {
  const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const lines = ["tarih,açıklama,kategori,tutar,tür", ...items.map((i) => [i.date, q(i.desc), q(i.cat), i.amount, i.type === "income" ? "gelir" : "gider"].join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "butce.csv" });
  a.click(); URL.revokeObjectURL(a.href);
}

// ---------- Render ----------
function render() {
  // dönem seçici
  const custRows = JSON.parse(localStorage.getItem("budget-tracker:customers:v1") || "[]");
  const months = [...new Set([...items, ...custRows].map((i) => monthOf(i.date)))].sort().reverse();
  const sel = $("month"), cur = sel.value || "all";
  sel.innerHTML = '<option value="all">Tümü</option>' + months.map((m) => `<option value="${m}">${m}</option>`).join("");
  sel.value = months.includes(cur) || cur === "all" ? cur : "all";

  const list = items.filter((i) => sel.value === "all" || monthOf(i.date) === sel.value).sort((a, b) => b.date.localeCompare(a.date));
  const income = list.filter((i) => i.type === "income").reduce((s, i) => s + i.amount, 0);
  const expense = list.filter((i) => i.type === "expense").reduce((s, i) => s + i.amount, 0);
  $("sum-income").textContent = fmt.format(income);
  $("sum-expense").textContent = fmt.format(expense);
  const bal = $("sum-balance");
  bal.textContent = fmt.format(income - expense);
  bal.className = income - expense >= 0 ? "pos" : "neg";

  $("cats").innerHTML = [...new Set(items.map((i) => i.cat))].map((c) => `<option value="${esc(c)}">`).join("");
  $("empty").hidden = items.length > 0;

  $("table").querySelector("tbody").innerHTML = list.map((i) => `
    <tr><td>${i.date}</td><td>${esc(i.desc)}</td><td>${esc(i.cat)}</td>
    <td class="r ${i.type === "income" ? "pos" : "neg"}">${i.type === "income" ? "+" : "−"}${fmt.format(i.amount)}</td>
    <td><button data-id="${i.id}" title="Sil">✕</button></td></tr>`).join("");

  drawCharts(list);
}

function drawCharts(list) {
  const byCat = {};
  list.filter((i) => i.type === "expense").forEach((i) => (byCat[i.cat] = (byCat[i.cat] || 0) + i.amount));
  pieChart?.destroy();
  pieChart = new Chart($("pie"), {
    type: "doughnut",
    data: { labels: Object.keys(byCat), datasets: [{ data: Object.values(byCat), backgroundColor: ["#6366f1", "#34d399", "#f59e0b", "#f87171", "#38bdf8", "#a78bfa", "#fb7185", "#2dd4bf", "#facc15", "#94a3b8"] }] },
    options: { plugins: { legend: { position: "bottom", labels: { color: "#e2e8f0" } } } },
  });

  const months = [...new Set(items.map((i) => monthOf(i.date)))].sort();
  const sum = (m, t) => items.filter((i) => monthOf(i.date) === m && i.type === t).reduce((s, i) => s + i.amount, 0);
  barChart?.destroy();
  barChart = new Chart($("bar"), {
    type: "bar",
    data: { labels: months, datasets: [
      { label: "Gelir", data: months.map((m) => sum(m, "income")), backgroundColor: "#34d399" },
      { label: "Gider", data: months.map((m) => sum(m, "expense")), backgroundColor: "#f87171" },
    ] },
    options: { scales: { x: { ticks: { color: "#94a3b8" } }, y: { ticks: { color: "#94a3b8" } } }, plugins: { legend: { labels: { color: "#e2e8f0" } } } },
  });
}

// ---------- Olaylar ----------
$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  items.push({ id: uid(), date: $("f-date").value, desc: $("f-desc").value.trim(), cat: $("f-cat").value.trim(), amount: parseFloat($("f-amount").value), type: $("f-type").value });
  save(); render();
  $("f-desc").value = ""; $("f-amount").value = "";
  $("f-desc").focus();
});

$("table").addEventListener("click", (e) => {
  const id = e.target.dataset?.id;
  if (id) { items = items.filter((i) => i.id !== id); save(); render(); }
});

$("month").addEventListener("change", render);
$("csv-out").addEventListener("click", () => (items.length ? exportCSV() : alert("Dışa aktarılacak veri yok.")));
$("csv-in").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  if (f) importCSV(await f.text());
  e.target.value = "";
});
$("clear").addEventListener("click", () => {
  if (items.length && confirm("Tüm işlemler silinsin mi?")) { items = []; save(); render(); }
});
$("sample").addEventListener("click", () => {
  const d = new Date();
  for (let k = 2; k >= 0; k--) {
    const m = new Date(d.getFullYear(), d.getMonth() - k, 1);
    const p = (day) => `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    [["Maaş", "Gelir", 45000, "income", 1], ["Kira", "Konut", 15000, "expense", 3], ["Market", "Gıda", 4200 + k * 300, "expense", 8],
     ["Faturalar", "Fatura", 1800, "expense", 12], ["Akaryakıt", "Ulaşım", 2500, "expense", 15], ["Restoran", "Eğlence", 1400 + k * 200, "expense", 20]]
      .forEach(([desc, cat, amount, type, day]) => items.push({ id: uid(), date: p(day), desc, cat, amount, type }));
  }
  save(); render();
});

$("f-date").valueAsDate = new Date();
render();
