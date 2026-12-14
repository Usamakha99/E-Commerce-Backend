const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const {
  createPublisher,
  getPublishers,
  getPublisher,
  updatePublisher,
  deletePublisher,
} = require("../controllers/publisherController");

// CRUD routes
router.post("/", protect, admin, createPublisher);
router.get("/", getPublishers);
router.get("/:id", getPublisher);
router.put("/:id", protect, admin, updatePublisher);
router.delete("/:id", protect, admin, deletePublisher);

module.exports = router;

