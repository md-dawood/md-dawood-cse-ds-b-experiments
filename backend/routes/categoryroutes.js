const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  getCategories, createCategory, updateCategory, deleteCategory
} = require('../controllers/categoryController');

router.use(protect);

router.get('/', getCategories);
router.post('/', [
  body('name').trim().notEmpty().withMessage('Category name is required')
], validate, createCategory);
router.route('/:id').put(updateCategory).delete(deleteCategory);

module.exports = router;