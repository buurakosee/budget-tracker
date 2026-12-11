// Günlük Müşteri & Alacak Takip
// Net kazanç = ana para - masraf · Kalan alacak = ana para - tahsil edilen
(() => {
  const g = (id) => document.getElementById(id);
  const KEY = "budget-tracker:customers:v1";
  let rows = JSON.parse(localStorage.getItem(KEY) || "[]");
  const fmtC = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });
  const saveC = () => { localStorage.setItem(KEY, JSON.stringify(rows)); render(); }; // render: üst panelin dönem listesini yeniler
  const idC = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const escC = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const net = (r) => r.principal - r.expense;
  const due = (r) => Math.max(0, r.principal - r.paid);
  const sum = (list, f) => list.reduce((s, r) => s + f(r), 0);
  const cls = (n) => (n >= 0 ? "pos" : "neg");

  function renderC() {
    const m = g("month").value; // üstteki dönem seçicisini paylaşır
    const list = rows.filter((r) => m === "all" || r.date.slice(0, 7) === m).sort((a, b) => b.date.localeCompare(a.date));

    g("c-principal").textContent = fmtC.format(sum(list, (r) => r.principal));
    g("c-expense").textContent = fmtC.format(sum(list, (r) => r.expense));
    const n = sum(list, net);
    g("c-net").textContent = fmtC.format(n);
    g("c-net").className = cls(n);
    g("c-paid").textContent = fmtC.format(sum(list, (r) => r.paid));
    g("c-due").textContent = fmtC.format(sum(list, due));

    g("c-names").innerHTML = [...new Set(rows.map((r) => r.name))].map((x) => `<option value="${escC(x)}">`).join("");

    g("c-table").querySelector("tbody").innerHTML = list.map((r) => `
      <tr><td>${r.date}</td><td>${escC(r.name)}</td><td>${escC(r.note)}</td>
      <td class="r">${fmtC.format(r.principal)}</td><td class="r neg">${fmtC.format(r.expense)}</td>
      <td class="r ${cls(net(r))}">${fmtC.format(net(r))}</td><td class="r pos">${fmtC.format(r.paid)}</td>
      <td class="r ${due(r) ? "warn" : ""}">${fmtC.format(due(r))}</td>
      <td>${due(r) ? `<button class="pay" data-pay="${r.id}" title="Tahsilat ekle">+ Tahsilat</button>` : ""}<button data-del="${r.id}" title="Sil">✕</button></td></tr>`).join("") ||
      `<tr><td colspan="9" style="color:#94a3b8">Bu dönemde kayıt yok.</td></tr>`;

    const by = {};
    list.forEach((r) => (by[r.name] ||= []).push(r));
    g("c-sum").querySelector("tbody").innerHTML = Object.entries(by)
      .sort((a, b) => sum(b[1], due) - sum(a[1], due))
      .map(([name, rs]) => `<tr><td>${escC(name)}</td><td class="r">${fmtC.format(sum(rs, (r) => r.principal))}</td>
        <td class="r neg">${fmtC.format(sum(rs, (r) => r.expense))}</td><td class="r ${cls(sum(rs, net))}">${fmtC.format(sum(rs, net))}</td>
        <td class="r ${sum(rs, due) ? "warn" : ""}">${fmtC.format(sum(rs, due))}</td></tr>`).join("");
  }

  g("c-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const principal = parseFloat(g("c-amt").value) || 0;
    const paid = Math.min(parseFloat(g("c-pd").value) || 0, principal);
    rows.push({ id: idC(), date: g("c-date").value, name: g("c-name").value.trim(), note: g("c-note").value.trim(), principal, expense: parseFloat(g("c-exp").value) || 0, paid });
    saveC(); renderC();
    ["c-note", "c-amt", "c-exp", "c-pd"].forEach((i) => (g(i).value = ""));
    g("c-name").focus();
  });

  g("c-table").addEventListener("click", (e) => {
    const { pay, del } = e.target.dataset;
    if (del) { rows = rows.filter((r) => r.id !== del); saveC(); renderC(); }
    if (pay) {
      const r = rows.find((x) => x.id === pay);
      const v = parseFloat((prompt(`${r.name}: kalan ${fmtC.format(due(r))}. Tahsil edilen tutar:`, due(r)) || "").replace(",", "."));
      if (v > 0) { r.paid = Math.min(r.principal, r.paid + v); saveC(); renderC(); }
    }
  });

  g("c-out").addEventListener("click", () => {
    if (!rows.length) return alert("Dışa aktarılacak veri yok.");
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const csv = ["tarih,müşteri,not,ana para,masraf,net,tahsil edilen,kalan alacak",
      ...rows.map((r) => [r.date, q(r.name), q(r.note), r.principal, r.expense, net(r), r.paid, due(r)].join(","))].join("\n");
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })), download: "musteri-takip.csv" });
    a.click(); URL.revokeObjectURL(a.href);
  });

  g("month").addEventListener("change", renderC);
  // üst bölüm render olunca (işlem ekleme/silme/ay listesi) dönem listesi değişebilir
  document.addEventListener("click", () => setTimeout(renderC, 0));
  g("c-date").valueAsDate = new Date();
  renderC();
})();
