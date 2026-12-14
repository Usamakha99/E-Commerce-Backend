const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const {
  createTechProductName,
  getTechProductNames,
  getTechProductName,
  updateTechProductName,
  deleteTechProductName,
} = require("../controllers/techProductNameController");

router.post("/", protect, admin, createTechProductName);
router.get("/", getTechProductNames);
router.get("/:id", getTechProductName);
router.put("/:id", protect, admin, updateTechProductName);
router.delete("/:id", protect, admin, deleteTechProductName);

module.exports = router;