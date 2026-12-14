const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const {
  createAIAgent,
  getAIAgents,
  getAIAgent,
  updateAIAgent,
  deleteAIAgent,
  getCategoriesWithCounts,
  getDeliveryMethodsWithCounts,
  getPublishersWithCounts,
} = require("../controllers/aiAgentController");

// CRUD routes for AI Agents
router.post("/", protect, admin, createAIAgent);
router.get("/", getAIAgents);
router.get("/categories/counts", getCategoriesWithCounts);
router.get("/delivery-methods/counts", getDeliveryMethodsWithCounts);
router.get("/publishers/counts", getPublishersWithCounts);
router.get("/:id", getAIAgent);
router.put("/:id", protect, admin, updateAIAgent);
router.delete("/:id", protect, admin, deleteAIAgent);

module.exports = router;

