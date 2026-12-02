<div align="center">

<img src="assets/img/logo.svg" alt="ZettCoffee POS Logo" width="76" height="76" />

# ZettCoffee Shop — Sistem Point of Sales (POS) & Manajemen Cafe

**Aplikasi Point of Sales (POS) Full-Stack Modern untuk Operasional Cafe & Retail dengan Pemisahan Hak Akses (RBAC), Kitchen Display System (KDS), Manajemen Shift Kasir (Z-Report), dan Laporan Laba-Rugi (P&L).**

[![PHP](https://img.shields.io/badge/PHP-8.x%20PDO-777BB4?style=for-the-badge&logo=php&logoColor=white)](https://www.php.net/)
[![MySQL](https://img.shields.io/badge/MySQL-InnoDB-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B%20SPA-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![CSS3](https://img.shields.io/badge/CSS3-Design%20Tokens%20%26%20Dark%20Mode-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![Chart.js](https://img.shields.io/badge/Chart.js-Analytics-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)](https://www.chartjs.org/)

[Fitur Utama](#-fitur-utama) • [Arsitektur & RBAC](#-arsitektur--pemisahan-hak-akses-rbac) • [Teknologi](#-tech-stack) • [Struktur Proyek](#-struktur-proyek) • [Instalasi](#-panduan-instalasi) • [API Endpoints](#-referensi-api-backend) • [Akun Demo](#-akun-demo)

</div>

---

## Ringkasan Proyek

**ZettCoffee POS** adalah sistem informasi kasir dan manajemen inventaris cafe berbasis web yang dirancang dengan arsitektur **Hybrid Dual-Mode** (*MySQL Backend via PHP PDO* dengan *Client-Side LocalStorage Fallback* agar tetap responsif dan dapat dijalankan secara offline maupun di server XAMPP/Apache).

Sistem ini menerapkan **Segregation of Duties (RBAC)** yang tegas antara **Front-Office (Kasir / Barista)** dan **Back-Office (Admin Operasional)**:
- **Kasir** berfokus penuh pada kecepatan transaksi POS, manajemen keranjang, pembayaran (Tunai, QRIS, Debit), antrean dapur (*Kitchen Display System*), serta buka/tutup shift kasir (*Blind Cash Count / Z-Report*).
- **Admin** tidak memiliki akses ke terminal transaksi POS, sehingga fokus sepenuhnya pada pengelolaan master data barang, kontrol stok cepat, impor/ekspor katalog Excel/CSV, audit riwayat transaksi & otorisasi *Void*, pencatatan beban operasional, serta laporan keuangan Laba-Rugi (*Profit & Loss*).

---

## Fitur Utama

### 1. Front-Office (Khusus Role Kasir)
- **Terminal Kasir POS (`pages/kasir.html`)**
  - Katalog visual interaktif dengan filter kategori (*Coffee*, *Non-Coffee*, *Pastry & Bakery*, *Meals & Snacks*), pencarian cepat (`F1`), dan dukungan pemindaian barcode.
  - Pemilihan tipe layanan **Dine-In (Makan di Tempat)** atau **Takeaway (Bungkus)**, input nama pelanggan opsional, dan nomor meja/antrean.
  - Kalkulasi otomatis Subtotal, PPN 11%, Diskon nominal, serta panel kembalian cepat (*Quick Cash*) dan kode/gambar **QRIS Merchant**.
  - Validasi stok real-time di backend menggunakan transaksi SQL (`FOR UPDATE`) untuk mencegah *overselling*.
  - Cetak **Struk Thermal Resmi** langsung dari browser.
- **Kitchen Display System / Pesanan Aktif (`pages/transaksi-baru.html`)**
  - Papan Kanban 4 tahap secara real-time: *Menunggu Bayar* → *Diproses Barista* → *Siap Disajikan* → *Pesanan Selesai*.
  - Penghitung waktu tunggu (*elapsed timer*) otomatis dan sinkronisasi status pesanan ke riwayat transaksi.
- **Manajemen Shift Kasir & Z-Report**
  - Buka shift dengan pencatatan modal kas kecil (*start cash*).
  - Tutup shift dengan metode *Blind Count* untuk menghitung selisih uang fisik di laci kasir terhadap ekspektasi sistem.

### 2. Back-Office (Khusus Role Admin)
- **Dashboard Analitik Live (`pages/dashboard.html`)**
  - Kartu KPI real-time (Total Omzet, Transaksi Selesai, Produk Terjual, Peringatan Stok Kritis).
  - Grafik tren omzet 7 hari terakhir berbasis **Chart.js**, peringkat Top 4 Menu Terlaris, Kesehatan Stok Inventaris, dan *Live Feed* 5 transaksi terbaru.
- **Data Master Produk & Stok (`pages/data-master.html`)**
  - Tabel katalog lengkap dengan kontrol stok cepat `[-]` / `[+]` langsung dari tabel serta panel inspektor detail produk (termasuk harga modal dan persentase margin laba).
  - **Import & Sync Excel/CSV** massal menggunakan **SheetJS (`xlsx`)** (mode *Upsert* atau *Replace*), dilengkapi template CSV siap pakai (`database/template_master_zettcoffee.csv`).
  - Pengaturan **QRIS Merchant** (upload gambar QRIS tervalidasi MIME & ukuran file di `api/upload_qris.php`).
- **Formulir Produk Interaktif (`pages/form.html`)**
  - Tambah dan edit barang dengan generator SKU otomatis, kalkulator margin laba langsung, pratinjau kartu produk, serta unggah gambar *Drag & Drop* (konversi Base64 aman).
- **Laporan Penjualan & Laba-Rugi P&L (`pages/laporan.html`)**
  - Filter periode (*Semua*, *Hari Ini*, *7 Hari Terakhir*, *Bulan Ini*) dan pencarian faktur.
  - Pembukuan **Income Statement (P&L)** lengkap: Omzet Kotor, HPP/COGS, Laba Kotor, Beban Operasional (dengan modal pencatatan beban), dan Laba Bersih.
  - Ekspor laporan ke **CSV** dan cetak / simpan **PDF Laporan Laba-Rugi**.

### 3. Fitur Bersama & Pengalaman Pengguna (UI/UX)
- **Riwayat Transaksi & Audit (`pages/riwayat-transaksi.html`)**
  - Pencarian faktur lanjutan (rentang tanggal, status, tipe layanan, metode pembayaran) dan cetak ulang struk thermal.
  - Fitur **VOID / Pembatalan Transaksi** yang mewajibkan **Otorisasi Password Admin** serta mengembalikan stok produk secara atomik ke inventaris.
- **SPA Router Tanpa Reload (`assets/js/spa-router.js`)**
  - Navigasi antar-halaman menggunakan `fetch` + History API dengan *top progress bar* dan transisi halus tanpa kedipan halaman (*zero page blink*).
- **Dual Theme (Light & Dark Mode) & Responsif**
  - Token desain CSS (`style.css` & `responsive.css`) dengan ikon vektor SVG terstandarisasi dan *drawer sidebar* untuk layar tablet/mobile.

---

## Arsitektur & Pemisahan Hak Akses (RBAC)

```mermaid
flowchart LR
    Login["index.html<br/>Autentikasi Staff"] --> APIAuth["api/login.php<br/>MySQL PDO / Fallback"]
    APIAuth -->|Role: Admin| Dash["dashboard.html<br/>Analitik & Ringkasan"]
    APIAuth -->|Role: Kasir| POS["kasir.html<br/>Terminal POS & Shift"]

    subgraph Admin ["Back-Office Workspace (Admin Only)"]
        Dash --> Master["data-master.html<br/>Master Produk & Stok"]
        Dash --> Form["form.html<br/>Input & Edit Produk"]
        Dash --> Laporan["laporan.html<br/>Laporan & Laba-Rugi"]
        Dash --> HistA["riwayat-transaksi.html<br/>Audit & Otorisasi Void"]
    end

    subgraph Kasir ["Front-Office Workspace (Kasir Only)"]
        POS --> KDS["transaksi-baru.html<br/>Antrean KDS"]
        POS --> HistK["riwayat-transaksi.html<br/>Nota & Cetak Ulang"]
        POS --> DashK["dashboard.html<br/>Ringkasan Shift"]
    end
```

### Matriks Hak Akses Role

| Halaman / Modul | Admin | Kasir | Proteksi |
| :--- | :---: | :---: | :--- |
| **Dashboard Ringkasan** (`pages/dashboard.html`) | ✅ | ✅ *(Terbatas)* | Tombol POS disembunyikan untuk Admin; tautan Master/Reset disembunyikan untuk Kasir |
| **Menu / Terminal POS** (`pages/kasir.html`) | ❌ | ✅ | Disembunyikan dari sidebar, diblokir SPA Router, redirect otomatis ke `dashboard.html`, dan ditolak di `api/transactions.php` |
| **Transaksi Baru / KDS** (`pages/transaksi-baru.html`) | ❌ | ✅ | Disembunyikan dari sidebar, diblokir SPA Router, redirect otomatis ke `dashboard.html` |
| **Shift Kasir** (`api/shifts.php`) | ❌ | ✅ | Ditolak di backend saat sesi PHP aktif ber-role Admin |
| **Riwayat Transaksi** (`pages/riwayat-transaksi.html`) | ✅ | ✅ | Audit, cetak ulang struk, dan Void (wajib otorisasi password Admin) |
| **Data Master Produk** (`pages/data-master.html`) | ✅ | ❌ | Disembunyikan dari sidebar, diblokir SPA Router, ditolak di `api/products.php` & `api/import_products.php` |
| **Input / Edit Produk** (`pages/form.html`) | ✅ | ❌ | Disembunyikan dari sidebar, diblokir SPA Router & `form.js` |
| **Laporan & Laba-Rugi** (`pages/laporan.html`) | ✅ | ❌ | Disembunyikan dari sidebar, diblokir SPA Router & `laporan.js` |

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Frontend** | HTML5 Semantik, CSS3 (Custom Properties, Flexbox, CSS Grid, Dark Mode), Vanilla JavaScript (ES6+) |
| **Visualisasi & Data** | [Chart.js](https://www.chartjs.org/) (Grafik Tren Pendapatan), [SheetJS `xlsx`](https://sheetjs.com/) (Import Excel/CSV) |
| **Navigasi & State** | Custom SPA AJAX Router (`spa-router.js`), Client-Side Cache (`LocalStorage`) |
| **Backend API** | PHP 8.x Native RESTful JSON Endpoints dengan Session RBAC |
| **Database** | MySQL / MariaDB (`InnoDB`, PDO Prepared Statements, Transaksi ACID) |
| **Ikonografi** | Inline Vector SVG (Lucide-style) |

---

## Struktur Proyek

```text
Sistem_Point_of_Sales/
├── index.html                        # Halaman Login Staff & Barista
├── .gitignore                        # Aturan pengecualian file untuk GitHub
├── README.md                         # Dokumentasi utama repositori
├── PERANCANGAN.md                    # Dokumen perancangan sistem
├── config/
│   └── database.php                  # Koneksi MySQL PDO (mendukung ENV & fallback DB)
├── database/
│   ├── db_kasir.sql                  # Skema tabel & data awal (seed) MySQL
│   ├── pos_toko.sql                  # Skema cadangan database pos_toko
│   └── template_master_zettcoffee.csv # Template CSV untuk import master produk
├── api/
│   ├── login.php                     # Autentikasi user & manajemen PHP Session
│   ├── products.php                  # API CRUD Master Produk (GET, POST, DELETE)
│   ├── import_products.php           # API Batch Upsert/Replace dari CSV/Excel JSON
│   ├── transactions.php              # API Riwayat, Checkout (potong stok), & Void (restorasi stok)
│   ├── shifts.php                    # API Buka/Tutup Shift Kasir & Rekonsiliasi Kas
│   └── upload_qris.php               # API Upload Gambar QRIS Merchant (validasi ekstensi & MIME)
├── pages/
│   ├── dashboard.html                # Dashboard analitik & ringkasan operasional
│   ├── kasir.html                    # Terminal Kasir POS & panel keranjang
│   ├── transaksi-baru.html           # Kitchen Display System (KDS) antrean pesanan
│   ├── riwayat-transaksi.html        # Arsip riwayat transaksi, cetak struk & void
│   ├── data-master.html              # Katalog master data produk, stok & sync Excel/CSV
│   ├── form.html                     # Formulir tambah/edit produk & upload foto Base64
│   ├── laporan.html                  # Laporan penjualan & Laporan Laba-Rugi (P&L)
│   ├── layout.html                   # Referensi Design System & UI Blueprint
│   └── status-meja.html              # Pengalihan rute legacy
├── assets/
│   ├── css/
│   │   ├── style.css                 # Design tokens, tema light/dark, komponen & RBAC styles
│   │   └── responsive.css            # Breakpoint tablet/mobile & drawer sidebar
│   ├── img/
│   │   ├── logo.svg                  # Logo vektor aplikasi
│   │   ├── figma_dashboard_hifi.svg  # Aset mockup referensi dashboard
│   │   └── figma_datamaster_hifi.svg # Aset mockup referensi data master
│   └── js/
│       ├── app.js                    # Core engine, LocalStorage seeder, RBAC, ikon SVG & toast
│       ├── ajax.js                   # Klien Fetch API ke endpoint PHP + background sync
│       ├── spa-router.js             # Router SPA tanpa reload & route permission guard
│       ├── dashboard.js              # Logika metrik dashboard & Chart.js
│       ├── kasir.js                  # Mesin POS, keranjang, kalkulator bayar, struk & shift
│       ├── transaksi-baru.js         # Mesin papan Kanban KDS & timer pesanan
│       ├── riwayat-transaksi.js      # Filter riwayat, detail nota, cetak ulang & modal void
│       ├── data-master.js            # Tabel master, quick stock stepper & parser Excel/CSV
│       ├── form.js                   # Validasi form produk, auto-SKU, & Base64 dropzone
│       ├── laporan.js                # Perhitungan P&L, catatan beban & ekspor PDF/CSV
│       └── status-meja.js            # Utilitas modul meja (arsip)
└── docs/
    └── perancangan.md                # Dokumentasi perancangan tambahan
```

---

## Skema Database

Database terdiri dari **8 tabel relasional** (`InnoDB`, `utf8mb4`):

| Tabel | Fungsi Utama |
| :--- | :--- |
| `users` | Data akun petugas (`Admin`, `Kasir`) beserta nama lengkap dan shift |
| `categories` | Kategori menu (*Coffee*, *Non-Coffee*, *Pastry & Bakery*, *Meals & Snacks*) |
| `products` | Master barang (`sku`, `barcode`, `cost_price`, `selling_price`, `stock`, `min_stock`, `image`) |
| `customers` | Data pelanggan terdaftar |
| `transactions` | Header faktur penjualan, metode bayar (`TUNAI`, `QRIS`, `DEBIT`), status (`Selesai`, `Batal`), & catatan void |
| `transaction_details` | Rincian item per faktur beserta snapshot `cost_price` dan `unit_price` |
| `shifts` | Riwayat buka/tutup shift kasir, `start_cash`, `actual_cash`, dan `cash_difference` |
| `store_settings` | Konfigurasi identitas toko, tarif pajak (`PB1`), dan catatan footer struk |

---

## Referensi API Backend

| Endpoint | Method | Role | Deskripsi |
| :--- | :--- | :--- | :--- |
| `api/login.php` | `POST` / `GET` | Publik | Login pengguna ke PHP Session (`action=logout` untuk keluar) |
| `api/products.php` | `GET` | Semua | Mengambil seluruh daftar produk beserta nama kategori |
| `api/products.php` | `POST`, `DELETE` | Admin | Menambah, memperbarui, atau menghapus produk berdasarkan ID |
| `api/import_products.php` | `POST` | Admin | Import massal produk dari file CSV atau JSON SheetJS (`upsert`/`replace`) |
| `api/transactions.php` | `GET` | Semua | Mengambil riwayat transaksi lengkap dengan rincian item |
| `api/transactions.php` | `POST` | Kasir | Menyimpan transaksi baru & memotong stok secara atomik |
| `api/transactions.php` | `POST` (`action=void`) | Admin Auth | Membatalkan faktur & mengembalikan stok dengan verifikasi password Admin |
| `api/shifts.php` | `GET` | Semua | Mengambil status shift `OPEN` beserta akumulasi penjualan |
| `api/shifts.php` | `POST` (`open`/`close`) | Kasir | Membuka shift baru atau menutup shift & menghitung selisih kas |
| `api/upload_qris.php` | `POST` | Admin | Mengunggah gambar QRIS merchant (`png`/`jpg`/`jpeg`/`webp`, maks 3 MB) |

---

## Panduan Instalasi

### Opsi A — Menjalankan dengan XAMPP (PHP + MySQL Full-Stack)

1. **Clone / Salin Repositori** ke direktori web server Anda (`htdocs` pada XAMPP):
   ```bash
   cd C:\xampp\htdocs
   git clone https://github.com/username/Sistem_Point_of_Sales.git
   ```
2. **Aktifkan Apache & MySQL** melalui **XAMPP Control Panel**.
3. **Import Database MySQL**:
   - Buka **phpMyAdmin** (`http://localhost/phpmyadmin`).
   - Import file `database/db_kasir.sql` (atau `database/pos_toko.sql`).
   - *Catatan:* Script SQL membuat database `pos_toko`; file `config/database.php` secara otomatis mencoba database `db_kasir` terlebih dahulu lalu fallback ke `pos_toko` (atau dapat disesuaikan lewat environment variables `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME`).
4. **Jalankan Aplikasi** melalui browser:
   ```text
   http://localhost/Sistem_Point_of_Sales/
   ```

### Opsi B — Mode Standalone (Tanpa Database / Offline)
Jika MySQL belum dijalankan atau dibuka langsung via `index.html`, sistem secara otomatis mengaktifkan **LocalStorage Seeder** (`assets/js/app.js`) sehingga seluruh fitur UI, simulasi transaksi, keranjang, stok, dan laporan tetap dapat diuji coba.

---

## Akun Demo

| Role | Username | Password | Halaman Tujuan & Hak Akses |
| :--- | :--- | :--- | :--- |
| **Admin Operasional** | `admin` | `admin123` | `pages/dashboard.html` — Master Data, Input Barang, Audit Riwayat & Void, Laporan P&L *(tanpa fitur transaksi POS)* |
| **Kasir / Barista** | `kasir` | `kasir123` | `pages/kasir.html` — Terminal POS, Antrean KDS, Shift Kasir, Riwayat Nota |
| **Kasir 2 (MySQL Seed)** | `kasir2` | `kasir123` | `pages/kasir.html` — Terminal POS Shift Siang |

---

## Catatan Keamanan Sebelum Produksi

- Seluruh password akun pada database (`database/db_kasir.sql` & `database/pos_toko.sql`) telah di-hash menggunakan **Bcrypt (`password_hash`)** dan diverifikasi di backend (`api/login.php`, `api/transactions.php`) dengan `password_verify()` serta dukungan *automatic rehash* (`password_needs_rehash`). Untuk lingkungan produksi, ubah kredensial akun demo (`admin123`, `kasir123`) dengan kata sandi yang kuat.
- Konfigurasi database pada `config/database.php` mendukung `getenv('DB_*')` sehingga kredensial hosting produksi dapat disuntikkan melalui variabel lingkungan server tanpa memodifikasi kode sumber.

---

<div align="center">

Dikembangkan untuk **ZettCoffee Shop POS System** • Siap untuk pengelolaan operasional cafe modern.

</div>
