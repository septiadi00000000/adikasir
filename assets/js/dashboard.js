/* ==========================================================================
   DASHBOARD.JS - Client-side Analytics & Dashboard Logic
   ========================================================================== */

let salesChartInstance = null;
let dashboardFilter = 'all';

document.addEventListener("DOMContentLoaded", async () => {
  if (typeof ajaxGetTransactions === 'function' && window.location.protocol.startsWith('http')) {
    try {
      await ajaxGetTransactions();
      await ajaxGetProducts();
    } catch (e) {}
  }
  renderDashboardRoleProfile();
  renderDashboardMetrics();
  initSalesTrendChart();
  renderTopProducts();
  renderRecentTransactions();
  setupFilterPills();
  setupDashboardSearch();
  setupExportSummary();
});

/* Sync right-panel operator card with current user role */
function renderDashboardRoleProfile() {
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : { name: "Admin Operasional", role: "Admin" };
  const isKasir = typeof isKasirUser === "function" ? isKasirUser(user) : !(user && String(user.role || "").toLowerCase().includes("admin"));

  const avatarEl = document.getElementById("dashOperatorAvatar");
  const nameEl = document.getElementById("dashOperatorName");
  const subEl = document.getElementById("dashOperatorSub");
  const badgeEl = document.getElementById("dashOperatorBadge");
  const termLabelEl = document.getElementById("dashTerminalLabel");
  const termValEl = document.getElementById("dashTerminalValue");

  if (avatarEl) {
    avatarEl.textContent = user.name ? user.name.slice(0, 2).toUpperCase() : (isKasir ? "KS" : "AD");
  }
  if (nameEl) {
    nameEl.textContent = user.name || (isKasir ? "Kasir" : "Admin Operasional");
  }
  if (subEl) {
    subEl.textContent = isKasir
      ? `${user.role || "Kasir"} • ${user.shift || "Barista POS-01"}`
      : `${user.role || "Admin"} • Manajemen Inventaris & Laporan`;
  }
  if (badgeEl) {
    badgeEl.textContent = isKasir ? "● Shift Berjalan" : "● Mode Back-Office";
  }
  if (termLabelEl) {
    termLabelEl.textContent = isKasir ? "Terminal:" : "Akses Panel:";
  }
  if (termValEl) {
    termValEl.textContent = isKasir ? "POS-01 (Utama)" : "Inventaris & Analitik";
  }
}

/* Calculate and populate metric cards */
function renderDashboardMetrics() {
  const rawTrx = getTransactions();
  // Hanya hitung transaksi sah (tidak dibatalkan / void)
  const transactions = rawTrx.filter(t => (t.status || 'Selesai') !== 'Batal');
  const products = getProducts();

  // 1. Total Revenue
  const totalRevenue = transactions.reduce((acc, trx) => acc + (trx.total_amount || 0), 0);
  const totalTrxCount = transactions.length;

  // 2. Items Sold
  let totalItemsSold = 0;
  transactions.forEach(trx => {
    if (Array.isArray(trx.items)) {
      trx.items.forEach(item => {
        totalItemsSold += (item.qty || 0);
      });
    }
  });

  // 3. Stock Health
  let safeCount = 0;
  let warningCount = 0;
  let outCount = 0;

  products.forEach(p => {
    if (p.stock <= 0) {
      outCount++;
    } else if (p.stock <= p.min_stock) {
      warningCount++;
    } else {
      safeCount++;
    }
  });

  // Update DOM metrics
  const revEl = document.getElementById("valTotalRevenue");
  if (revEl) revEl.textContent = formatRupiah(totalRevenue);

  const trxEl = document.getElementById("valTotalTrx");
  if (trxEl) trxEl.textContent = `${formatNumber(totalTrxCount)} Trx`;

  const soldEl = document.getElementById("valItemsSold");
  if (soldEl) soldEl.textContent = `${formatNumber(totalItemsSold)} Pcs`;

  const stockEl = document.getElementById("valCriticalStock");
  if (stockEl) stockEl.textContent = `${warningCount + outCount} Item`;

  const stockSafeEl = document.getElementById("statStockSafe");
  if (stockSafeEl) stockSafeEl.textContent = `${safeCount} Produk`;

  const stockWarnEl = document.getElementById("statStockWarning");
  if (stockWarnEl) stockWarnEl.textContent = `${warningCount} Produk`;

  const stockOutEl = document.getElementById("statStockOut");
  if (stockOutEl) stockOutEl.textContent = `${outCount} Produk`;

  // Update Right Panel Shift Stats
  let cashSum = 0;
  let nonCashSum = 0;
  transactions.forEach(trx => {
    if (trx.payment_method === 'TUNAI') {
      cashSum += trx.total_amount;
    } else {
      nonCashSum += trx.total_amount;
    }
  });

  const shiftOmzetEl = document.getElementById("shiftOmzetVal");
  if (shiftOmzetEl) shiftOmzetEl.textContent = formatRupiah(totalRevenue);

  const shiftCashEl = document.getElementById("shiftCashVal");
  if (shiftCashEl) shiftCashEl.textContent = formatRupiah(cashSum);

  const shiftNonCashEl = document.getElementById("shiftNonCashVal");
  if (shiftNonCashEl) shiftNonCashEl.textContent = formatRupiah(nonCashSum);

  // Update sub-header badge counts
  const countAll = document.getElementById("countAllTrx");
  if (countAll) countAll.textContent = totalTrxCount;

  const countCash = document.getElementById("countCashTrx");
  if (countCash) countCash.textContent = transactions.filter(t => t.payment_method === 'TUNAI').length;

  const countQris = document.getElementById("countQrisTrx");
  if (countQris) countQris.textContent = transactions.filter(t => t.payment_method === 'QRIS').length;

  const countDebit = document.getElementById("countDebitTrx");
  if (countDebit) countDebit.textContent = transactions.filter(t => t.payment_method === 'DEBIT').length;
}

/* Render Top Selling Products (Matches User Reference Image 2) */
function renderTopProducts() {
  const container = document.getElementById("topProductsList");
  if (!container) return;

  const transactions = getTransactions();
  const salesMap = {};

  transactions.forEach(trx => {
    (trx.items || []).forEach(item => {
      const name = item.name || 'Menu';
      salesMap[name] = (salesMap[name] || 0) + (item.qty || 1);
    });
  });

  // Default fallback if no transaction items
  if (Object.keys(salesMap).length === 0) {
    salesMap["Caffe Latte"] = 32;
    salesMap["Espresso"] = 25;
    salesMap["Matcha Latte"] = 18;
    salesMap["Caramel Macchiato"] = 14;
  }

  const sorted = Object.entries(salesMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const rankStyles = [
    'background: rgba(245, 158, 11, 0.16); color: #B45309;',
    'background: rgba(148, 163, 184, 0.22); color: #475569;',
    'background: rgba(217, 119, 6, 0.15); color: #9A3412;',
    'background: var(--primary-light); color: var(--primary);'
  ];

  container.innerHTML = sorted.map(([name, qty], idx) => {
    const badgeStyle = rankStyles[idx] || rankStyles[3];
    return `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 7px 10px; border-radius: var(--radius-sm); background: var(--bg-surface-muted);">
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="width: 22px; height: 22px; border-radius: 6px; font-size: 11px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; ${badgeStyle}">${idx + 1}</span>
          <span style="font-weight: 600; font-size: 13px; color: var(--text-primary);">${name}</span>
        </div>
        <strong style="font-size: 12px; color: var(--primary);">${qty} cup</strong>
      </div>
    `;
  }).join('');
}

/* Initialize 7-Day Revenue Trend Chart with Chart.js */
function initSalesTrendChart() {
  const chartCanvas = document.getElementById("salesTrendChart");
  if (!chartCanvas) return;

  const transactions = getTransactions();

  // Generate 7 days labels (Day -6 to Day 0)
  const days = [];
  const dailyTotals = [0, 0, 0, 0, 0, 0, 0];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayName = d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" });
    days.push(dayName);
  }

  // Aggregate revenue by date
  transactions.forEach(trx => {
    const trxDate = new Date(trx.created_at);
    const now = new Date();
    const diffTime = Math.abs(now.setHours(0,0,0,0) - new Date(trxDate).setHours(0,0,0,0));
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 0 && diffDays <= 6) {
      const idx = 6 - diffDays;
      if (idx >= 0 && idx < 7) {
        dailyTotals[idx] += (trx.total_amount || 0);
      }
    }
  });

  const ctx = chartCanvas.getContext("2d");

  // Create smooth Deep Indigo gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, 240);
  gradient.addColorStop(0, "rgba(99, 102, 241, 0.35)");
  gradient.addColorStop(1, "rgba(99, 102, 241, 0.0)");

  if (salesChartInstance) {
    salesChartInstance.destroy();
  }

  salesChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: days,
      datasets: [{
        label: 'Omzet Harian (Rp)',
        data: dailyTotals,
        borderColor: '#6366F1',
        borderWidth: 3,
        backgroundColor: gradient,
        fill: true,
        tension: 0.35,
        pointBackgroundColor: '#6366F1',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#0F172A',
          titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: '700' },
          bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
          padding: 10,
          displayColors: false,
          callbacks: {
            label: function(context) {
              return `Omzet: ${formatRupiah(context.raw)}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false,
            drawBorder: false
          },
          ticks: {
            font: { family: 'Plus Jakarta Sans', size: 11 },
            color: '#64748B'
          }
        },
        y: {
          grid: {
            color: '#E2E8F0',
            drawBorder: false
          },
          ticks: {
            font: { family: 'Plus Jakarta Sans', size: 11 },
            color: '#64748B',
            callback: function(value) {
              if (value >= 1000000) return (value / 1000000) + 'jt';
              if (value >= 1000) return (value / 1000) + 'rb';
              return value;
            }
          }
        }
      }
    }
  });
}

/* Render Recent Transactions Feed (5 Transaksi Terkini) */
function renderRecentTransactions(searchTerm = '') {
  const tbody = document.getElementById("recentTrxTbody");
  if (!tbody) return;

  let transactions = getTransactions();

  // Filter by method if not 'all'
  if (dashboardFilter !== 'all') {
    transactions = transactions.filter(t => t.payment_method === dashboardFilter);
  }

  // Filter by search query
  if (searchTerm.trim() !== '') {
    const q = searchTerm.toLowerCase();
    transactions = transactions.filter(t => 
      t.invoice.toLowerCase().includes(q) ||
      (t.user_name && t.user_name.toLowerCase().includes(q)) ||
      (t.customer_name && t.customer_name.toLowerCase().includes(q))
    );
  }

  // Sort descending by time
  transactions.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  if (transactions.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 32px; color: var(--text-muted);">
          Tidak ada transaksi yang cocok dengan filter.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = transactions.slice(0, 5).map(trx => {
    const itemsSummary = (trx.items || []).map(i => `${i.qty}x ${i.name}`).join(', ');
    const isDineIn = (trx.order_type || '').toLowerCase() === 'dine-in' || (trx.order_type || '').toLowerCase() === 'makan di tempat';
    const orderBadge = isDineIn 
      ? `<span class="badge-order-type badge-dinein">Makan di Tempat</span>`
      : `<span class="badge-order-type badge-takeaway">Bungkus</span>`;
    const tableBadge = (trx.table_number && trx.table_number !== '-') ? `<span style="font-weight: 700; color: var(--primary); margin-left: 4px;">• ${trx.table_number}</span>` : '';

    return `
      <tr>
        <td>
          <a href="riwayat-transaksi.html" style="font-weight: 700; color: var(--primary); font-family: monospace; font-size: 13px;">${trx.invoice}</a>
        </td>
        <td style="white-space: nowrap; font-size: 12px; color: var(--text-secondary);">
          ${formatDateTime(trx.created_at)}
        </td>
        <td>
          <div style="font-weight: 600; color: var(--text-primary);">${trx.customer_name || 'Pelanggan Umum'}</div>
          <small style="color: var(--text-muted); font-size: 10px;">Kasir: ${trx.user_name || 'Kasir'}</small>
        </td>
        <td>
          ${orderBadge} ${tableBadge}
        </td>
        <td style="max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px;" title="${itemsSummary}">
          ${itemsSummary || '-'}
        </td>
        <td>
          <strong style="color: var(--text-primary);">${formatRupiah(trx.total_amount)}</strong>
        </td>
        <td>
          <span class="badge badge-success">Selesai</span>
        </td>
      </tr>
    `;
  }).join('');
}

/* Setup filter pills event listeners */
function setupFilterPills() {
  const pills = document.querySelectorAll("#filterStatusGroup .filter-pill");
  pills.forEach(pill => {
    pill.addEventListener("click", () => {
      pills.forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      dashboardFilter = pill.getAttribute("data-filter");
      renderRecentTransactions(document.getElementById("dashboardSearch")?.value || '');
    });
  });
}

/* Setup Search Input */
function setupDashboardSearch() {
  const searchInput = document.getElementById("dashboardSearch");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      renderRecentTransactions(e.target.value);
    });
  }
}

/* Export Summary Data to CSV */
function setupExportSummary() {
  const btn = document.getElementById("btnExportSummary");
  if (btn) {
    btn.addEventListener("click", () => {
      const transactions = getTransactions();
      const headers = ["No Faktur", "Tanggal Waktu", "Kasir", "Metode Bayar", "Subtotal", "Pajak", "Diskon", "Total Bayar"];
      const rows = transactions.map(t => [
        t.invoice,
        formatDateTime(t.created_at),
        t.user_name || "Kasir",
        t.payment_method,
        t.subtotal,
        t.tax || 0,
        t.discount || 0,
        t.total_amount
      ]);
      exportToCSV("ringkasan_transaksi_pos", headers, rows);
    });
  }
}

/* Reset Database Confirm */
function resetPosDataConfirm() {
  showConfirmDialog({
    title: "Reset Database Contoh?",
    message: "Tindakan ini akan mengembalikan data produk dan transaksi ke kondisi default awal (seeder). Apakah Anda yakin?",
    isDanger: true,
    confirmText: "Ya, Reset",
    onConfirm: () => {
      localStorage.removeItem(POS_KEYS.PRODUCTS);
      localStorage.removeItem(POS_KEYS.TRANSACTIONS);
      localStorage.removeItem(POS_KEYS.CATEGORIES);
      initPosDatabase();
      renderDashboardMetrics();
      initSalesTrendChart();
      renderRecentTransactions();
      showToast("Data contoh berhasil di-reset!", "success");
    }
  });
}
