-- ============================================================================
-- SISTEM POINT OF SALES (POS KASIR TOKO)
-- Database Schema & Seed Data (MySQL)
-- Mata Kuliah: Pemrograman Berbasis Web - Universitas Pamulang
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `pos_toko` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `pos_toko`;

-- ----------------------------------------------------------------------------
-- 1. Table: users (Petugas Kasir & Manajer Admin)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `transaction_details`;
DROP TABLE IF EXISTS `transactions`;
DROP TABLE IF EXISTS `shifts`;
DROP TABLE IF EXISTS `store_settings`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `customers`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(100) NOT NULL,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('Admin', 'Kasir') NOT NULL DEFAULT 'Kasir',
  `shift` VARCHAR(50) DEFAULT 'Shift Pagi (POS-01)',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Users (Password demo: admin123 & kasir123 - disimpan dalam format bcrypt hash)
INSERT INTO `users` (`id`, `full_name`, `username`, `password`, `role`, `shift`) VALUES
(1, 'Admin Operasional', 'admin', '$2y$12$xBTZdAtiCcIs9lJYy2BGB.yOpy17uzh/kVntWnAPjkZ1CHwhMNgqq', 'Admin', 'Manajerial Cafe'),
(2, 'Budi Santoso', 'kasir', '$2y$12$FDHUAWyGfBPZENnbcLCIuuUAI865XdfCqAYHTMKnzHrfiI54lZujq', 'Kasir', 'Shift Pagi (POS-01)'),
(3, 'Siti Rahma', 'kasir2', '$2y$12$FDHUAWyGfBPZENnbcLCIuuUAI865XdfCqAYHTMKnzHrfiI54lZujq', 'Kasir', 'Shift Siang (POS-02)');

-- ----------------------------------------------------------------------------
-- 2. Table: categories (Kategori Komoditas)
-- ----------------------------------------------------------------------------
CREATE TABLE `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL,
  `slug` VARCHAR(50) NOT NULL UNIQUE,
  `icon` VARCHAR(20) DEFAULT '☕',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `categories` (`id`, `name`, `slug`, `icon`) VALUES
(1, 'Coffee', 'coffee', '☕'),
(2, 'Non-Coffee', 'non-coffee', '🍵'),
(3, 'Pastry & Bakery', 'pastry-bakery', '🥐'),
(4, 'Meals & Snacks', 'meals-snacks', '🍟');

-- ----------------------------------------------------------------------------
-- 3. Table: products (Master Data Barang Inventaris)
-- ----------------------------------------------------------------------------
CREATE TABLE `products` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_id` INT NULL,
  `sku` VARCHAR(50) NOT NULL UNIQUE,
  `barcode` VARCHAR(50) DEFAULT NULL,
  `name` VARCHAR(150) NOT NULL,
  `cost_price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `selling_price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `stock` INT NOT NULL DEFAULT 0,
  `min_stock` INT NOT NULL DEFAULT 5,
  `image` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `products` (`id`, `category_id`, `sku`, `barcode`, `name`, `cost_price`, `selling_price`, `stock`, `min_stock`, `image`) VALUES
(1, 1, 'COF-001', '89920001', 'Single Espresso', 8000.00, 18000.00, 45, 5, 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=300&auto=format&fit=crop&q=60'),
(2, 1, 'COF-002', '89920002', 'Caffe Latte', 12000.00, 28000.00, 40, 5, 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=300&auto=format&fit=crop&q=60'),
(3, 1, 'COF-003', '89920003', 'Iced Americano', 9000.00, 22000.00, 50, 8, 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=300&auto=format&fit=crop&q=60'),
(4, 1, 'COF-004', '89920004', 'Cappuccino Classic', 12000.00, 28000.00, 35, 5, 'https://images.unsplash.com/photo-1534778101976-62847782c213?w=300&auto=format&fit=crop&q=60'),
(5, 1, 'COF-005', '89920005', 'Caramel Macchiato', 15000.00, 32000.00, 28, 5, 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=300&auto=format&fit=crop&q=60'),
(6, 1, 'COF-006', '89920006', 'Manual Brew V60 Gayo', 14000.00, 30000.00, 20, 5, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=300&auto=format&fit=crop&q=60'),
(7, 2, 'NON-001', '89920007', 'Uji Matcha Latte', 13000.00, 25000.00, 30, 5, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=300&auto=format&fit=crop&q=60'),
(8, 2, 'NON-002', '89920008', 'Signature Dark Chocolate', 12000.00, 26000.00, 25, 5, 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=300&auto=format&fit=crop&q=60'),
(9, 2, 'NON-003', '89920009', 'Earl Grey Milk Tea', 10000.00, 24000.00, 32, 5, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=300&auto=format&fit=crop&q=60'),
(10, 2, 'NON-004', '89920010', 'Lemon Iced Peach Tea', 8000.00, 20000.00, 40, 5, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=300&auto=format&fit=crop&q=60'),
(11, 3, 'BAK-001', '89920011', 'Almond Croissant Butter', 15000.00, 30000.00, 15, 3, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=300&auto=format&fit=crop&q=60'),
(12, 3, 'BAK-002', '89920012', 'Pain Au Chocolat', 14000.00, 28000.00, 12, 3, 'https://images.unsplash.com/photo-1608198093002-ad4e005484ec?w=300&auto=format&fit=crop&q=60'),
(13, 3, 'BAK-003', '89920013', 'Cinnamon Roll Glaze', 11000.00, 24000.00, 18, 4, 'https://images.unsplash.com/photo-1509365465985-25d11c17e812?w=300&auto=format&fit=crop&q=60'),
(14, 3, 'BAK-004', '89920014', 'New York Cheesecake', 18000.00, 35000.00, 8, 2, 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=300&auto=format&fit=crop&q=60'),
(15, 4, 'SNK-001', '89920015', 'Truffle French Fries', 10000.00, 20000.00, 35, 5, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=300&auto=format&fit=crop&q=60'),
(16, 4, 'SNK-002', '89920016', 'Spaghetti Aglio Olio', 16000.00, 35000.00, 20, 4, 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=300&auto=format&fit=crop&q=60'),
(17, 4, 'SNK-003', '89920017', 'Nasi Goreng Special Cafe', 18000.00, 38000.00, 25, 5, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=300&auto=format&fit=crop&q=60');

-- ----------------------------------------------------------------------------
-- 4. Table: customers (Data Pelanggan / Member Toko)
-- ----------------------------------------------------------------------------
CREATE TABLE `customers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(20) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `customers` (`id`, `name`, `phone`) VALUES
(1, 'Pelanggan Umum', '081200000000'),
(2, 'Andi Wijaya', '081298765432'),
(3, 'Dewi Lestari', '085712345678');

-- ----------------------------------------------------------------------------
-- 5. Table: transactions (Faktur Transaksi Kasir)
-- ----------------------------------------------------------------------------
CREATE TABLE `transactions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `invoice` VARCHAR(50) NOT NULL UNIQUE,
  `user_id` INT NOT NULL,
  `customer_id` INT DEFAULT 1,
  `customer_name` VARCHAR(100) DEFAULT 'Pelanggan Umum',
  `order_type` VARCHAR(50) DEFAULT 'Dine-In',
  `table_number` VARCHAR(50) DEFAULT '-',
  `subtotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `tax` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `discount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `cash_tendered` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `change_due` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `payment_method` ENUM('TUNAI', 'QRIS', 'DEBIT') NOT NULL DEFAULT 'TUNAI',
  `status` ENUM('Selesai', 'Batal') NOT NULL DEFAULT 'Selesai',
  `void_reason` VARCHAR(255) DEFAULT NULL,
  `voided_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_transactions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_transactions_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `transactions` (`id`, `invoice`, `user_id`, `customer_id`, `customer_name`, `order_type`, `table_number`, `subtotal`, `tax`, `discount`, `total_amount`, `cash_tendered`, `change_due`, `payment_method`, `status`, `created_at`) VALUES
(1, 'INV-2026-0901', 2, 1, 'Pelanggan Umum', 'Dine-In', 'Meja 01', 60000.00, 6000.00, 0.00, 66000.00, 100000.00, 34000.00, 'TUNAI', 'Selesai', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(2, 'INV-2026-0900', 2, 1, 'Pelanggan Umum', 'Takeaway', '-', 125000.00, 12500.00, 0.00, 137500.00, 137500.00, 0.00, 'QRIS', 'Selesai', DATE_SUB(NOW(), INTERVAL 4 HOUR)),
(3, 'INV-2026-0899', 3, 1, 'Dewi Lestari', 'Dine-In', 'Meja 04', 37000.00, 3700.00, 0.00, 40700.00, 50000.00, 9300.00, 'TUNAI', 'Selesai', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(4, 'INV-2026-0898', 2, 2, 'Andi Wijaya', 'Dine-In', 'Meja 02', 102000.00, 10200.00, 0.00, 112200.00, 112200.00, 0.00, 'DEBIT', 'Selesai', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(5, 'INV-2026-0897', 2, 1, 'Pelanggan Umum', 'Takeaway', '-', 128500.00, 12850.00, 0.00, 141350.00, 150000.00, 8650.00, 'TUNAI', 'Selesai', DATE_SUB(NOW(), INTERVAL 3 DAY));

-- ----------------------------------------------------------------------------
-- 6. Table: transaction_details (Item Rincian Belanja Faktur)
-- ----------------------------------------------------------------------------
CREATE TABLE `transaction_details` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `transaction_id` INT NOT NULL,
  `product_id` INT NOT NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  `cost_price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `unit_price` DECIMAL(12, 2) NOT NULL,
  `subtotal` DECIMAL(12, 2) NOT NULL,
  CONSTRAINT `fk_detail_transaction` FOREIGN KEY (`transaction_id`) REFERENCES `transactions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_detail_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `transaction_details` (`transaction_id`, `product_id`, `quantity`, `cost_price`, `unit_price`, `subtotal`) VALUES
(1, 1, 2, 8000.00, 25000.00, 50000.00),
(1, 3, 2, 9000.00, 5000.00, 10000.00),
(2, 9, 1, 10000.00, 79000.00, 79000.00),
(2, 8, 1, 12000.00, 34000.00, 34000.00),
(2, 6, 1, 14000.00, 12000.00, 12000.00),
(3, 2, 2, 12000.00, 18500.00, 37000.00),
(4, 8, 2, 12000.00, 34000.00, 68000.00),
(4, 10, 2, 8000.00, 17000.00, 34000.00),
(5, 1, 4, 8000.00, 25000.00, 100000.00),
(5, 7, 3, 13000.00, 9500.00, 28500.00);

-- ----------------------------------------------------------------------------
-- 7. Table: shifts (Sesi Buka/Tutup Kasir & Rekonsiliasi Kas)
-- ----------------------------------------------------------------------------
CREATE TABLE `shifts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `start_cash` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `total_cash_sales` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `total_non_cash_sales` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `actual_cash` DECIMAL(12, 2) DEFAULT NULL,
  `cash_difference` DECIMAL(12, 2) DEFAULT NULL,
  `status` ENUM('OPEN', 'CLOSED') NOT NULL DEFAULT 'OPEN',
  `notes` TEXT DEFAULT NULL,
  `opened_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `closed_at` DATETIME DEFAULT NULL,
  CONSTRAINT `fk_shifts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Active Shift
INSERT INTO `shifts` (`id`, `user_id`, `start_cash`, `total_cash_sales`, `total_non_cash_sales`, `status`, `notes`) VALUES
(1, 2, 200000.00, 64000.00, 128000.00, 'OPEN', 'Shift Pagi POS Kasir 01');

-- ----------------------------------------------------------------------------
-- 8. Table: store_settings (Konfigurasi Profil Toko & Struk)
-- ----------------------------------------------------------------------------
CREATE TABLE `store_settings` (
  `setting_key` VARCHAR(50) PRIMARY KEY,
  `setting_value` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `store_settings` (`setting_key`, `setting_value`) VALUES
('store_name', 'ZettCoffee Shop'),
('store_address', 'Jl. Senopati No. 45, Jakarta Selatan'),
('store_phone', '021-7890123'),
('tax_rate', '10'),
('tax_name', 'PB1 Resto (10%)'),
('receipt_footer', 'Terima kasih atas kunjungan Anda!\nNikmati harimu bersama racikan kopi terbaik ZettCoffee.');

-- ============================================================================
-- Selesai: Struktur Database dan Data Awal POS Toko Siap Digunakan
-- ============================================================================
