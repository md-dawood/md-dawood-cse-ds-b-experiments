const Category = require('../models/Category');
const Transaction = require('../models/Transaction');

// @desc    Get all categories
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ user: req.user._id }).sort({ isDefault: -1, name: 1 });
    res.json({ success: true, count: categories.length, categories });
  } catch (error) {
    next(error);
  }
};

// @desc    Create category
exports.createCategory = async (req, res, next) => {
  try {
    const { name, type, color, icon } = req.body;
    const existing = await Category.findOne({ user: req.user._id, name });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }

    const category = await Category.create({
      user: req.user._id,
      name,
      type: type || 'expense',
      color: color || '#6366f1',
      icon: icon || '📦'
    });

    res.status(201).json({ success: true, message: 'Category created', category });
  } catch (error) {
    next(error);
  }
};

// @desc    Update category
exports.updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, user: req.user._id });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    ['name', 'type', 'color', 'icon'].forEach(field => {
      if (req.body[field] !== undefined) category[field] = req.body[field];
    });

    await category.save();
    res.json({ success: true, message: 'Category updated', category });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete category
exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, user: req.user._id });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (category.isDefault) {
      return res.status(400).json({ success: false, message: 'Cannot delete default category' });
    }

    const txCount = await Transaction.countDocuments({ user: req.user._id, category: category.name });
    if (txCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete: ${txCount} transactions use this category`
      });
    }

    await category.deleteOne();
    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    next(error);
  }
};