
const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { loginLimiter, registrationLimiter, verificationLimiter, resendLimiter, refreshLimiter } = require("../middleware/security");
const { protect } = require("../middleware/authMiddleware");
const { allowAccountEmail, requireHuman, limitPublicForm } = require("../middleware/publicForms");

// Public routes
router.post("/register", registrationLimiter, allowAccountEmail, requireHuman("register"),
  limitPublicForm("account_email"), userController.initiateRegistration);
router.post("/verify-email", verificationLimiter, userController.verifyEmail);
router.post("/resend-verification", resendLimiter, allowAccountEmail, requireHuman("resend_verification"),
  limitPublicForm("account_email"), userController.resendVerificationCode);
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
