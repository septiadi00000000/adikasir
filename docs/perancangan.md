# Dokumen Perancangan Sistem
# Sistem Point of Sales (POS / Kasir Toko) Berbasis Web Client-Side

> **Mata Kuliah:** Pemrograman Web II  
> **Tugas:** Milestone 1 — Perencanaan Menu (.md) & UI Wireframing (Stitch / Figma)  
> **Topik:** Sistem Point of Sales (POS / Kasir Toko)  
> **Tautan Project Figma:** [Septiadi 208 - dsain pos kasir](https://www.figma.com/design/dedA6mUCJEft6xTh3OJ7hn/Septiadi-208-s-team-library?node-id=3314-2&t=cbAUQv7w4qxZZBMX-1)  
> **Status Dokumen:** Final Perancangan Sistem & Spesifikasi Antarmuka  

---

## 1. Identitas Proyek

* **Nama Sistem:** Sistem Informasi Kasir (Point of Sales) dan Manajemen Toko
* **Kategori:** Sistem Informasi Ritel & Inventaris Barang
* **Arsitektur:** 100% Client-Side Web Application
  * Seluruh data disimpan pada browser pengguna memanfaatkan LocalStorage API dan Mock Data awal (seeder), sehingga aplikasi dapat berjalan langsung tanpa instalasi web server ataupun database backend terpisah.
* **Konsep Desain UI:** Antarmuka modern yang bersih (clean SaaS style) dengan navigasi samping ramping (slim sidebar), kartu konten modular, dan panel rincian cepat di sisi kanan.
* **Sasaran Pengguna:**
  1. **Admin / Manajer Toko:** Bertanggung jawab mengelola katalog produk (tambah, edit, hapus), memantau ketersediaan stok, melihat ringkasan omzet, serta memeriksa laporan riwayat transaksi.
  2. **Kasir Toko:** Bertanggung jawab melayani transaksi harian, memasukkan item belanja pelanggan, memproses pembayaran (tunai maupun non-tunai), serta mencetak struk belanja.
* **Tumpukan Teknologi yang Direncanakan:**
  * **HTML5:** Struktur semantik dokumen (header, nav, aside, main, section).
  * **CSS3 Vanilla:** Tata letak fleksibel (Flexbox & CSS Grid), CSS Variables, serta media queries untuk tampilan responsif.
  * **JavaScript Vanilla (ES6+):** Logika manipulasi DOM, perhitungan transaksi kasir, validasi form, dan interaksi LocalStorage.
  * **Chart.js:** Visualisasi grafik tren penjualan mingguan pada halaman dashboard.
  * **Google Fonts (Plus Jakarta Sans):** Tipografi antarmuka agar mudah dibaca dan konsisten.

---

## 2. Pendahuluan

### 2.1 Latar Belakang
Pada usaha ritel modern maupun UMKM, kecepatan dan ketepatan pencatatan kasir sangat berpengaruh terhadap kenyamanan pelanggan serta kelancaran operasional. Penggunaan metode manual seperti nota kertas atau pencatatan spreadsheet memiliki berbagai kendala, antara lain:
1. Risiko kesalahan hitung total belanja, diskon, atau uang kembalian saat transaksi ramai.
2. Kesulitan memantau sisa stok barang secara langsung, sehingga barang sering terlambat dipesan ulang.
3. Keterbatasan modal untuk berlangganan aplikasi kasir berbayar atau menyewa server database khusus.

Sistem Point of Sales (POS) berbasis client-side ini dirancang sebagai solusi aplikasi kasir yang praktis, ringan, dan mandiri. Sistem ini dapat dibuka langsung pada peramban web modern tanpa konfigurasi server lokal (zero-configuration), namun tetap memiliki fitur utama kasir ritel seperti katalog barang, keranjang belanja dinamis, kalkulator pembayaran, pengurangan stok otomatis, dan pencetakan struk belanja.

### 2.2 Tujuan Perancangan
1. Merancang struktur navigasi dan hirarki menu yang ringkas dan mudah dipahami oleh kasir maupun admin.
2. Memodelkan relasi data sederhana (ER-D) menggunakan Mermaid.js untuk struktur data pada LocalStorage.
3. Memetakan alur kerja pengguna (User Flow) mulai dari proses login, transaksi kasir, manajemen stok, hingga pelaporan.
4. Menyusun skema wireframe tata letak antarmuka dengan panduan Stitch Google.
5. Menyusun Design System (warna, tipografi, komponen) dan mockup High-Fidelity pada Figma untuk halaman Dashboard dan Data Master.

---

## 3. Analisis Kebutuhan Sistem

### 3.1 Kebutuhan Fungsional

| Kode | Modul Kebutuhan | Deskripsi Fitur |
| :--- | :--- | :--- |
| **FR-01** | Autentikasi Demo | Fitur login sederhana berbasis peran (Manager dan Kasir) dengan tombol pintasan demo untuk memudahkan pengujian. |
| **FR-02** | Dashboard Ringkasan | Menampilkan kartu metrik utama (Total Omzet, Transaksi Selesai, Produk Terjual, Peringatan Stok) dan grafik tren penjualan. |
| **FR-03** | Feed Transaksi Terkini | Menampilkan tabel ringkas transaksi kasir terbaru secara langsung pada dashboard. |
| **FR-04** | Katalog Data Master | Menampilkan tabel inventaris produk lengkap dengan kolom foto, SKU, nama, kategori, harga, dan sisa stok. |
| **FR-05** | Kontrol Stok Cepat | Tombol penyesuaian jumlah stok langsung pada tabel data master (- / +) tanpa harus membuka formulir edit. |
| **FR-06** | Manajemen Produk (CRUD) | Formulir modal untuk menambah produk baru, mengubah informasi barang, dan menghapus barang dari daftar. |
| **FR-07** | Terminal Kasir (POS) | Antarmuka kasir cepat berbasis kartu produk visual dengan filter kategori dan pencarian instan nama/SKU barang. |
| **FR-08** | Keranjang Belanja | Panel daftar pesanan dengan penyesuaian kuantitas, validasi batas stok, perhitungan subtotal, diskon, dan PPN. |
| **FR-09** | Pembayaran & Kembalian | Pilihan metode bayar (Tunai, QRIS, Kartu Debit), input nominal uang diterima, dan kalkulasi uang kembalian secara instan. |
| **FR-10** | Pengurangan Stok Otomatis | Kuantitas stok produk di LocalStorage otomatis berkurang setiap kali transaksi kasir berhasil diselesaikan. |
| **FR-11** | Cetak Struk Belanja | Modal nota belanja berukuran termal yang siap dicetak langsung melalui dialog cetak browser (window.print). |
| **FR-12** | Riwayat & Laporan | Daftar seluruh riwayat faktur transaksi penjualan yang dapat disaring berdasarkan rentang tanggal tertentu. |
| **FR-13** | Ekspor Berkas CSV | Fitur mengunduh laporan rekapitulasi penjualan dalam bentuk file spreadsheet (.csv) langsung dari browser. |
| **FR-14** | Tema Tampilan | Sakelar pengubah mode tampilan (terang dan gelap) yang statusnya tersimpan di LocalStorage. |

### 3.2 Kebutuhan Non-Fungsional

| Aspek | Spesifikasi Kebutuhan |
| :--- | :--- |
| **Tampilan Responsif** | Antarmuka dapat menyesuaikan ukuran layar komputer desktop (1280px+), laptop (1024px), tablet (768px), dan layar ponsel (375px). |
| **Kecepatan & Performa** | Waktu respon interaksi cepat (< 100ms) karena seluruh kalkulasi dan pembaruan data berjalan lokal di peramban web. |
| **Kemandirian Aplikasi** | Aplikasi dapat langsung dijalankan dengan membuka file HTML di browser tanpa memerlukan server Apache/Node.js maupun instalasi database. |
| **Kemudahan Penggunaan (UX)** | Desain tombol dan form jelas, dilengkapi notifikasi konfirmasi (toast message) saat menambah produk, mengubah stok, atau menyelesaikan transaksi. |
| **Kesiapan Data Awal** | Sistem otomatis mengisi data contoh (mock data) jika LocalStorage masih kosong saat aplikasi pertama kali dibuka. |

---

## 4. Aktor dan Hak Akses Pengguna

Aplikasi ini membagi hak akses ke dalam dua peran pengguna:

| Modul / Fitur | Admin / Manajer | Kasir Toko | Keterangan |
| :--- | :---: | :---: | :--- |
| **Dashboard Ringkasan** | Akses Penuh | Terbatas | Kasir hanya memantau status shift aktif; Admin melihat seluruh metrik omzet toko. |
| **Terminal Kasir (POS)** | Akses Penuh | Akses Penuh | Kedua peran dapat memilih produk, memproses transaksi, dan mencetak struk. |
| **Katalog Data Master** | Akses Penuh | Lihat Saja | Kasir hanya dapat memeriksa sisa stok dan harga; Admin dapat menambah, mengubah, dan menghapus barang. |
| **Form Tambah/Edit Produk**| Akses Penuh | Tidak Ada | Formulir penambahan dan perubahan harga modal hanya dapat diakses oleh Admin. |
| **Riwayat Transaksi** | Seluruh Toko | Shift Aktif | Kasir melihat faktur pada shift miliknya; Admin melihat seluruh faktur yang masuk. |
| **Laporan & Ekspor CSV** | Akses Penuh | Tidak Ada | Rekapitulasi keuntungan dan unduh file laporan dikhususkan untuk manajerial. |

---

## 5. Hirarki Menu & Navigasi

### 5.1 Menu Navigasi Utama (Sidebar)
Menu navigasi utama diletakkan pada bilah samping (sidebar) ramping dengan susunan sebagai berikut:

```text
+-------------------------------------------------------------+
| SIDEBAR NAVIGASI UTAMA                                      |
+-------------------------------------------------------------+
|  [🌓]  Tombol Mode Terang / Gelap                           |
|                                                             |
|  (1) [ Dashboard ]                                          |
|        • Ringkasan Toko (Live Overview)                     |
|        • Grafik Tren Penjualan 7 Hari                       |
|        • Transaksi Terkini                                  |
|                                                             |
|  (2) [ Terminal Kasir / POS ]                               |
|        • Katalog Produk & Kategori                          |
|        • Keranjang Belanja Aktif                            |
|        • Pembayaran & Struk Belanja                         |
|                                                             |
|  (3) [ Data Master Produk ]                                 |
|        • Tabel Inventaris Barang                            |
|        • Tombol Cepat Stok (- / +)                          |
|        • Tambah & Edit Produk                               |
|                                                             |
|  (4) [ Laporan Penjualan ]                                  |
|        • Rekap Omzet & Jumlah Transaksi                     |
|        • Filter Rentang Tanggal                             |
|        • Unduh Laporan (Format CSV)                         |
|                                                             |
|  (5) [ Pengaturan ]                                         |
|        • Profil Toko & Kasir                                |
|        • Format Header Struk                                |
|                                                             |
|  [👤]  Profil Pengguna & Logout                             |
+-------------------------------------------------------------+
```

### 5.2 Header Halaman (Navbar)
Bilah atas (header) menampilkan judul halaman yang sedang aktif, bilah pencarian cepat, informasi operator kasir yang bertugas, serta filter status cepat:

```text
+---------------------------------------------------------------------------------------------------------+
| [ POS TOKO ]  Live Store Overview                                   [ Q Cari produk / SKU... ]  [👤 Budi] |
| Subtitle: Pemantauan operasional dan transaksi harian               [ Ekspor Data ]             Kasir 1  |
+---------------------------------------------------------------------------------------------------------+
| FILTER CEPAT: [ Semua Status ] [ Stok Kritis (3) ] [ Perlu Restok ] [ Best Seller ]   [ Shift: Pagi v ] |
+---------------------------------------------------------------------------------------------------------+
```

### 5.3 Peta Situs (Sitemap Diagram)
Diagram berikut memetakan hubungan antarhalaman pada aplikasi:

```mermaid
flowchart TD
    INDEX["index.html<br>Halaman Login Demo"] --> DASHBOARD["pages/dashboard.html<br>Dashboard Utama"]
    INDEX --> KASIR["pages/kasir.html<br>Terminal Kasir POS"]

    DASHBOARD --> KASIR
    DASHBOARD --> MASTER["pages/data-master.html<br>Data Master Produk"]
    DASHBOARD --> LAPORAN["pages/laporan.html<br>Laporan Penjualan"]

    MASTER --> FORM["pages/form.html<br>Formulir Produk"]
    MASTER --> MODAL_CRUD["Modal Edit & Hapus Produk"]

    KASIR --> CART["Keranjang Belanja"]
    CART --> PAY["Kalkulator Pembayaran"]
    PAY --> RECEIPT["Modal Struk Belanja & Cetak"]

    LAPORAN --> FILTER_DATE["Penyaringan Periode"]
    LAPORAN --> CSV_EXPORT["Ekspor Laporan ke CSV"]
```

---

## 6. Alur Kerja Pengguna (User Flow)

### 6.1 Alur Login & Autentikasi Demo
Pengguna dapat masuk menggunakan akun demo Admin atau Kasir:

```mermaid
flowchart TD
    START([Buka Halaman index.html]) --> CEK_SESI{Ada Sesi di LocalStorage?}
    CEK_SESI -- Ya --> ARAHKAN[Masuk ke Dashboard atau Halaman Kasir]
    CEK_SESI -- Tidak --> FORM_LOGIN[Tampilkan Form Login]
    FORM_LOGIN --> PILIH_ROLE[Pilih Demo Login Admin atau Kasir]
    PILIH_ROLE --> SIMPAN_SESI[Simpan Profil Sesi ke LocalStorage]
    SIMPAN_SESI --> PERAN{Peran Pengguna?}
    PERAN -- Admin --> BUKA_DASHBOARD[Buka Halaman Dashboard]
    PERAN -- Kasir --> BUKA_KASIR[Buka Terminal Kasir POS]
```

### 6.2 Alur Pemantauan Dashboard
Admin memantau data penjualan, grafik mingguan, dan metrik kasir:

```mermaid
flowchart TD
    BUKA_DASH([Buka pages/dashboard.html]) --> BACA_DATA[Baca Data Produk & Faktur dari LocalStorage]
    BACA_DATA --> HITUNG_METRIK[Hitung Total Omzet, Transaksi, & Stok Menipis]
    HITUNG_METRIK --> TAMPIL_CHART[Tampilkan Grafik Tren Penjualan 7 Hari]
    TAMPIL_CHART --> TAMPIL_FEED[Tampilkan Tabel Transaksi Terkini]
    TAMPIL_FEED --> TAMPIL_PANEL[Tampilkan Panel Ringkasan Operator Kasir]
    TAMPIL_PANEL --> AKSI_USER{Pilihan Aksi Admin}
    AKSI_USER -- Filter Cepat --> SARING_DATA[Saring Tampilan Data]
    AKSI_USER -- Buka Kasir --> PINDAH_KASIR[Arahkan ke Terminal Kasir]
```

### 6.3 Alur Manajemen Data Master Produk
Admin mengelola daftar barang, mengubah stok cepat, atau menambah produk:

```mermaid
flowchart TD
    BUKA_MASTER([Buka pages/data-master.html]) --> AMBIL_PRODUK[Ambil Data Produk dari LocalStorage]
    AMBIL_PRODUK --> TAMPIL_TABEL[Tampilkan Tabel Inventaris Produk]
    TAMPIL_TABEL --> PILIHAN{Aksi yang Dipilih}

    PILIHAN -- Ubah Stok Cepat -/+ --> UPDATE_STOK[Klik Tombol - atau + Stok Langsung di Tabel]
    UPDATE_STOK --> SIMPAN_STOK[Perbarui Jumlah di LocalStorage & Tampilkan Pesan Sukses]
    SIMPAN_STOK --> TAMPIL_TABEL

    PILIHAN -- Tambah Produk Baru --> FORM_PRODUK[Buka Form Tambah Produk]
    FORM_PRODUK --> INPUT_DATA[Isi Nama, Kategori, Harga Modal, Harga Jual, Stok]
    INPUT_DATA --> CEK_INPUT{Input Lengkap & Valid?}
    CEK_INPUT -- Tidak --> TAMPIL_ERROR[Tampilkan Pesan Peringatan]
    CEK_INPUT -- Ya --> SIMPAN_PRODUK[Simpan Produk ke LocalStorage] --> TAMPIL_TABEL

    PILIHAN -- Hapus Produk --> KONFIRMASI_HAPUS[Tampilkan Dialog Konfirmasi]
    KONFIRMASI_HAPUS -- Setuju --> HAPUS_DATA[Hapus Item dari LocalStorage] --> TAMPIL_TABEL
```

### 6.4 Alur Transaksi Kasir & Cetak Struk
Kasir melayani transaksi pelanggan, menerima pembayaran, dan mencetak bukti belanja:

```mermaid
flowchart TD
    BUKA_POS([Buka pages/kasir.html]) --> LOAD_KATALOG[Tampilkan Kartu Produk & Filter Kategori]
    LOAD_KATALOG --> PILIH_BARANG[Kasir Klik Produk atau Cari Nama/SKU]
    PILIH_BARANG --> CEK_SISA_STOK{Sisa Stok Masih Ada?}
    CEK_SISA_STOK -- Habis --> NOTIF_HABIS[Tampilkan Notifikasi Stok Habis]
    CEK_SISA_STOK -- Ada --> MASUK_KERANJANG[Tambahkan ke Keranjang Belanja]
    MASUK_KERANJANG --> HITUNG_TOTAL[Hitung Subtotal, Diskon, dan Pajak]
    HITUNG_TOTAL --> PROSES_BAYAR[Kasir Klik Tombol Bayar]
    PROSES_BAYAR --> INPUT_UANG[Pilih Metode Bayar & Input Uang Diterima]
    INPUT_UANG --> VALIDASI_UANG{Uang Cukup?}
    VALIDASI_UANG -- Kurang --> PERINGATAN_KURANG[Tampilkan Peringatan Uang Kurang]
    VALIDASI_UANG -- Cukup/Lebih --> SELESAIKAN_TRX[Selesaikan Transaksi]
    SELESAIKAN_TRX --> POTONG_STOK[Kurangi Stok Produk di LocalStorage]
    POTONG_STOK --> SIMPAN_FAKTUR[Simpan Data Faktur ke Riwayat Transaksi]
    SIMPAN_FAKTUR --> MODAL_STRUK[Tampilkan Modal Struk Kasir]
    MODAL_STRUK --> CETAK_NOTA[Klik Cetak -> Dialog window.print]
    CETAK_NOTA --> KOSONGKAN_CART[Reset Keranjang untuk Pelanggan Berikutnya]
```

### 6.5 Alur Rekap Laporan Penjualan & Ekspor CSV
Admin memeriksa rekapitulasi omzet dan mengunduh laporan:

```mermaid
flowchart TD
    BUKA_LAPORAN([Buka pages/laporan.html]) --> AMBIL_FAKTUR[Ambil Seluruh Faktur dari LocalStorage]
    AMBIL_FAKTUR --> PILIH_PERIODE[Pilih Periode: Hari Ini, 7 Hari, Bulan Ini, atau Kustom]
    PILIH_PERIODE --> KALKULASI_TOTAL[Hitung Total Omzet dan Jumlah Transaksi]
    KALKULASI_TOTAL --> RENDER_LAPORAN[Tampilkan Tabel Rincian Penjualan]
    RENDER_LAPORAN --> OPSI_LAPORAN{Pilihan Admin}
    OPSI_LAPORAN -- Lihat Rincian --> DETAIL_FAKTUR[Buka Modal Detail Barang Belanjaan]
    OPSI_LAPORAN -- Ekspor CSV --> BUAT_CSV[Buat File CSV via JavaScript Blob]
    BUAT_CSV --> UNDUH_FILE[File laporan_penjualan.csv Otomatis Terunduh]
```

---

## 7. Konsep Entity Relationship Diagram (ER-D)

Struktur data internal yang disimpan dalam format JSON pada LocalStorage dimodelkan mengikuti kaidah basis data relasional sederhana agar konsisten dan mudah dikelola:

### 7.1 Deskripsi Entitas
1. **USERS:** Data akun petugas kasir dan admin (ID, Nama Lengkap, Username, Password, Role).
2. **CATEGORIES:** Kelompok kategori barang seperti Makanan, Minuman, Snack, dan Sembako (ID, Nama Kategori, Ikon).
3. **PRODUCTS:** Master data komoditas ritel (ID, Kategori_ID, SKU, Barcode, Nama Produk, Harga Modal, Harga Jual, Sisa Stok, Batas Minimum Stok, Path Gambar).
4. **CUSTOMERS:** Data pelanggan untuk nota penjualan atau program keanggotaan (ID, Nama, No. Telepon, Poin).
5. **TRANSACTIONS:** Bukti utama faktur transaksi kasir (ID, Nomor Invoice, User_ID Kasir, Customer_ID, Subtotal, PPN, Diskon, Total Bayar, Uang Diterima, Kembalian, Metode Bayar, Waktu Transaksi).
6. **TRANSACTION_DETAILS:** Rincian item barang yang dibeli pada setiap transaksi (ID, Transaksi_ID, Produk_ID, Kuantitas, Harga Satuan, Subtotal Item).

### 7.2 Diagram Relasi Data (Mermaid.js)

```mermaid
erDiagram
    USERS ||--o{ TRANSACTIONS : "memproses"
    CUSTOMERS ||--o{ TRANSACTIONS : "melakukan"
    CATEGORIES ||--o{ PRODUCTS : "mengelompokkan"
    TRANSACTIONS ||--|{ TRANSACTION_DETAILS : "memiliki"
    PRODUCTS ||--o{ TRANSACTION_DETAILS : "tercantum_pada"

    USERS {
        int id PK
        string full_name
        string username
        string role "Admin / Kasir"
    }

    CUSTOMERS {
        int id PK
        string name
        string phone
    }

    CATEGORIES {
        int id PK
        string name "Makanan / Minuman / Snack / Sembako"
        string icon_slug
    }

    PRODUCTS {
        int id PK
        int category_id FK
        string sku "SKU-0021"
        string barcode "89912001"
        string name
        decimal cost_price "Harga Modal"
        decimal selling_price "Harga Jual"
        int stock "Sisa Kuantitas"
        int min_stock "Batas Kritis"
        string image_path
    }

    TRANSACTIONS {
        int id PK
        string invoice "INV-2026-0901"
        int user_id FK
        int customer_id FK
        decimal subtotal
        decimal tax_ppn "11%"
        decimal discount
        decimal total_amount
        decimal cash_tendered "Uang Diterima"
        decimal change_due "Kembalian"
        string payment_method "TUNAI / QRIS / DEBIT"
        datetime created_at
    }

    TRANSACTION_DETAILS {
        int id PK
        int transaction_id FK
        int product_id FK
        int quantity
        decimal unit_price
        decimal subtotal
    }
```

---

## 8. UI Wireframing & Tata Letak Komponen (Stitch)

Untuk merancang tata letak halaman dan menyusun komponen antarmuka secara cepat sebelum membuat desain visual akhir, digunakan panduan tata letak komponen terstruktur (metodologi Stitch Google).

### 8.1 Wireframe Halaman Dashboard (`pages/dashboard.html`)
Tata letak dashboard dibagi menjadi sidebar navigasi kiri, area kanvas utama untuk data ringkasan dan grafik, serta panel samping kanan untuk informasi kasir yang sedang bertugas:

```text
+---+ +------------------------------------------------------------------------+
|(o)| | Live Store Overview                                 [ Ekspor Ringkasan ]
|   | | Pemantauan operasional dan transaksi kasir secara real-time            |
|   | | [Semua Status] [Stok Kritis (3)] [Perlu Restok] [Best Seller]          |
|(D)| +---------------------------------------------+--------------------------+
|   | | KANVAS UTAMA: Ringkasan Penjualan           | INFORMASI KASIR          |
|(P)| | ● Sehat (24)   ● Menipis (3)   ● Habis (1)  | 👤 Budi Santoso (Kasir)  |
|   | | +--------------+ +----------+ +-----------+ | Shift Pagi • POS Terminal|
|(M)| | Total Omset    | Transaksi  | Terjual     | +--------------------------+
|   | | Rp 8.450.000   |  124 Trx   | 312 Pcs     | RINGKASAN METRIK:        |
|(L)| | +--------------+ +----------+ +-----------+ | Trx Selesai: 8,142       |
|   | | +-----------------------------------------+ | Tingkat Sukses: 99.4%    |
|(S)| | Grafik Tren Penjualan 7 Hari              | | Rata-rata Belanja: 1.8m  |
|   | |      /---/\----.-------.---/\             | | Omset Shift: Rp 4.2M     |
|   | | +-----------------------------------------+ | Tunai: Rp 2.8M           |
|   | | Transaksi Kasir Terbaru (Live Feed)       | | Non-Tunai: Rp 1.4M       |
|   | | INV-0901 | Kasir 1 | Rp  64.000 | TUNAI   | +--------------------------+
|   | | INV-0900 | Kasir 1 | Rp 128.000 | QRIS    | KESIAPAN SISTEM:         |
|   | | INV-0899 | Kasir 2 | Rp  38.000 | TUNAI   | [v] LocalStorage Siap    |
|   | |                                           | [v] Sinkron Stok Realtime|
|   | |                                           | [v] Printer Termal Siap  |
|   | |                                           | [ Buka Terminal Kasir ->]|
+---+ +---------------------------------------------+--------------------------+
```

### 8.2 Wireframe Halaman Data Master Produk (`pages/data-master.html`)
Tata letak data master menempatkan tabel katalog di area utama dengan kontrol stok langsung, serta panel detail barang terpilih di sebelah kanan:

```text
+---+ +------------------------------------------------------------------------+
|(o)| | Katalog Inventaris Produk                           [+ Tambah Produk ] |
|   | | Manajemen master data produk ritel dan kontrol kuantitas stok          |
|   | | [Semua] [Makanan] [Minuman] [Snack] [Sembako] [Stok Kritis]            |
|(D)| +---------------------------------------------+--------------------------+
|   | | TABEL INVENTARIS PRODUK                     | DETAIL PRODUK TERPILIH   |
|(P)| | [ Q Cari nama produk, SKU, barcode...     ] | [ Kopi ] Kopi Gayo 250g  |
|   | | +-----------------------------------------+ | SKU-0021 • Minuman       |
|(M)| | No| Foto| Nama / SKU | Kategori | Stok |Aksi| +--------------------------+
|   | |---|-----|------------|----------|------|----| RINCIAN PRODUK:          |
|(L)| | 1 |[IMG]| Kopi Gayo  | Minuman  |[-25+]|[U] | Sisa Stok: 25 Pcs        |
|   | | 2 |[IMG]| Susu UHT   | Minuman  |[- 3+]|[U] | Batas Minimum: 5 Pcs     |
|(S)| | 3 |[IMG]| Roti Tawar | Makanan  |[- 0+]|[U] | Margin Laba: 66.7%       |
|   | | +-----------------------------------------+ | Harga Modal: Rp 15.000   |
|   | | Menampilkan 1 - 5 dari 25 produk [<][1][2]  | Harga Jual: Rp 25.000    |
|   | |                                             | Status: Aktif di Kasir   |
|   | |                                             | [ Edit Data Produk ->  ] |
+---+ +---------------------------------------------+--------------------------+
```

### 8.3 Hasil Rancangan Wireframe (Stitch Layout Blueprint)
Berikut adalah blueprint visual struktur komponen antarmuka yang dirancang berdasarkan acuan Stitch Google:

![Blueprint Wireframe Stitch](../assets/img/stitch_wireframe_blueprint.svg)

---

## 9. Design System Awal (Figma)

Design System disusun untuk menjaga konsistensi visual pada seluruh elemen antarmuka:

### 9.1 Sistem Warna (Color Palette)

| Token Desain | Nilai Warna (HEX) | Penggunaan |
| :--- | :--- | :--- |
| Background Canvas | `#F4F6F9` | Warna dasar latar belakang aplikasi (abu-abu terang lembut). |
| Surface Card | `#FFFFFF` | Latar belakang kartu data, sidebar, panel dropdown, dan modal dialog. |
| Surface Muted | `#F8FAFC` | Latar baris tabel alternatif dan area input data. |
| Border Halus | `#E2E8F0` | Garis pembatas tipis antar-panel kartu dan tabel. |
| Primary Blue | `#2563EB` | Warna utama untuk tombol aksi, tab aktif, dan garis grafik penjualan. |
| Primary Hover | `#1D4ED8` | Warna tombol utama saat kursor diarahkan (hover). |
| Primary Light | `#EFF6FF` | Latar belakang penanda aktif atau baris tabel terpilih. |
| Text Primary | `#0F172A` | Warna teks judul utama, angka metrik, dan tulisan penting. |
| Text Secondary | `#475569` | Warna subjudul, keterangan kolom tabel, dan label formulir. |
| Text Muted | `#64748B` | Warna teks petunjuk (placeholder) dan keterangan tanggal/waktu. |
| Status Hijau | `#10B981` | Indikator stok aman, status "TERSEDIA", dan tanda sukses. |
| Status Kuning | `#F59E0B` | Indikator stok menipis dan tanda perhatian. |
| Status Merah | `#EF4444` | Indikator stok habis dan tombol hapus produk. |

### 9.2 Tipografi (Plus Jakarta Sans)

| Tingkatan Teks | Ukuran | Ketebalan (Weight) | Penggunaan |
| :--- | :--- | :--- | :--- |
| Display Metric | 24px - 28px | ExtraBold (800) | Angka total omzet dan metrik utama dashboard. |
| Heading 1 | 20px - 22px | Bold (700) | Judul utama setiap halaman. |
| Heading 2 | 16px - 18px | Bold (700) | Judul panel kartu dan sub-bagian halaman. |
| Heading 3 | 13px - 14px | SemiBold (600) | Label pengelompokan dan header tabel. |
| Body Text | 12px - 13px | Medium (500) | Isi teks tabel, nama produk, dan nilai input form. |
| Caption / Label | 10px - 11px | SemiBold (600) | Teks tombol pil filter dan badge status produk. |

### 9.3 Komponen Reusable
1. **Button:**
   * Tombol Utama (Primary): Berwarna biru penuh (`#2563EB`) dengan teks putih dan sudut membulat.
   * Tombol Sekunder (Outline): Berlatar putih dengan garis batas halus (`#E2E8F0`) untuk tombol sekunder atau ekspor data.
   * Tombol Aksi Bahaya (Danger): Berwarna merah untuk konfirmasi penghapusan produk.
2. **Form Input:**
   * Input teks berlatar putih dengan border tipis `#E2E8F0`, padding nyaman, dan efek fokus garis biru lembut.
3. **Card & Panel:**
   * Kartu konten berlatar putih bersih dengan radius sudut membulat dan bayangan halus (soft elevation) agar informasi nyaman dibaca.

---

## 10. Desain Antarmuka High-Fidelity

Rancangan High-Fidelity dibuat pada Figma untuk menggambarkan tampilan visual sistem yang sesungguhnya sebelum tahap penulisan kode:

### 10.1 Desain High-Fidelity: Halaman Dashboard
Halaman Dashboard menyajikan ringkasan kinerja toko secara menyeluruh:
* **Sidebar Kiri:** Navigasi ramping (64px) dengan ikon menu utama dan tombol pengubah tema gelap/terang.
* **Header Atas:** Menampilkan judul halaman, kolom pencarian, tombol ekspor, serta filter status cepat.
* **Area Tengah:** 
  * 3 kartu metrik ringkas: Total Omzet (Rp 8.450.000), Transaksi Selesai (124 Trx), dan Produk Terjual (312 Pcs).
  * Area grafik garis tren penjualan 7 hari terakhir.
  * Tabel transaksi kasir terbaru (Live Feed).
* **Panel Kanan:** Profil kasir yang bertugas, rincian metrik transaksi shift, serta daftar verifikasi kesiapan sistem.

![Desain High-Fidelity Dashboard](../assets/img/figma_dashboard_hifi.svg)

---

### 10.2 Desain High-Fidelity: Halaman Data Master Produk
Halaman Data Master menyediakan fasilitas pengelolaan katalog barang dan stok:
* **Header:** Menampilkan judul halaman, tombol "+ Tambah Produk", serta tab filter kategori barang.
* **Tabel Produk:** Menyajikan daftar barang beserta foto, kode SKU, kategori, harga jual, tombol penyesuaian stok langsung `[-] Qty [+]`, dan tombol edit.
* **Panel Inspeksi Produk:** Menampilkan foto besar produk yang sedang dipilih, rincian margin keuntungan, harga modal vs harga jual, serta status ketersediaan barang.

![Desain High-Fidelity Data Master](../assets/img/figma_datamaster_hifi.svg)

---

## 11. Tautan Publik Proyek Figma

Proyek perancangan visual sistem ini dapat diakses secara publik pada tautan berikut:

* **Tautan Proyek Desain Figma Resmi:**  
  [Septiadi 208 - dsain pos kasir](https://www.figma.com/design/dedA6mUCJEft6xTh3OJ7hn/Septiadi-208-s-team-library?node-id=3314-2&t=cbAUQv7w4qxZZBMX-1)
* **Referensi Wireframing:** Google Stitch Layout Pattern
* **Editor Pengembangan:** Visual Studio Code / Antigravity IDE

---

## 12. Rencana Tahap Selanjutnya (Milestone 2 & 3)

Dokumen perancangan ini menjadi acuan baku untuk tahap pengerjaan berikutnya:
1. **Milestone 2 (Slicing & Layouting HTML/CSS):**
   * Menyusun variabel CSS terpusat (`assets/css/style.css`) sesuai token Design System.
   * Membangun master layout halaman (`pages/layout.html`) yang mencakup sidebar, header, dan area kanvas konten responsif.
2. **Milestone 3 (Implementasi Fungsional JavaScript & LocalStorage):**
   * Mengembangkan fungsi interaktif pada halaman `index.html` (Login Demo), `pages/dashboard.html` (Grafik Chart.js), `pages/data-master.html` (CRUD & Kontrol Stok), `pages/kasir.html` (Terminal Transaksi & Struk), serta `pages/laporan.html` (Penyaringan & Ekspor CSV).
