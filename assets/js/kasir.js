/* ==========================================================================
   KASIR.JS - POS Terminal, Shopping Cart & Checkout Engine
   ========================================================================== */

let cart = [];
let posCurrentCategory = 'all';
let posSearchQuery = '';
let selectedPaymentMethod = 'TUNAI';
let currentOrderType = 'Dine-In';

document.addEventListener("DOMContentLoaded", () => {
  const isKasir = typeof isKasirUser === "function" ? isKasirUser() : true;
  if (!isKasir) {
    if (typeof showToast === "function") {
      showToast("Akses dibatasi: Terminal Kasir POS hanya untuk role Kasir.", "error");
    }
    window.location.replace("dashboard.html");
    return;
  }
  renderCatalog();
  setupCategoryFilter();
  setupSearch();
  setupClock();
  setupOrderTypeToggle();
  setupDiscountInput();
  setupPaymentModal();
  setupKeyboardAndScanner();
  updateCartUI();
});

/* Digital Clock in Sub-header */
function setupClock() {
  const clockEl = document.getElementById("posCurrentClock");
  if (!clockEl) return;

  function update() {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString("id-ID") + " WIB";
  }
  update();
  setInterval(update, 1000);
}

/* Order Type Toggle (Dine-In vs Takeaway) */
function setupOrderTypeToggle() {
  const btnDineIn = document.getElementById("btnTypeDineIn");
  const btnTakeaway = document.getElementById("btnTypeTakeaway");

  if (!btnDineIn || !btnTakeaway) return;

  btnDineIn.addEventListener("click", () => {
    currentOrderType = 'Dine-In';
    btnDineIn.classList.add("active");
    btnDineIn.style.background = "var(--primary)";
    btnDineIn.style.color = "#fff";
    btnTakeaway.classList.remove("active");
    btnTakeaway.style.background = "transparent";
    btnTakeaway.style.color = "var(--text-secondary)";
  });

  btnTakeaway.addEventListener("click", () => {
    currentOrderType = 'Takeaway';
    btnTakeaway.classList.add("active");
    btnTakeaway.style.background = "var(--primary)";
    btnTakeaway.style.color = "#fff";
    btnDineIn.classList.remove("active");
    btnDineIn.style.background = "transparent";
    btnDineIn.style.color = "var(--text-secondary)";
  });
}

/* Populate Table Dropdown (No-op karena fitur meja dinonaktifkan) */
function populateTableDropdown() {
  // Fitur meja telah dinonaktifkan
}

/* Render Product Cards in Catalog Grid */
function renderCatalog() {
  const container = document.getElementById("posCatalogContainer");
  if (!container) return;

  const products = getProducts();
  let filtered = [...products];

  if (posCurrentCategory !== 'all') {
    filtered = filtered.filter(p => p.category_name === posCurrentCategory);
  }

  if (posSearchQuery.trim() !== '') {
    const q = posSearchQuery.toLowerCase();
    filtered = filtered.filter(p => 
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.barcode && p.barcode.toLowerCase().includes(q))
    );
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 60px; color: var(--text-muted); background: var(--bg-surface); border-radius: var(--radius-lg); border: 1px dashed var(--border-subtle);">
        Tidak ada produk dalam kategori atau pencarian ini.
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(prod => {
    const isOutOfStock = prod.stock <= 0;
    const isLowStock = prod.stock <= prod.min_stock && prod.stock > 0;
    
    let stockBadge = `<span class="badge badge-success" style="font-size: 10px;">Stok: ${prod.stock}</span>`;
    if (isOutOfStock) {
      stockBadge = `<span class="badge badge-danger" style="font-size: 10px;">Habis (0)</span>`;
    } else if (isLowStock) {
      stockBadge = `<span class="badge badge-warning" style="font-size: 10px;">Sisa ${prod.stock}</span>`;
    }

    return `
      <div class="pos-product-card ${isOutOfStock ? 'out-of-stock' : ''}" 
           onclick="${isOutOfStock ? '' : `addToCart(${prod.id})`}">
        
        <div class="pos-card-img-wrap">
          <img src="${prod.image || 'https://placehold.co/180x120?text=Produk'}" 
               alt="${prod.name}" 
               onerror="this.src='https://placehold.co/180x120?text=Produk'">
          <span style="position: absolute; top: 6px; left: 6px; background: rgba(15, 23, 42, 0.7); color: #fff; font-size: 10px; font-weight: 600; padding: 2px 6px; border-radius: var(--radius-pill);">
            ${prod.category_name}
          </span>
        </div>

        <div class="pos-card-content">
          <div>
            <div class="pos-card-sku">${prod.sku}</div>
            <div class="pos-card-name">${prod.name}</div>
          </div>

          <div class="pos-card-footer">
            <span class="pos-card-price">${formatRupiah(prod.selling_price)}</span>
            ${stockBadge}
          </div>
        </div>

      </div>
    `;
  }).join('');
}

/* Category Filter Setup */
function setupCategoryFilter() {
  const pills = document.querySelectorAll("#posCategoryPills .filter-pill");
  pills.forEach(pill => {
    pill.addEventListener("click", () => {
      pills.forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      posCurrentCategory = pill.getAttribute("data-cat");
      renderCatalog();
    });
  });
}

/* Search Setup */
function setupSearch() {
  const searchInput = document.getElementById("posSearchInput");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      posSearchQuery = e.target.value;
      renderCatalog();
    });
  }
}

/* Add Item to Cart */
window.addToCart = function(productId) {
  const products = getProducts();
  const product = products.find(p => p.id === productId);
  if (!product) return;

  if (product.stock <= 0) {
    showToast(`Produk ${product.name} telah habis!`, "error");
    return;
  }

  const existingIndex = cart.findIndex(item => item.id === productId);

  if (existingIndex > -1) {
    if (cart[existingIndex].qty + 1 > product.stock) {
      showToast(`Stok tidak mencukupi (Maks: ${product.stock} pcs)`, "warning");
      return;
    }
    cart[existingIndex].qty += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.selling_price,
      cost_price: product.cost_price || 0,
      qty: 1,
      stock: product.stock
    });
  }

  showToast(`${product.name} ditambahkan ke pesanan`, "success");
  updateCartUI();
};

/* Update Quantity in Cart */
window.updateCartQty = function(productId, delta) {
  const itemIndex = cart.findIndex(item => item.id === productId);
  if (itemIndex === -1) return;

  const item = cart[itemIndex];
  const newQty = item.qty + delta;

  if (newQty <= 0) {
    cart.splice(itemIndex, 1);
  } else if (newQty > item.stock) {
    showToast(`Batas stok tercapai (${item.stock} pcs)`, "warning");
    return;
  } else {
    item.qty = newQty;
  }

  updateCartUI();
};

/* Remove item from cart */
window.removeCartItem = function(productId) {
  cart = cart.filter(item => item.id !== productId);
  updateCartUI();
};

/* Confirm Clear Cart */
window.clearCartConfirm = function() {
  if (cart.length === 0) return;
  showConfirmDialog({
    title: "Kosongkan Keranjang?",
    message: "Semua item belanjaan pelanggan yang sedang aktif akan dibatalkan.",
    isDanger: true,
    confirmText: "Ya, Kosongkan",
    onConfirm: () => {
      cart = [];
      updateCartUI();
      showToast("Keranjang berhasil dikosongkan", "info");
    }
  });
};

/* Update Cart UI and Totals */
function updateCartUI() {
  const itemsContainer = document.getElementById("cartItemsList");
  const countEl = document.getElementById("cartItemsCount");
  const subtotalEl = document.getElementById("cartSubtotalVal");
  const taxEl = document.getElementById("cartTaxVal");
  const grandTotalEl = document.getElementById("cartGrandTotalVal");
  const discountInput = document.getElementById("cartDiscountInput");

  if (!itemsContainer) return;

  const totalItemsCount = cart.reduce((acc, item) => acc + item.qty, 0);
  if (countEl) countEl.textContent = totalItemsCount;

  if (cart.length === 0) {
    itemsContainer.innerHTML = `
      <div style="text-align: center; padding: 40px 10px; color: var(--text-muted);">
        <svg width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" style="margin: 0 auto 8px; opacity: 0.5;">
          <circle cx="9" cy="21" r="1"/>
          <circle cx="20" cy="21" r="1"/>
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
        </svg>
        <p style="font-size: 13px; font-weight: 600;">Keranjang masih kosong</p>
        <p style="font-size: 11px;">Pilih produk di sebelah kiri untuk memulai transaksi</p>
      </div>
    `;

    if (subtotalEl) subtotalEl.textContent = "Rp 0";
    if (taxEl) taxEl.textContent = "Rp 0";
    if (grandTotalEl) grandTotalEl.textContent = "Rp 0";

    const mobileBar = document.getElementById("mobileCartBar");
    if (mobileBar) mobileBar.style.display = "none";
    return;
  }

  // Render items
  itemsContainer.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-info">
        <div class="cart-item-title">${item.name}</div>
        <div class="cart-item-price">${formatRupiah(item.price)} x ${item.qty} = <strong>${formatRupiah(item.price * item.qty)}</strong></div>
      </div>
      <div class="stock-stepper">
        <button class="stepper-btn" onclick="updateCartQty(${item.id}, -1)">-</button>
        <span class="stepper-val">${item.qty}</span>
        <button class="stepper-btn" onclick="updateCartQty(${item.id}, 1)">+</button>
      </div>
      <button class="btn btn-icon btn-sm" onclick="removeCartItem(${item.id})" style="margin-left: 6px; color: var(--danger);" title="Hapus">
        &times;
      </button>
    </div>
  `).join('');

  // Calculations
  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
  const tax = Math.round(subtotal * 0.10); // 10% PB1 Resto Kafe
  const discount = parseFloat(discountInput?.value) || 0;
  const grandTotal = Math.max(0, subtotal + tax - discount);

  if (subtotalEl) subtotalEl.textContent = formatRupiah(subtotal);
  if (taxEl) taxEl.textContent = formatRupiah(tax);
  if (grandTotalEl) grandTotalEl.textContent = formatRupiah(grandTotal);

  // Sync Mobile Floating Cart Bar
  const mobileBar = document.getElementById("mobileCartBar");
  const mobileCount = document.getElementById("mobileCartCount");
  const mobileTotal = document.getElementById("mobileCartTotal");

  if (mobileBar && mobileCount && mobileTotal) {
    mobileBar.style.display = "flex";
    mobileCount.textContent = totalItemsCount;
    mobileTotal.textContent = formatRupiah(grandTotal);
  }
}

/* Helper to scroll smoothly to cart on mobile screen */
window.scrollToCart = function() {
  const cartPanel = document.getElementById("posCartPanel");
  if (cartPanel) {
    cartPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

/* Setup Discount Input Listener */
function setupDiscountInput() {
  const discountInput = document.getElementById("cartDiscountInput");
  if (discountInput) {
    discountInput.addEventListener("input", updateCartUI);
  }
}

/* Payment Modal Logic */
function setupPaymentModal() {
  const openBtn = document.getElementById("btnOpenPaymentModal");
  const modal = document.getElementById("modalPayment");
  const tenderedInput = document.getElementById("cashTenderedInput");
  const finishBtn = document.getElementById("btnFinishTransaction");

  if (openBtn) {
    openBtn.addEventListener("click", () => {
      if (cart.length === 0) {
        showToast("Tambahkan produk ke keranjang terlebih dahulu!", "warning");
        return;
      }

      const subtotal = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
      const tax = Math.round(subtotal * 0.11);
      const discount = parseFloat(document.getElementById("cartDiscountInput")?.value) || 0;
      const grandTotal = Math.max(0, subtotal + tax - discount);

      document.getElementById("modalPayTotalDisplay").textContent = formatRupiah(grandTotal);
      if (tenderedInput) {
        tenderedInput.value = grandTotal; // default pas
      }
      updateChangeCalculation(grandTotal);
      modal.classList.add("active");
    });
  }

  // Method buttons
  const methodBtns = document.querySelectorAll(".payment-method-btn");
  methodBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      methodBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectedPaymentMethod = btn.getAttribute("data-method");

      const cashGroup = document.getElementById("cashInputGroup");
      const qrisGroup = document.getElementById("qrisDisplayContainer");
      const grandTotal = getCartTotals().grandTotal;

      if (selectedPaymentMethod === 'QRIS') {
        if (cashGroup) cashGroup.style.display = "none";
        if (qrisGroup) {
          const config = typeof getQrisConfig === 'function' ? getQrisConfig() : { merchant_name: "ZettCoffee Official", image_url: "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=ZETTCOFFEE" };
          document.getElementById("qrisModalMerchant").textContent = config.merchant_name || "ZettCoffee Official";
          document.getElementById("qrisModalNmid").textContent = config.nmid ? "NMID: " + config.nmid : "";
          document.getElementById("qrisModalImage").src = config.image_url;
          document.getElementById("qrisModalAmount").textContent = formatRupiah(grandTotal);
          document.getElementById("qrisModalNotes").textContent = config.notes || "Scan barcode di atas menggunakan mobile banking atau e-wallet.";
          qrisGroup.style.display = "block";
        }
        if (tenderedInput) tenderedInput.value = grandTotal;
        updateChangeCalculation(grandTotal);
      } else if (selectedPaymentMethod === 'DEBIT') {
        if (cashGroup) cashGroup.style.display = "none";
        if (qrisGroup) qrisGroup.style.display = "none";
        if (tenderedInput) tenderedInput.value = grandTotal;
        updateChangeCalculation(grandTotal);
      } else {
        if (cashGroup) cashGroup.style.display = "block";
        if (qrisGroup) qrisGroup.style.display = "none";
        updateChangeCalculation(grandTotal);
      }
    });
  });

  // Tendered Cash Input Listener
  if (tenderedInput) {
    tenderedInput.addEventListener("input", () => {
      const grandTotal = getCartTotals().grandTotal;
      updateChangeCalculation(grandTotal);
    });
  }

  // Finish Transaction Button
  if (finishBtn) {
    finishBtn.addEventListener("click", processTransaction);
  }
}

/* Calculate change due */
function updateChangeCalculation(grandTotal) {
  const tenderedInput = document.getElementById("cashTenderedInput");
  const changeEl = document.getElementById("modalChangeDisplay");
  if (!tenderedInput || !changeEl) return;

  const tendered = parseFloat(tenderedInput.value) || 0;
  const change = tendered - grandTotal;

  if (change < 0) {
    changeEl.textContent = `Kurang ${formatRupiah(Math.abs(change))}`;
    changeEl.style.color = "var(--danger)";
  } else {
    changeEl.textContent = formatRupiah(change);
    changeEl.style.color = "var(--success)";
  }
}

/* Quick Cash Denomination Shortcut */
window.setCashQuick = function(val) {
  const tenderedInput = document.getElementById("cashTenderedInput");
  const grandTotal = getCartTotals().grandTotal;
  if (!tenderedInput) return;

  if (val === 'pas') {
    tenderedInput.value = grandTotal;
  } else {
    tenderedInput.value = val;
  }

  updateChangeCalculation(grandTotal);
};

/* Get current cart numeric totals */
function getCartTotals() {
  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
  const tax = Math.round(subtotal * 0.10); // 10% PB1 Resto Kafe
  const discount = parseFloat(document.getElementById("cartDiscountInput")?.value) || 0;
  const grandTotal = Math.max(0, subtotal + tax - discount);
  return { subtotal, tax, discount, grandTotal };
}

/* Complete & Save Transaction */
async function processTransaction() {
  const { subtotal, tax, discount, grandTotal } = getCartTotals();
  const tenderedInput = document.getElementById("cashTenderedInput");
  const tendered = parseFloat(tenderedInput.value) || 0;

  if (selectedPaymentMethod === 'TUNAI' && tendered < grandTotal) {
    showToast("Nominal uang yang diterima masih kurang!", "error");
    return;
  }

  const changeDue = Math.max(0, tendered - grandTotal);
  const user = getCurrentUser();

  // Deduct products stock in LocalStorage
  let products = getProducts();
  cart.forEach(cartItem => {
    const pIdx = products.findIndex(p => p.id === cartItem.id);
    if (pIdx > -1) {
      products[pIdx].stock = Math.max(0, (products[pIdx].stock || 0) - cartItem.qty);
    }
  });
  saveProducts(products);

  // Ambil info nama pelanggan & nomor meja/antrean
  const customerName = document.getElementById("posCustomerInput")?.value.trim() || "Pelanggan Umum";
  const tableNumber = document.getElementById("posTableInput")?.value.trim() || "-";

  // Generate Invoice & Order Number
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const invoiceNum = `INV-${new Date().getFullYear()}-${randomSuffix}`;
  const orderNum = `ORD-${randomSuffix}`;

  // Create Transaction Record (dengan Snapshot HPP cost_price)
  const newTransaction = {
    id: Date.now(),
    invoice: invoiceNum,
    user_name: user.name || "Budi Santoso",
    user_role: user.role || "Kasir Barista",
    customer_name: customerName,
    order_type: currentOrderType,
    table_number: tableNumber,
    status: "Selesai",
    created_at: new Date().toISOString(),
    items: cart.map(i => ({
      product_id: i.id,
      name: i.name,
      price: i.price,
      cost_price: i.cost_price || 0,
      qty: i.qty,
      subtotal: i.price * i.qty
    })),
    subtotal,
    tax,
    discount,
    total_amount: grandTotal,
    cash_tendered: selectedPaymentMethod === 'TUNAI' ? tendered : grandTotal,
    change_due: selectedPaymentMethod === 'TUNAI' ? changeDue : 0,
    payment_method: selectedPaymentMethod
  };

  const transactions = getTransactions();
  transactions.unshift(newTransaction);
  saveTransactions(transactions);

  // Sinkronkan ke Database MySQL via AJAX jika terhubung ke server HTTP
  if (typeof ajaxCreateTransaction === 'function') {
    ajaxCreateTransaction(newTransaction).then(res => {
      if (res && res.success) {
        console.log("[POS Engine] Transaksi sukses disimpan & disinkronkan ke MySQL!");
      }
    }).catch(err => {
      console.warn("[POS Engine] Menjalankan dalam mode lokal (cache LocalStorage aktif):", err);
    });
  }

  // Also push to Active Orders (KDS Queue) for kitchen display
  const activeOrders = getActiveOrders();
  const newActiveOrder = {
    id: Date.now(),
    order_number: orderNum,
    invoice: invoiceNum,
    order_type: currentOrderType,
    table_number: tableNumber,
    customer_name: customerName,
    cashier_name: user.name || "Budi Santoso",
    created_at: new Date().toISOString(),
    status: "in_progress",
    payment_status: "Lunas",
    payment_method: selectedPaymentMethod,
    total_amount: grandTotal,
    items: cart.map(i => ({
      product_id: i.id,
      name: i.name,
      qty: i.qty,
      price: i.price,
      notes: ""
    }))
  };
  activeOrders.unshift(newActiveOrder);
  saveActiveOrders(activeOrders);

  // Render Thermal Receipt
  renderReceiptModal(newTransaction);

  // Close payment modal
  closePaymentModal();

  // Reset Cart & Input Pelanggan
  cart = [];
  document.getElementById("cartDiscountInput").value = 0;
  if (document.getElementById("posCustomerInput")) document.getElementById("posCustomerInput").value = "";
  if (document.getElementById("posTableInput")) document.getElementById("posTableInput").value = "";
  updateCartUI();

  // Re-render catalog so updated stock shows immediately
  renderCatalog();

  // Open Receipt Modal
  document.getElementById("modalPosReceipt").classList.add("active");
  showToast(`Transaksi ${invoiceNum} sukses! Dicatat di Riwayat & diteruskan ke Barista.`, "success");
}

/* Render Receipt Modal Content */
function renderReceiptModal(trx) {
  const container = document.getElementById("posReceiptContent");
  if (!container) return;

  container.innerHTML = `
    <div class="receipt-header">
      <div class="receipt-store-title">ZETTCOFFEE SHOP</div>
      <div>Jl. Senopati No. 45, Jakarta Selatan</div>
      <div>Telp: 021-7890123 • Wi-Fi: ZettCoffee_5G</div>
      <div class="receipt-divider"></div>
      <div style="text-align: left; font-size: 11px; line-height: 1.5;">
        <div>No. Faktur  : <strong>${trx.invoice}</strong></div>
        <div>Barista/Kasir: ${trx.user_name}</div>
        <div>Waktu Order  : ${formatDateTime(trx.created_at)}</div>
        <div>Layanan      : <strong>${trx.order_type}</strong></div>
      </div>
    </div>

    <div class="receipt-divider"></div>

    <div style="display: flex; flex-direction: column; gap: 4px;">
      ${trx.items.map(item => `
        <div>
          <div style="font-weight: 600;">${item.name}</div>
          <div style="display: flex; justify-content: space-between; font-size: 11px; color: #333;">
            <span>${item.qty} x ${formatRupiah(item.price)}</span>
            <span>${formatRupiah(item.subtotal)}</span>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="receipt-divider"></div>

    <div class="receipt-item-row">
      <span>Subtotal:</span>
      <span>${formatRupiah(trx.subtotal)}</span>
    </div>
    <div class="receipt-item-row">
      <span>PB1 Resto (10%):</span>
      <span>${formatRupiah(trx.tax)}</span>
    </div>
    <div class="receipt-item-row">
      <span>Diskon Promo:</span>
      <span>${formatRupiah(trx.discount)}</span>
    </div>

    <div class="receipt-divider"></div>

    <div class="receipt-total-row">
      <span>TOTAL BAYAR:</span>
      <span>${formatRupiah(trx.total_amount)}</span>
    </div>
    <div class="receipt-item-row">
      <span>Metode Bayar (${trx.payment_method}):</span>
      <span>${formatRupiah(trx.cash_tendered)}</span>
    </div>
    <div class="receipt-item-row">
      <span>Kembalian:</span>
      <span>${formatRupiah(trx.change_due)}</span>
    </div>

    <div class="receipt-footer">
      <div>Terima kasih atas kunjungan Anda!</div>
      <div>Nikmati harimu bersama racikan kopi terbaik ZettCoffee.</div>
      <div style="margin-top: 4px; font-size: 9px;">*** STRUK RESMI ZETTCOFFEE SHOP ***</div>
    </div>
  `;
}

window.closePaymentModal = function() {
  document.getElementById("modalPayment").classList.remove("active");
};

window.closeReceiptModal = function() {
  document.getElementById("modalPosReceipt").classList.remove("active");
};

/* ==========================================================================
   KEYBOARD SHORTCUTS & GLOBAL BARCODE SCANNER LISTENER
   ========================================================================== */
let barcodeBuffer = '';
let barcodeTimeout = null;

function setupKeyboardAndScanner() {
  window.addEventListener('keydown', (e) => {
    const activeEl = document.activeElement;
    const activeTag = activeEl ? activeEl.tagName.toLowerCase() : '';

    // Pintasan F1: Fokus ke Kolom Pencarian Menu
    if (e.key === 'F1') {
      e.preventDefault();
      const sInput = document.getElementById("posSearchInput");
      if (sInput) {
        sInput.focus();
        sInput.select();
      }
      return;
    }

    // Pintasan F4: Buka Modal Pembayaran (Checkout)
    if (e.key === 'F4') {
      e.preventDefault();
      const btnPay = document.getElementById("btnOpenPayment");
      if (btnPay && !btnPay.disabled && cart.length > 0) {
        btnPay.click();
      }
      return;
    }

    // Pintasan Esc: Tutup Modal yang sedang terbuka
    if (e.key === 'Escape') {
      closePaymentModal();
      closeReceiptModal();
      closeShiftModal();
      if (activeTag === 'input') activeEl.blur();
      return;
    }

    // Jika pengguna sedang mengetik di input form teks, jangan tangkap sebagai barcode scanner
    if (activeTag === 'input' || activeTag === 'textarea') {
      return;
    }

    // Deteksi Barcode Scanner USB / Bluetooth (Karakter cepat yang diakhiri Enter)
    if (e.key === 'Enter') {
      if (barcodeBuffer.trim().length >= 3) {
        handleGlobalBarcodeScan(barcodeBuffer.trim());
        barcodeBuffer = '';
      }
      return;
    }

    if (e.key.length === 1) {
      barcodeBuffer += e.key;
      clearTimeout(barcodeTimeout);
      barcodeTimeout = setTimeout(() => {
        barcodeBuffer = '';
      }, 150);
    }
  });
}

function handleGlobalBarcodeScan(barcode) {
  const products = getProducts();
  const q = barcode.toLowerCase();
  const matched = products.find(p => 
    (p.barcode && p.barcode.toLowerCase() === q) || 
    p.sku.toLowerCase() === q
  );

  if (matched) {
    addToCart(matched.id);
    showToast(`Scan Barcode: ${matched.name} ditambahkan ke keranjang`, "success");
  } else {
    showToast(`Barcode ${barcode} tidak terdaftar di katalog`, "warning");
  }
}

/* ==========================================================================
   MANAJEMEN SHIFT KASIR & REKONSILIASI KAS (BLIND COUNT)
   ========================================================================== */
let currentActiveShiftData = null;

window.openShiftModal = async function() {
  const modal = document.getElementById("modalShiftManagement");
  if (!modal) return;

  const banner = document.getElementById("shiftStatusBanner");
  const secOpen = document.getElementById("sectionOpenShift");
  const secClose = document.getElementById("sectionCloseShift");

  modal.classList.add("active");
  banner.innerHTML = "Memeriksa status shift kasir...";

  let activeShift = null;
  if (typeof ajaxGetActiveShift === 'function' && window.location.protocol.startsWith('http')) {
    try {
      const res = await ajaxGetActiveShift();
      if (res && res.has_active_shift) {
        activeShift = res.data;
      }
    } catch (e) {}
  }

  // Fallback status shift lokal jika offline
  if (!activeShift) {
    try {
      activeShift = JSON.parse(localStorage.getItem("POS_ACTIVE_SHIFT_DATA"));
    } catch (e) {}
  }

  currentActiveShiftData = activeShift;

  if (activeShift && activeShift.status === 'OPEN') {
    // Tampilkan form Tutup Shift & Rekonsiliasi Kas
    document.getElementById("shiftModalTitle").textContent = "Tutup Shift & Rekonsiliasi Kas";
    banner.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between;">
        <div>
          <span class="badge badge-success">SHIFT AKTIF</span>
          <div style="font-weight: 700; font-size: 14px; margin-top: 4px;">${activeShift.cashier_name || 'Kasir'}</div>
          <div style="font-size: 11px; color: var(--text-muted);">Dibuka sejak: ${formatDateTime(activeShift.opened_at)}</div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 11px; color: var(--text-muted);">Modal Awal:</div>
          <strong style="color: var(--primary);">${formatRupiah(activeShift.start_cash)}</strong>
        </div>
      </div>
    `;

    secOpen.style.display = "none";
    secClose.style.display = "block";

    // Hitung penjualan kas lokal jika data backend kosong
    const startCash = parseFloat(activeShift.start_cash) || 0;
    const transactions = getTransactions().filter(t => t.status !== 'Batal' && new Date(t.created_at) >= new Date(activeShift.opened_at));
    const cashSales = transactions.filter(t => t.payment_method === 'TUNAI').reduce((acc, t) => acc + (t.total_amount || 0), 0);
    const nonCashSales = transactions.filter(t => t.payment_method !== 'TUNAI').reduce((acc, t) => acc + (t.total_amount || 0), 0);
    const expected = startCash + cashSales;

    activeShift.expected_drawer_cash = expected;

    document.getElementById("shiftRecapStartCash").textContent = formatRupiah(startCash);
    document.getElementById("shiftRecapCashSales").textContent = formatRupiah(cashSales);
    document.getElementById("shiftRecapNonCash").textContent = formatRupiah(nonCashSales);
    document.getElementById("shiftRecapExpectedCash").textContent = formatRupiah(expected);

    document.getElementById("inputActualCash").value = "";
    document.getElementById("shiftDiffAlert").style.display = "none";
  } else {
    // Tampilkan form Buka Shift Baru
    document.getElementById("shiftModalTitle").textContent = "Buka Shift Kasir Baru";
    banner.innerHTML = `
      <div style="color: #475569;">
        <strong>Tidak ada shift aktif saat ini.</strong> Masukkan modal kas kecil untuk memulai sesi penjualan baru.
      </div>
    `;
    secOpen.style.display = "block";
    secClose.style.display = "none";
    document.getElementById("inputStartCash").value = 200000;
  }
};

window.closeShiftModal = function() {
  const modal = document.getElementById("modalShiftManagement");
  if (modal) modal.classList.remove("active");
};

window.updateShiftDifferencePreview = function() {
  const actualInput = document.getElementById("inputActualCash");
  const alertEl = document.getElementById("shiftDiffAlert");
  if (!actualInput || !alertEl || !currentActiveShiftData) return;

  const actual = parseFloat(actualInput.value) || 0;
  const expected = parseFloat(currentActiveShiftData.expected_drawer_cash) || 0;
  const diff = actual - expected;

  alertEl.style.display = "block";
  if (diff === 0) {
    alertEl.style.color = "var(--success)";
    alertEl.textContent = "Kas Sempurna: Uang fisik pas dengan perhitungan sistem.";
  } else if (diff > 0) {
    alertEl.style.color = "var(--primary)";
    alertEl.textContent = `Kas Lebih: Terdapat kelebihan uang sebesar ${formatRupiah(diff)}`;
  } else {
    alertEl.style.color = "var(--danger)";
    alertEl.textContent = `Kas Kurang: Uang fisik kurang sebesar ${formatRupiah(Math.abs(diff))}`;
  }
};

window.submitOpenShift = async function() {
  const startCash = parseFloat(document.getElementById("inputStartCash")?.value) || 0;
  const notes = document.getElementById("inputShiftNotes")?.value.trim() || "Shift Kasir Baru";
  const user = getCurrentUser();

  const newShift = {
    id: Date.now(),
    user_id: user.id || 2,
    cashier_name: user.name || "Budi Santoso",
    start_cash: startCash,
    status: 'OPEN',
    notes: notes,
    opened_at: new Date().toISOString()
  };

  localStorage.setItem("POS_ACTIVE_SHIFT_DATA", JSON.stringify(newShift));

  if (typeof ajaxOpenShift === 'function' && window.location.protocol.startsWith('http')) {
    try {
      await ajaxOpenShift(startCash, notes);
    } catch (e) {}
  }

  showToast(`Shift kasir berhasil dibuka dengan modal ${formatRupiah(startCash)}!`, "success");
  closeShiftModal();
};

window.submitCloseShift = async function() {
  const actualInput = document.getElementById("inputActualCash");
  const notes = document.getElementById("inputCloseShiftNotes")?.value.trim() || "";

  if (!actualInput || actualInput.value === "") {
    showToast("Silakan hitung dan masukkan nominal uang fisik nyata di laci!", "error");
    if (actualInput) actualInput.focus();
    return;
  }

  const actualCash = parseFloat(actualInput.value) || 0;
  const shiftId = currentActiveShiftData ? currentActiveShiftData.id : 0;

  if (typeof ajaxCloseShift === 'function' && window.location.protocol.startsWith('http')) {
    try {
      await ajaxCloseShift(shiftId, actualCash, notes);
    } catch (e) {}
  }

  localStorage.removeItem("POS_ACTIVE_SHIFT_DATA");
  showToast("Shift kasir berhasil ditutup dan data kas telah direkonsiliasi (Z-Report).", "success");
  closeShiftModal();
};
