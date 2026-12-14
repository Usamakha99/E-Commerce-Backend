

const express = require('express');
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const priceController = require('../controllers/priceController');

// Price management routes
router.post('/', protect, admin, priceController.addOrUpdatePrice);
router.get('/product/:productId', priceController.getProductPrices);
router.get('/sku/:sku', priceController.getPricesBySku);
router.get('/best/:sku', priceController.getBestPrice);
router.put('/:id', protect, admin, priceController.updatePrice);
router.delete('/:id', protect, admin, priceController.deletePrice);
router.post('/bulk-import', protect, admin, priceController.bulkImportPrices);
router.get('/sellers', priceController.getSellers);
router.get('/seller/:sellerName', priceController.getPricesBySeller);
router.get('/compare/:sku', priceController.comparePrices);
router.get('/tables', protect, admin, priceController.getSellerTables); // New route for viewing tables

// Test route to verify prices routes are working
router.get('/test', protect, admin, priceController.testPriceAPI);

module.exports = router;