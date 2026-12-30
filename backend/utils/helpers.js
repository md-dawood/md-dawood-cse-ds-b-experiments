const Category = require('../models/Category');

const DEFAULT_CATEGORIES = [
  // Expense categories
  { name: 'Food', type: 'expense', color: '#ef4444', icon: '🍕', isDefault: true },
  { name: 'Travel', type: 'expense', color: '#f59e0b', icon: '✈️', isDefault: true },
  { name: 'Bills', type: 'expense', color: '#3b82f6', icon: '📄', isDefault: true },
  { name: 'Shopping', type: 'expense', color: '#ec4899', icon: '🛍️', isDefault: true },
  { name: 'Entertainment', type: 'expense', color: '#8b5cf6', icon: '🎬', isDefault: true },
  { name: 'Health', type: 'expense', color: '#10b981', icon: '💊', isDefault: true },
  { name: 'Education', type: 'expense', color: '#6366f1', icon: '📚', isDefault: true },
  { name: 'Rent', type: 'expense', color: '#dc2626', icon: '🏠', isDefault: true },
  { name: 'Transport', type: 'expense', color: '#0891b2', icon: '🚌', isDefault: true },
  { name: 'Other', type: 'expense', color: '#64748b', icon: '📦', isDefault: true },
  // Income categories
  { name: 'Salary', type: 'income', color: '#22c55e', icon: '💼', isDefault: true },
  { name: 'Freelance', type: 'income', color: '#14b8a6', icon: '💻', isDefault: true },
  { name: 'Investment', type: 'income', color: '#eab308', icon: '📈', isDefault: true },
  { name: 'Gift', type: 'income', color: '#f472b6', icon: '🎁', isDefault: true },
  { name: 'Other Income', type: 'income', color: '#94a3b8', icon: '💰', isDefault: true }
];

const createDefaultCategories = async (userId) => {
  try {
    const categories = DEFAULT_CATEGORIES.map(cat => ({ ...cat, user: userId }));
    await Category.insertMany(categories);
  } catch (error) {
    console.error('Error creating default categories:', error);
  }
};

const getMonthName = (month) => {
  const names = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  return names[month - 1] || '';
};

const formatCurrency = (amount, currency = 'INR') => {
  const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  return `${symbols[currency] || '₹'}${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

module.exports = {
  DEFAULT_CATEGORIES,
  createDefaultCategories,
  getMonthName,
  formatCurrency
};