
const express = require("express");
const router = express.Router();
const orderController = require("../controllers/orderController");
const { paymentLimiter } = require("../middleware/security");
const { protect, admin } = require("../middleware/authMiddleware");

// Create order
router.post("/", protect, paymentLimiter, orderController.createOrder);

// Get orders
router.get("/", protect, admin, orderController.getOrders);

// Get single order
router.get("/:id", protect, orderController.getOrder);

// Order statistics
router.get("/user/statistics", protect, orderController.getOrderStatistics);

// User order history
router.get("/user/history", protect, orderController.getUserOrderHistory);

// Update order status
router.put("/:id/status", protect, admin, orderController.updateOrderStatus);

// Cancel order
router.put("/:id/cancel", protect, orderController.cancelOrder);

// Update payment status
router.put("/:id/payment", protect, admin, orderController.updatePaymentStatus);

// Sales analytics
router.get("/analytics/sales", protect, admin, orderController.getSalesAnalytics);

// Financial reports
router.get("/analytics/financial-reports", protect, admin, orderController.getFinancialReports);

module.exports = router;