const express = require("express");
const router = express.Router();
const {
  createProductInquiry,
  getProductInquiries,
  getProductInquiry,
  updateProductInquiry,
  deleteProductInquiry,
  getInquiryStats,
} = require("../controllers/productInquiryController");

// CRUD routes
const { protect, admin } = require("../middleware/authMiddleware");

const { inquiryLimiter } = require("../middleware/security");
const { requireHuman, limitPublicForm } = require("../middleware/publicForms");
router.post("/", inquiryLimiter, requireHuman("quote"), limitPublicForm("quote"), createProductInquiry);
router.use(protect, admin);
router.get("/", getProductInquiries);
router.get("/stats", getInquiryStats);
router.get("/:id", getProductInquiry);
router.put("/:id", updateProductInquiry);
router.delete("/:id", deleteProductInquiry);

module.exports = router;

