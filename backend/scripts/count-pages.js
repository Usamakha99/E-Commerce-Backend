/**
 * Print FTP cache and Products totals + page counts (per_page=50).
 * Run from backend: node scripts/count-pages.js
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const db = require("../config/db");

const PER_PAGE = 50;

async function run() {
  try {
    await db.sequelize.authenticate();
  } catch (e) {
    console.error("DB connect failed:", e.message);
    process.exit(1);
  }

  try {
    const [ftpTotal, productsTotal, productsMatchedTotal] = await Promise.all([
      db.FtpProductCache.count(),
      db.Product.count(),
      db.Product.count({ where: { productSource: "icecat" } }),
    ]);

    const ftpPages = Math.max(Math.ceil(ftpTotal / PER_PAGE), 1);
    const productsPages = Math.max(Math.ceil(productsTotal / PER_PAGE), 1);
    const productsMatchedPages = Math.max(Math.ceil(productsMatchedTotal / PER_PAGE), 1);

    console.log("--- FTP catalog (cache) ---");
    console.log("  Total:", ftpTotal);
    console.log("  Pages (per_page=" + PER_PAGE + "):", ftpPages);

    console.log("\n--- Products ---");
    console.log("  Total (all):", productsTotal);
    console.log("  Pages (per_page=" + PER_PAGE + "):", productsPages);
    console.log("  Total (matched_only / icecat):", productsMatchedTotal);
    console.log("  Pages (matched_only, per_page=" + PER_PAGE + "):", productsMatchedPages);
  } catch (e) {
    console.error("Count failed:", e.message);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

run();
