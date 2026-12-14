
const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const {
  createImage,
  getImages,
  getImage,
  updateImage,
  deleteImage,
} = require("../controllers/imageController");

router.post("/", protect, admin, createImage);
router.get("/", getImages);
router.get("/:id", getImage);
router.put("/:id", protect, admin, updateImage);
router.delete("/:id", protect, admin, deleteImage);

module.exports = router;