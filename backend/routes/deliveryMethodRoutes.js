const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const {
  createDeliveryMethod,
  getDeliveryMethods,
  getDeliveryMethod,
  updateDeliveryMethod,
  deleteDeliveryMethod,
} = require("../controllers/deliveryMethodController");

// CRUD routes
router.post("/", protect, admin, createDeliveryMethod);
router.get("/", getDeliveryMethods);
router.get("/:id", getDeliveryMethod);
router.put("/:id", protect, admin, updateDeliveryMethod);
router.delete("/:id", protect, admin, deleteDeliveryMethod);

module.exports = router;

