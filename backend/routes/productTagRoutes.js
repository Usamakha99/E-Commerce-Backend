const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const {
  createProductTag,
  getProductTags,
  getProductTag,
  updateProductTag,
  deleteProductTag,
  addProductsToTag,
  removeProductsFromTag,
} = require("../controllers/productTagController");

// CRUD routes
router.post("/", protect, admin, createProductTag);
router.get("/", getProductTags);
router.get("/:id", getProductTag);
router.put("/:id", protect, admin, updateProductTag);
router.delete("/:id", protect, admin, deleteProductTag);

// Product association routes
router.post("/:id/products", protect, admin, addProductsToTag);
router.post("/:id/products/remove", protect, admin, removeProductsFromTag);

module.exports = router;

