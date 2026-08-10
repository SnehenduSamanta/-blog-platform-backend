const express = require('express');
const router = express.Router();

const { createCategory, getCategories } = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { categorySchema } = require('../helper/validation');

// POST /api/categories
router.post('/', protect, validate(categorySchema), createCategory);

// GET /api/categories  (list all + post counts + posts per category)
router.get('/', getCategories);

module.exports = router;
