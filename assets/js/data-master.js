/* ==========================================================================
   DATA-MASTER.JS - Product Catalog CRUD, Quick Stock Controls & Inspector
   ========================================================================== */

let selectedProductId = null;
let currentCategoryFilter = 'all';
let masterSearchQuery = '';

document.addEventListener("DOMContentLoaded", async () => {
  if (typeof ajaxGetProducts === 'function' && window.location.protocol.startsWith('http')) {
    try {
      await ajaxGetProducts();
    } catch (e) {}
  }
  renderProductTable();
  setupCategoryFilters();
  setupProductSearch();
  setupExportCSV();
  setupExcelImportListeners();
});

/* Render Table Rows and Counts */
function renderProductTable() {
  const tbody = document.getElementById("productsTbody");
  if (!tbody) return;

  const user = getCurrentUser();
  const isKasir = typeof isKasirUser === "function" ? isKasirUser(user) : !(user && String(user.role || "").toLowerCase().includes("admin"));

  // Penyesuaian UI header & tabel untuk Kasir (Read-Only)
  const btnTambah = document.getElementById("btnTambahProduk");
  if (btnTambah) btnTambah.style.display = isKasir ? "none" : "inline-flex";

  const adminBtns = document.querySelectorAll(".admin-only-btn");
  adminBtns.forEach(btn => btn.style.display = isKasir ? "none" : "inline-flex");

  const badgeReadOnly = document.getElementById("badgeReadOnlyKasir");
  if (badgeReadOnly) badgeReadOnly.style.display = isKasir ? "inline-block" : "none";

  const thStock = document.getElementById("thStockHeader");
  if (thStock) thStock.textContent = isKasir ? "Sisa Stok" : "Kontrol Stok (-/+)";

  const thAction = document.getElementById("thActionHeader");
  if (thAction) thAction.style.display = isKasir ? "none" : "";

  // Tips card penyesuaian teks
  const tipsTitle = document.getElementById("tipsCardTitle");
  const tipsText = document.getElementById("tipsCardText");
  if (isKasir) {
    if (tipsTitle) tipsTitle.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;">${getPosIcon('eye', 15)} Hak Akses: Lihat Saja</span>`;
    if (tipsText) tipsText.innerHTML = "Sebagai <strong>Kasir</strong>, Anda memiliki akses baca untuk memeriksa sisa stok dan harga jual produk. Penambahan produk baru, perubahan data, dan penyesuaian stok hanya dapat dilakukan oleh <strong>Admin</strong>.";
  } else {
    if (tipsTitle) tipsTitle.innerHTML = "Tips Kontrol Stok Cepat";
    if (tipsText) tipsText.innerHTML = "Gunakan tombol <strong>[-]</strong> dan <strong>[+]</strong> pada kolom tabel untuk mengubah kuantitas stok tanpa membuka formulir edit. Data otomatis tersimpan ke <em>LocalStorage</em>.";
  }

  const products = getProducts();
  updateCategoryCounters(products);

  // Filter products
  let filtered = [...products];

  if (currentCategoryFilter === 'critical') {
    filtered = filtered.filter(p => p.stock <= p.min_stock);
  } else if (currentCategoryFilter !== 'all') {
    filtered = filtered.filter(p => p.category_name === currentCategoryFilter);
  }

  if (masterSearchQuery.trim() !== '') {
    const q = masterSearchQuery.toLowerCase();
    filtered = filtered.filter(p => 
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.barcode && p.barcode.toLowerCase().includes(q))
    );
  }

  // Update showing text
  const showingEl = document.getElementById("showingCountText");
  if (showingEl) showingEl.textContent = `Menampilkan ${filtered.length} dari ${products.length} produk`;

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="${isKasir ? 7 : 8}" style="text-align: center; padding: 40px; color: var(--text-muted);">
          Tidak ditemukan produk yang cocok dengan pencarian atau filter.
        </td>
      </tr>
    `;
    return;
  }

  // Populate rows
  tbody.innerHTML = filtered.map((prod, index) => {
    let stockBadge = '<span class="badge badge-success"><span class="status-dot"></span> Aman</span>';
    if (prod.stock <= 0) {
      stockBadge = '<span class="badge badge-danger"><span class="status-dot"></span> Habis</span>';
    } else if (prod.stock <= prod.min_stock) {
      stockBadge = '<span class="badge badge-warning"><span class="status-dot"></span> Kritis</span>';
    }

    const isSelected = prod.id === selectedProductId;
    const rowClass = isSelected ? 'style="background: var(--primary-light);"' : '';

    let stockColumnHtml = "";
    if (isKasir) {
      stockColumnHtml = `
        <td>
          <span style="font-weight: 700; color: var(--text-primary); font-size: 13px;">${prod.stock} pcs</span>
        </td>
      `;
    } else {
      stockColumnHtml = `
        <td onclick="event.stopPropagation();">
          <div class="stock-stepper">
            <button class="stepper-btn" onclick="adjustProductStock(${prod.id}, -1)" ${prod.stock <= 0 ? 'disabled' : ''} title="Kurangi 1">-</button>
            <span class="stepper-val" id="stock-val-${prod.id}">${prod.stock}</span>
            <button class="stepper-btn" onclick="adjustProductStock(${prod.id}, 1)" title="Tambah 1">+</button>
          </div>
        </td>
      `;
    }

    let actionColumnHtml = "";
    if (!isKasir) {
      actionColumnHtml = `
        <td class="col-action" style="text-align: right;" onclick="event.stopPropagation();">
          <div style="display: flex; gap: 6px; justify-content: flex-end;">
            <a href="form.html?id=${prod.id}" class="btn btn-secondary btn-sm" title="Edit Produk">
              ${getPosIcon('edit', 13)} Edit
            </a>
            <button class="btn btn-danger-outline btn-sm" onclick="confirmDeleteProduct(${prod.id})" title="Hapus Produk">
              ${getPosIcon('trash', 13)}
            </button>
          </div>
        </td>
      `;
    }

    return `
      <tr data-product-id="${prod.id}" ${rowClass} onclick="selectProduct(${prod.id})" style="cursor: pointer;">
        <td style="font-weight: 600; color: var(--text-muted);">${index + 1}</td>
        <td>
          <img src="${prod.image || 'https://placehold.co/40x40?text=Item'}" 
               alt="${prod.name}" 
               style="width: 40px; height: 40px; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle);"
               onerror="this.src='https://placehold.co/40x40?text=Item'">
        </td>
        <td>
          <div style="font-weight: 700; color: var(--text-primary); font-size: 13px;">${prod.name}</div>
          <div style="font-size: 11px; color: var(--text-muted); font-family: monospace;">${prod.sku} • Barcode: ${prod.barcode || '-'}</div>
        </td>
        <td>
          <span class="badge badge-muted">${prod.category_name}</span>
        </td>
        <td>
          <strong style="color: var(--text-primary);">${formatRupiah(prod.selling_price)}</strong>
        </td>
        ${stockColumnHtml}
        <td>${stockBadge}</td>
        ${actionColumnHtml}
      </tr>
    `;
  }).join('');

  // Auto select first item if none selected or if selected item was deleted
  if (!selectedProductId && filtered.length > 0) {
    selectProduct(filtered[0].id);
  } else if (selectedProductId) {
    const stillExists = filtered.find(p => p.id === selectedProductId);
    if (stillExists) {
      updateInspector(stillExists);
    } else if (filtered.length > 0) {
      selectProduct(filtered[0].id);
    }
  }
}

/* Update category badge numbers */
function updateCategoryCounters(products) {
  const totalEl = document.getElementById("totalProductLabel");
  if (totalEl) totalEl.textContent = `${products.length} Menu`;

  const countAll = document.getElementById("countAllProducts");
  if (countAll) countAll.textContent = products.length;

  const countCoffee = document.getElementById("countCoffee");
  if (countCoffee) countCoffee.textContent = products.filter(p => p.category_name === "Coffee").length;

  const countNonCoffee = document.getElementById("countNonCoffee");
  if (countNonCoffee) countNonCoffee.textContent = products.filter(p => p.category_name === "Non-Coffee").length;

  const countPastry = document.getElementById("countPastry");
  if (countPastry) countPastry.textContent = products.filter(p => p.category_name === "Pastry & Bakery").length;

  const countMeals = document.getElementById("countMeals");
  if (countMeals) countMeals.textContent = products.filter(p => p.category_name === "Meals & Snacks").length;

  const countCrit = document.getElementById("countCritical");
  if (countCrit) countCrit.textContent = products.filter(p => p.stock <= p.min_stock).length;
}

/* Select product and inspect */
function selectProduct(id) {
  selectedProductId = id;
  const products = getProducts();
  const product = products.find(p => p.id === id);
  if (!product) return;

  updateInspector(product);

  // Highlight selected row in table without full re-render
  const rows = document.querySelectorAll("#productsTbody tr");
  rows.forEach(r => r.style.background = "");
  const targetRow = document.querySelector(`#productsTbody tr[data-product-id="${id}"]`);
  if (targetRow) {
    targetRow.style.background = "var(--primary-light)";
  }
}

/* Update Right Side Inspector */
function updateInspector(product) {
  const user = getCurrentUser();
  const isKasir = typeof isKasirUser === "function" ? isKasirUser(user) : !(user && String(user.role || "").toLowerCase().includes("admin"));

  const imgEl = document.getElementById("inspectorImg");
  const catEl = document.getElementById("inspectorCategoryBadge");
  const titleEl = document.getElementById("inspectorTitle");
  const skuEl = document.getElementById("inspectorSku");
  const stockEl = document.getElementById("inspectorStock");
  const minStockEl = document.getElementById("inspectorMinStock");
  const costEl = document.getElementById("inspectorCostPrice");
  const sellingEl = document.getElementById("inspectorSellingPrice");
  const marginEl = document.getElementById("inspectorMargin");
  const editBtn = document.getElementById("inspectorEditBtn");
  const delBtn = document.getElementById("inspectorDeleteBtn");

  // Sembunyikan harga modal, margin laba, dan tombol aksi untuk Kasir
  const costRow = document.getElementById("inspectorCostPriceRow");
  if (costRow) costRow.style.display = isKasir ? "none" : "flex";

  const marginRow = document.getElementById("inspectorMarginRow");
  if (marginRow) marginRow.style.display = isKasir ? "none" : "flex";

  const actionBox = document.getElementById("inspectorActionButtons");
  if (actionBox) actionBox.style.display = isKasir ? "none" : "flex";

  if (imgEl) imgEl.src = product.image || 'https://placehold.co/300x160?text=No+Image';
  if (catEl) catEl.textContent = product.category_name;
  if (titleEl) titleEl.textContent = product.name;
  if (skuEl) skuEl.textContent = `${product.sku} • Barcode: ${product.barcode || '-'}`;
  if (stockEl) {
    stockEl.textContent = `${product.stock} Pcs`;
    if (product.stock <= 0) stockEl.style.color = "var(--danger)";
    else if (product.stock <= product.min_stock) stockEl.style.color = "var(--warning)";
    else stockEl.style.color = "var(--text-primary)";
  }
  if (minStockEl) minStockEl.textContent = `${product.min_stock} Pcs`;
  if (costEl) costEl.textContent = formatRupiah(product.cost_price);
  if (sellingEl) sellingEl.textContent = formatRupiah(product.selling_price);

  // Profit Margin calculation
  if (marginEl) {
    const profit = (product.selling_price || 0) - (product.cost_price || 0);
    const marginPct = product.selling_price > 0 ? ((profit / product.selling_price) * 100).toFixed(1) : 0;
    marginEl.textContent = `+${marginPct}% (${formatRupiah(profit)})`;
    marginEl.className = profit > 0 ? "badge badge-success" : "badge badge-warning";
  }

  if (editBtn) editBtn.href = `form.html?id=${product.id}`;
  if (delBtn) delBtn.onclick = () => confirmDeleteProduct(product.id);
}

/* Quick Stock Adjustment (- / +) */
function adjustProductStock(productId, delta) {
  const user = getCurrentUser();
  const isKasir = typeof isKasirUser === "function" ? isKasirUser(user) : !(user && String(user.role || "").toLowerCase().includes("admin"));
  if (isKasir) {
    showToast("Akses ditolak: Kasir hanya memiliki akses Lihat Saja.", "warning");
    return;
  }

  let products = getProducts();
  const index = products.findIndex(p => p.id === productId);
  if (index === -1) return;

  const currentStock = products[index].stock || 0;
  const newStock = Math.max(0, currentStock + delta);

  if (currentStock === newStock && delta < 0) {
    showToast("Stok sudah habis (0)!", "error");
    return;
  }

  products[index].stock = newStock;
  saveProducts(products);

  // Sinkronkan ke database MySQL jika online
  if (typeof ajaxSaveProduct === 'function') {
    ajaxSaveProduct(products[index]).catch(() => {});
  }

  showToast(`Stok ${products[index].name} diubah ke ${newStock} pcs`, "success");
  renderProductTable();
}

/* Delete Product Confirmation */
function confirmDeleteProduct(productId) {
  const user = getCurrentUser();
  const isKasir = typeof isKasirUser === "function" ? isKasirUser(user) : !(user && String(user.role || "").toLowerCase().includes("admin"));
  if (isKasir) {
    showToast("Akses ditolak: Kasir hanya memiliki akses Lihat Saja.", "warning");
    return;
  }

  const products = getProducts();
  const product = products.find(p => p.id === productId);
  if (!product) return;

  showConfirmDialog({
    title: "Hapus Produk dari Master?",
    message: `Apakah Anda yakin ingin menghapus produk "${product.name}" (${product.sku})? Tindakan ini tidak dapat dibatalkan.`,
    isDanger: true,
    confirmText: "Ya, Hapus Produk",
    onConfirm: () => {
      const updated = products.filter(p => p.id !== productId);
      saveProducts(updated);

      // Hapus di MySQL jika online
      if (typeof ajaxDeleteProduct === 'function') {
        ajaxDeleteProduct(productId).catch(() => {});
      }

      showToast(`Produk "${product.name}" berhasil dihapus`, "success");
      if (selectedProductId === productId) {
        selectedProductId = null;
      }
      renderProductTable();
    }
  });
}

/* Category Filter Tabs Setup */
function setupCategoryFilters() {
  const pills = document.querySelectorAll("#categoryFilterGroup .filter-pill");
  pills.forEach(pill => {
    pill.addEventListener("click", () => {
      pills.forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      currentCategoryFilter = pill.getAttribute("data-cat");
      renderProductTable();
    });
  });
}

/* Search Input Setup */
function setupProductSearch() {
  const input = document.getElementById("productSearchInput");
  if (input) {
    input.addEventListener("input", (e) => {
      masterSearchQuery = e.target.value;
      renderProductTable();
    });
  }
}

/* Export Product Table to CSV */
function setupExportCSV() {
  const btn = document.getElementById("btnExportProducts");
  if (btn) {
    btn.addEventListener("click", () => {
      const products = getProducts();
      const headers = ["ID", "SKU", "Barcode", "Nama Produk", "Kategori", "Harga Modal", "Harga Jual", "Stok", "Min Stok"];
      const rows = products.map(p => [
        p.id,
        p.sku,
        p.barcode || "",
        p.name,
        p.category_name,
        p.cost_price,
        p.selling_price,
        p.stock,
        p.min_stock
      ]);
      exportToCSV("master_produk_pos", headers, rows);
    });
  }
}

/* ==========================================================================
   EXCEL & CSV SYNCHRONIZATION ENGINE (RETAIL STYLE UPSERT & REPLACE)
   ========================================================================== */

let parsedImportProducts = [];

window.openImportExcelModal = function() {
  const modal = document.getElementById("modalImportExcel");
  if (modal) {
    modal.classList.add("active");
    resetImportFileInput();
  }
};

window.closeImportExcelModal = function() {
  const modal = document.getElementById("modalImportExcel");
  if (modal) modal.classList.remove("active");
};

window.resetImportFileInput = function() {
  const fileInput = document.getElementById("excelFileInput");
  if (fileInput) fileInput.value = "";
  const dropzone = document.getElementById("excelDropzone");
  if (dropzone) dropzone.style.display = "block";
  const fileInfo = document.getElementById("importFileInfo");
  if (fileInfo) fileInfo.style.display = "none";
  const previewSection = document.getElementById("importPreviewSection");
  if (previewSection) previewSection.style.display = "none";
  const btnSync = document.getElementById("btnExecuteSync");
  if (btnSync) btnSync.disabled = true;
  parsedImportProducts = [];
};

function setupExcelImportListeners() {
  const fileInput = document.getElementById("excelFileInput");
  const dropzone = document.getElementById("excelDropzone");

  if (!fileInput) return;

  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) handleSelectedExcelFile(file);
  });

  if (dropzone) {
    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.style.borderColor = "var(--primary)";
        dropzone.style.backgroundColor = "var(--primary-light)";
      });
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.style.borderColor = "var(--primary)";
        dropzone.style.backgroundColor = "var(--bg-surface-muted)";
      });
    });

    dropzone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const file = dt.files[0];
      if (file) handleSelectedExcelFile(file);
    });
  }
}

function handleSelectedExcelFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (!['xlsx', 'xls', 'csv'].includes(ext)) {
    showToast("Format file tidak didukung! Harap pilih file .xlsx, .xls, atau .csv", "error");
    return;
  }

  showToast(`Membaca file "${file.name}"...`, "info");

  if (['xlsx', 'xls'].includes(ext) && typeof XLSX !== 'undefined') {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rawJson = XLSX.utils.sheet_to_json(sheet, { defval: "" });
        processParsedImportRows(rawJson, file.name);
      } catch (err) {
        showToast("Gagal membaca berkas Excel: " + err.message, "error");
      }
    };
    reader.readAsArrayBuffer(file);
  } else {
    // CSV parser fallback
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const parsed = parseCSV(text);
        processParsedImportRows(parsed, file.name);
      } catch (err) {
        showToast("Gagal memproses berkas CSV: " + err.message, "error");
      }
    };
    reader.readAsText(file);
  }
}

function processParsedImportRows(rawRows, fileName) {
  if (!rawRows || rawRows.length === 0) {
    showToast("File tidak memiliki baris data atau kosong!", "warning");
    return;
  }

  const existingProducts = getProducts();
  const normalized = [];

  rawRows.forEach((row, idx) => {
    // Normalize keys
    const cleanRow = {};
    Object.keys(row).forEach(k => {
      const cleanKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
      cleanRow[cleanKey] = row[k];
    });

    const sku = String(cleanRow['sku'] || cleanRow['kodesku'] || '').trim();
    const name = String(cleanRow['name'] || cleanRow['namaproduk'] || cleanRow['menu'] || '').trim();
    if (!sku && !name) return; // skip empty

    const barcode = String(cleanRow['barcode'] || cleanRow['kodebarcode'] || '').trim();
    const category_name = String(cleanRow['categoryname'] || cleanRow['category'] || cleanRow['kategori'] || 'Coffee').trim();
    const cost_price = parseFloat(String(cleanRow['costprice'] || cleanRow['hargamodal'] || 0).replace(/[^0-9.]/g, '')) || 0;
    const selling_price = parseFloat(String(cleanRow['sellingprice'] || cleanRow['hargajual'] || 0).replace(/[^0-9.]/g, '')) || 0;
    const stock = parseInt(String(cleanRow['stock'] || cleanRow['stok'] || 0).replace(/[^0-9]/g, '')) || 0;
    const min_stock = parseInt(String(cleanRow['minstock'] || cleanRow['stokminimum'] || 5).replace(/[^0-9]/g, '')) || 5;
    const image = String(cleanRow['image'] || cleanRow['gambar'] || cleanRow['fotoproduk'] || '').trim();

    const existing = existingProducts.find(p => p.sku && p.sku.toLowerCase() === sku.toLowerCase());

    normalized.push({
      sku: sku || `COF-${String(idx + 1).padStart(3, '0')}`,
      barcode,
      name: name || "Menu Baru",
      category_name,
      cost_price,
      selling_price,
      stock,
      min_stock,
      image,
      isExisting: !!existing,
      existingId: existing ? existing.id : null
    });
  });

  if (normalized.length === 0) {
    showToast("Tidak ada data produk yang valid di file ini.", "warning");
    return;
  }

  parsedImportProducts = normalized;

  // Show file info
  document.getElementById("excelDropzone").style.display = "none";
  document.getElementById("importFileInfo").style.display = "block";
  document.getElementById("importFileName").textContent = fileName;
  document.getElementById("importFileRowCount").textContent = `(${normalized.length} produk siap disinkronkan)`;
  document.getElementById("importPreviewSection").style.display = "block";
  document.getElementById("btnExecuteSync").disabled = false;

  // Render preview table
  const tbody = document.getElementById("importPreviewTbody");
  const updateCount = normalized.filter(p => p.isExisting).length;
  const newCount = normalized.filter(p => !p.isExisting).length;

  document.getElementById("importSummaryBadges").innerHTML = `
    <span class="badge badge-warning">${updateCount} Diperbarui</span>
    <span class="badge badge-success">${newCount} Menu Baru</span>
  `;

  tbody.innerHTML = normalized.map((p, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${p.sku}</strong></td>
      <td>${p.name}</td>
      <td><span class="badge badge-secondary" style="font-size: 10px;">${p.category_name}</span></td>
      <td>${formatRupiah(p.cost_price)}</td>
      <td><strong style="color: var(--primary);">${formatRupiah(p.selling_price)}</strong></td>
      <td><span class="badge ${p.stock > 5 ? 'badge-success' : 'badge-danger'}" style="font-size: 10px;">${p.stock}</span></td>
      <td>
        ${p.isExisting 
          ? `<span class="badge badge-warning" style="font-size: 10px; display: inline-flex; align-items: center; gap: 4px;">${getPosIcon('refresh', 11)} Update Harga/Stok</span>` 
          : `<span class="badge badge-success" style="font-size: 10px; display: inline-flex; align-items: center; gap: 4px;">${getPosIcon('plus', 11)} Menu Baru</span>`}
      </td>
    </tr>
  `).join('');
}

window.executeProductSync = function() {
  if (!parsedImportProducts || parsedImportProducts.length === 0) {
    showToast("Tidak ada data untuk disinkronkan!", "error");
    return;
  }

  const mode = document.querySelector('input[name="importSyncMode"]:checked')?.value || 'upsert';
  let products = getProducts();
  let updatedCount = 0;
  let addedCount = 0;

  if (mode === 'replace') {
    products = parsedImportProducts.map((p, idx) => ({
      id: idx + 1,
      sku: p.sku,
      barcode: p.barcode,
      name: p.name,
      category_name: p.category_name,
      cost_price: p.cost_price,
      selling_price: p.selling_price,
      stock: p.stock,
      min_stock: p.min_stock,
      image: p.image || "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=300&auto=format&fit=crop&q=60"
    }));
    addedCount = products.length;
  } else {
    // UPSERT
    let maxId = products.length > 0 ? Math.max(...products.map(p => p.id || 0)) : 0;
    parsedImportProducts.forEach(item => {
      const idx = products.findIndex(p => p.sku && p.sku.toLowerCase() === item.sku.toLowerCase());
      if (idx !== -1) {
        // Update existing
        products[idx] = {
          ...products[idx],
          barcode: item.barcode || products[idx].barcode,
          name: item.name || products[idx].name,
          category_name: item.category_name || products[idx].category_name,
          cost_price: item.cost_price,
          selling_price: item.selling_price,
          stock: item.stock,
          min_stock: item.min_stock,
          image: item.image || products[idx].image
        };
        updatedCount++;
      } else {
        // Add new
        maxId++;
        products.push({
          id: maxId,
          sku: item.sku,
          barcode: item.barcode,
          name: item.name,
          category_name: item.category_name,
          cost_price: item.cost_price,
          selling_price: item.selling_price,
          stock: item.stock,
          min_stock: item.min_stock,
          image: item.image || "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=300&auto=format&fit=crop&q=60"
        });
        addedCount++;
      }
    });
  }

  saveProducts(products);

  // Sync to MySQL backend if available
  if (typeof fetch !== 'undefined') {
    fetch('../api/import_products.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, products })
    }).catch(() => {/* offline/standalone fallback */});
  }

  showToast(`Sinkronisasi selesai! ${updatedCount} produk diperbarui, ${addedCount} menu baru ditambahkan.`, "success");
  closeImportExcelModal();
  renderProductTable();
};

window.downloadProductTemplate = function() {
  const products = getProducts();
  const csvContent = exportProductsToCSV(products);
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `template_master_zettcoffee_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast("Template CSV ZettCoffee berhasil diunduh!", "success");
};

/* ==========================================================================
   QRIS MANAGEMENT MODAL & SYNC LOGIC
   ========================================================================== */

window.openQrisModal = function() {
  const modal = document.getElementById("modalQrisSettings");
  if (!modal) return;

  const config = getQrisConfig();
  document.getElementById("qrisMerchantName").value = config.merchant_name || "ZettCoffee Official";
  document.getElementById("qrisNmid").value = config.nmid || "ID1020030405060";
  document.getElementById("qrisNotes").value = config.notes || "";
  document.getElementById("previewQrisImg").src = config.image_url;
  document.getElementById("previewQrisMerchantTitle").textContent = config.merchant_name || "ZettCoffee Official";
  document.getElementById("previewQrisNmidText").textContent = config.nmid ? "NMID: " + config.nmid : "";
  document.getElementById("previewQrisNotes").textContent = config.notes || "";

  if (config.gdrive_link) {
    document.getElementById("qrisDriveUrlInput").value = config.gdrive_link;
  }

  modal.classList.add("active");
  setupQrisFormListeners();
};

window.closeQrisModal = function() {
  const modal = document.getElementById("modalQrisSettings");
  if (modal) modal.classList.remove("active");
};

window.switchQrisSourceTab = function(tab) {
  const btnUpload = document.getElementById("btnTabUploadQris");
  const btnDrive = document.getElementById("btnTabDriveQris");
  const contentUpload = document.getElementById("qrisUploadTabContent");
  const contentDrive = document.getElementById("qrisDriveTabContent");

  if (tab === 'upload') {
    btnUpload.classList.add("active");
    btnDrive.classList.remove("active");
    contentUpload.style.display = "block";
    contentDrive.style.display = "none";
  } else {
    btnDrive.classList.add("active");
    btnUpload.classList.remove("active");
    contentUpload.style.display = "none";
    contentDrive.style.display = "block";
  }
};

function setupQrisFormListeners() {
  const nameInput = document.getElementById("qrisMerchantName");
  const nmidInput = document.getElementById("qrisNmid");
  const notesInput = document.getElementById("qrisNotes");
  const fileInput = document.getElementById("qrisImageFileInput");
  const driveInput = document.getElementById("qrisDriveUrlInput");

  if (nameInput) {
    nameInput.addEventListener("input", (e) => {
      document.getElementById("previewQrisMerchantTitle").textContent = e.target.value || "ZettCoffee Official";
    });
  }

  if (nmidInput) {
    nmidInput.addEventListener("input", (e) => {
      document.getElementById("previewQrisNmidText").textContent = e.target.value ? "NMID: " + e.target.value : "";
    });
  }

  if (notesInput) {
    notesInput.addEventListener("input", (e) => {
      document.getElementById("previewQrisNotes").textContent = e.target.value || "";
    });
  }

  if (fileInput) {
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          document.getElementById("previewQrisImg").src = ev.target.result;
        };
        reader.readAsDataURL(file);
      }
    });
  }

  if (driveInput) {
    driveInput.addEventListener("input", (e) => {
      const url = e.target.value.trim();
      if (url) {
        const directImgUrl = normalizeGoogleDriveImageUrl(url);
        document.getElementById("previewQrisImg").src = directImgUrl;
      }
    });
  }
}

window.saveQrisSettingsHandler = function() {
  const merchantName = document.getElementById("qrisMerchantName").value.trim() || "ZettCoffee Official";
  const nmid = document.getElementById("qrisNmid").value.trim();
  const notes = document.getElementById("qrisNotes").value.trim();
  const driveLink = document.getElementById("qrisDriveUrlInput")?.value.trim() || "";
  const previewImgSrc = document.getElementById("previewQrisImg").src;

  const newConfig = {
    merchant_name: merchantName,
    nmid,
    notes,
    image_url: previewImgSrc,
    gdrive_link: driveLink
  };

  saveQrisConfig(newConfig);
  showToast("Pengaturan QRIS berhasil disimpan dan langsung aktif di kasir!", "success");
  closeQrisModal();
};
