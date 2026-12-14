/**
 * Reset to 0 products and reset FTP→Icecat sync page to 1.
 * Use this to verify that only FTP+Icecat matches get stored.
 *
 * Run from backend: node scripts/reset-products-for-test.js
 * Optional: node scripts/reset-products-for-test.js --force  (also clears order_items so products can be deleted)
 *
 * WARNING: This deletes all products and related data (images, galleries, etc.).
 * If you have order_items referencing products, run with --force or clear orders first.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const path = require("path");
const fs = require("fs");
const db = require("../config/db");

const FORCE = process.argv.includes("--force");

async function run() {
  try {
    await db.sequelize.authenticate();
  } catch (e) {
    console.error("DB connect failed:", e.message);
    process.exit(1);
  }

  const sequelize = db.sequelize;

  try {
    // 1. Delete in order to respect FKs (child tables first, then products)
    const tablesWithProductId = [
      "images",
      "galleries",
      "tech_products",
      "product_bullet_points",
      "product_documents",
      "product_inquiries",
    ];

    for (const table of tablesWithProductId) {
      try {
        const [r] = await sequelize.query('DELETE FROM ' + table);
        const count = Array.isArray(r) ? r.length : (r?.rowCount ?? 0);
        console.log("  Deleted from", table);
      } catch (err) {
        if (err.message && err.message.includes("does not exist")) {
          console.log("  Skip (table not found):", table);
        } else {
          throw err;
        }
      }
    }

    // ProductTagProducts (many-to-many join)
    try {
      await sequelize.query('DELETE FROM "ProductTagProducts"');
      console.log("  Deleted from ProductTagProducts");
    } catch (err) {
      if (!err.message || !err.message.includes("does not exist")) console.warn("  ProductTagProducts:", err.message);
    }

    // product_import_items reference productId
    try {
      await sequelize.query('UPDATE product_import_items SET "productId" = NULL WHERE "productId" IS NOT NULL');
      console.log("  Cleared productId in product_import_items");
    } catch (err) {
      try {
        await sequelize.query('UPDATE product_import_items SET product_id = NULL WHERE product_id IS NOT NULL');
        console.log("  Cleared product_id in product_import_items");
      } catch (e2) {
        await sequelize.query('DELETE FROM product_import_items');
        console.log("  Deleted product_import_items");
      }
    }

    if (FORCE) {
      try {
        await sequelize.query('DELETE FROM order_items');
        console.log("  Deleted order_items (--force)");
      } catch (err) {
        console.warn("  order_items:", err.message);
      }
    }

    // Seller price tables (product_prices_*)
    try {
      const [rows] = await sequelize.query(`
        SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name LIKE 'product_prices_%'
      `);
      for (const row of rows || []) {
        await sequelize.query(`DELETE FROM "${row.table_name}"`);
        console.log("  Deleted from", row.table_name);
      }
    } catch (err) {
      console.warn("  product_prices_*:", err.message);
    }

    // Finally delete all products
    const [result] = await sequelize.query('DELETE FROM products');
    const deleted = result?.rowCount ?? result?.length ?? 0;
    console.log("  Deleted from products:", deleted, "rows");
    console.log("");

    // 2. Reset sync state so cron starts from page 1
    const statePath = path.join(__dirname, "..", "data", "vcloudtech_icecat_sync_page.json");
    const dir = path.dirname(statePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(statePath, JSON.stringify({ page: 1 }, null, 2));
    console.log("  Reset vcloudtech_icecat_sync_page.json to page 1");
    console.log("");

    console.log("Done. You now have 0 products. Run the cron or trigger to sync FTP→Icecat from page 1.");
    console.log("  Manual trigger: GET http://localhost:5051/api/cron/trigger-vcloudtech-icecat-sync");
  } catch (err) {
    if (err.message && (err.message.includes("violates foreign key") || err.message.includes("foreign key"))) {
      console.error("FK violation: you likely have order_items referencing products. Run with --force to delete order_items first, or clear orders manually.");
    } else {
      console.error("Error:", err.message);
    }
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

run();
