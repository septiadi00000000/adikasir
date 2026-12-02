/* ==========================================================================
   TRANSAKSI-BARU.JS - Active Orders & Kitchen Display System (KDS)
   ========================================================================== */

let kdsTypeFilter = 'all';
let kdsSearchQuery = '';

document.addEventListener("DOMContentLoaded", () => {
  const isKasir = typeof isKasirUser === "function" ? isKasirUser() : true;
  if (!isKasir) {
    if (typeof showToast === "function") {
      showToast("Akses dibatasi: Antrean Transaksi POS hanya untuk role Kasir.", "error");
    }
    window.location.replace("dashboard.html");
    return;
  }
  renderKdsBoard();
  setupKdsFilters();

  // Auto-refresh elapsed timer every 30 seconds
  setInterval(() => {
    updateTimeBadges();
  }, 30000);
});

/* Calculate elapsed time in minutes */
function getElapsedMinutes(createdAt) {
  if (!createdAt) return 0;
  const created = new Date(createdAt);
  const now = new Date();
  const diffMs = now - created;
  return Math.max(0, Math.floor(diffMs / (1000 * 60)));
}

function formatElapsedString(createdAt) {
  const mins = getElapsedMinutes(createdAt);
  if (mins < 1) return 'Baru saja';
  if (mins < 60) return `${mins} mnt lalu`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hours}j ${remMins}m lalu`;
}

/* Render all 4 KDS columns & metric counts */
function renderKdsBoard() {
  const orders = getActiveOrders();

  // Filter orders
  const filtered = orders.filter(order => {
    // Type filter
    if (kdsTypeFilter === 'dinein') {
      const typeStr = (order.order_type || '').toLowerCase();
      if (!typeStr.includes('dine') && !typeStr.includes('makan')) return false;
    } else if (kdsTypeFilter === 'takeaway') {
      const typeStr = (order.order_type || '').toLowerCase();
      if (!typeStr.includes('takeaway') && !typeStr.includes('bungkus')) return false;
    }

    // Search query
    if (kdsSearchQuery.trim() !== '') {
      const q = kdsSearchQuery.toLowerCase();
      const matchNum = (order.order_number || '').toLowerCase().includes(q);
      const matchCust = (order.customer_name || '').toLowerCase().includes(q);
      const matchTable = (order.table_number || '').toLowerCase().includes(q);
      const matchInv = (order.invoice || '').toLowerCase().includes(q);
      if (!matchNum && !matchCust && !matchTable && !matchInv) return false;
    }

    return true;
  });

  // Segregate by status
  const waitingOrders = filtered.filter(o => o.status === 'waiting_payment');
  const processOrders = filtered.filter(o => o.status === 'in_progress');
  const readyOrders = filtered.filter(o => o.status === 'ready_to_serve');
  const completedOrders = filtered.filter(o => o.status === 'completed');

  // Update top metrics
  const totalActive = orders.filter(o => o.status !== 'completed').length;
  const totalWaiting = orders.filter(o => o.status === 'waiting_payment').length;
  const totalProcess = orders.filter(o => o.status === 'in_progress').length;
  const totalReady = orders.filter(o => o.status === 'ready_to_serve').length;

  const totalActEl = document.getElementById("kdsTotalActive");
  if (totalActEl) totalActEl.textContent = `${totalActive} Pesanan`;

  const totalWaitEl = document.getElementById("kdsWaitingPayment");
  if (totalWaitEl) totalWaitEl.textContent = `${totalWaiting}`;

  const totalProcEl = document.getElementById("kdsInProgress");
  if (totalProcEl) totalProcEl.textContent = `${totalProcess}`;

  const totalRdyEl = document.getElementById("kdsReadyToServe");
  if (totalRdyEl) totalRdyEl.textContent = `${totalReady}`;

  // Column headers counter
  const badgeWait = document.getElementById("badgeCountColWaiting");
  if (badgeWait) badgeWait.textContent = waitingOrders.length;

  const badgeProc = document.getElementById("badgeCountColProcess");
  if (badgeProc) badgeProc.textContent = processOrders.length;

  const badgeRdy = document.getElementById("badgeCountColReady");
  if (badgeRdy) badgeRdy.textContent = readyOrders.length;

  const badgeDone = document.getElementById("badgeCountColCompleted");
  if (badgeDone) badgeDone.textContent = completedOrders.length;

  // Render list into each column
  renderOrderList("kdsListWaiting", waitingOrders, 'waiting_payment');
  renderOrderList("kdsListProcess", processOrders, 'in_progress');
  renderOrderList("kdsListReady", readyOrders, 'ready_to_serve');
  renderOrderList("kdsListCompleted", completedOrders.slice(0, 8), 'completed');
}

/* Render single column cards */
function renderOrderList(containerId, list, colStatus) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (list.length === 0) {
    let emptyMsg = 'Tidak ada pesanan';
    if (colStatus === 'waiting_payment') emptyMsg = 'Semua pesanan sudah bayar';
    if (colStatus === 'in_progress') emptyMsg = 'Tidak ada yang sedang diracik';
    if (colStatus === 'ready_to_serve') emptyMsg = 'Tidak ada pesanan siap antar';
    if (colStatus === 'completed') emptyMsg = 'Belum ada pesanan selesai';

    container.innerHTML = `
      <div style="text-align: center; padding: 28px 14px; background: var(--bg-surface); border-radius: var(--radius-md); border: 1px dashed var(--border-subtle); color: var(--text-muted); font-size: 12px;">
        ${emptyMsg}
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(order => {
    const isDineIn = (order.order_type || '').toLowerCase().includes('dine') || (order.order_type || '').toLowerCase().includes('makan');
    const orderBadge = isDineIn
      ? `<span class="badge-order-type badge-dinein">Dine In</span>`
      : `<span class="badge-order-type badge-takeaway">Takeaway</span>`;

    const tableBadge = order.table_number && order.table_number !== '-'
      ? `<span style="font-weight: 700; color: var(--primary); font-size: 12px; margin-left: 6px;">• ${order.table_number}</span>`
      : '';

    // Items list
    const itemsHtml = (order.items || []).map(item => `
      <div style="padding: 4px 0; border-bottom: 1px dashed var(--border-subtle); font-size: 13px;">
        <div style="display: flex; justify-content: space-between; font-weight: 600; color: var(--text-primary);">
          <span><strong style="color: var(--primary);">${item.qty}x</strong> ${item.name}</span>
        </div>
        ${item.notes ? `<div style="font-size: 11px; color: var(--warning-text); font-style: italic; margin-top: 2px; display: inline-flex; align-items: center; gap: 4px;">${getPosIcon('note', 11)} ${item.notes}</div>` : ''}
      </div>
    `).join('');

    // Action button
    let actionBtn = '';
    if (colStatus === 'waiting_payment') {
      actionBtn = `
        <button class="btn btn-warning btn-sm" onclick="advanceOrderStatus(${order.id}, 'in_progress')" style="width: 100%; font-weight: 700;">
          ${getPosIcon('check', 13, 2.5)} Bayar / Proses Racik &rarr;
        </button>
      `;
    } else if (colStatus === 'in_progress') {
      actionBtn = `
        <button class="btn btn-primary btn-sm" onclick="advanceOrderStatus(${order.id}, 'ready_to_serve')" style="width: 100%; font-weight: 700;">
          ${getPosIcon('check', 13, 2.5)} Siap Disajikan &rarr;
        </button>
      `;
    } else if (colStatus === 'ready_to_serve') {
      actionBtn = `
        <button class="btn btn-success btn-sm" onclick="completeOrderAndSync(${order.id})" style="width: 100%; font-weight: 700;">
          ${getPosIcon('check', 13, 2.5)} Selesai & Tutup Pesanan
        </button>
      `;
    } else if (colStatus === 'completed') {
      actionBtn = `
        <a href="riwayat-transaksi.html" class="btn btn-secondary btn-sm" style="width: 100%; font-size: 11px;">
          Buka di Riwayat Transaksi &rarr;
        </a>
      `;
    }

    return `
      <div class="kds-card" style="background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 14px; box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 8px; border-bottom: 1px solid var(--border-subtle);">
          <div>
            <div style="font-weight: 800; font-family: monospace; color: var(--primary); font-size: 14px;">
              ${order.order_number || 'ORD-000'}
            </div>
            <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
              ${order.invoice || ''}
            </div>
          </div>
          <div>
            ${orderBadge} ${tableBadge}
          </div>
        </div>

        <div>
          <div style="font-weight: 700; color: var(--text-primary); font-size: 13px;">
            ${order.customer_name || 'Pelanggan'}
          </div>
          <small style="color: var(--text-muted); font-size: 11px;">
            Kasir: ${order.cashier_name || 'Kasir'}
          </small>
        </div>

        <div style="margin: 4px 0;">
          ${itemsHtml}
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; padding-top: 6px; border-top: 1px solid var(--border-subtle);">
          <span style="color: var(--text-muted); display: inline-flex; align-items: center; gap: 4px;" class="time-elapsed-badge" data-time="${order.created_at}">
            ${getPosIcon('clock', 12)} ${formatElapsedString(order.created_at)}
          </span>
          <strong style="color: var(--text-primary);">${formatRupiah(order.total_amount)}</strong>
        </div>

        <div style="margin-top: 4px;">
          ${actionBtn}
        </div>
      </div>
    `;
  }).join('');
}

/* Update time elapsed labels dynamically */
function updateTimeBadges() {
  const badges = document.querySelectorAll(".time-elapsed-badge");
  badges.forEach(b => {
    const timeVal = b.getAttribute("data-time");
    if (timeVal) {
      b.innerHTML = `${getPosIcon('clock', 12)} ${formatElapsedString(timeVal)}`;
    }
  });
}

/* Advance order status (waiting_payment -> in_progress -> ready_to_serve) */
function advanceOrderStatus(orderId, nextStatus) {
  const orders = getActiveOrders();
  const idx = orders.findIndex(o => o.id === orderId);
  if (idx === -1) return;

  orders[idx].status = nextStatus;
  if (nextStatus === 'in_progress') {
    orders[idx].payment_status = "Lunas";
  }
  saveActiveOrders(orders);

  renderKdsBoard();
  showToast(`Status ${orders[idx].order_number} berhasil diperbarui!`, "info");
}

/* Complete order and synchronize to POS Transactions & Table Status */
function completeOrderAndSync(orderId) {
  const orders = getActiveOrders();
  const idx = orders.findIndex(o => o.id === orderId);
  if (idx === -1) return;

  const order = orders[idx];
  order.status = 'completed';
  orders[idx] = order;
  saveActiveOrders(orders);

  // Check if already in POS_TRANSACTIONS
  const transactions = getTransactions();
  const alreadyInTrx = transactions.some(t => t.invoice === order.invoice);

  if (!alreadyInTrx && order.invoice) {
    const newTrx = {
      id: Date.now(),
      invoice: order.invoice,
      customer_name: order.customer_name || 'Pelanggan Umum',
      user_name: order.cashier_name || 'Kasir Barista',
      user_role: 'POS Staff',
      order_type: order.order_type || 'Dine-In',
      table_number: order.table_number || '-',
      status: 'Selesai',
      created_at: new Date().toISOString(),
      items: (order.items || []).map(i => ({
        product_id: i.product_id || 1,
        name: i.name,
        price: i.price || Math.floor((order.total_amount || 20000) / (order.items.length || 1)),
        qty: i.qty || 1,
        subtotal: (i.qty || 1) * (i.price || 20000)
      })),
      subtotal: order.total_amount,
      tax: Math.round(order.total_amount * 0.1),
      discount: 0,
      total_amount: Math.round(order.total_amount * 1.1),
      cash_tendered: Math.round(order.total_amount * 1.1),
      change_due: 0,
      payment_method: order.payment_method || 'QRIS'
    };
    transactions.unshift(newTrx);
    saveTransactions(transactions);
  }

  // Update table status if Dine-In
  if (order.table_number && order.table_number !== '-') {
    const tables = getTables();
    const tIdx = tables.findIndex(t => t.name === order.table_number || t.number === order.table_number);
    if (tIdx !== -1) {
      tables[tIdx].status = 'cleaning';
      tables[tIdx].active_order_id = null;
      tables[tIdx].guest_name = '';
      saveTables(tables);
    }
  }

  renderKdsBoard();
  showToast(`Pesanan ${order.order_number} selesai dan nota otomatis tercatat di Riwayat Transaksi!`, "success");
}

/* Setup filter and search event listeners */
function setupKdsFilters() {
  const pills = document.querySelectorAll("#kdsTypeFilterGroup .filter-pill");
  pills.forEach(pill => {
    pill.addEventListener("click", () => {
      pills.forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      kdsTypeFilter = pill.getAttribute("data-type");
      renderKdsBoard();
    });
  });

  const searchInput = document.getElementById("kdsSearchInput");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      kdsSearchQuery = e.target.value;
      renderKdsBoard();
    });
  }

  const btnRefresh = document.getElementById("btnRefreshKds");
  if (btnRefresh) {
    btnRefresh.addEventListener("click", () => {
      renderKdsBoard();
      showToast("Antrean pesanan aktif berhasil disegarkan!", "info");
    });
  }
}
