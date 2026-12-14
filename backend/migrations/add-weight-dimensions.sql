-- Add weight and dimensions from FTP (and optional manual/API)
-- Run once: psql -U your_user -d your_db -f migrations/add-weight-dimensions.sql

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS weight DECIMAL(12, 4) NULL,
  ADD COLUMN IF NOT EXISTS dimensions TEXT NULL;

ALTER TABLE ftp_products_cache
  ADD COLUMN IF NOT EXISTS dimensions TEXT NULL;
