const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { createDefaultCategories } = require('./helpers');

dotenv.config();
connectDB();

const seed = async () => {
  try {
    await Transaction.deleteMany({});
    await User.deleteMany({ email: 'demo@finance.com' });

    const user = await User.create({
      name: 'Demo User',
      email: 'demo@finance.com',
      password: 'demo1234',
      currency: 'INR',
      monthlyIncomeGoal: 50000,
      monthlySavingsGoal: 10000
    });

    await createDefaultCategories(user._id);

    const sampleTransactions = [];
    const expenseCats = ['Food', 'Travel', 'Bills', 'Shopping', 'Entertainment', 'Transport'];
    const incomeCats = ['Salary', 'Freelance'];

    const now = new Date();

    for (let m = 0; m < 6; m++) {
      const month = new Date(now.getFullYear(), now.getMonth() - m, 1);

      // Income
      for (let i = 0; i < 2; i++) {
        sampleTransactions.push({
          user: user._id,
          type: 'income',
          amount: 25000 + Math.floor(Math.random() * 10000),
          category: incomeCats[i % incomeCats.length],
          description: `Income entry ${i + 1}`,
          date: new Date(month.getFullYear(), month.getMonth(), 5 + i * 10),
          paymentMethod: 'netbanking'
        });
      }

      // Expenses
      for (let i = 0; i < 15; i++) {
        const day = 1 + Math.floor(Math.random() * 27);
        sampleTransactions.push({
          user: user._id,
          type: 'expense',
          amount: 200 + Math.floor(Math.random() * 2000),
          category: expenseCats[Math.floor(Math.random() * expenseCats.length)],
          description: `Expense entry ${i + 1}`,
          date: new Date(month.getFullYear(), month.getMonth(), day),
          paymentMethod: ['cash', 'card', 'upi'][Math.floor(Math.random() * 3)]
        });
      }
    }

    await Transaction.insertMany(sampleTransactions);

    console.log('✅ Seed complete!');
    console.log('📧 Email: demo@finance.com');
    console.log('🔑 Password: demo1234');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seed();