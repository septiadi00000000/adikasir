/* ==========================================================================
   SPA-ROUTER.JS - AJAX Single Page Application (Pindah Fitur Tanpa Reload)
   Sistem Point of Sales (POS Kasir Toko)
   ========================================================================== */

/**
 * Script ini mengubah navigasi web POS tradisional menjadi Single Page App (SPA).
 * Saat pengguna mengklik menu di sidebar atau tautan antar-halaman:
 * 1. Halaman TIDAK di-reload sama sekali (Zero Page Blink).
 * 2. Konten halaman baru dimuat di latar belakang menggunakan AJAX (fetch).
 * 3. Area konten diperbarui dengan transisi fade-in halus.
 * 4. Fungsi JavaScript halaman baru langsung diaktifkan secara otomatis.
 */

document.addEventListener("DOMContentLoaded", () => {
  initSpaNavigation();
  setupTopProgressBar();
});

/* Buat progress bar halus di bagian atas layar seperti YouTube / GitHub */
function setupTopProgressBar() {
  if (!document.getElementById("spa-progress-bar")) {
    const bar = document.createElement("div");
    bar.id = "spa-progress-bar";
    bar.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 0%;
      height: 3px;
      background: linear-gradient(90deg, #6366F1, #8B5CF6);
      z-index: 99999;
      transition: width 0.25s ease, opacity 0.3s ease;
      pointer-events: none;
      opacity: 0;
    `;
    document.body.appendChild(bar);
  }
}

function startProgressBar() {
  const bar = document.getElementById("spa-progress-bar");
  if (bar) {
    bar.style.opacity = "1";
    bar.style.width = "40%";
  }
}

function finishProgressBar() {
  const bar = document.getElementById("spa-progress-bar");
  if (bar) {
    bar.style.width = "100%";
    setTimeout(() => {
      bar.style.opacity = "0";
      setTimeout(() => { bar.style.width = "0%"; }, 300);
    }, 200);
  }
}

/* Inisialisasi Intercept Navigasi Menu */
function initSpaNavigation() {
  // Cegah double listener jika re-init
  document.removeEventListener("click", handleSpaLinkClick);
  document.addEventListener("click", handleSpaLinkClick);

  // Tangani tombol Back / Forward di browser
  window.addEventListener("popstate", () => {
    loadPageViaAjax(window.location.href, false);
  });
}

function checkSpaRoutePermission(href) {
  const target = String(href || "").toLowerCase();
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  const isKasir = typeof isKasirUser === "function"
    ? isKasirUser(user)
    : (user && !(user.role || "").toLowerCase().includes("admin"));

  if (isKasir && (target.includes("data-master.html") || target.includes("form.html") || target.includes("laporan.html"))) {
    if (typeof showToast === "function") {
      showToast("Akses ditolak: Menu ini hanya dapat diakses oleh Admin.", "error");
    }
    return false;
  }

  if (!isKasir && (target.includes("kasir.html") || target.includes("transaksi-baru.html"))) {
    if (typeof showToast === "function") {
      showToast("Akses dibatasi: Fitur transaksi POS & antrean pesanan khusus untuk Kasir.", "error");
    }
    return false;
  }

  return true;
}

function handleSpaLinkClick(e) {
  // Cari apakah elemen yang diklik adalah link <a>
  const link = e.target.closest("a");
  if (!link) return;

  const href = link.getAttribute("href");
  if (!href) return;

  // Jangan intercept link eksternal, anchor kosong, atau download file
  if (
    href.startsWith("http") && !href.includes(window.location.host) ||
    href.startsWith("#") ||
    href.startsWith("javascript:") ||
    link.hasAttribute("download") ||
    link.getAttribute("target") === "_blank"
  ) {
    return;
  }

  // Jika dibuka langsung melalui protokol file:// (tanpa server HTTP), biarkan navigasi standar browser
  if (window.location.protocol === "file:") {
    if (!checkSpaRoutePermission(href)) {
      e.preventDefault();
    }
    return;
  }

  // Hanya intercept link internal pages (cth: dashboard.html, kasir.html, dll)
  if (href.endsWith(".html") || href.includes(".html?")) {
    e.preventDefault();
    if (!checkSpaRoutePermission(href)) return;
    loadPageViaAjax(href, true);
  }
}

/**
 * Muat Halaman Baru Menggunakan AJAX (Fetch) Tanpa Reload
 */
async function loadPageViaAjax(url, pushState = true) {
  if (!checkSpaRoutePermission(url)) {
    const isKasir = typeof isKasirUser === "function" ? isKasirUser() : false;
    window.location.replace(isKasir ? "kasir.html" : "dashboard.html");
    return;
  }
  startProgressBar();

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Gagal memuat halaman: ${response.status}`);
    }

    const htmlText = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlText, "text/html");

    // 1. Dapatkan konten <main class="app-main"> baru
    const newMain = doc.querySelector(".app-main");
    const currentMain = document.querySelector(".app-main");

    if (newMain && currentMain) {
      // Efek transisi fade-out lembut
      currentMain.style.transition = "opacity 0.15s ease";
      currentMain.style.opacity = "0.3";

      setTimeout(() => {
        // Ganti konten inner app-main
        currentMain.innerHTML = newMain.innerHTML;
        currentMain.style.opacity = "1";

        // Update Title Dokumen
        document.title = doc.title;

        // Pindahkan / sinkronkan modal, area cetak & floating bar dari dokumen baru ke dokumen aktif
        document.querySelectorAll(".modal-backdrop, .printable-area, .mobile-cart-bar").forEach(el => el.remove());
        const newModalsAndFloating = doc.querySelectorAll(".modal-backdrop, .printable-area, .mobile-cart-bar");
        newModalsAndFloating.forEach(el => {
          document.body.appendChild(el.cloneNode(true));
        });

        // Sinkronkan tag style khusus jika ada
        const newDocStyles = doc.querySelectorAll("head style");
        newDocStyles.forEach((st, idx) => {
          const styleId = st.id || `spa-style-${url.split("?")[0].replace(/[^a-zA-Z0-9]/g, "-")}-${idx}`;
          if (!document.getElementById(styleId)) {
            const clone = st.cloneNode(true);
            clone.id = styleId;
            document.head.appendChild(clone);
          }
        });

        // 2. Update URL address bar tanpa reload
        if (pushState) {
          window.history.pushState({}, doc.title, url);
        }

        // 3. Update status active pada menu sidebar
        updateSidebarActiveState(url);

        // 4. Inisialisasi ulang logika halaman baru
        reinitializePageScripts(url);

        // 5. Inisialisasi ulang event umum (theme, user badge, dll)
        if (typeof setupUserBadge === "function") setupUserBadge();
        if (typeof applyRolePermissions === "function") applyRolePermissions();
        if (typeof initSidebarMobileToggle === "function") initSidebarMobileToggle();

        finishProgressBar();
      }, 150);

    } else {
      // Fallback jika struktur berbeda (misal dari / ke index.html)
      window.location.href = url;
    }

  } catch (error) {
    console.error("[SPA Router Error]:", error);
    finishProgressBar();
    // Jika AJAX gagal, fallback ke navigasi normal
    window.location.href = url;
  }
}

/**
 * Update Highlight Menu Sidebar Aktif
 */
function updateSidebarActiveState(currentUrl) {
  const sidebarNav = document.querySelector(".sidebar-nav");
  if (!sidebarNav) return;

  const links = sidebarNav.querySelectorAll(".nav-item");
  const urlPath = currentUrl.split("?")[0];

  links.forEach(link => {
    link.classList.remove("active");
    const linkHref = link.getAttribute("href");
    if (urlPath.endsWith(linkHref)) {
      link.classList.add("active");
    }
  });
}

/**
 * Helper Memastikan Script Halaman Tertentu Dimuat Dinamis
 */
function ensureScriptLoaded(scriptPath, callback) {
  const existing = Array.from(document.querySelectorAll("script")).find(s => {
    const src = s.getAttribute("src") || "";
    return src.includes(scriptPath);
  });
  if (existing) {
    if (callback) callback();
    return;
  }
  const s = document.createElement("script");
  s.src = scriptPath;
  s.onload = () => {
    if (callback) callback();
  };
  document.body.appendChild(s);
}

/**
 * Aktifkan Ulang Logika JavaScript Sesuai Halaman yang Dimuat
 */
function reinitializePageScripts(url) {
  const urlPath = url.toLowerCase().split("?")[0];

  // 1. Jika Halaman Dashboard
  if (urlPath.includes("dashboard.html")) {
    ensureScriptLoaded("../assets/js/dashboard.js", () => {
      if (typeof renderDashboardRoleProfile === "function") renderDashboardRoleProfile();
      if (typeof renderDashboardMetrics === "function") renderDashboardMetrics();
      if (typeof initSalesTrendChart === "function") initSalesTrendChart();
      if (typeof renderTopProducts === "function") renderTopProducts();
      if (typeof renderRecentTransactions === "function") renderRecentTransactions();
      if (typeof setupFilterPills === "function") setupFilterPills();
      if (typeof setupDashboardSearch === "function") setupDashboardSearch();
      if (typeof setupExportSummary === "function") setupExportSummary();
    });
  }

  // 2. Jika Halaman Menu / Kasir POS
  else if (urlPath.includes("kasir.html")) {
    ensureScriptLoaded("../assets/js/kasir.js", () => {
      if (typeof renderCatalog === "function") renderCatalog();
      if (typeof setupCategoryFilter === "function") setupCategoryFilter();
      if (typeof setupSearch === "function") setupSearch();
      if (typeof setupClock === "function") setupClock();
      if (typeof setupOrderTypeToggle === "function") setupOrderTypeToggle();
      if (typeof setupDiscountInput === "function") setupDiscountInput();
      if (typeof setupPaymentModal === "function") setupPaymentModal();
      if (typeof setupKeyboardAndScanner === "function") setupKeyboardAndScanner();
      if (typeof updateCartUI === "function") updateCartUI();
    });
  }

  // 3. Jika Halaman Transaksi Baru (Pesanan Aktif / KDS)
  else if (urlPath.includes("transaksi-baru.html")) {
    ensureScriptLoaded("../assets/js/transaksi-baru.js", () => {
      if (typeof renderKdsBoard === "function") renderKdsBoard();
      if (typeof setupKdsFilters === "function") setupKdsFilters();
    });
  }

  // 4. Jika Halaman Riwayat Transaksi
  else if (urlPath.includes("riwayat-transaksi.html")) {
    ensureScriptLoaded("../assets/js/riwayat-transaksi.js", () => {
      if (typeof renderSummaryCards === "function") renderSummaryCards();
      if (typeof renderTransactionTable === "function") renderTransactionTable();
      if (typeof setupFilters === "function") setupFilters();
      if (typeof setupSearch === "function") setupSearch();
      if (typeof setupExportAndPrint === "function") setupExportAndPrint();
    });
  }

  // 6. Jika Halaman Data Master
  else if (urlPath.includes("data-master.html")) {
    ensureScriptLoaded("../assets/js/data-master.js", () => {
      if (typeof renderProductTable === "function") renderProductTable();
      if (typeof setupCategoryFilters === "function") setupCategoryFilters();
      if (typeof setupProductSearch === "function") setupProductSearch();
      if (typeof setupExportCSV === "function") setupExportCSV();
      if (typeof setupExcelImportListeners === "function") setupExcelImportListeners();
      if (typeof setupMasterActionButtons === "function") setupMasterActionButtons();
    });
  }

  // 7. Jika Halaman Form
  else if (urlPath.includes("form.html")) {
    ensureScriptLoaded("../assets/js/form.js", () => {
      if (typeof initFormMode === "function") initFormMode();
      if (typeof setupLiveCalculators === "function") setupLiveCalculators();
      if (typeof setupLivePreview === "function") setupLivePreview();
      if (typeof setupImageUploadHandler === "function") setupImageUploadHandler();
      if (typeof setupFormValidation === "function") setupFormValidation();
      if (typeof setupResetButton === "function") setupResetButton();
    });
  }

  // 8. Jika Halaman Laporan
  else if (urlPath.includes("laporan.html")) {
    ensureScriptLoaded("../assets/js/laporan.js", () => {
      if (typeof renderReportData === "function") renderReportData();
      if (typeof calculateProfitLoss === "function") calculateProfitLoss();
      if (typeof setupPeriodFilters === "function") setupPeriodFilters();
      if (typeof setupSearchInput === "function") setupSearchInput();
      if (typeof setupCSVExport === "function") setupCSVExport();
      if (typeof checkUrlInvoiceParam === "function") checkUrlInvoiceParam();
    });
  }
}
