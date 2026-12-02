/* ==========================================================================
   LAPORAN.JS - Sales Reporting, Period Filtering, Receipt Modal & CSV Export
   ========================================================================== */

let activePeriod = 'all';
let reportSearchQuery = '';

let currentReportTab = 'transactions';

document.addEventListener("DOMContentLoaded", async () => {
  // Hanya jalankan jika berada di halaman laporan
  const isReportPage = document.getElementById("reportTbody") || window.location.pathname.toLowerCase().includes("laporan.html");
  if (!isReportPage) return;

  const user = getCurrentUser();
  if (typeof isKasirUser === "function" ? isKasirUser(user) : (user.role || "").toLowerCase() === "kasir") {
    showToast("Akses ditolak: Halaman Laporan hanya dapat diakses oleh Admin.", "error");
    setTimeout(() => {
      window.location.href = "kasir.html";
    }, 600);
    return;
  }

  // Sinkronkan data terbaru dari server jika online
  if (typeof ajaxGetTransactions === 'function' && window.location.protocol.startsWith('http')) {
    try {
      await ajaxGetTransactions();
      await ajaxGetProducts();
    } catch (e) {}
  }

  renderReportData();
  calculateProfitLoss();
  setupPeriodFilters();
  setupSearchInput();
  setupCSVExport();
  checkUrlInvoiceParam();
});

/* Check if ?invoice=... was passed in URL */
function checkUrlInvoiceParam() {
  const urlParams = new URLSearchParams(window.location.search);
  const invoiceParam = urlParams.get('invoice');
  if (invoiceParam) {
    const transactions = getTransactions();
    const trx = transactions.find(t => t.invoice === invoiceParam);
    if (trx) {
      showInvoiceDetail(trx.id);
    }
  }
}

/* Render Report Data and Calculate Metrics */
function renderReportData() {
  const tbody = document.getElementById("reportTbody");
  if (!tbody) return;

  const rawTransactions = getTransactions();
  // Filter faktur yang sah (tidak dibatalkan / VOID)
  let transactions = rawTransactions.filter(t => (t.status || 'Selesai') !== 'Batal');

  // 1. Filter by period
  const now = new Date();
  if (activePeriod === 'today') {
    transactions = transactions.filter(t => {
      const d = new Date(t.created_at);
      return d.toDateString() === now.toDateString();
    });
  } else if (activePeriod === '7days') {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);
    transactions = transactions.filter(t => new Date(t.created_at) >= sevenDaysAgo);
  } else if (activePeriod === 'month') {
    transactions = transactions.filter(t => {
      const d = new Date(t.created_at);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  }

  // 2. Filter by search query
  if (reportSearchQuery.trim() !== '') {
    const q = reportSearchQuery.toLowerCase();
    transactions = transactions.filter(t => 
      t.invoice.toLowerCase().includes(q) ||
      (t.user_name && t.user_name.toLowerCase().includes(q))
    );
  }

  // Sort newest first
  transactions.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  // Calculate Metrics
  const totalOmzet = transactions.reduce((acc, t) => acc + (t.total_amount || 0), 0);
  const totalTrx = transactions.length;
  const avgBasket = totalTrx > 0 ? Math.round(totalOmzet / totalTrx) : 0;
  
  let totalQty = 0;
  transactions.forEach(t => {
    (t.items || []).forEach(i => totalQty += (i.qty || 0));
  });

  // Update DOM metrics
  document.getElementById("reportTotalOmzet").textContent = formatRupiah(totalOmzet);
  document.getElementById("reportTotalTrx").textContent = `${totalTrx} Faktur`;
  document.getElementById("reportAvgBasket").textContent = formatRupiah(avgBasket);
  document.getElementById("reportTotalQty").textContent = `${totalQty} Pcs`;
  document.getElementById("reportCountInfo").textContent = `Menampilkan ${totalTrx} dari ${rawTransactions.length} data faktur`;

  // Render Table
  if (transactions.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 36px; color: var(--text-muted);">
          Tidak ada data transaksi penjualan pada periode ini.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = transactions.map(trx => {
    let methodBadgeClass = 'badge-primary';
    if (trx.payment_method === 'TUNAI') methodBadgeClass = 'badge-success';
    if (trx.payment_method === 'QRIS') methodBadgeClass = 'badge-primary';
    if (trx.payment_method === 'DEBIT') methodBadgeClass = 'badge-warning';

    const itemCount = (trx.items || []).reduce((acc, i) => acc + (i.qty || 0), 0);

    return `
      <tr>
        <td>
          <strong style="color: var(--primary); font-family: monospace;">${trx.invoice}</strong>
        </td>
        <td>${formatDateTime(trx.created_at)}</td>
        <td>
          <div style="font-weight: 600;">${trx.user_name || 'Kasir'}</div>
          <small style="color: var(--text-muted); font-size: 11px;">${trx.user_role || 'POS-01'}</small>
        </td>
        <td>${itemCount} Pcs (${(trx.items || []).length} jenis)</td>
        <td>
          <span class="badge ${methodBadgeClass}">${trx.payment_method}</span>
        </td>
        <td>
          <strong style="color: var(--text-primary); font-size: 14px;">${formatRupiah(trx.total_amount)}</strong>
        </td>
        <td style="text-align: right;">
          <button class="btn btn-secondary btn-sm" onclick="showInvoiceDetail(${trx.id})">
            ${getPosIcon('eye', 13)} Rincian
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

/* Open Invoice Receipt Modal */
window.showInvoiceDetail = function(trxId) {
  const transactions = getTransactions();
  const trx = transactions.find(t => t.id === trxId);
  if (!trx) return;

  document.getElementById("recInvoice").textContent = trx.invoice;
  document.getElementById("recCashier").textContent = trx.user_name || "Kasir Toko";
  document.getElementById("recDate").textContent = formatDateTime(trx.created_at);
  document.getElementById("recSubtotal").textContent = formatRupiah(trx.subtotal);
  document.getElementById("recTax").textContent = formatRupiah(trx.tax || 0);
  document.getElementById("recDiscount").textContent = formatRupiah(trx.discount || 0);
  document.getElementById("recTotal").textContent = formatRupiah(trx.total_amount);
  document.getElementById("recMethod").textContent = trx.payment_method;
  document.getElementById("recTendered").textContent = formatRupiah(trx.cash_tendered || trx.total_amount);
  document.getElementById("recChange").textContent = formatRupiah(trx.change_due || 0);

  // Render items rows
  const itemsContainer = document.getElementById("modalReceiptItems");
  itemsContainer.innerHTML = (trx.items || []).map(item => `
    <div style="margin-bottom: 6px;">
      <div style="font-weight: 600;">${item.name}</div>
      <div style="display: flex; justify-content: space-between; font-size: 11px; color: #444;">
        <span>${item.qty} x ${formatRupiah(item.price)}</span>
        <span>${formatRupiah(item.subtotal)}</span>
      </div>
    </div>
  `).join('');

  document.getElementById("modalInvoiceDetail").classList.add("active");
};

window.closeInvoiceModal = function() {
  document.getElementById("modalInvoiceDetail").classList.remove("active");
};

/* Setup Period Filter Pills */
function setupPeriodFilters() {
  const pills = document.querySelectorAll("#reportPeriodPills .filter-pill");
  pills.forEach(pill => {
    pill.addEventListener("click", () => {
      pills.forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      activePeriod = pill.getAttribute("data-period");
      renderReportData();
      calculateProfitLoss();
    });
  });
}

/* Setup Search Input */
function setupSearchInput() {
  const input = document.getElementById("reportInvoiceSearch");
  if (input) {
    input.addEventListener("input", (e) => {
      reportSearchQuery = e.target.value;
      renderReportData();
    });
  }
}

/* CSV Export */
function setupCSVExport() {
  const btn = document.getElementById("btnExportReportCSV");
  if (btn) {
    btn.addEventListener("click", () => {
      const transactions = getTransactions();
      const headers = [
        "No Faktur", 
        "Tanggal", 
        "Kasir", 
        "Metode Pembayaran", 
        "Subtotal", 
        "PPN", 
        "Diskon", 
        "Total Bayar", 
        "Uang Diterima", 
        "Kembalian", 
        "Rincian Barang"
      ];
      
      const rows = transactions.map(t => {
        const itemsText = (t.items || []).map(i => `${i.name} (${i.qty}x${i.price})`).join(" | ");
        return [
          t.invoice,
          formatDateTime(t.created_at),
          t.user_name || "Kasir",
          t.payment_method,
          t.subtotal,
          t.tax || 0,
          t.discount || 0,
          t.total_amount,
          t.cash_tendered || t.total_amount,
          t.change_due || 0,
          itemsText
        ];
      });

      exportToCSV("laporan_rekapitulasi_penjualan", headers, rows);
    });
  }
}

/* ==========================================================================
   PROFIT & LOSS (LABA-RUGI CAFE) & PDF FINANCIAL STATEMENT EXPORT
   ========================================================================== */

window.switchReportTab = function(tab) {
  currentReportTab = tab;
  const btnTrx = document.getElementById("btnTabTrx");
  const btnPL = document.getElementById("btnTabPL");
  const secTrx = document.getElementById("sectionTransactions");
  const secPL = document.getElementById("sectionProfitLoss");
  const btnAddExp = document.getElementById("btnTambahBeban");
  const btnDownloadPdf = document.getElementById("btnDownloadPdfPL");
  const btnPrint = document.getElementById("btnReportPrint");
  const btnExportCsv = document.getElementById("btnExportReportCSV");
  const boxSearch = document.getElementById("boxSearchInvoice");

  if (tab === 'profitloss') {
    if (btnPL) btnPL.classList.add("active");
    if (btnTrx) btnTrx.classList.remove("active");
    if (secTrx) secTrx.style.display = "none";
    if (secPL) secPL.style.display = "block";
    if (btnAddExp) btnAddExp.style.display = "inline-flex";
    if (btnDownloadPdf) btnDownloadPdf.style.display = "inline-flex";
    if (btnPrint) btnPrint.style.display = "none";
    if (btnExportCsv) btnExportCsv.style.display = "none";
    if (boxSearch) boxSearch.style.display = "none";
    calculateProfitLoss();
  } else {
    if (btnTrx) btnTrx.classList.add("active");
    if (btnPL) btnPL.classList.remove("active");
    if (secTrx) secTrx.style.display = "block";
    if (secPL) secPL.style.display = "none";
    if (btnAddExp) btnAddExp.style.display = "none";
    if (btnDownloadPdf) btnDownloadPdf.style.display = "none";
    if (btnPrint) btnPrint.style.display = "inline-flex";
    if (btnExportCsv) btnExportCsv.style.display = "inline-flex";
    if (boxSearch) boxSearch.style.display = "flex";
    renderReportData();
  }
};

/* Calculate Profit & Loss (Income Statement) */
function calculateProfitLoss() {
  const rawTransactions = getTransactions();
  const products = getProducts();
  const now = new Date();

  // Filter transactions by period (hanya transaksi sah / non-void)
  let transactions = rawTransactions.filter(t => (t.status || 'Selesai') !== 'Batal');
  if (activePeriod === 'today') {
    transactions = transactions.filter(t => new Date(t.created_at).toDateString() === now.toDateString());
  } else if (activePeriod === '7days') {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);
    transactions = transactions.filter(t => new Date(t.created_at) >= sevenDaysAgo);
  } else if (activePeriod === 'month') {
    transactions = transactions.filter(t => {
      const d = new Date(t.created_at);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  }

  // 1. Gross Sales, Discounts, Net Revenue
  const grossSales = transactions.reduce((acc, t) => acc + (t.subtotal || t.total_amount || 0), 0);
  const discounts = transactions.reduce((acc, t) => acc + (t.discount || 0), 0);
  const netRevenue = Math.max(0, grossSales - discounts);

  // 2. COGS (Harga Pokok Penjualan - Memprioritaskan snapshot modal saat transaksi)
  let totalCogs = 0;
  transactions.forEach(t => {
    (t.items || []).forEach(item => {
      const prod = products.find(p => p.id === item.product_id || (p.sku && p.sku === item.sku));
      const costPrice = (item.cost_price && item.cost_price > 0) 
        ? item.cost_price 
        : (prod ? prod.cost_price : Math.round(item.price * 0.45));
      totalCogs += costPrice * (item.qty || 1);
    });
  });

  // 3. Gross Profit
  const grossProfit = netRevenue - totalCogs;
  const grossMarginPct = netRevenue > 0 ? ((grossProfit / netRevenue) * 100).toFixed(1) : "0.0";

  // 4. Expenses (Beban Operasional Cafe)
  let expenses = getExpenses();
  if (activePeriod === 'today') {
    const todayStr = now.toISOString().slice(0, 10);
    expenses = expenses.filter(e => e.date === todayStr);
  } else if (activePeriod === '7days') {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);
    expenses = expenses.filter(e => new Date(e.date) >= sevenDaysAgo);
  } else if (activePeriod === 'month') {
    const monthStr = now.toISOString().slice(0, 7);
    expenses = expenses.filter(e => (e.date || '').startsWith(monthStr));
  }

  const totalExpenses = expenses.reduce((acc, e) => acc + (parseFloat(e.amount) || 0), 0);

  // 5. Net Operating Profit
  const netProfit = grossProfit - totalExpenses;
  const netMarginPct = netRevenue > 0 ? ((netProfit / netRevenue) * 100).toFixed(1) : "0.0";

  // Update KPI Cards
  const netRevEl = document.getElementById("plNetRevenue");
  if (netRevEl) netRevEl.textContent = formatRupiah(netRevenue);
  const cogsEl = document.getElementById("plTotalCogs");
  if (cogsEl) cogsEl.textContent = formatRupiah(totalCogs);
  const gpEl = document.getElementById("plGrossProfit");
  if (gpEl) gpEl.textContent = formatRupiah(grossProfit);
  const gpPctEl = document.getElementById("plGrossMarginPct");
  if (gpPctEl) gpPctEl.textContent = `${grossMarginPct}%`;
  const npEl = document.getElementById("plNetProfit");
  if (npEl) {
    npEl.textContent = formatRupiah(netProfit);
    npEl.style.color = netProfit >= 0 ? "var(--primary)" : "var(--danger)";
  }
  const npPctEl = document.getElementById("plNetMarginPct");
  if (npPctEl) npPctEl.textContent = `${netMarginPct}%`;

  // Update Statement Table Rows
  const tGrossSales = document.getElementById("tablePlGrossSales");
  if (tGrossSales) tGrossSales.textContent = formatRupiah(grossSales);
  const tDiscount = document.getElementById("tablePlDiscount");
  if (tDiscount) tDiscount.textContent = discounts > 0 ? `(${formatRupiah(discounts)})` : "Rp 0";
  const tNetRev = document.getElementById("tablePlNetRevenue");
  if (tNetRev) tNetRev.textContent = formatRupiah(netRevenue);

  const tCogsDetail = document.getElementById("tablePlCogsDetail");
  if (tCogsDetail) tCogsDetail.textContent = formatRupiah(totalCogs);
  const tTotalCogs = document.getElementById("tablePlTotalCogs");
  if (tTotalCogs) tTotalCogs.textContent = `(${formatRupiah(totalCogs)})`;

  const tGrossMarginBadge = document.getElementById("tablePlGrossMarginBadge");
  if (tGrossMarginBadge) tGrossMarginBadge.textContent = `${grossMarginPct}%`;
  const tGrossProfit = document.getElementById("tablePlGrossProfit");
  if (tGrossProfit) tGrossProfit.textContent = formatRupiah(grossProfit);

  // Expenses rows
  const expensesBody = document.getElementById("tablePlExpensesBody");
  if (expensesBody) {
    if (expenses.length === 0) {
      expensesBody.innerHTML = `
        <tr>
          <td colspan="3" style="padding-left: 24px; color: var(--text-muted); font-style: italic;">
            Belum ada beban operasional yang dicatat pada periode ini.
          </td>
        </tr>
      `;
    } else {
      expensesBody.innerHTML = expenses.map(exp => `
        <tr>
          <td style="padding-left: 24px;">
            <div style="display: flex; align-items: center; justify-content: space-between;">
              <div>
                <strong>${exp.name}</strong> 
                <span class="badge badge-secondary" style="font-size: 9px; margin-left: 6px;">${exp.category || 'Operasional'}</span>
                ${exp.notes ? `<div style="font-size: 11px; color: var(--text-muted);">${exp.notes} &bull; ${exp.date}</div>` : `<div style="font-size: 11px; color: var(--text-muted);">${exp.date}</div>`}
              </div>
              <button class="btn btn-icon btn-secondary btn-sm" onclick="deleteExpense(${exp.id})" title="Hapus Biaya" style="color: var(--danger); padding: 4px 6px;">
                ${getPosIcon('trash', 14)}
              </button>
            </div>
          </td>
          <td style="text-align: right; color: var(--danger);">${formatRupiah(exp.amount)}</td>
          <td></td>
        </tr>
      `).join('');
    }
  }

  const tTotalExp = document.getElementById("tablePlTotalExpenses");
  if (tTotalExp) tTotalExp.textContent = `(${formatRupiah(totalExpenses)})`;
  const tNetMarginBadge = document.getElementById("tablePlNetMarginBadge");
  if (tNetMarginBadge) tNetMarginBadge.textContent = `${netMarginPct}%`;
  const tNetProfit = document.getElementById("tablePlNetProfit");
  if (tNetProfit) {
    tNetProfit.textContent = formatRupiah(netProfit);
    tNetProfit.style.color = netProfit >= 0 ? "var(--primary)" : "var(--danger)";
  }

  return { grossSales, discounts, netRevenue, totalCogs, grossProfit, grossMarginPct, expenses, totalExpenses, netProfit, netMarginPct };
}

/* Expense Modal Management */
window.openExpenseModal = function() {
  const modal = document.getElementById("modalAddExpense");
  if (!modal) return;
  const dateInput = document.getElementById("expenseDate");
  if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
  modal.classList.add("active");
};

window.closeExpenseModal = function() {
  const modal = document.getElementById("modalAddExpense");
  if (modal) modal.classList.remove("active");
};

window.saveExpenseHandler = function() {
  const name = document.getElementById("expenseName").value.trim();
  const category = document.getElementById("expenseCategory").value;
  const amount = parseFloat(document.getElementById("expenseAmount").value) || 0;
  const date = document.getElementById("expenseDate").value || new Date().toISOString().slice(0, 10);
  const notes = document.getElementById("expenseNotes").value.trim();

  if (!name || amount <= 0) {
    showToast("Nama pengeluaran dan nominal biaya wajib diisi dengan benar!", "error");
    return;
  }

  const expenses = getExpenses();
  const newId = expenses.length > 0 ? Math.max(...expenses.map(e => e.id || 0)) + 1 : 1;

  expenses.push({ id: newId, name, category, amount, date, notes });
  saveExpenses(expenses);

  showToast(`Pengeluaran "${name}" (${formatRupiah(amount)}) berhasil dicatat!`, "success");
  closeExpenseModal();
  document.getElementById("formAddExpense").reset();
  calculateProfitLoss();
};

window.deleteExpense = function(id) {
  showConfirmDialog({
    title: "Hapus Catatan Pengeluaran?",
    message: "Apakah Anda yakin ingin menghapus catatan biaya operasional ini dari laporan laba-rugi?",
    isDanger: true,
    confirmText: "Ya, Hapus",
    onConfirm: () => {
      let expenses = getExpenses();
      expenses = expenses.filter(e => e.id !== id);
      saveExpenses(expenses);
      showToast("Biaya operasional berhasil dihapus", "success");
      calculateProfitLoss();
    }
  });
};

/* Print & PDF Professional Financial Statement Export */
window.printProfitLossReport = function() {
  const pl = calculateProfitLoss();
  const user = getCurrentUser();

  const periodNames = {
    'all': 'Semua Riwayat (Akumulatif)',
    'today': 'Hari Ini (' + new Date().toLocaleDateString('id-ID', { dateStyle: 'long' }) + ')',
    '7days': '7 Hari Terakhir',
    'month': 'Bulan Ini (' + new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) + ')'
  };

  const periodLabel = periodNames[activePeriod] || 'Bulan Berjalan';
  const printPeriodEl = document.getElementById("printPlPeriodName");
  if (printPeriodEl) printPeriodEl.textContent = periodLabel;

  const printGenEl = document.getElementById("printPlGeneratedAt");
  if (printGenEl) printGenEl.textContent = formatDateTime(new Date().toISOString());

  const printAuditorEl = document.getElementById("printPlAuditor");
  if (printAuditorEl) printAuditorEl.textContent = `${user.name || 'Budi Santoso'} (${user.role || 'Admin Keuangan'})`;

  // Render print table
  const tbody = document.getElementById("printPlTableBody");
  if (tbody) {
    let expRowsHtml = '';
    if (pl.expenses.length === 0) {
      expRowsHtml = `<tr><td style="padding: 4px 16px; font-style: italic; color: #666;">- Tidak ada beban tercatat -</td><td style="text-align: right;">Rp 0</td><td></td></tr>`;
    } else {
      expRowsHtml = pl.expenses.map(e => `
        <tr>
          <td style="padding: 4px 16px;">&bull; Beban ${e.name} (${e.category})</td>
          <td style="text-align: right; padding: 4px 8px;">${formatRupiah(e.amount)}</td>
          <td></td>
        </tr>
      `).join('');
    }

    tbody.innerHTML = `
      <!-- I. PENDAPATAN -->
      <tr style="background: #eef2f7; font-weight: bold;">
        <td colspan="3" style="padding: 6px 8px;">I. PENDAPATAN OPERASIONAL</td>
      </tr>
      <tr>
        <td style="padding: 4px 16px;">Penjualan Kotor Menu Cafe (Gross Sales)</td>
        <td style="text-align: right; padding: 4px 8px;">${formatRupiah(pl.grossSales)}</td>
        <td></td>
      </tr>
      <tr>
        <td style="padding: 4px 16px;">Potongan Diskon Promosi (-)</td>
        <td style="text-align: right; padding: 4px 8px;">${pl.discounts > 0 ? `(${formatRupiah(pl.discounts)})` : 'Rp 0'}</td>
        <td></td>
      </tr>
      <tr style="border-top: 1px dashed #999; font-weight: bold;">
        <td style="padding: 6px 8px;">TOTAL PENJUALAN BERSIH (NET REVENUE)</td>
        <td></td>
        <td style="text-align: right; padding: 6px 8px;">${formatRupiah(pl.netRevenue)}</td>
      </tr>

      <!-- II. HPP -->
      <tr style="background: #eef2f7; font-weight: bold;">
        <td colspan="3" style="padding: 6px 8px;">II. HARGA POKOK PENJUALAN (HPP / COGS)</td>
      </tr>
      <tr>
        <td style="padding: 4px 16px;">Biaya Bahan Baku Menu Terjual</td>
        <td style="text-align: right; padding: 4px 8px;">${formatRupiah(pl.totalCogs)}</td>
        <td></td>
      </tr>
      <tr style="border-top: 1px dashed #999; font-weight: bold;">
        <td style="padding: 6px 8px;">TOTAL BEBAN POKOK PENJUALAN</td>
        <td></td>
        <td style="text-align: right; padding: 6px 8px;">(${formatRupiah(pl.totalCogs)})</td>
      </tr>

      <!-- LABA KOTOR -->
      <tr style="border-top: 2px solid #000; border-bottom: 2px solid #000; background: #fafafa; font-weight: bold; font-size: 12px;">
        <td style="padding: 6px 8px;">LABA KOTOR (GROSS PROFIT - Margin ${pl.grossMarginPct}%)</td>
        <td></td>
        <td style="text-align: right; padding: 6px 8px;">${formatRupiah(pl.grossProfit)}</td>
      </tr>

      <!-- III. BEBAN OPERASIONAL -->
      <tr style="background: #eef2f7; font-weight: bold;">
        <td colspan="3" style="padding: 6px 8px;">III. BEBAN OPERASIONAL CAFE</td>
      </tr>
      ${expRowsHtml}
      <tr style="border-top: 1px dashed #999; font-weight: bold;">
        <td style="padding: 6px 8px;">TOTAL BEBAN OPERASIONAL</td>
        <td></td>
        <td style="text-align: right; padding: 6px 8px;">(${formatRupiah(pl.totalExpenses)})</td>
      </tr>

      <!-- LABA BERSIH -->
      <tr style="border-top: 2px solid #000; border-bottom: 3px double #000; background: #e6f4ea; font-weight: 900; font-size: 13px;">
        <td style="padding: 8px;">LABA BERSIH USAHA (NET OPERATING PROFIT - Margin ${pl.netMarginPct}%)</td>
        <td></td>
        <td style="text-align: right; padding: 8px;">${formatRupiah(pl.netProfit)}</td>
      </tr>
    `;
  }

  // Show print area and call print
  const printArea = document.getElementById("printableProfitLossArea");
  if (printArea) {
    printArea.style.display = "block";
    showToast("Membuka dialog cetak PDF... Pilih 'Save as PDF' / 'Simpan sebagai PDF'", "info");
    setTimeout(() => {
      window.print();
      printArea.style.display = "none";
    }, 250);
  }
};

