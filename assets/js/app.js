/* ==========================================================================
   APP.JS - CORE CLIENT-SIDE ENGINE
   State Management (LocalStorage), Mock Seeder, Theme, Nav, & Shared Helpers
   ========================================================================== */

const POS_KEYS = {
  PRODUCTS: 'POS_PRODUCTS_DATA',
  CATEGORIES: 'POS_CATEGORIES_DATA',
  TRANSACTIONS: 'POS_TRANSACTIONS_DATA',
  USER: 'POS_CURRENT_USER',
  THEME: 'POS_THEME_MODE',
  QRIS_CONFIG: 'POS_QRIS_CONFIG',
  EXPENSES: 'POS_EXPENSES_DATA',
  TABLES: 'POS_TABLES_DATA',
  RESERVATIONS: 'POS_RESERVATIONS_DATA',
  ACTIVE_ORDERS: 'POS_ACTIVE_ORDERS_DATA'
};

/* --- Coffee Shop Mock Data Seeder --- */
const POS_DB_VERSION = 'v3_tables_and_orders_2026';

const INITIAL_CATEGORIES = [
  { id: 1, name: "Coffee", slug: "coffee", icon: "coffee" },
  { id: 2, name: "Non-Coffee", slug: "non-coffee", icon: "cup" },
  { id: 3, name: "Pastry & Bakery", slug: "pastry-bakery", icon: "bakery" },
  { id: 4, name: "Meals & Snacks", slug: "meals-snacks", icon: "utensils" }
];

const INITIAL_PRODUCTS = [
  // --- Category 1: Coffee ---
  {
    id: 1,
    sku: "COF-001",
    barcode: "89920001",
    name: "Espresso Single Origin",
    category_id: 1,
    category_name: "Coffee",
    cost_price: 7000,
    selling_price: 18000,
    stock: 50,
    min_stock: 10,
    image: "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 2,
    sku: "COF-002",
    barcode: "89920002",
    name: "Caffe Latte",
    category_id: 1,
    category_name: "Coffee",
    cost_price: 12000,
    selling_price: 28000,
    stock: 40,
    min_stock: 8,
    image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 3,
    sku: "COF-003",
    barcode: "89920003",
    name: "Iced Americano",
    category_id: 1,
    category_name: "Coffee",
    cost_price: 9000,
    selling_price: 22000,
    stock: 65,
    min_stock: 10,
    image: "https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 4,
    sku: "COF-004",
    barcode: "89920004",
    name: "Hot Cappuccino",
    category_id: 1,
    category_name: "Coffee",
    cost_price: 11000,
    selling_price: 26000,
    stock: 35,
    min_stock: 8,
    image: "https://images.unsplash.com/photo-1534778101976-62847782c213?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 5,
    sku: "COF-005",
    barcode: "89920005",
    name: "Caramel Macchiato",
    category_id: 1,
    category_name: "Coffee",
    cost_price: 14000,
    selling_price: 32000,
    stock: 30,
    min_stock: 5,
    image: "https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 6,
    sku: "COF-006",
    barcode: "89920006",
    name: "V60 Manual Brew Gayo",
    category_id: 1,
    category_name: "Coffee",
    cost_price: 13000,
    selling_price: 28000,
    stock: 4, // Stok Kritis
    min_stock: 5,
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&auto=format&fit=crop&q=80"
  },

  // --- Category 2: Non-Coffee ---
  {
    id: 7,
    sku: "NON-001",
    barcode: "89921001",
    name: "Uji Matcha Latte",
    category_id: 2,
    category_name: "Non-Coffee",
    cost_price: 11000,
    selling_price: 25000,
    stock: 30,
    min_stock: 6,
    image: "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 8,
    sku: "NON-002",
    barcode: "89921002",
    name: "Signature Belgian Chocolate",
    category_id: 2,
    category_name: "Non-Coffee",
    cost_price: 11500,
    selling_price: 26000,
    stock: 25,
    min_stock: 5,
    image: "https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 9,
    sku: "NON-003",
    barcode: "89921003",
    name: "Earl Grey Milk Tea",
    category_id: 2,
    category_name: "Non-Coffee",
    cost_price: 10000,
    selling_price: 24000,
    stock: 20,
    min_stock: 5,
    image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 10,
    sku: "NON-004",
    barcode: "89921004",
    name: "Iced Lychee Tea",
    category_id: 2,
    category_name: "Non-Coffee",
    cost_price: 8000,
    selling_price: 20000,
    stock: 45,
    min_stock: 10,
    image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&auto=format&fit=crop&q=80"
  },

  // --- Category 3: Pastry & Bakery ---
  {
    id: 11,
    sku: "BAK-001",
    barcode: "89922001",
    name: "Butter Croissant",
    category_id: 3,
    category_name: "Pastry & Bakery",
    cost_price: 12000,
    selling_price: 22000,
    stock: 15,
    min_stock: 4,
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 12,
    sku: "BAK-002",
    barcode: "89922002",
    name: "Almond Croissant",
    category_id: 3,
    category_name: "Pastry & Bakery",
    cost_price: 16000,
    selling_price: 30000,
    stock: 8,
    min_stock: 3,
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 13,
    sku: "BAK-003",
    barcode: "89922003",
    name: "Pain Au Chocolat",
    category_id: 3,
    category_name: "Pastry & Bakery",
    cost_price: 15000,
    selling_price: 28000,
    stock: 0, // Stok Habis
    min_stock: 3,
    image: "https://images.unsplash.com/photo-1608198093002-ad4e005484ec?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 14,
    sku: "BAK-004",
    barcode: "89922004",
    name: "Glazed Cinnamon Roll",
    category_id: 3,
    category_name: "Pastry & Bakery",
    cost_price: 13000,
    selling_price: 25000,
    stock: 12,
    min_stock: 3,
    image: "https://images.unsplash.com/photo-1509365465985-25d11c17e812?w=400&auto=format&fit=crop&q=80"
  },

  // --- Category 4: Meals & Snacks ---
  {
    id: 15,
    sku: "SNK-001",
    barcode: "89923001",
    name: "Truffle French Fries",
    category_id: 4,
    category_name: "Meals & Snacks",
    cost_price: 10000,
    selling_price: 20000,
    stock: 35,
    min_stock: 8,
    image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 16,
    sku: "SNK-002",
    barcode: "89923002",
    name: "Spaghetti Aglio Olio",
    category_id: 4,
    category_name: "Meals & Snacks",
    cost_price: 18000,
    selling_price: 35000,
    stock: 20,
    min_stock: 5,
    image: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=400&auto=format&fit=crop&q=80"
  },
  {
    id: 17,
    sku: "SNK-003",
    barcode: "89923003",
    name: "Crispy Chicken Wings",
    category_id: 4,
    category_name: "Meals & Snacks",
    cost_price: 16000,
    selling_price: 32000,
    stock: 18,
    min_stock: 4,
    image: "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&auto=format&fit=crop&q=80"
  }
];

// Helper generate mock dates relative to today
function getPastDate(daysAgo, hour = 10, minute = 30) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

const INITIAL_TRANSACTIONS = [
  {
    id: 1,
    invoice: "INV-2026-0901",
    customer_name: "Bpk. Rahmat",
    user_name: "Budi Santoso",
    user_role: "Kasir Barista",
    order_type: "Dine In",
    table_number: "Meja 01",
    status: "Selesai",
    created_at: getPastDate(0, 9, 15),
    items: [
      { product_id: 2, name: "Caffe Latte", price: 28000, qty: 2, subtotal: 56000 },
      { product_id: 12, name: "Almond Croissant", price: 30000, qty: 1, subtotal: 30000 }
    ],
    subtotal: 86000,
    tax: 8600,
    discount: 0,
    total_amount: 94600,
    cash_tendered: 100000,
    change_due: 5400,
    payment_method: "TUNAI"
  },
  {
    id: 2,
    invoice: "INV-2026-0900",
    customer_name: "Pelanggan Umum",
    user_name: "Budi Santoso",
    user_role: "Kasir Barista",
    order_type: "Takeaway",
    table_number: "-",
    status: "Selesai",
    created_at: getPastDate(0, 10, 42),
    items: [
      { product_id: 3, name: "Iced Americano", price: 22000, qty: 2, subtotal: 44000 },
      { product_id: 15, name: "Truffle French Fries", price: 20000, qty: 1, subtotal: 20000 }
    ],
    subtotal: 64000,
    tax: 6400,
    discount: 0,
    total_amount: 70400,
    cash_tendered: 70400,
    change_due: 0,
    payment_method: "QRIS"
  },
  {
    id: 3,
    invoice: "INV-2026-0899",
    customer_name: "Kak Salsabila",
    user_name: "Siti Rahma",
    user_role: "Kasir Barista",
    order_type: "Dine In",
    table_number: "C1",
    status: "Selesai",
    created_at: getPastDate(0, 11, 20),
    items: [
      { product_id: 7, name: "Uji Matcha Latte", price: 25000, qty: 1, subtotal: 25000 },
      { product_id: 14, name: "Glazed Cinnamon Roll", price: 25000, qty: 1, subtotal: 25000 }
    ],
    subtotal: 50000,
    tax: 5000,
    discount: 0,
    total_amount: 55000,
    cash_tendered: 60000,
    change_due: 5000,
    payment_method: "TUNAI"
  },
  {
    id: 4,
    invoice: "INV-2026-0898",
    customer_name: "Ibu Dian",
    user_name: "Budi Santoso",
    user_role: "Kasir Barista",
    order_type: "Dine In",
    table_number: "Meja 05",
    status: "Selesai",
    created_at: getPastDate(1, 14, 10),
    items: [
      { product_id: 16, name: "Spaghetti Aglio Olio", price: 35000, qty: 2, subtotal: 70000 },
      { product_id: 10, name: "Iced Lychee Tea", price: 20000, qty: 2, subtotal: 40000 }
    ],
    subtotal: 110000,
    tax: 11000,
    discount: 10000,
    total_amount: 111000,
    cash_tendered: 111000,
    change_due: 0,
    payment_method: "DEBIT"
  },
  {
    id: 5,
    invoice: "INV-2026-0897",
    customer_name: "Pelanggan Umum",
    user_name: "Budi Santoso",
    user_role: "Kasir Barista",
    order_type: "Takeaway",
    table_number: "-",
    status: "Selesai",
    created_at: getPastDate(2, 16, 45),
    items: [
      { product_id: 5, name: "Caramel Macchiato", price: 32000, qty: 2, subtotal: 64000 },
      { product_id: 11, name: "Butter Croissant", price: 22000, qty: 2, subtotal: 44000 }
    ],
    subtotal: 108000,
    tax: 10800,
    discount: 0,
    total_amount: 118800,
    cash_tendered: 120000,
    change_due: 1200,
    payment_method: "TUNAI"
  },
  {
    id: 6,
    invoice: "INV-2026-0896",
    customer_name: "Kak Reza",
    user_name: "Budi Santoso",
    user_role: "Kasir Barista",
    order_type: "Takeaway",
    table_number: "-",
    status: "Pending",
    created_at: getPastDate(0, 17, 35),
    items: [
      { product_id: 1, name: "Espresso Single Origin", price: 18000, qty: 1, subtotal: 18000 },
      { product_id: 15, name: "Truffle French Fries", price: 20000, qty: 1, subtotal: 20000 }
    ],
    subtotal: 38000,
    tax: 3800,
    discount: 0,
    total_amount: 41800,
    cash_tendered: 0,
    change_due: 0,
    payment_method: "TUNAI"
  }
];

/* --- Default Table Status Data (12 Tables) --- */
const INITIAL_TABLES = [
  { id: 1, number: "T-01", name: "Meja 01", area: "Indoor Utama", capacity: 2, status: "terisi", active_order_id: 101, guest_name: "Bpk. Rahmat", occupied_since: "19:15" },
  { id: 2, number: "T-02", name: "Meja 02", area: "Indoor Utama", capacity: 4, status: "tersedia", active_order_id: null, guest_name: "", occupied_since: "" },
  { id: 3, number: "T-03", name: "Meja 03", area: "Indoor Jendela", capacity: 2, status: "dipesan", active_order_id: null, guest_name: "Kak Maya", booking_time: "20:00", phone: "0812-3456-7890", dp: 50000 },
  { id: 4, number: "T-04", name: "Meja 04", area: "Indoor Jendela", capacity: 4, status: "tersedia", active_order_id: null, guest_name: "", occupied_since: "" },
  { id: 5, number: "T-05", name: "Meja 05", area: "Outdoor Teras", capacity: 4, status: "terisi", active_order_id: 102, guest_name: "Ibu Dian", occupied_since: "19:30" },
  { id: 6, number: "T-06", name: "Meja 06", area: "Outdoor Teras", capacity: 2, status: "tersedia", active_order_id: null, guest_name: "", occupied_since: "" },
  { id: 7, number: "T-07", name: "Meja 07", area: "Outdoor Taman", capacity: 6, status: "cleaning", active_order_id: null, guest_name: "", occupied_since: "" },
  { id: 8, number: "T-08", name: "Meja 08", area: "Outdoor Taman", capacity: 4, status: "tersedia", active_order_id: null, guest_name: "", occupied_since: "" },
  { id: 9, number: "T-09", name: "Bar 01", area: "Coffee Bar", capacity: 1, status: "tersedia", active_order_id: null, guest_name: "", occupied_since: "" },
  { id: 10, number: "T-10", name: "Bar 02", area: "Coffee Bar", capacity: 1, status: "tersedia", active_order_id: null, guest_name: "", occupied_since: "" },
  { id: 11, number: "T-11", name: "VIP Lounge", area: "Lantai 2 VIP", capacity: 8, status: "dipesan", active_order_id: null, guest_name: "Bpk. Hendra (Meeting)", booking_time: "20:30", phone: "0811-9876-5432", dp: 150000 },
  { id: 12, number: "T-12", name: "Sofa Corner", area: "Indoor Santai", capacity: 4, status: "tersedia", active_order_id: null, guest_name: "", occupied_since: "" }
];

/* --- Default Customer Reservations --- */
const INITIAL_RESERVATIONS = [
  {
    id: 1,
    code: "RSV-2026-001",
    customer_name: "Kak Maya",
    customer_phone: "0812-3456-7890",
    table_id: 3,
    table_name: "Meja 03 (Indoor Jendela)",
    reservation_date: new Date().toISOString().slice(0, 10),
    reservation_time: "20:00",
    guest_count: 2,
    down_payment: 50000,
    notes: "Dekat jendela, minta lilin ultah kecil",
    status: "Confirmed",
    created_at: new Date().toISOString()
  },
  {
    id: 2,
    code: "RSV-2026-002",
    customer_name: "Bpk. Hendra (Meeting)",
    customer_phone: "0811-9876-5432",
    table_id: 11,
    table_name: "VIP Lounge (Lantai 2)",
    reservation_date: new Date().toISOString().slice(0, 10),
    reservation_time: "20:30",
    guest_count: 6,
    down_payment: 150000,
    notes: "Meeting klien startup, butuh stopkontak banyak",
    status: "Confirmed",
    created_at: new Date().toISOString()
  }
];

/* --- Default Active Orders Queue (Transaksi Baru / KDS) --- */
const INITIAL_ACTIVE_ORDERS = [
  {
    id: 101,
    order_number: "ORD-101",
    invoice: "INV-2026-0902",
    order_type: "Dine In",
    table_number: "Meja 01",
    customer_name: "Bpk. Rahmat",
    cashier_name: "Budi Santoso",
    created_at: new Date(Date.now() - 12 * 60000).toISOString(),
    status: "in_progress", // waiting_payment, in_progress, ready_to_serve, completed
    payment_status: "Lunas",
    payment_method: "QRIS",
    total_amount: 82000,
    items: [
      { product_id: 2, name: "Caffe Latte", qty: 2, notes: "Oatmilk, less sugar" },
      { product_id: 11, name: "Butter Croissant", qty: 1, notes: "Dihangatkan" }
    ]
  },
  {
    id: 102,
    order_number: "ORD-102",
    invoice: "INV-2026-0903",
    order_type: "Dine In",
    table_number: "Meja 05",
    customer_name: "Ibu Dian",
    cashier_name: "Budi Santoso",
    created_at: new Date(Date.now() - 6 * 60000).toISOString(),
    status: "ready_to_serve",
    payment_status: "Lunas",
    payment_method: "TUNAI",
    total_amount: 55000,
    items: [
      { product_id: 7, name: "Uji Matcha Latte", qty: 1, notes: "Iced normal sugar" },
      { product_id: 14, name: "Glazed Cinnamon Roll", qty: 1, notes: "" }
    ]
  },
  {
    id: 103,
    order_number: "ORD-103",
    invoice: "INV-2026-0904",
    order_type: "Takeaway",
    table_number: "-",
    customer_name: "Kak Reza (Takeaway)",
    cashier_name: "Budi Santoso",
    created_at: new Date(Date.now() - 2 * 60000).toISOString(),
    status: "waiting_payment",
    payment_status: "Belum Bayar",
    payment_method: "TUNAI",
    total_amount: 44000,
    items: [
      { product_id: 3, name: "Iced Americano", qty: 2, notes: "Bungkus cup takeaway" }
    ]
  }
];

const DEFAULT_USER = {
  id: 1,
  name: "Admin Operasional",
  username: "admin",
  role: "Admin",
  shift: "Manajerial & Owner"
};

/* --- Default QRIS & Expense Configurations --- */
const DEFAULT_QRIS_CONFIG = {
  merchant_name: "ZettCoffee Official",
  nmid: "ID1020030405060",
  image_url: "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=00020101021126590014ID.LINKAJA.WWW01189360091100200304050208ZETTCOFFEE5204581253033605802ID5911ZettCoffee6007Jakarta6304A1B2",
  gdrive_link: "",
  notes: "Mendukung QRIS BCA, Mandiri, BRI, BNI, GoPay, OVO, ShopeePay, Dana"
};

const DEFAULT_EXPENSES = [
  { id: 1, name: "Listrik, Air & Gas Cafe", category: "Utilitas", amount: 1500000, date: new Date().toISOString().slice(0, 10), notes: "Tagihan operasional bar & kitchen" },
  { id: 2, name: "Internet Fiber & Wifi Tamu", category: "Utilitas", amount: 350000, date: new Date().toISOString().slice(0, 10), notes: "Koneksi POS Cloud & Wifi Pengunjung" },
  { id: 3, name: "Packaging & Perlengkapan Habis Pakai", category: "Perlengkapan", amount: 650000, date: new Date().toISOString().slice(0, 10), notes: "Paper cup, sedotan bambu/kertas, napkin, takeaway bag" },
  { id: 4, name: "Gaji Barista & Staff", category: "SDM", amount: 3500000, date: new Date().toISOString().slice(0, 10), notes: "Alokasi biaya tenaga kerja shift" }
];

/* --- Initialize Seeder Function --- */
function initPosDatabase() {
  const currentDbVer = localStorage.getItem('POS_DB_VERSION');
  // Auto-migrate if version is outdated or data is missing
  if (currentDbVer !== POS_DB_VERSION) {
    localStorage.setItem(POS_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
    localStorage.setItem(POS_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
    localStorage.setItem(POS_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
    localStorage.setItem(POS_KEYS.TABLES, JSON.stringify(INITIAL_TABLES));
    localStorage.setItem(POS_KEYS.RESERVATIONS, JSON.stringify(INITIAL_RESERVATIONS));
    localStorage.setItem(POS_KEYS.ACTIVE_ORDERS, JSON.stringify(INITIAL_ACTIVE_ORDERS));
    localStorage.setItem('POS_DB_VERSION', POS_DB_VERSION);
  }
  if (!localStorage.getItem(POS_KEYS.CATEGORIES)) {
    localStorage.setItem(POS_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
  }
  if (!localStorage.getItem(POS_KEYS.PRODUCTS)) {
    localStorage.setItem(POS_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
  }
  if (!localStorage.getItem(POS_KEYS.TRANSACTIONS)) {
    localStorage.setItem(POS_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
  }
  if (!localStorage.getItem(POS_KEYS.TABLES)) {
    localStorage.setItem(POS_KEYS.TABLES, JSON.stringify(INITIAL_TABLES));
  }
  if (!localStorage.getItem(POS_KEYS.RESERVATIONS)) {
    localStorage.setItem(POS_KEYS.RESERVATIONS, JSON.stringify(INITIAL_RESERVATIONS));
  }
  if (!localStorage.getItem(POS_KEYS.ACTIVE_ORDERS)) {
    localStorage.setItem(POS_KEYS.ACTIVE_ORDERS, JSON.stringify(INITIAL_ACTIVE_ORDERS));
  }
  if (!localStorage.getItem(POS_KEYS.USER)) {
    localStorage.setItem(POS_KEYS.USER, JSON.stringify(DEFAULT_USER));
  }
  if (!localStorage.getItem(POS_KEYS.QRIS_CONFIG)) {
    localStorage.setItem(POS_KEYS.QRIS_CONFIG, JSON.stringify(DEFAULT_QRIS_CONFIG));
  }
  if (!localStorage.getItem(POS_KEYS.EXPENSES)) {
    localStorage.setItem(POS_KEYS.EXPENSES, JSON.stringify(DEFAULT_EXPENSES));
  }
}

/* Call seeder immediately on load */
initPosDatabase();

/* --- Data Access Helpers --- */
function getProducts() {
  try {
    return JSON.parse(localStorage.getItem(POS_KEYS.PRODUCTS)) || [];
  } catch (e) {
    return [];
  }
}

function saveProducts(products) {
  localStorage.setItem(POS_KEYS.PRODUCTS, JSON.stringify(products));
}

function getCategories() {
  try {
    return JSON.parse(localStorage.getItem(POS_KEYS.CATEGORIES)) || [];
  } catch (e) {
    return [];
  }
}

function getTransactions() {
  try {
    return JSON.parse(localStorage.getItem(POS_KEYS.TRANSACTIONS)) || [];
  } catch (e) {
    return [];
  }
}

function saveTransactions(transactions) {
  localStorage.setItem(POS_KEYS.TRANSACTIONS, JSON.stringify(transactions));
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(POS_KEYS.USER)) || DEFAULT_USER;
  } catch (e) {
    return DEFAULT_USER;
  }
}

function setCurrentUser(user) {
  localStorage.setItem(POS_KEYS.USER, JSON.stringify(user));
}

function getQrisConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(POS_KEYS.QRIS_CONFIG));
    return saved ? { ...DEFAULT_QRIS_CONFIG, ...saved } : DEFAULT_QRIS_CONFIG;
  } catch (e) {
    return DEFAULT_QRIS_CONFIG;
  }
}

function saveQrisConfig(config) {
  localStorage.setItem(POS_KEYS.QRIS_CONFIG, JSON.stringify(config));
}

function getExpenses() {
  try {
    return JSON.parse(localStorage.getItem(POS_KEYS.EXPENSES)) || DEFAULT_EXPENSES;
  } catch (e) {
    return DEFAULT_EXPENSES;
  }
}

function saveExpenses(expenses) {
  localStorage.setItem(POS_KEYS.EXPENSES, JSON.stringify(expenses));
}

function getTables() {
  try {
    return JSON.parse(localStorage.getItem(POS_KEYS.TABLES)) || INITIAL_TABLES;
  } catch (e) {
    return INITIAL_TABLES;
  }
}

function saveTables(tables) {
  localStorage.setItem(POS_KEYS.TABLES, JSON.stringify(tables));
}

function getReservations() {
  try {
    return JSON.parse(localStorage.getItem(POS_KEYS.RESERVATIONS)) || INITIAL_RESERVATIONS;
  } catch (e) {
    return INITIAL_RESERVATIONS;
  }
}

function saveReservations(reservations) {
  localStorage.setItem(POS_KEYS.RESERVATIONS, JSON.stringify(reservations));
}

function getActiveOrders() {
  try {
    return JSON.parse(localStorage.getItem(POS_KEYS.ACTIVE_ORDERS)) || INITIAL_ACTIVE_ORDERS;
  } catch (e) {
    return INITIAL_ACTIVE_ORDERS;
  }
}

function saveActiveOrders(orders) {
  localStorage.setItem(POS_KEYS.ACTIVE_ORDERS, JSON.stringify(orders));
}

/* Helper to normalize Google Drive link to direct image display */
function normalizeGoogleDriveImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  url = url.trim();
  const driveRegex = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=view&)?id=)([a-zA-Z0-9_-]+)/i;
  const match = url.match(driveRegex);
  if (match && match[1]) {
    const fileId = match[1];
    return `https://lh3.googleusercontent.com/d/${fileId}`;
  }
  return url;
}

/* Helper to parse CSV string into array of objects */
function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
  if (lines.length < 2) return [];

  const splitLine = (str) => {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      if (char === '"') {
        if (inQuotes && str[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const rawHeaders = splitLine(lines[0]);
  const headers = rawHeaders.map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = splitLine(lines[i]);
    if (values.length < 2) continue;
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] || '';
    });
    rows.push(row);
  }
  return rows;
}

/* Helper to export products to CSV string */
function exportProductsToCSV(products) {
  const headers = ["sku", "barcode", "name", "category_name", "cost_price", "selling_price", "stock", "min_stock", "image"];
  const csvLines = [headers.join(",")];
  const list = products && products.length ? products : getProducts();

  list.forEach(p => {
    const escapeCsv = (val) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const row = [
      escapeCsv(p.sku),
      escapeCsv(p.barcode || ''),
      escapeCsv(p.name),
      escapeCsv(p.category_name || 'Coffee'),
      p.cost_price || 0,
      p.selling_price || 0,
      p.stock || 0,
      p.min_stock || 5,
      escapeCsv(p.image || '')
    ];
    csvLines.push(row.join(","));
  });
  return csvLines.join("\r\n");
}

/* --- Formatting Helpers --- */
function formatRupiah(amount) {
  if (isNaN(amount) || amount === null) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(amount);
}

function formatNumber(num) {
  if (isNaN(num)) return "0";
  return new Intl.NumberFormat("id-ID").format(num);
}

function formatDateTime(isoString) {
  if (!isoString) return "-";
  const date = new Date(isoString);
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatDate(isoString) {
  if (!isoString) return "-";
  const date = new Date(isoString);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

/* --- Theme Management --- */
function initTheme() {
  const savedTheme = localStorage.getItem(POS_KEYS.THEME);
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
  } else {
    document.body.classList.remove('dark-mode');
  }
}

function toggleTheme() {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem(POS_KEYS.THEME, isDark ? 'dark' : 'light');
  showToast(isDark ? "Mode Gelap diaktifkan" : "Mode Terang diaktifkan", "info");
}

/* --- Professional SVG Icon Library (Lucide-style) --- */
const POS_ICON_PATHS = {
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  ban: '<circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  'check-circle': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  bag: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  qris: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>',
  card: '<rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  coffee: '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8M8 11h8M8 15h5"/>',
  note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  sparkles: '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'
};

function getPosIcon(name, size = 15, strokeWidth = 2) {
  const path = POS_ICON_PATHS[name] || POS_ICON_PATHS.info;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;flex-shrink:0;" aria-hidden="true">${path}</svg>`;
}

/* --- Toast Notifications --- */
function showToast(message, type = "success") {
  let container = document.getElementById("pos-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "pos-toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  let iconSvg = "";
  if (type === "success") {
    iconSvg = `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`;
  } else if (type === "error") {
    iconSvg = `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>`;
  } else {
    iconSvg = `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></svg>`;
  }

  toast.innerHTML = `
    <div class="toast-icon">${iconSvg}</div>
    <div class="toast-content" style="flex: 1;">${message}</div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = "all 0.3s ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateY(10px) scale(0.95)";
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

/* --- Global Confirm Modal --- */
function showConfirmDialog({ title, message, confirmText = "Ya, Lanjutkan", cancelText = "Batal", isDanger = false, onConfirm }) {
  let modalBackdrop = document.getElementById("pos-confirm-modal");
  if (!modalBackdrop) {
    modalBackdrop = document.createElement("div");
    modalBackdrop.id = "pos-confirm-modal";
    modalBackdrop.className = "modal-backdrop";
    modalBackdrop.innerHTML = `
      <div class="modal-container" style="max-width: 420px;">
        <div class="modal-header">
          <h3 class="modal-title" id="confirm-modal-title">Konfirmasi Aksi</h3>
          <button class="btn btn-icon btn-secondary btn-sm" onclick="closeConfirmDialog()">&times;</button>
        </div>
        <div class="modal-body" id="confirm-modal-body" style="font-size: 14px; color: var(--text-secondary);">
          Apakah Anda yakin ingin melanjutkan tindakan ini?
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeConfirmDialog()" id="confirm-modal-cancel">Batal</button>
          <button class="btn btn-primary" id="confirm-modal-ok">Lanjutkan</button>
        </div>
      </div>
    `;
    document.body.appendChild(modalBackdrop);
  }

  document.getElementById("confirm-modal-title").textContent = title;
  document.getElementById("confirm-modal-body").textContent = message;
  
  const okBtn = document.getElementById("confirm-modal-ok");
  const cancelBtn = document.getElementById("confirm-modal-cancel");

  okBtn.textContent = confirmText;
  cancelBtn.textContent = cancelText;

  if (isDanger) {
    okBtn.className = "btn btn-danger";
  } else {
    okBtn.className = "btn btn-primary";
  }

  okBtn.onclick = () => {
    closeConfirmDialog();
    if (typeof onConfirm === "function") onConfirm();
  };

  modalBackdrop.classList.add("active");
}

function closeConfirmDialog() {
  const modalBackdrop = document.getElementById("pos-confirm-modal");
  if (modalBackdrop) {
    modalBackdrop.classList.remove("active");
  }
}

/* --- Export Table / Data to CSV --- */
function exportToCSV(filename, headers, rows) {
  let csvContent = "data:text/csv;charset=utf-8,\uFEFF"; // UTF-8 BOM
  csvContent += headers.map(h => `"${h.replace(/"/g, '""')}"`).join(";") + "\r\n";

  rows.forEach(row => {
    csvContent += row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(";") + "\r\n";
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `${filename}_${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast(`File ${filename}.csv berhasil diunduh!`, "success");
}

/* --- Render Common Top Navbar Elements --- */
function setupUserBadge() {
  const user = getCurrentUser();
  const avatarEls = document.querySelectorAll(".header-user-avatar, .user-avatar-pill");
  avatarEls.forEach(el => {
    if (el) el.textContent = user.name ? user.name.slice(0, 2).toUpperCase() : "KS";
  });

  const nameEls = document.querySelectorAll(".header-user-name");
  nameEls.forEach(el => {
    if (el) el.textContent = user.name || "Kasir Toko";
  });

  const roleEls = document.querySelectorAll(".header-user-role");
  roleEls.forEach(el => {
    if (el) el.textContent = user.role || "Kasir";
  });

  applyRolePermissions();
}

/* --- Role-Based Access Control (RBAC) Permissions Helper --- */
function isKasirUser(user) {
  if (!user) user = getCurrentUser();
  if (!user || !user.role) return false; // Default fallback ke Admin agar menu tidak sengaja hilang
  const role = String(user.role).toLowerCase().trim();
  // Jika role mengandung "admin", maka BUKAN kasir
  if (role.includes("admin")) return false;
  return true;
}

function isAdminUser(user) {
  return !isKasirUser(user);
}

function enforcePageRoleAccess() {
  const path = window.location.pathname.toLowerCase();
  if (!path.includes("/pages/")) return false;

  const isKasir = isKasirUser(getCurrentUser());

  // Admin tidak boleh mengakses fitur Transaksi POS (Kasir & Antrean Pesanan Aktif)
  if (!isKasir && (path.endsWith("/kasir.html") || path.endsWith("/transaksi-baru.html"))) {
    window.location.replace("dashboard.html");
    return true;
  }

  // Kasir tidak boleh mengakses Master Data, Form Produk, dan Laporan Keuangan
  if (isKasir && (path.endsWith("/data-master.html") || path.endsWith("/form.html") || path.endsWith("/laporan.html"))) {
    window.location.replace("kasir.html");
    return true;
  }

  return false;
}

function applyRolePermissions() {
  const user = getCurrentUser();
  const isKasir = isKasirUser(user);

  // Toggle class role-kasir / role-admin pada <html> dan <body> agar aturan CSS RBAC aktif secara instan
  if (isKasir) {
    document.documentElement.classList.add("role-kasir");
    document.body.classList.add("role-kasir");
    document.documentElement.classList.remove("role-admin");
    document.body.classList.remove("role-admin");
  } else {
    document.documentElement.classList.add("role-admin");
    document.body.classList.add("role-admin");
    document.documentElement.classList.remove("role-kasir");
    document.body.classList.remove("role-kasir");
  }

  // Pastikan tautan logo brand mengarah ke halaman utama sesuai role
  const brandLinks = document.querySelectorAll(".sidebar-brand .brand-icon");
  brandLinks.forEach(link => {
    link.setAttribute("href", isKasir ? "kasir.html" : "dashboard.html");
  });

  // Filter menu sidebar sesuai Role (Kasir vs Admin)
  const sidebar = document.querySelector(".sidebar-nav");
  if (sidebar) {
    // Menu khusus Admin (disembunyikan dari Kasir)
    const adminOnlyLinks = sidebar.querySelectorAll('a[href*="data-master.html"], a[href*="form.html"], a[href*="laporan.html"]');
    adminOnlyLinks.forEach(link => {
      link.style.display = isKasir ? "none" : "";
    });

    // Menu khusus Transaksi POS Kasir (disembunyikan dari Admin agar fokus back-office)
    const posOnlyLinks = sidebar.querySelectorAll('a[href*="kasir.html"], a[href*="transaksi-baru.html"]');
    posOnlyLinks.forEach(link => {
      link.style.display = isKasir ? "" : "none";
    });

    // Menu bersama (Dashboard Ringkasan & Riwayat Transaksi)
    const sharedLinks = sidebar.querySelectorAll('a[href*="dashboard.html"], a[href*="riwayat-transaksi.html"]');
    sharedLinks.forEach(link => {
      link.style.display = "";
    });
  }

  // Toggle elemen UI inline berdasarkan role
  document.querySelectorAll(".admin-only-el").forEach(el => {
    el.style.display = isKasir ? "none" : "";
  });
  document.querySelectorAll(".kasir-only-el").forEach(el => {
    el.style.display = isKasir ? "" : "none";
  });
}

/* --- Mobile Navigation Drawer Toggle --- */
function initSidebarMobileToggle() {
  const toggleBtn = document.querySelector(".mobile-nav-toggle");
  const sidebar = document.querySelector(".app-sidebar");
  let overlay = document.querySelector(".sidebar-overlay");

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "sidebar-overlay";
    document.body.appendChild(overlay);
  }

  if (toggleBtn && sidebar) {
    toggleBtn.onclick = (e) => {
      e.stopPropagation();
      sidebar.classList.toggle("show-mobile");
      overlay.classList.toggle("active");
    };

    overlay.onclick = () => {
      sidebar.classList.remove("show-mobile");
      overlay.classList.remove("active");
    };

    // Close when clicking nav items
    const navItems = sidebar.querySelectorAll(".nav-item");
    navItems.forEach(item => {
      item.addEventListener("click", () => {
        sidebar.classList.remove("show-mobile");
        overlay.classList.remove("active");
      });
    });

    // Close button inside sidebar if exists
    const closeBtn = sidebar.querySelector(".sidebar-mobile-close");
    if (closeBtn) {
      closeBtn.onclick = () => {
        sidebar.classList.remove("show-mobile");
        overlay.classList.remove("active");
      };
    }
  }
}

// Segera cek hak akses halaman sebelum render penuh
enforcePageRoleAccess();

// Auto init on page load
document.addEventListener("DOMContentLoaded", () => {
  if (enforcePageRoleAccess()) return;
  initTheme();
  setupUserBadge();
  applyRolePermissions();
  initSidebarMobileToggle();

  // Attach event listener for theme switcher pill if exists
  const themePills = document.querySelectorAll(".theme-switch-pill");
  themePills.forEach(pill => {
    pill.addEventListener("click", toggleTheme);
  });
});

