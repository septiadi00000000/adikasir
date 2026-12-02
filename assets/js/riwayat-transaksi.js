/* ==========================================================================
   RIWAYAT-TRANSAKSI.JS - Dedicated Transaction History & Invoice Records
   ========================================================================== */

let trxFilterState = {
  dateFrom: '',
  dateTo: '',
  status: 'ALL',
  orderType: 'ALL',
  paymentMethod: 'ALL',
  searchQuery: ''
};

document.addEventListener("DOMContentLoaded", () => {
  initTransactionHistoryPage();
});

async function initTransactionHistoryPage() {
  setupFilterInputs();
  if (typeof ajaxGetTransactions === 'function' && window.location.protocol.startsWith('http')) {
    try {
      await ajaxGetTransactions();
    } catch (e) {}
  }
  renderTransactionHistory();
}

/* Setup Event Listeners on Filters */
function setupFilterInputs() {
  const searchInput = document.getElementById("filterSearchInput");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      trxFilterState.searchQuery = e.target.value.trim().toLowerCase();
      renderTransactionHistory();
    });
  }

  // Pre-fill today date or clear
  const dateFrom = document.getElementById("filterDateFrom");
  const dateTo = document.getElementById("filterDateTo");
  if (dateFrom && dateTo) {
    // Leave blank by default so it shows all records initially
    dateFrom.addEventListener("change", (e) => {
      trxFilterState.dateFrom = e.target.value;
    });
    dateTo.addEventListener("change", (e) => {
      trxFilterState.dateTo = e.target.value;
    });
  }

  const statusSelect = document.getElementById("filterStatus");
  if (statusSelect) {
    statusSelect.addEventListener("change", (e) => {
      trxFilterState.status = e.target.value;
    });
  }

  const typeSelect = document.getElementById("filterOrderType");
  if (typeSelect) {
    typeSelect.addEventListener("change", (e) => {
      trxFilterState.orderType = e.target.value;
    });
  }

  const paySelect = document.getElementById("filterPaymentMethod");
  if (paySelect) {
    paySelect.addEventListener("change", (e) => {
      trxFilterState.paymentMethod = e.target.value;
    });
  }
}

function applyTransactionFilters() {
  const dFrom = document.getElementById("filterDateFrom")?.value || '';
  const dTo = document.getElementById("filterDateTo")?.value || '';
  const status = document.getElementById("filterStatus")?.value || 'ALL';
  const orderType = document.getElementById("filterOrderType")?.value || 'ALL';
  const payMethod = document.getElementById("filterPaymentMethod")?.value || 'ALL';
  const q = document.getElementById("filterSearchInput")?.value.trim().toLowerCase() || '';

  trxFilterState = {
    dateFrom: dFrom,
    dateTo: dTo,
    status: status,
    orderType: orderType,
    paymentMethod: payMethod,
    searchQuery: q
  };

  renderTransactionHistory();
  showToast("Filter riwayat transaksi diterapkan!", "info");
}

function resetTransactionFilters() {
  trxFilterState = {
    dateFrom: '',
    dateTo: '',
    status: 'ALL',
    orderType: 'ALL',
    paymentMethod: 'ALL',
    searchQuery: ''
  };

  const dFrom = document.getElementById("filterDateFrom");
  const dTo = document.getElementById("filterDateTo");
  const status = document.getElementById("filterStatus");
  const orderType = document.getElementById("filterOrderType");
  const payMethod = document.getElementById("filterPaymentMethod");
  const q = document.getElementById("filterSearchInput");

  if (dFrom) dFrom.value = '';
  if (dTo) dTo.value = '';
  if (status) status.value = 'ALL';
  if (orderType) orderType.value = 'ALL';
  if (payMethod) payMethod.value = 'ALL';
  if (q) q.value = '';

  renderTransactionHistory();
  showToast("Filter direset ke tampilan default", "info");
}

/* Render History Data & Calculate 4 Top Summary Cards */
function renderTransactionHistory() {
  const transactions = getTransactions();
  const tbody = document.getElementById("transactionTableBody");
  const countEl = document.getElementById("filteredRowCount");

  // 1. Calculate Top 4 Overall Statistics
  const totalTrxCount = transactions.length;
  const completedTrx = transactions.filter(t => (t.status || 'Selesai') === 'Selesai');
  const pendingTrx = transactions.filter(t => (t.status || 'Selesai') === 'Pending');
  const totalRevenue = completedTrx.reduce((acc, t) => acc + (t.total_amount || 0), 0);
  const avgRevenue = completedTrx.length > 0 ? Math.round(totalRevenue / completedTrx.length) : 0;

  const statCount = document.getElementById("statTotalTrxCount");
  const statRev = document.getElementById("statTotalRevenue");
  const statAvg = document.getElementById("statAvgRevenue");
  const statDone = document.getElementById("statCompletedCount");
  const statPendSub = document.getElementById("statPendingCountSub");

  if (statCount) statCount.textContent = totalTrxCount;
  if (statRev) statRev.textContent = formatRupiah(totalRevenue);
  if (statAvg) statAvg.textContent = formatRupiah(avgRevenue);
  if (statDone) statDone.textContent = `${completedTrx.length} Nota`;
  if (statPendSub) statPendSub.textContent = `${pendingTrx.length} Pending / Menunggu`;

  if (!tbody) return;

  // 2. Filter Transactions
  let filtered = [...transactions];

  // Filter Date Range
  if (trxFilterState.dateFrom) {
    const fromTime = new Date(trxFilterState.dateFrom + "T00:00:00").getTime();
    filtered = filtered.filter(t => new Date(t.created_at).getTime() >= fromTime);
  }
  if (trxFilterState.dateTo) {
    const toTime = new Date(trxFilterState.dateTo + "T23:59:59").getTime();
    filtered = filtered.filter(t => new Date(t.created_at).getTime() <= toTime);
  }

  // Filter Status
  if (trxFilterState.status !== 'ALL') {
    filtered = filtered.filter(t => (t.status || 'Selesai') === trxFilterState.status);
  }

  // Filter Order Type (Dine In vs Takeaway)
  if (trxFilterState.orderType !== 'ALL') {
    filtered = filtered.filter(t => (t.order_type || 'Dine In') === trxFilterState.orderType);
  }

  // Filter Payment Method
  if (trxFilterState.paymentMethod !== 'ALL') {
    filtered = filtered.filter(t => (t.payment_method || 'TUNAI').toUpperCase() === trxFilterState.paymentMethod);
  }

  // Filter Search Query
  if (trxFilterState.searchQuery) {
    const q = trxFilterState.searchQuery;
    filtered = filtered.filter(t => {
      const inv = (t.invoice || '').toLowerCase();
      const user = (t.user_name || '').toLowerCase();
      const cust = (t.customer_name || '').toLowerCase();
      const tbl = (t.table_number || '').toLowerCase();
      return inv.includes(q) || user.includes(q) || cust.includes(q) || tbl.includes(q);
    });
  }

  // Sort Descending by Date
  filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  if (countEl) countEl.textContent = filtered.length;

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10" style="text-align: center; padding: 48px; color: var(--text-muted);">
          <div style="margin-bottom: 10px; color: var(--text-muted);">${getPosIcon('search', 32, 1.5)}</div>
          <div style="font-size: 14px; font-weight: 700; color: var(--text-primary);">Tidak ada transaksi yang cocok</div>
          <div style="font-size: 12px; margin-top: 4px;">Coba ubah tanggal, status, atau kata kunci pencarian Anda</div>
        </td>
      </tr>
    `;
    return;
  }

  // 3. Render Table Rows
  tbody.innerHTML = filtered.map(t => {
    const dateFormatted = formatDateTime(t.created_at);
    const orderType = t.order_type || 'Dine In';
    const isDineIn = orderType === 'Dine In';
    const tableNum = t.table_number || '-';
    const status = t.status || 'Selesai';

    let statusBadgeClass = 'badge-trx-success';
    if (status === 'Pending') statusBadgeClass = 'badge-trx-pending';
    if (status === 'Batal') statusBadgeClass = 'badge-trx-cancelled';

    // Summary of items
    const itemsSummary = Array.isArray(t.items) 
      ? t.items.map(i => `${i.qty}x ${i.name}`).join(', ') 
      : 'Menu pesanan';

    return `
      <tr>
        <td style="font-weight: 700; color: var(--primary);">
          ${t.invoice}
        </td>
        <td style="font-size: 12px; color: var(--text-secondary);">
          ${dateFormatted}
        </td>
        <td>
          <div style="font-weight: 700; font-size: 12.5px; color: var(--text-primary);">${t.customer_name || 'Pelanggan Umum'}</div>
          <div style="font-size: 11px; color: var(--text-muted);">Kasir: ${t.user_name || 'Barista'}</div>
        </td>
        <td>
          <span class="badge-order-type ${isDineIn ? 'badge-dinein' : 'badge-takeaway'}">
            ${isDineIn ? getPosIcon('utensils', 12) : getPosIcon('bag', 12)}
            ${isDineIn ? 'Makan di Tempat' : 'Bungkus'}
          </span>
        </td>
        <td>
          <span style="font-weight: 700; font-size: 12px; color: var(--text-primary); background: var(--bg-surface-muted); padding: 3px 8px; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle);">
            ${tableNum}
          </span>
        </td>
        <td style="font-size: 12px; color: var(--text-secondary); max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${itemsSummary}">
          ${itemsSummary}
        </td>
        <td style="text-align: right; font-weight: 800; font-size: 13.5px; color: var(--text-primary);">
          ${formatRupiah(t.total_amount || 0)}
        </td>
        <td style="text-align: center;">
          <span class="badge" style="font-size: 11px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
            ${t.payment_method === 'QRIS' ? `${getPosIcon('qris', 12)} QRIS` : (t.payment_method === 'DEBIT' ? `${getPosIcon('card', 12)} Debit` : `${getPosIcon('banknote', 12)} Tunai`)}
          </span>
        </td>
        <td style="text-align: center;">
          <span class="badge-trx-status ${statusBadgeClass}">
            ${status}
          </span>
        </td>
        <td style="text-align: center;">
          <div style="display: inline-flex; gap: 6px; align-items: center;">
            <button type="button" class="btn btn-icon btn-secondary btn-sm" onclick="showTransactionDetail(${t.id})" title="Lihat Detail Nota">
              ${getPosIcon('eye', 14)}
            </button>
            <button type="button" class="btn btn-icon btn-secondary btn-sm" onclick="printReceiptFromHistory(${t.id})" title="Cetak Ulang Struk">
              ${getPosIcon('printer', 14)}
            </button>
            ${status !== 'Batal' ? `
              <button type="button" class="btn btn-icon btn-secondary btn-sm" onclick="openVoidModal(${t.id})" style="color: var(--danger);" title="Batalkan / VOID Faktur">
                ${getPosIcon('ban', 14)}
              </button>
            ` : `
              <span title="Dibatalkan: ${t.void_reason || 'Void'}" style="color: var(--danger); display: inline-flex; align-items: center; cursor: help;">${getPosIcon('x', 14, 2.5)}</span>
            `}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/* Format Date Time Utility */
function formatDateTime(isoString) {
  if (!isoString) return "-";
  const date = new Date(isoString);
  const pad = (n) => String(n).padStart(2, '0');
  const d = pad(date.getDate());
  const m = pad(date.getMonth() + 1);
  const y = date.getFullYear();
  const h = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `${d}/${m}/${y} ${h}:${min}`;
}

/* Show Detail Modal */
window.showTransactionDetail = function(trxId) {
  const transactions = getTransactions();
  const trx = transactions.find(t => t.id == trxId);
  if (!trx) return;

  const modal = document.getElementById("modalTrxDetail");
  const modalBody = document.getElementById("modalDetailBody");
  const printBtn = document.getElementById("btnModalPrintDetail");

  if (printBtn) {
    printBtn.onclick = () => {
      closeTrxDetailModal();
      printReceiptFromHistory(trx.id);
    };
  }

  const itemsListHtml = (trx.items || []).map(i => `
    <div style="display: flex; justify-content: space-between; font-size: 13px; padding: 6px 0; border-bottom: 1px dashed var(--border-subtle);">
      <div>
        <strong>${i.name}</strong>
        <div style="font-size: 11px; color: var(--text-muted);">${formatRupiah(i.price)} x ${i.qty}</div>
      </div>
      <div style="font-weight: 700;">${formatRupiah(i.subtotal || (i.price * i.qty))}</div>
    </div>
  `).join('');

  modalBody.innerHTML = `
    ${trx.status === 'Batal' ? `
      <div style="background: #FEF2F2; border: 1px solid #FCA5A5; color: #991B1B; padding: 10px 14px; border-radius: var(--radius-md); font-size: 12px; margin-bottom: 14px;">
        <strong>STATUS: FAKTUR TELAH DIBATALKAN (VOID)</strong><br>
        Alasan: ${trx.void_reason || 'Permintaan Pelanggan'} ${trx.voided_at ? `(${formatDateTime(trx.voided_at)})` : ''}
      </div>
    ` : ''}

    <!-- Header Meta -->
    <div style="background: var(--bg-surface-muted); padding: 14px; border-radius: var(--radius-md); border: 1px solid var(--border-subtle); margin-bottom: 16px;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span style="font-size: 15px; font-weight: 800; color: var(--primary);">${trx.invoice}</span>
        <span class="badge-order-type ${trx.order_type === 'Takeaway' ? 'badge-takeaway' : 'badge-dinein'}">
          ${trx.order_type === 'Takeaway' ? `${getPosIcon('bag', 12)} Takeaway` : `${getPosIcon('utensils', 12)} Dine In`}
        </span>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; font-size: 12px; color: var(--text-secondary);">
        <div>Waktu: <strong>${formatDateTime(trx.created_at)}</strong></div>
        <div>Meja: <strong>${trx.table_number || '-'}</strong></div>
        <div>Pelanggan: <strong>${trx.customer_name || 'Pelanggan Umum'}</strong></div>
        <div>Petugas Kasir: <strong>${trx.user_name || 'Barista'}</strong></div>
      </div>
    </div>

    <!-- Items List -->
    <div style="margin-bottom: 16px;">
      <div style="font-size: 12px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-bottom: 8px;">Daftar Pesanan Menu</div>
      ${itemsListHtml}
    </div>

    <!-- Totals Calculation -->
    <div style="background: var(--bg-surface-muted); padding: 12px 16px; border-radius: var(--radius-md); font-size: 13px; display: flex; flex-direction: column; gap: 6px;">
      <div style="display: flex; justify-content: space-between;">
        <span style="color: var(--text-muted);">Subtotal Menu</span>
        <span>${formatRupiah(trx.subtotal || 0)}</span>
      </div>
      <div style="display: flex; justify-content: space-between;">
        <span style="color: var(--text-muted);">Pajak Resto (PB1 10%)</span>
        <span>${formatRupiah(trx.tax || 0)}</span>
      </div>
      ${trx.discount > 0 ? `
      <div style="display: flex; justify-content: space-between; color: var(--success);">
        <span>Potongan Diskon</span>
        <span>-${formatRupiah(trx.discount)}</span>
      </div>` : ''}
      <div style="display: flex; justify-content: space-between; font-weight: 800; font-size: 15px; border-top: 1px solid var(--border-subtle); padding-top: 6px; color: var(--primary);">
        <span>Total Bayar</span>
        <span>${formatRupiah(trx.total_amount || 0)}</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--text-muted); border-top: 1px dashed var(--border-subtle); padding-top: 6px;">
        <span>Metode Pembayaran</span>
        <span style="font-weight: 700; color: var(--text-primary);">${trx.payment_method}</span>
      </div>
      ${trx.payment_method === 'TUNAI' ? `
      <div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--text-muted);">
        <span>Tunai Diterima / Kembalian</span>
        <span>${formatRupiah(trx.cash_tendered || trx.total_amount)} / ${formatRupiah(trx.change_due || 0)}</span>
      </div>` : ''}
    </div>
  `;

  modal.classList.add("active");
};

window.closeTrxDetailModal = function() {
  document.getElementById("modalTrxDetail")?.classList.remove("active");
};

/* Print Receipt From History */
window.printReceiptFromHistory = function(trxId) {
  const transactions = getTransactions();
  const trx = transactions.find(t => t.id == trxId);
  if (!trx) return;

  const modal = document.getElementById("modalReceiptPrint");
  const container = document.getElementById("receiptPrintContainer");
  if (!container) return;

  const itemsRows = (trx.items || []).map(i => `
    <div style="display: flex; justify-content: space-between;">
      <span>${i.name}</span>
      <span>${formatRupiah(i.price * i.qty)}</span>
    </div>
    <div style="font-size: 10px; color: #555; margin-bottom: 4px;">
      ${i.qty} x ${formatRupiah(i.price)}
    </div>
  `).join('');

  container.innerHTML = `
    <div style="text-align: center; margin-bottom: 10px;">
      <div style="font-weight: 800; font-size: 15px; letter-spacing: 1px;">ZETTCOFFEE SHOP</div>
      <div style="font-size: 10px;">Specialty Coffee, Roastery & Bakery</div>
      <div style="font-size: 10px;">Jl. Senopati No. 45, Jakarta Selatan</div>
      <div style="font-size: 10px;">Telp: 021-7890123 • Wi-Fi: ZettCoffee_VIP</div>
      <div style="border-top: 1px dashed #000; margin-top: 8px;"></div>
    </div>

    <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 2px;">
      <span>Faktur: ${trx.invoice}</span>
      <span>${trx.order_type || 'Dine In'}</span>
    </div>
    <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 2px;">
      <span>Waktu: ${formatDateTime(trx.created_at)}</span>
      <span>Meja: ${trx.table_number || '-'}</span>
    </div>
    <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 8px;">
      <span>Kasir: ${trx.user_name || 'Barista'}</span>
      <span>Cust: ${trx.customer_name || 'Umum'}</span>
    </div>
    <div style="border-top: 1px dashed #000; margin-bottom: 8px;"></div>

    <!-- Items -->
    ${itemsRows}
    <div style="border-top: 1px dashed #000; margin-top: 6px; margin-bottom: 6px;"></div>

    <!-- Totals -->
    <div style="display: flex; justify-content: space-between; font-size: 11px;">
      <span>Subtotal</span>
      <span>${formatRupiah(trx.subtotal || 0)}</span>
    </div>
    <div style="display: flex; justify-content: space-between; font-size: 11px;">
      <span>PB1 (11%)</span>
      <span>${formatRupiah(trx.tax || 0)}</span>
    </div>
    ${trx.discount > 0 ? `
    <div style="display: flex; justify-content: space-between; font-size: 11px;">
      <span>Diskon</span>
      <span>-${formatRupiah(trx.discount)}</span>
    </div>` : ''}
    <div style="display: flex; justify-content: space-between; font-weight: 800; font-size: 13px; margin-top: 4px; border-top: 1px solid #000; padding-top: 4px;">
      <span>TOTAL</span>
      <span>${formatRupiah(trx.total_amount || 0)}</span>
    </div>

    <div style="border-top: 1px dashed #000; margin-top: 6px; margin-bottom: 6px;"></div>
    <div style="display: flex; justify-content: space-between; font-size: 11px;">
      <span>Pembayaran (${trx.payment_method})</span>
      <span>${formatRupiah(trx.cash_tendered || trx.total_amount)}</span>
    </div>
    ${trx.payment_method === 'TUNAI' ? `
    <div style="display: flex; justify-content: space-between; font-size: 11px;">
      <span>Kembalian</span>
      <span>${formatRupiah(trx.change_due || 0)}</span>
    </div>` : ''}

    <div style="text-align: center; margin-top: 14px; font-size: 10px;">
      <div>*** TERIMA KASIH ATAS KUNJUNGAN ANDA ***</div>
      <div style="margin-top: 2px;">Follow Instagram: @zettcoffee.official</div>
    </div>
  `;

  modal.classList.add("active");
};

window.closeReceiptPrintModal = function() {
  document.getElementById("modalReceiptPrint")?.classList.remove("active");
};

window.printThermalContent = function() {
  window.print();
};

/* Export CSV */
window.exportTransactionHistoryCSV = function() {
  const transactions = getTransactions();
  const headers = [
    "No Faktur",
    "Tanggal Waktu",
    "Pelanggan",
    "Kasir",
    "Jenis Pesanan",
    "Meja",
    "Rincian Menu",
    "Total Penjualan",
    "Metode Pembayaran",
    "Status"
  ];

  const rows = transactions.map(t => [
    t.invoice,
    t.created_at,
    t.customer_name || 'Pelanggan Umum',
    t.user_name || 'Barista',
    t.order_type || 'Dine In',
    t.table_number || '-',
    (t.items || []).map(i => `${i.qty}x ${i.name}`).join(' | '),
    t.total_amount,
    t.payment_method,
    t.status || 'Selesai'
  ]);

  exportToCSV("Riwayat_Transaksi_ZettCoffee", headers, rows);
};

/* ==========================================================================
   VOID / PEMBATALAN TRANSAKSI (SUPERVISOR APPROVAL)
   ========================================================================== */
window.openVoidModal = function(trxId) {
  const transactions = getTransactions();
  const trx = transactions.find(t => t.id == trxId);
  if (!trx) return;

  const modal = document.getElementById("modalVoidTrx");
  if (!modal) return;

  document.getElementById("voidTrxId").value = trx.id;
  document.getElementById("voidInvoiceDisplay").value = `${trx.invoice} — ${formatRupiah(trx.total_amount)}`;
  document.getElementById("voidAdminPassword").value = "";
  document.getElementById("voidReasonSelect").value = "Pelanggan Membatalkan Pesanan";
  document.getElementById("voidReasonCustom").style.display = "none";
  document.getElementById("voidReasonCustom").value = "";

  const reasonSelect = document.getElementById("voidReasonSelect");
  reasonSelect.onchange = (e) => {
    document.getElementById("voidReasonCustom").style.display = e.target.value === 'Lainnya' ? 'block' : 'none';
  };

  modal.classList.add("active");
};

window.closeVoidModal = function() {
  const modal = document.getElementById("modalVoidTrx");
  if (modal) modal.classList.remove("active");
};

window.submitVoidTransaction = async function() {
  const trxId = document.getElementById("voidTrxId").value;
  const adminPass = document.getElementById("voidAdminPassword").value.trim();
  const selectVal = document.getElementById("voidReasonSelect").value;
  const customVal = document.getElementById("voidReasonCustom").value.trim();
  const reason = selectVal === 'Lainnya' ? (customVal || 'Lainnya') : selectVal;

  if (!adminPass) {
    showToast("Password / PIN Admin Supervisor wajib diisi!", "error");
    document.getElementById("voidAdminPassword").focus();
    return;
  }

  // 1. Eksekusi ke MySQL API jika online
  let apiSuccess = false;
  if (typeof ajaxVoidTransaction === 'function' && window.location.protocol.startsWith('http')) {
    try {
      const res = await ajaxVoidTransaction(trxId, reason, adminPass);
      if (!res.success) {
        showToast(res.message || "Gagal membatalkan transaksi di server!", "error");
        return;
      }
      apiSuccess = true;
    } catch (e) {
      console.warn("Backend request failed, falling back to local void:", e);
    }
  }

  // Verifikasi otorisasi lokal jika offline
  if (!apiSuccess && adminPass !== "admin123") {
    showToast("Password Admin salah! (Default: admin123)", "error");
    return;
  }

  // 2. Batalkan status dan kembalikan stok secara lokal
  const transactions = getTransactions();
  const trxIndex = transactions.findIndex(t => t.id == trxId);
  if (trxIndex > -1) {
    transactions[trxIndex].status = 'Batal';
    transactions[trxIndex].void_reason = reason;
    transactions[trxIndex].voided_at = new Date().toISOString();
    saveTransactions(transactions);

    // Kembalikan sisa stok barang
    let products = getProducts();
    (transactions[trxIndex].items || []).forEach(item => {
      const pIdx = products.findIndex(p => p.id === (item.product_id || item.id));
      if (pIdx > -1) {
        products[pIdx].stock = (products[pIdx].stock || 0) + (item.qty || 1);
      }
    });
    saveProducts(products);
  }

  showToast(`Transaksi berhasil di-VOID & seluruh stok dikembalikan!`, "success");
  closeVoidModal();
  renderTransactionHistory();
};
