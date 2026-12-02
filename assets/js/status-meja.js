/* ==========================================================================
   STATUS-MEJA.JS - Coffee Shop Table Operations & Booking System
   ========================================================================== */

let statusFilter = 'all';
let areaFilter = 'all';
let searchQuery = '';

document.addEventListener("DOMContentLoaded", () => {
  renderTableSummary();
  renderTableCards();
  renderReservationsTable();
  setupFilterControls();
  setupBookingModal();
});

/* Calculate and populate table metrics */
function renderTableSummary() {
  const tables = getTables();
  
  const total = tables.length;
  const available = tables.filter(t => t.status === 'tersedia').length;
  const occupied = tables.filter(t => t.status === 'terisi').length;
  const reserved = tables.filter(t => t.status === 'dipesan').length;
  const cleaning = tables.filter(t => t.status === 'cleaning').length;

  const totalEl = document.getElementById("cardTotalTables");
  if (totalEl) totalEl.textContent = `${total} Meja`;

  const availEl = document.getElementById("cardAvailableTables");
  if (availEl) availEl.textContent = `${available} Meja`;

  const occEl = document.getElementById("cardOccupiedTables");
  if (occEl) occEl.textContent = `${occupied} Meja`;

  const resCleanEl = document.getElementById("cardReservedCleaning");
  if (resCleanEl) resCleanEl.textContent = `${reserved + cleaning} Meja`;

  const subResEl = document.getElementById("subCountReserved");
  if (subResEl) subResEl.textContent = `${reserved}`;

  const subCleanEl = document.getElementById("subCountCleaning");
  if (subCleanEl) subCleanEl.textContent = `${cleaning}`;
}

/* Render Table Cards Grid */
function renderTableCards() {
  const container = document.getElementById("tablesContainer");
  if (!container) return;

  const tables = getTables();

  const filtered = tables.filter(table => {
    // Status filter
    if (statusFilter !== 'all' && table.status !== statusFilter) return false;

    // Area filter
    if (areaFilter !== 'all' && table.area !== areaFilter) return false;

    // Search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchNum = table.number.toLowerCase().includes(q);
      const matchName = table.name.toLowerCase().includes(q);
      const matchGuest = (table.guest_name || '').toLowerCase().includes(q);
      if (!matchNum && !matchName && !matchGuest) return false;
    }

    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 48px 20px; background: var(--bg-surface); border-radius: var(--radius-lg); border: 1px dashed var(--border-subtle);">
        <span style="display: inline-flex; margin-bottom: 10px; color: var(--text-muted);">${getPosIcon('search', 32, 1.5)}</span>
        <h4 style="font-size: 15px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px;">Tidak Ada Meja Ditemukan</h4>
        <p style="font-size: 13px; color: var(--text-muted);">Coba ubah kata kunci pencarian atau sesuaikan filter status/area Anda.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(table => {
    const statusClass = table.status || 'tersedia';
    
    // Status badge element
    let statusBadge = '';
    let statusText = '';
    if (table.status === 'tersedia') {
      statusBadge = `<span class="badge badge-success" style="display:inline-flex;align-items:center;gap:5px;"><span class="status-dot-indicator"></span> Tersedia</span>`;
      statusText = `<div style="font-size: 12px; margin: 10px 0; color: var(--success-text); line-height: 1.4;">Meja bersih dan siap digunakan untuk tamu dine-in / walk-in.</div>`;
    } else if (table.status === 'terisi') {
      statusBadge = `<span class="badge badge-primary" style="display:inline-flex;align-items:center;gap:5px;"><span class="status-dot-indicator"></span> Sedang Terisi</span>`;
      statusText = `
        <div style="font-size: 12px; margin: 10px 0; color: var(--text-secondary); line-height: 1.5; background: var(--bg-surface-muted); padding: 8px 10px; border-radius: var(--radius-sm);">
          <div style="display:flex;align-items:center;gap:6px;">${getPosIcon('user', 12)} <strong>Tamu:</strong> ${table.guest_name || 'Pelanggan Dine-in'}</div>
          <div style="display:flex;align-items:center;gap:6px;">${getPosIcon('clock', 12)} <strong>Duduk Sejak:</strong> ${table.occupied_since || '19:00'}</div>
          ${table.active_order_id ? `<div style="display:flex;align-items:center;gap:6px;">${getPosIcon('receipt', 12)} <strong>Pesanan:</strong> ORD-${table.active_order_id}</div>` : ''}
        </div>
      `;
    } else if (table.status === 'dipesan') {
      statusBadge = `<span class="badge badge-warning" style="display:inline-flex;align-items:center;gap:5px;"><span class="status-dot-indicator"></span> Dipesan / Booking</span>`;
      statusText = `
        <div class="table-booking-badge">
          <div style="display:flex;align-items:center;gap:6px;">${getPosIcon('calendar', 12)} <strong>Tamu:</strong> ${table.guest_name || 'Pelanggan'}</div>
          <div style="display:flex;align-items:center;gap:6px;">${getPosIcon('clock', 12)} <strong>Jam:</strong> ${table.booking_time || '-'} WIB</div>
          <div style="display:flex;align-items:center;gap:6px;">${getPosIcon('phone', 12)} <strong>Kontak:</strong> ${table.phone || '-'}</div>
          ${table.dp ? `<div style="display:flex;align-items:center;gap:6px;">${getPosIcon('banknote', 12)} <strong>DP:</strong> ${formatRupiah(table.dp)}</div>` : ''}
        </div>
      `;
    } else if (table.status === 'cleaning') {
      statusBadge = `<span class="badge badge-danger" style="display:inline-flex;align-items:center;gap:5px;"><span class="status-dot-indicator"></span> Perlu Dibersihkan</span>`;
      statusText = `<div style="font-size: 12px; margin: 10px 0; color: var(--danger-text); line-height: 1.4;">Tamu baru saja selesai. Meja kotor butuh sanitasi dan lap oleh waiter.</div>`;
    }

    // Action buttons depending on state
    let actionButtons = '';
    if (table.status === 'dipesan') {
      actionButtons = `
        <button class="btn btn-primary btn-sm" onclick="checkInTable(${table.id})" style="flex: 1; font-weight: 700;">
          Check-in / Duduk
        </button>
        <button class="btn btn-secondary btn-sm" onclick="cancelReservation(${table.id})" style="color: var(--danger);" title="Batalkan Booking">
          Batal
        </button>
      `;
    } else if (table.status === 'terisi') {
      actionButtons = `
        <button class="btn btn-warning btn-sm" onclick="setTableCleaning(${table.id})" style="flex: 1; font-weight: 700;">
          Selesai & Bersihkan
        </button>
        <a href="kasir.html?meja=${encodeURIComponent(table.name)}" class="btn btn-secondary btn-sm" title="Buka Terminal Kasir untuk Meja Ini">
          Buka Kasir
        </a>
      `;
    } else if (table.status === 'cleaning') {
      actionButtons = `
        <button class="btn btn-success btn-sm" onclick="setTableAvailable(${table.id})" style="width: 100%; font-weight: 700;">
          ${getPosIcon('check', 13, 2.5)} Selesai Dibersihkan (Siap)
        </button>
      `;
    } else {
      // Tersedia
      actionButtons = `
        <button class="btn btn-primary btn-sm" onclick="occupyTableWalkin(${table.id})" style="flex: 1; font-weight: 700;">
          + Tamu Walk-in
        </button>
        <button class="btn btn-secondary btn-sm" onclick="openBookingModalForTable(${table.id})" title="Booking Meja Ini">
          Reservasi
        </button>
      `;
    }

    return `
      <div class="table-card ${statusClass}">
        <div>
          <div class="table-card-top">
            <div class="table-name-wrap">
              <div class="table-number-box">
                ${table.number}
              </div>
              <div>
                <h4 style="font-size: 15px; font-weight: 800; color: var(--text-primary); margin: 0;">${table.name}</h4>
                <div class="table-info-meta">${table.area}</div>
              </div>
            </div>
            <div>
              <span class="badge" style="font-size: 11px; background: var(--bg-surface-muted); display: inline-flex; align-items: center; gap: 4px;">
                ${getPosIcon('user', 12)} ${table.capacity} Kursi
              </span>
            </div>
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between;">
            ${statusBadge}
          </div>

          ${statusText}
        </div>

        <div class="table-card-actions">
          ${actionButtons}
        </div>
      </div>
    `;
  }).join('');
}

/* Render Reservations Table */
function renderReservationsTable() {
  const tbody = document.getElementById("reservationsTbody");
  if (!tbody) return;

  const reservations = getReservations();

  if (reservations.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; padding: 32px; color: var(--text-muted);">
          Belum ada data reservasi pelanggan untuk hari ini.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = reservations.map(rsv => {
    return `
      <tr>
        <td>
          <strong style="color: var(--primary); font-family: monospace;">${rsv.code}</strong>
        </td>
        <td>
          <div style="font-weight: 700; color: var(--text-primary);">${rsv.customer_name}</div>
        </td>
        <td>
          <a href="https://wa.me/${rsv.customer_phone.replace(/[^0-9]/g, '')}" target="_blank" style="color: var(--primary); font-size: 12px; font-weight: 600;">
            ${rsv.customer_phone}
          </a>
        </td>
        <td>
          <span class="badge" style="background: var(--bg-surface-muted); font-weight: 700;">${rsv.table_name || 'Meja'}</span>
        </td>
        <td>
          <span style="font-weight: 700; color: var(--text-primary);">${rsv.reservation_time} WIB</span>
          <div style="font-size: 11px; color: var(--text-muted);">${rsv.reservation_date}</div>
        </td>
        <td>
          <span style="display: inline-flex; align-items: center; gap: 5px;">${getPosIcon('user', 13)} ${rsv.guest_count} Orang</span>
        </td>
        <td>
          ${rsv.down_payment ? `<strong style="color: var(--success);">${formatRupiah(rsv.down_payment)}</strong>` : '<span style="color: var(--text-muted);">-</span>'}
        </td>
        <td style="max-width: 200px; font-size: 12px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${rsv.notes || ''}">
          ${rsv.notes || '-'}
        </td>
        <td>
          <div style="display: flex; gap: 6px;">
            <button class="btn btn-primary btn-sm" onclick="checkInByReservationId(${rsv.id})" title="Tamu Sudah Datang">
              Check-in
            </button>
            <button class="btn btn-secondary btn-sm" onclick="deleteReservation(${rsv.id})" style="color: var(--danger);" title="Hapus Reservasi">
              ${getPosIcon('x', 13, 2.5)}
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/* Setup filter controls */
function setupFilterControls() {
  // Status pills
  const pills = document.querySelectorAll("#tableStatusPills .filter-pill");
  pills.forEach(pill => {
    pill.addEventListener("click", () => {
      pills.forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      statusFilter = pill.getAttribute("data-status");
      renderTableCards();
    });
  });

  // Area select
  const areaSelect = document.getElementById("filterArea");
  if (areaSelect) {
    areaSelect.addEventListener("change", (e) => {
      areaFilter = e.target.value;
      renderTableCards();
    });
  }

  // Search input
  const searchInput = document.getElementById("searchTable");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderTableCards();
    });
  }

  // Refresh buttons
  const btnRefreshRsv = document.getElementById("btnRefreshReservations");
  if (btnRefreshRsv) {
    btnRefreshRsv.addEventListener("click", () => {
      renderTableSummary();
      renderTableCards();
      renderReservationsTable();
      showToast("Data status meja & reservasi berhasil diperbarui!", "info");
    });
  }
}

/* Modal Booking Handling */
function setupBookingModal() {
  const modal = document.getElementById("modalBooking");
  const btnOpen = document.getElementById("btnOpenBookingModal");
  const btnClose = document.getElementById("btnCloseBookingModal");
  const btnCancel = document.getElementById("btnCancelBooking");
  const form = document.getElementById("formNewBooking");
  const dateInput = document.getElementById("bookingDate");

  if (dateInput) {
    dateInput.value = new Date().toISOString().slice(0, 10);
  }

  if (btnOpen) {
    btnOpen.addEventListener("click", () => {
      openBookingModal();
    });
  }

  if (btnClose) {
    btnClose.addEventListener("click", () => {
      modal.style.display = "none";
    });
  }

  if (btnCancel) {
    btnCancel.addEventListener("click", () => {
      modal.style.display = "none";
    });
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      saveNewReservationForm();
    });
  }
}

function openBookingModal(preselectedTableId = null) {
  const modal = document.getElementById("modalBooking");
  const select = document.getElementById("bookingTableSelect");
  if (!modal || !select) return;

  const tables = getTables();
  const availableTables = tables.filter(t => t.status === 'tersedia' || t.id === preselectedTableId);

  if (availableTables.length === 0) {
    showToast("Maaf, semua meja saat ini sedang terisi atau dibersihkan. Tidak ada meja kosong.", "warning");
    return;
  }

  select.innerHTML = availableTables.map(t => {
    return `<option value="${t.id}" ${t.id === preselectedTableId ? 'selected' : ''}>${t.number} - ${t.name} (${t.area}, ${t.capacity} Kursi)</option>`;
  }).join('');

  modal.style.display = "flex";
}

function openBookingModalForTable(tableId) {
  openBookingModal(tableId);
}

function saveNewReservationForm() {
  const name = document.getElementById("bookingCustomerName")?.value.trim();
  const phone = document.getElementById("bookingPhone")?.value.trim();
  const guestCount = parseInt(document.getElementById("bookingGuestCount")?.value || 2, 10);
  const tableId = parseInt(document.getElementById("bookingTableSelect")?.value, 10);
  const date = document.getElementById("bookingDate")?.value;
  const time = document.getElementById("bookingTime")?.value;
  const dp = parseInt(document.getElementById("bookingDownPayment")?.value || 0, 10);
  const notes = document.getElementById("bookingNotes")?.value.trim();

  if (!name || !phone || !tableId || !date || !time) {
    showToast("Harap lengkapi semua kolom wajib!", "warning");
    return;
  }

  const tables = getTables();
  const tableIndex = tables.findIndex(t => t.id === tableId);
  if (tableIndex === -1) {
    showToast("Meja yang dipilih tidak ditemukan!", "danger");
    return;
  }

  const targetTable = tables[tableIndex];

  // Create new reservation record
  const reservations = getReservations();
  const newRsvCode = `RSV-2026-${String(reservations.length + 1).padStart(3, '0')}`;
  
  const newRsv = {
    id: Date.now(),
    code: newRsvCode,
    customer_name: name,
    customer_phone: phone,
    table_id: targetTable.id,
    table_name: `${targetTable.name} (${targetTable.area})`,
    reservation_date: date,
    reservation_time: time,
    guest_count: guestCount,
    down_payment: dp,
    notes: notes,
    status: "Confirmed",
    created_at: new Date().toISOString()
  };

  reservations.unshift(newRsv);
  saveReservations(reservations);

  // Update table status to 'dipesan'
  targetTable.status = "dipesan";
  targetTable.guest_name = name;
  targetTable.booking_time = time;
  targetTable.phone = phone;
  targetTable.dp = dp;
  tables[tableIndex] = targetTable;
  saveTables(tables);

  // Close modal and refresh UI
  document.getElementById("modalBooking").style.display = "none";
  document.getElementById("formNewBooking").reset();

  renderTableSummary();
  renderTableCards();
  renderReservationsTable();

  showToast(`Reservasi berhasil dibuat untuk ${name} di ${targetTable.name}!`, "success");
}

/* Table Operational Actions */

// 1. Check-in Meja Dipesan
function checkInTable(tableId) {
  const tables = getTables();
  const idx = tables.findIndex(t => t.id === tableId);
  if (idx === -1) return;

  const table = tables[idx];
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  table.status = "terisi";
  table.occupied_since = timeStr;
  tables[idx] = table;
  saveTables(tables);

  renderTableSummary();
  renderTableCards();
  showToast(`Tamu (${table.guest_name}) berhasil check-in di ${table.name}! Meja kini status Terisi.`, "success");
}

// 2. Check-in by Reservation ID
function checkInByReservationId(rsvId) {
  const reservations = getReservations();
  const rsv = reservations.find(r => r.id === rsvId);
  if (!rsv) return;

  checkInTable(rsv.table_id);
}

// 3. Batalkan Booking Meja
function cancelReservation(tableId) {
  showConfirmDialog({
    title: "Batalkan Booking?",
    message: "Apakah Anda yakin ingin membatalkan reservasi pada meja ini dan mengembalikannya ke status Tersedia?",
    isDanger: true,
    confirmText: "Ya, Batalkan",
    onConfirm: () => {
      const tables = getTables();
      const idx = tables.findIndex(t => t.id === tableId);
      if (idx !== -1) {
        tables[idx].status = "tersedia";
        tables[idx].guest_name = "";
        tables[idx].booking_time = "";
        tables[idx].phone = "";
        tables[idx].dp = 0;
        saveTables(tables);
      }

      // Also mark matching reservation as cancelled or remove
      const reservations = getReservations();
      const updatedRsvs = reservations.filter(r => r.table_id !== tableId);
      saveReservations(updatedRsvs);

      renderTableSummary();
      renderTableCards();
      renderReservationsTable();
      showToast("Booking meja telah dibatalkan. Meja kini kembali Tersedia.", "info");
    }
  });
}

// 4. Hapus baris reservasi dari tabel
function deleteReservation(rsvId) {
  showConfirmDialog({
    title: "Hapus Data Booking?",
    message: "Data reservasi ini akan dihapus dari buku booking.",
    isDanger: true,
    confirmText: "Ya, Hapus",
    onConfirm: () => {
      const reservations = getReservations();
      const target = reservations.find(r => r.id === rsvId);
      if (target) {
        const tables = getTables();
        const tIdx = tables.findIndex(t => t.id === target.table_id && t.status === 'dipesan');
        if (tIdx !== -1) {
          tables[tIdx].status = "tersedia";
          tables[tIdx].guest_name = "";
          tables[tIdx].booking_time = "";
          tables[tIdx].phone = "";
          tables[tIdx].dp = 0;
          saveTables(tables);
        }
      }

      const updated = reservations.filter(r => r.id !== rsvId);
      saveReservations(updated);

      renderTableSummary();
      renderTableCards();
      renderReservationsTable();
      showToast("Data reservasi berhasil dihapus.", "info");
    }
  });
}

// 5. Tamu Selesai -> Ubah ke Perlu Dibersihkan
function setTableCleaning(tableId) {
  const tables = getTables();
  const idx = tables.findIndex(t => t.id === tableId);
  if (idx === -1) return;

  tables[idx].status = "cleaning";
  tables[idx].guest_name = "";
  tables[idx].occupied_since = "";
  tables[idx].active_order_id = null;
  saveTables(tables);

  renderTableSummary();
  renderTableCards();
  showToast(`${tables[idx].name} telah ditandai Selesai. Status sekarang: Perlu Dibersihkan.`, "warning");
}

// 6. Selesai Dibersihkan -> Meja Tersedia
function setTableAvailable(tableId) {
  const tables = getTables();
  const idx = tables.findIndex(t => t.id === tableId);
  if (idx === -1) return;

  tables[idx].status = "tersedia";
  tables[idx].guest_name = "";
  tables[idx].occupied_since = "";
  tables[idx].active_order_id = null;
  saveTables(tables);

  renderTableSummary();
  renderTableCards();
  showToast(`${tables[idx].name} telah dibersihkan dan siap digunakan kembali!`, "success");
}

// 7. Tamu Walk-in Langsung Menempati Meja
function occupyTableWalkin(tableId) {
  const tables = getTables();
  const idx = tables.findIndex(t => t.id === tableId);
  if (idx === -1) return;

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  tables[idx].status = "terisi";
  tables[idx].guest_name = "Pelanggan Walk-in";
  tables[idx].occupied_since = timeStr;
  saveTables(tables);

  renderTableSummary();
  renderTableCards();
  showToast(`${tables[idx].name} sekarang Terisi oleh tamu walk-in.`, "info");
}
