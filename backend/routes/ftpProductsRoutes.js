/**
 * FTP Products API integration routes (per API_DOCUMENTATION.html).
 * Use alongside Icecat: FTP catalog + Icecat for images/description.
 */
const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");

const { staffOrInternalJob, syncLimiter } = require("../middleware/security");
const ftpProductsController = require("../controllers/ftpProductsController");

// List from FTP API (paginated) – GET /api/ftpProducts?page=1&per_page=50&distributor=ingram
router.get("/", protect, admin, ftpProductsController.getFtpProducts);

// ===== DB CACHE (fast list) =====
// Total count – GET /api/ftpproducts/cache/count
router.get("/cache/count", protect, admin, ftpProductsController.getCachedFtpProductsCount);
// List cached FTP products – GET /api/ftpproducts/cache?page=1&per_page=50
router.get("/cache", protect, admin, ftpProductsController.getCachedFtpProducts);

// Sync one page into cache – POST /api/ftpproducts/cache/sync
router.post("/cache/sync", staffOrInternalJob, ftpProductsController.syncFtpCachePage);

// Sync all pages into cache (slow) – POST /api/ftpproducts/cache/sync-all
router.post("/cache/sync-all", protect, admin, syncLimiter, ftpProductsController.syncFtpCacheAll);

// Sync FTP API → product_for_import – POST /api/ftpProducts/sync
router.post("/sync", protect, admin, syncLimiter, ftpProductsController.syncFromFtp);

// On-demand merge: FTP row + Icecat missing image/description – POST /api/ftpProducts/enrich
router.post("/enrich", protect, admin, syncLimiter, ftpProductsController.enrichFtpProduct);

// Batch on-demand merge – POST /api/ftpProducts/enrich-batch
router.post("/enrich-batch", protect, admin, syncLimiter, ftpProductsController.enrichFtpProductsBatch);

// Single FTP product by ID – GET /api/ftpProducts/:id
router.get("/:id", protect, admin, ftpProductsController.getFtpProductById);

module.exports = router;
