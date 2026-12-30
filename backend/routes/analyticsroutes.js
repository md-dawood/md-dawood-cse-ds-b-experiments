const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getSummary, getMonthlyTrends, getCategoryBreakdown,
  getDailyExpenses, getTopCategories, getPaymentMethodBreakdown
} = require('../controllers/analyticsController');

router.use(protect);

router.get('/summary', getSummary);
router.get('/trends', getMonthlyTrends);
router.get('/categories', getCategoryBreakdown);
router.get('/daily', getDailyExpenses);
router.get('/top-categories', getTopCategories);
router.get('/payment-methods', getPaymentMethodBreakdown);

module.exports = router;