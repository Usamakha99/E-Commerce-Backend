-- Catalog cleanup (run only after backup)
TRUNCATE TABLE
  "ProductTagProducts",
  product_tags,
  product_prices,
  product_inquiries,
  product_for_import,
  product_import_items,
  product_import_jobs,
  images,
  galleries,
  tech_products,
  product_documents,
  product_bullet_points,
  products
RESTART IDENTITY CASCADE;

