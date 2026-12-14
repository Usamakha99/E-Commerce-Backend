const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const {
  createAICategory,
  getAICategories,
  getAICategory,
  updateAICategory,
  deleteAICategory,
} = require("../controllers/aiCategoryController");

// CRUD routes
router.post("/", protect, admin, createAICategory);
router.get("/", getAICategories);
router.get("/:id", getAICategory);
router.put("/:id", protect, admin, updateAICategory);
router.delete("/:id", protect, admin, deleteAICategory);

module.exports = router;

