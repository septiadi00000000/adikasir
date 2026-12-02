/* ==========================================================================
   FORM.JS - Interactive Product Form Validation, Base64 Image Upload & CRUD
   ========================================================================== */

const DEFAULT_PRODUCT_IMAGE = "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=300&auto=format&fit=crop&q=60";
let isEditMode = false;
let currentEditingId = null;
let currentProductImage = DEFAULT_PRODUCT_IMAGE;

document.addEventListener("DOMContentLoaded", () => {
  // Hanya jalankan jika berada di halaman form produk
  const isFormPage = document.getElementById("productMainForm") || window.location.pathname.toLowerCase().includes("form.html");
  if (!isFormPage) return;

  const user = getCurrentUser();
  if (typeof isKasirUser === "function" ? isKasirUser(user) : (user.role || "").toLowerCase() === "kasir") {
    showToast("Akses ditolak: Hanya Admin yang dapat mengelola formulir produk.", "error");
    setTimeout(() => {
      window.location.href = "data-master.html";
    }, 600);
    return;
  }

  initFormMode();
  setupLiveCalculators();
  setupLivePreview();
  setupImageUploadHandler();
  setupFormValidation();
  setupResetButton();
});

/* Detect Mode from URL Query Parameter (?id=...) */
function initFormMode() {
  const user = getCurrentUser();
  if ((user.role || "").toLowerCase() === "kasir") {
    return;
  }

  const urlParams = new URLSearchParams(window.location.search);
  const productId = urlParams.get('id');

  if (productId) {
    const products = getProducts();
    const product = products.find(p => p.id == productId);

    if (product) {
      isEditMode = true;
      currentEditingId = product.id;
      populateFormForEdit(product);
      return;
    }
  }

  // Mode Tambah Baru
  isEditMode = false;
  currentEditingId = null;
  currentProductImage = DEFAULT_PRODUCT_IMAGE;
  generateAutoSku();
  updateLiveCalculations();
  updateLivePreviewCard();
  resetDropzoneToEmpty();
}

/* Auto-generate new SKU based on current products count */
function generateAutoSku() {
  const products = getProducts();
  const nextNum = products.length + 1;
  const skuInput = document.getElementById("productSku");
  if (skuInput && !skuInput.value) {
    skuInput.value = `COF-${String(nextNum).padStart(3, '0')}`;
  }
}

/* Populate fields when in edit mode */
function populateFormForEdit(product) {
  document.getElementById("formHeaderBadge").textContent = "Ubah Data";
  document.getElementById("formHeaderTitle").textContent = `Edit Produk: ${product.name}`;
  document.getElementById("breadcrumbCurrent").textContent = `Edit Produk #${product.id}`;
  document.getElementById("formModeText").textContent = "Edit Mode";
  document.getElementById("btnSubmitForm").innerHTML = `
    <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
      <polyline points="17 21 17 13 7 13 7 21"/>
    </svg>
    Perbarui Data Produk
  `;

  document.getElementById("editProductId").value = product.id;
  document.getElementById("productSku").value = product.sku;
  document.getElementById("productBarcode").value = product.barcode || '';
  document.getElementById("productName").value = product.name;
  document.getElementById("productCategory").value = product.category_name;
  document.getElementById("costPrice").value = product.cost_price;
  document.getElementById("sellingPrice").value = product.selling_price;
  document.getElementById("productStock").value = product.stock;
  document.getElementById("minStock").value = product.min_stock;

  // Set existing image
  currentProductImage = product.image || DEFAULT_PRODUCT_IMAGE;
  const hiddenBase64 = document.getElementById("productImageBase64");
  if (hiddenBase64) hiddenBase64.value = currentProductImage;

  if (product.image && product.image !== DEFAULT_PRODUCT_IMAGE) {
    const isBase64 = product.image.startsWith("data:");
    updateDropzoneUI(
      isBase64 ? `${product.sku}_image.png` : `${product.name}.jpg`,
      0,
      product.image
    );
  } else {
    resetDropzoneToEmpty();
  }

  updateLiveCalculations();
  updateLivePreviewCard();
}

/* ==========================================================================
   IMAGE UPLOAD & FILEREADER BASE64 HANDLER
   ========================================================================== */

function setupImageUploadHandler() {
  const fileInput = document.getElementById("fotoProduk");
  const dropzone = document.getElementById("imageDropzone");

  if (!fileInput || !dropzone) return;

  // Change event saat memilih file via dialog browser
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) handleImageFile(file);
  });

  // Drag and Drop Interactive Events
  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.add("drag-active");
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove("drag-active");
    });
  });

  dropzone.addEventListener("drop", (e) => {
    const dt = e.dataTransfer;
    if (dt && dt.files && dt.files.length > 0) {
      const file = dt.files[0];
      handleImageFile(file);
    }
  });
}

/**
 * Baca file gambar menggunakan FileReader & konversi ke Base64 Data URL
 */
function handleImageFile(file) {
  if (!file.type.startsWith("image/")) {
    showToast("Format file tidak didukung! Harap unggah gambar (PNG, JPG, JPEG, WEBP, GIF).", "error");
    return;
  }

  // Maksimal 5 MB untuk menjaga efisiensi LocalStorage
  if (file.size > 5 * 1024 * 1024) {
    showToast("Ukuran gambar terlalu besar! Maksimal 5 MB.", "warning");
    return;
  }

  const reader = new FileReader();

  reader.onload = (e) => {
    const base64Data = e.target.result;
    currentProductImage = base64Data;

    const hiddenInput = document.getElementById("productImageBase64");
    if (hiddenInput) hiddenInput.value = base64Data;

    // Perbarui Tampilan Dropzone
    updateDropzoneUI(file.name, file.size, base64Data);

    // Perbarui Pratinjau Panel Kanan secara Instan
    updateLivePreviewCard();

    showToast("Foto produk berhasil diunggah & diproses (Base64)!", "success");
  };

  reader.onerror = () => {
    showToast("Gagal membaca berkas gambar dari komputer!", "error");
  };

  reader.readAsDataURL(file);
}

/**
 * Update UI Dropzone ke state berkas terpilih
 */
function updateDropzoneUI(fileName, fileSize, imgSrc) {
  const emptyState = document.getElementById("dropzoneEmptyState");
  const fileInfo = document.getElementById("dropzoneFileInfo");
  const thumb = document.getElementById("dropzoneThumbnail");
  const nameEl = document.getElementById("dropzoneFileName");
  const sizeEl = document.getElementById("dropzoneFileSize");

  if (emptyState) emptyState.style.display = "none";
  if (fileInfo) fileInfo.style.display = "block";
  if (thumb) thumb.src = imgSrc;
  if (nameEl) nameEl.textContent = fileName || "foto_produk.png";

  if (sizeEl) {
    if (fileSize > 0) {
      const sizeKb = (fileSize / 1024).toFixed(1);
      sizeEl.textContent = `${sizeKb} KB • Base64 Tersimpan`;
    } else {
      sizeEl.textContent = "Foto Menu Aktif";
    }
  }
}

/**
 * Kembalikan UI Dropzone ke state kosong
 */
function resetDropzoneToEmpty() {
  const emptyState = document.getElementById("dropzoneEmptyState");
  const fileInfo = document.getElementById("dropzoneFileInfo");
  const fileInput = document.getElementById("fotoProduk");
  const hiddenInput = document.getElementById("productImageBase64");

  if (emptyState) emptyState.style.display = "block";
  if (fileInfo) fileInfo.style.display = "none";
  if (fileInput) fileInput.value = "";
  if (hiddenInput) hiddenInput.value = "";
}

/**
 * Hapus gambar yang diunggah dan kembalikan ke default placeholder
 */
window.removeUploadedImage = function() {
  currentProductImage = DEFAULT_PRODUCT_IMAGE;
  resetDropzoneToEmpty();
  updateLivePreviewCard();
  showToast("Foto produk dihapus. Menggunakan gambar default.", "info");
};

/**
 * Trigger dialog pemilihan file dari tombol Ganti Gambar di panel preview
 */
window.triggerImageUpload = function() {
  const fileInput = document.getElementById("fotoProduk");
  if (fileInput) fileInput.click();
};

/**
 * Pilih gambar preset contoh dari kartu sebelah kanan
 */
window.setPresetImage = function(url) {
  currentProductImage = url;
  const hiddenInput = document.getElementById("productImageBase64");
  if (hiddenInput) hiddenInput.value = url;

  updateDropzoneUI("Preset Coffee Sample", 0, url);
  updateLivePreviewCard();
  showToast("Gambar contoh berhasil dipilih!", "info");
};

/* ==========================================================================
   LIVE CALCULATIONS & PREVIEW CARD
   ========================================================================== */

/* Setup Live Margin and Profit Calculator */
function setupLiveCalculators() {
  const costInput = document.getElementById("costPrice");
  const sellInput = document.getElementById("sellingPrice");

  if (costInput && sellInput) {
    [costInput, sellInput].forEach(inp => {
      inp.removeEventListener("input", updateLiveCalculations);
      inp.addEventListener("input", updateLiveCalculations);
    });
  }
}

function updateLiveCalculations() {
  const cost = parseFloat(document.getElementById("costPrice")?.value) || 0;
  const selling = parseFloat(document.getElementById("sellingPrice")?.value) || 0;

  const profitDisplay = document.getElementById("liveProfitDisplay");
  const marginBadge = document.getElementById("liveMarginBadge");

  const profit = selling - cost;
  const marginPct = selling > 0 ? ((profit / selling) * 100).toFixed(1) : 0;

  if (profitDisplay) {
    profitDisplay.textContent = `${formatRupiah(profit)} / item`;
    profitDisplay.style.color = profit >= 0 ? "var(--success)" : "var(--danger)";
  }

  if (marginBadge) {
    marginBadge.textContent = `${marginPct}%`;
    marginBadge.className = profit >= 0 ? "badge badge-success" : "badge badge-danger";
  }
}

/* Setup Live Preview Card Synchronizer */
function setupLivePreview() {
  const fields = ["productSku", "productName", "productCategory", "sellingPrice", "productStock"];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.removeEventListener("input", updateLivePreviewCard);
      el.addEventListener("input", updateLivePreviewCard);
    }
  });
}

function updateLivePreviewCard() {
  const sku = document.getElementById("productSku")?.value || "COF-001";
  const name = document.getElementById("productName")?.value || "Nama Produk Baru";
  const category = document.getElementById("productCategory")?.value || "Coffee";
  const selling = parseFloat(document.getElementById("sellingPrice")?.value) || 0;
  const stock = parseInt(document.getElementById("productStock")?.value) || 0;

  const skuEl = document.getElementById("previewSku");
  const titleEl = document.getElementById("previewTitle");
  const catEl = document.getElementById("previewCategoryBadge");
  const priceEl = document.getElementById("previewSellingPrice");
  const stockBadge = document.getElementById("previewStockBadge");
  const imgEl = document.getElementById("previewImg");

  if (skuEl) skuEl.textContent = sku;
  if (titleEl) titleEl.textContent = name;
  if (catEl) catEl.textContent = category;
  if (priceEl) priceEl.textContent = formatRupiah(selling);

  if (stockBadge) {
    stockBadge.textContent = `Stok: ${stock} Pcs`;
    if (stock <= 0) stockBadge.className = "badge badge-danger";
    else if (stock <= 5) stockBadge.className = "badge badge-warning";
    else stockBadge.className = "badge badge-success";
  }

  if (imgEl) {
    imgEl.src = currentProductImage || DEFAULT_PRODUCT_IMAGE;
  }
}

/* ==========================================================================
   FORM VALIDATION & SUBMISSION
   ========================================================================== */

function setupFormValidation() {
  const form = document.getElementById("productMainForm");
  if (!form) return;

  form.onsubmit = function(e) {
    e.preventDefault();

    // Reset error messages
    document.querySelectorAll(".form-error").forEach(el => el.textContent = "");

    let isValid = true;
    const sku = document.getElementById("productSku").value.trim();
    const barcode = document.getElementById("productBarcode").value.trim();
    const name = document.getElementById("productName").value.trim();
    const category = document.getElementById("productCategory").value;
    const costPrice = parseFloat(document.getElementById("costPrice").value);
    const sellingPrice = parseFloat(document.getElementById("sellingPrice").value);
    const stock = parseInt(document.getElementById("productStock").value);
    const minStock = parseInt(document.getElementById("minStock").value);
    const image = currentProductImage || DEFAULT_PRODUCT_IMAGE;

    // Validate SKU
    if (!sku) {
      document.getElementById("errorSku").textContent = "Kode SKU wajib diisi.";
      isValid = false;
    } else {
      const existing = getProducts();
      const duplicate = existing.find(p => p.sku && p.sku.toLowerCase() === sku.toLowerCase() && p.id != currentEditingId);
      if (duplicate) {
        document.getElementById("errorSku").textContent = "Kode SKU ini sudah dipakai produk lain.";
        isValid = false;
      }
    }

    // Validate Name
    if (!name || name.length < 2) {
      document.getElementById("errorName").textContent = "Nama produk minimal 2 karakter.";
      isValid = false;
    }

    // Validate Category
    if (!category) {
      document.getElementById("errorCategory").textContent = "Pilih kategori produk.";
      isValid = false;
    }

    // Validate Cost Price
    if (isNaN(costPrice) || costPrice < 0) {
      document.getElementById("errorCostPrice").textContent = "Harga modal harus berupa angka ≥ 0.";
      isValid = false;
    }

    // Validate Selling Price
    if (isNaN(sellingPrice) || sellingPrice <= 0) {
      document.getElementById("errorSellingPrice").textContent = "Harga jual harus lebih dari Rp 0.";
      isValid = false;
    } else if (sellingPrice < costPrice) {
      document.getElementById("errorSellingPrice").textContent = "Peringatan: Harga jual lebih rendah dari harga modal!";
    }

    // Validate Stock
    if (isNaN(stock) || stock < 0) {
      document.getElementById("errorStock").textContent = "Stok awal harus angka positif atau 0.";
      isValid = false;
    }

    // Validate Min Stock
    if (isNaN(minStock) || minStock < 1) {
      document.getElementById("errorMinStock").textContent = "Batas minimum minimal 1.";
      isValid = false;
    }

    if (!isValid) {
      showToast("Harap perbaiki kolom yang belum valid!", "error");
      return;
    }

    // Save to LocalStorage
    let products = getProducts();

    if (isEditMode) {
      const idx = products.findIndex(p => p.id == currentEditingId);
      if (idx !== -1) {
        products[idx] = {
          ...products[idx],
          sku,
          barcode,
          name,
          category_name: category,
          cost_price: costPrice,
          selling_price: sellingPrice,
          stock,
          min_stock: minStock,
          image
        };
        saveProducts(products);
        if (typeof ajaxSaveProduct === 'function') {
          ajaxSaveProduct(products[idx]).catch(() => {});
        }
        showToast(`Produk "${name}" berhasil diperbarui!`, "success");
      }
    } else {
      const newId = products.length > 0 ? Math.max(...products.map(p => p.id || 0)) + 1 : 1;
      const newProduct = {
        id: newId,
        sku,
        barcode,
        name,
        category_name: category,
        cost_price: costPrice,
        selling_price: sellingPrice,
        stock,
        min_stock: minStock,
        image
      };
      products.push(newProduct);
      saveProducts(products);
      if (typeof ajaxSaveProduct === 'function') {
        ajaxSaveProduct(newProduct).catch(() => {});
      }
      showToast(`Produk "${name}" berhasil ditambahkan ke inventaris!`, "success");
    }

    // Redirect back to master catalog after short delay
    setTimeout(() => {
      window.location.href = "data-master.html";
    }, 700);
  };
}

/* Reset Form Button */
function setupResetButton() {
  const btn = document.getElementById("btnResetForm");
  if (btn) {
    btn.onclick = function() {
      document.getElementById("productMainForm").reset();
      removeUploadedImage();
      generateAutoSku();
      updateLiveCalculations();
      updateLivePreviewCard();
      showToast("Formulir telah di-reset", "info");
    };
  }
}
