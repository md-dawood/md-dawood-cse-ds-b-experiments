const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');

// @desc    Get budgets for a month
exports.getBudgets = async (req, res, next) => {
  try {
    const { month = new Date().getMonth() + 1, year = new Date().getFullYear() } = req.query;

    const budgets = await Budget.find({
      user: req.user._id,
      month: Number(month),
      year: Number(year)
    });

    // Attach spending
    const start = new Date(Number(year), Number(month) - 1, 1);
    const end = new Date(Number(year), Number(month), 0, 23, 59, 59);

    const enriched = await Promise.all(
      budgets.map(async (budget) => {
        const spent = await Transaction.aggregate([
          {
            $match: {
              user: req.user._id,
              type: 'expense',
              category: budget.category,
              date: { $gte: start, $lte: end }
            }
          },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        const spentAmount = spent[0]?.total || 0;
        const percentage = budget.amount > 0 ? (spentAmount / budget.amount) * 100 : 0;

        return {
          ...budget.toObject(),
          spent: spentAmount,
          remaining: budget.amount - spentAmount,
          percentage: Math.round(percentage),
          status: percentage >= 100 ? 'exceeded' : percentage >= budget.alertThreshold ? 'warning' : 'ok'
        };
      })
    );

    res.json({ success: true, count: enriched.length, budgets: enriched });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update budget
exports.upsertBudget = async (req, res, next) => {
  try {
    const { category, amount, month, year, alertThreshold } = req.body;

    const budget = await Budget.findOneAndUpdate(
      { user: req.user._id, category, month, year },
      { amount, alertThreshold: alertThreshold || 80 },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({ success: true, message: 'Budget saved', budget });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete budget
exports.deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }
    res.json({ success: true, message: 'Budget deleted' });
  } catch (error) {
    next(error);
  }
};