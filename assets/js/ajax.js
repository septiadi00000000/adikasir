/* ==========================================================================
   AJAX.JS - Modul Komunikasi Asinkron (Client-Side ke PHP & MySQL)
   Sistem Point of Sales (POS Kasir Toko)
   Menghubungkan Frontend secara Real-Time ke Database MySQL dengan Fallback Caching
   ========================================================================== */

/**
 * 1. Helper Umum AJAX menggunakan Fetch API (Modern Standard)
 * @param {string} endpoint - Path file API PHP (contoh: 'api/products.php')
 * @param {string} method - 'GET', 'POST', atau 'DELETE'
 * @param {object|null} data - Data objek yang akan dikirim (untuk POST)
 * @returns {Promise<object>} - Hasil JSON dari server PHP
 */
async function ajaxRequest(endpoint, method = 'GET', data = null) {
  // Hanya eksekusi via HTTP/HTTPS, hindari request gagal jika dibuka via file://
  if (!window.location.protocol.startsWith('http')) {
    return { success: false, isOffline: true, message: 'Menjalankan via file protocol (offline mode).' };
  }

  const basePath = window.location.pathname.includes('/pages/') ? '../' : './';
  const url = `${basePath}${endpoint}`;

  const options = {
    method: method,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  };

  if (method === 'POST' && data !== null) {
    options.body = JSON.stringify(data);
  }

  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    const result = await response.json();
    return result;
  } catch (error) {
    console.warn(`[AJAX] Gagal terhubung ke MySQL (${endpoint}):`, error.message);
    return {
      success: false,
      isOffline: true,
      message: error.message
    };
  }
}

/* ==========================================================================
   2. FUNGSI PRODUK & INVENTARIS
   ========================================================================== */

/**
 * Ambil Seluruh Data Produk dari MySQL dan update cache LocalStorage
 */
async function ajaxGetProducts() {
  const res = await ajaxRequest('api/products.php', 'GET');
  if (res.success && Array.isArray(res.data) && res.data.length > 0) {
    saveProducts(res.data);
    return res.data;
  }
  return getProducts();
}

/**
 * Tambah atau Update Produk ke MySQL
 */
async function ajaxSaveProduct(productData) {
  const res = await ajaxRequest('api/products.php', 'POST', productData);
  if (res.success) {
    await ajaxGetProducts();
  }
  return res;
}

/**
 * Hapus Produk dari MySQL berdasarkan ID
 */
async function ajaxDeleteProduct(productId) {
  const res = await ajaxRequest(`api/products.php?id=${productId}`, 'DELETE');
  if (res.success) {
    await ajaxGetProducts();
  }
  return res;
}

/* ==========================================================================
   3. FUNGSI TRANSAKSI PENJUALAN & VOID
   ========================================================================== */

/**
 * Ambil Riwayat Transaksi Penjualan dari MySQL
 */
async function ajaxGetTransactions() {
  const res = await ajaxRequest('api/transactions.php', 'GET');
  if (res.success && Array.isArray(res.data)) {
    saveTransactions(res.data);
    return res.data;
  }
  return getTransactions();
}

/**
 * Simpan Transaksi Kasir Baru & Potong Stok di MySQL
 */
async function ajaxCreateTransaction(transactionData) {
  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : {};
  const payload = {
    ...transactionData,
    user_id: user.id || 2,
    customer_name: transactionData.customer_name || 'Pelanggan Umum',
    order_type: transactionData.order_type || 'Dine-In',
    table_number: transactionData.table_number || '-'
  };

  const res = await ajaxRequest('api/transactions.php', 'POST', payload);
  if (res.success) {
    // Sinkronkan kembali sisa stok produk terbaru dari database
    await ajaxGetProducts();
    await ajaxGetTransactions();
  }
  return res;
}

/**
 * Void / Batalkan Transaksi di MySQL dan Kembalikan Stok Barang
 */
async function ajaxVoidTransaction(transactionId, reason, adminPassword) {
  const res = await ajaxRequest('api/transactions.php', 'POST', {
    action: 'void',
    transaction_id: transactionId,
    reason: reason,
    admin_password: adminPassword
  });

  if (res.success) {
    await ajaxGetProducts();
    await ajaxGetTransactions();
  }
  return res;
}

/* ==========================================================================
   4. FUNGSI MANAJEMEN SHIFT KASIR & REKONSILIASI KAS
   ========================================================================== */

/**
 * Ambil Status Shift Aktif
 */
async function ajaxGetActiveShift() {
  const res = await ajaxRequest('api/shifts.php', 'GET');
  return res;
}

/**
 * Buka Shift Baru dengan Modal Awal Kas
 */
async function ajaxOpenShift(startCash, notes = 'Buka Shift Kasir') {
  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : {};
  const res = await ajaxRequest('api/shifts.php', 'POST', {
    action: 'open',
    user_id: user.id || 2,
    start_cash: startCash,
    notes: notes
  });
  return res;
}

/**
 * Tutup Shift dan Rekonsiliasi Kas Fisik vs Sistem
 */
async function ajaxCloseShift(shiftId, actualCash, notes = '') {
  const res = await ajaxRequest('api/shifts.php', 'POST', {
    action: 'close',
    shift_id: shiftId,
    actual_cash: actualCash,
    notes: notes
  });
  return res;
}

/* ==========================================================================
   5. AUTO-SYNC OTOMATIS SAAT HALAMAN DIBUKA DI SERVER
   ========================================================================== */
if (window.location.protocol.startsWith('http')) {
  // Lakukan sinkronisasi di latar belakang saat aplikasi dimuat
  setTimeout(() => {
    ajaxGetProducts().catch(() => {});
    ajaxGetTransactions().catch(() => {});
  }, 100);
}
