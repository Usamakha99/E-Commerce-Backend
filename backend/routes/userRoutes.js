
const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { loginLimiter, refreshLimiter } = require("../middleware/security");
const { protect } = require("../middleware/authMiddleware");

// Existing accounts can still sign in. Account creation is staff-managed.
router.post(["/register", "/verify-email", "/resend-verification"], (_req, res) =>
  res.status(503).json({ success: false, error: "Public account registration is disabled" })
);
router.post("/login", loginLimiter, userController.login);
router.post("/logout", userController.logout);
router.post("/refresh", refreshLimiter, userController.refreshToken);

// Protected routes
router.get("/profile", protect, userController.getProfile);
router.put("/profile", protect, userController.updateProfile);
router.get("/orders", protect, userController.getUserOrders);
router.put("/:id", protect, userController.updateUser);
router.delete("/:id", protect, userController.deleteUser);

module.exports = router;
