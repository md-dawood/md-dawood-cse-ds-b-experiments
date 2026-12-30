const Transaction = require('../models/Transaction');

// @desc    Dashboard summary
exports.getSummary = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const [monthData, allTimeData] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: req.user._id, date: { $gte: startOfMonth, $lte: endOfMonth } } },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        }
      ]),
      Transaction.aggregate([
        { $match: { user: req.user._id } },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    const monthIncome = monthData.find(d => d._id === 'income')?.total || 0;
    const monthExpense = monthData.find(d => d._id === 'expense')?.total || 0;
    const allIncome = allTimeData.find(d => d._id === 'income')?.total || 0;
    const allExpense = allTimeData.find(d => d._id === 'expense')?.total || 0;

    res.json({
      success: true,
      summary: {
        month: {
          income: monthIncome,
          expense: monthExpense,
          savings: monthIncome - monthExpense,
          balance: monthIncome - monthExpense,
          savingsRate: monthIncome > 0 ? Math.round(((monthIncome - monthExpense) / monthIncome) * 100) : 0
        },
        allTime: {
          income: allIncome,
          expense: allExpense,
          balance: allIncome - allExpense
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Monthly trends (last N months)
exports.getMonthlyTrends = async (req, res, next) => {
  try {
    const { months = 6 } = req.query;
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - Number(months) + 1);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    const data = await Transaction.aggregate([
      { $match: { user: req.user._id, date: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type'
          },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const result = [];

    for (let i = Number(months) - 1; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;

      const income = data.find(x => x._id.year === y && x._id.month === m && x._id.type === 'income')?.total || 0;
      const expense = data.find(x => x._id.year === y && x._id.month === m && x._id.type === 'expense')?.total || 0;

      result.push({
        label: `${monthNames[m - 1]} ${y}`,
        income,
        expense,
        savings: income - expense
      });
    }

    res.json({ success: true, trends: result });
  } catch (error) {
    next(error);
  }
};

// @desc    Category-wise breakdown
exports.getCategoryBreakdown = async (req, res, next) => {
  try {
    const { type = 'expense', startDate, endDate } = req.query;

    const match = { user: req.user._id, type };
    if (startDate || endDate) {
      match.date = {};
      if (startDate) match.date.$gte = new Date(startDate);
      if (endDate) match.date.$lte = new Date(endDate);
    }

    const data = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);

    const totalAmount = data.reduce((sum, d) => sum + d.total, 0);
    const enriched = data.map(d => ({
      category: d._id,
      total: d.total,
      count: d.count,
      percentage: totalAmount > 0 ? Math.round((d.total / totalAmount) * 100) : 0
    }));

    res.json({ success: true, total: totalAmount, breakdown: enriched });
  } catch (error) {
    next(error);
  }
};

// @desc    Daily expenses for current month
exports.getDailyExpenses = async (req, res, next) => {
  try {
    const { month = new Date().getMonth() + 1, year = new Date().getFullYear() } = req.query;
    const start = new Date(Number(year), Number(month) - 1, 1);
    const end = new Date(Number(year), Number(month), 0, 23, 59, 59);

    const data = await Transaction.aggregate([
      { $match: { user: req.user._id, type: 'expense', date: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { $dayOfMonth: '$date' },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    const daysInMonth = new Date(Number(year), Number(month), 0).getDate();
    const result = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const found = data.find(x => x._id === d);
      result.push({ day: d, amount: found?.total || 0 });
    }

    res.json({ success: true, daily: result });
  } catch (error) {
    next(error);
  }
};

// @desc    Top spending categories
exports.getTopCategories = async (req, res, next) => {
  try {
    const { limit = 5 } = req.query;
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);

    const data = await Transaction.aggregate([
      { $match: { user: req.user._id, type: 'expense', date: { $gte: start } } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
      { $limit: Number(limit) }
    ]);

    res.json({ success: true, categories: data });
  } catch (error) {
    next(error);
  }
};

// @desc    Payment method breakdown
exports.getPaymentMethodBreakdown = async (req, res, next) => {
  try {
    const data = await Transaction.aggregate([
      { $match: { user: req.user._id, type: 'expense' } },
      {
        $group: {
          _id: '$paymentMethod',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);

    res.json({ success: true, methods: data });
  } catch (error) {
    next(error);
  }
};