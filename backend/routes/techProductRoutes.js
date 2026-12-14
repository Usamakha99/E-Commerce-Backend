

const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const {
  createTechProduct,
  getTechProducts,
  getTechProduct,
  updateTechProduct,
  deleteTechProduct,
} = require("../controllers/techProductController");

router.post("/", protect, admin, createTechProduct);
router.get("/", getTechProducts);
router.get("/:id", getTechProduct);
router.put("/:id", protect, admin, updateTechProduct);
router.delete("/:id", protect, admin, deleteTechProduct);

module.exports = router;