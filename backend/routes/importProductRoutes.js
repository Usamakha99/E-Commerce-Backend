
// src/routes/productRoutes.js
const express = require('express');
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");

router.use(protect, admin);
const {
  importProduct,
  getimportsProducts,
} = require('../controllers/importController');

router.post('/', importProduct); 
router.get('/', getimportsProducts);


module.exports = router;