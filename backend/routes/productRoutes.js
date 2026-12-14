
const express = require('express');
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const { staffOrInternalJob, syncLimiter } = require("../middleware/security");
const productController = require('../controllers/productController');
const { productImages } = require("../middleware/imageUpload");

// ===== BRAND COUNT ROUTES =====
router.get('/count', productController.getProductsCount);
router.get('/count/by-brand', productController.getProductCountByBrand);
router.get('/count/by-specific-brands', productController.getProductCountBySpecificBrands);

// ===== BRAND STATUS ROUTES =====
router.get('/count/by-brand-status', productController.getProductCountByBrandAndStatus);
router.get('/count/brand/:brandName/status-details', productController.getBrandStatusDetails);


// ===== PRICE-RELATED ROUTES =====
// Add these at the top to avoid conflict with parameter routes
router.get('/search/with-prices', productController.searchProductsWithPrices);
router.get('/:id/prices', productController.getProductWithPrices);

// ===== PRODUCT FILTERING ROUTES =====
// Specific filtering routes
router.get('/filter/category', productController.filterByCategory);
router.get('/filter/manufacturer', productController.filterByManufacturer);
router.get('/filter/category-manufacturer', productController.filterByCategoryAndManufacturer);
router.get('/manufacturers', productController.getManufacturers);

// General filtering and search routes
router.get('/filter', productController.filterProducts);
router.get('/filter/brands', productController.getFilterBrands);
router.get('/filter/categories', productController.getFilterCategories);
router.get('/filter/tag', productController.getProductsByTag);
router.get('/search', productController.advancedSearch);
router.get('/quick-search', productController.searchProducts);

// ===== IMPORT QUEUE ROUTES =====
router.post('/import-from-queue', protect, admin, syncLimiter, productController.importFromProductForImport);
router.get('/import-queue', protect, admin, productController.getProductsForImport);
router.post('/activate-immediately', protect, admin, syncLimiter, productController.activateProductImmediately);

// ===== ICECAT IMPORT ROUTES =====
router.post('/import', protect, admin, syncLimiter, productController.importProduct);
router.post('/bulk-import', protect, admin, syncLimiter, productController.bulkImportProducts);
router.post('/import-from-ftp-cache', staffOrInternalJob, productController.importFromFtpCache);
router.post('/sync-vcloudtech-to-icecat', staffOrInternalJob, productController.syncVcloudtechToIcecat);
router.get('/bulk-import/:jobId', protect, admin, productController.getBulkImportStatus);
router.get('/import-jobs/recent', protect, admin, productController.getRecentImportJobs);
router.get('/import-jobs/export-excel', protect, admin, productController.exportImportJobExcel);
router.get('/import-jobs/:jobId', protect, admin, productController.getBulkImportStatus);
router.get('/imports', protect, admin, productController.getimportsProducts);

// ===== ENRICH FROM ICECAT (cache in DB; avoid re-downloading stored images) =====
router.post('/enrich-from-icecat-bulk', protect, admin, syncLimiter, productController.enrichBulkFromIcecat);
router.post('/:id/enrich-from-icecat', protect, admin, syncLimiter, productController.enrichProductFromIcecat);

// ===== BASIC CRUD ROUTES =====
router.post('/', protect, admin, productImages, productController.createProduct);
router.get('/', productController.getProducts);
// GET /api/products/:id – single product by ID. Detail page should use this first (works for any pagination page).
// If you use ?id=X on the list endpoint instead, only page 1 is available, so page 2+ products won’t load; use this by ID.
router.get('/:id', productController.getProduct);
// router.put('/:id', uploadFiles, productController.updateProduct); // This is the problematic route
// router.delete('/:id', productController.deleteProduct);

module.exports = router;