const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    amount: { type: Number, required: true },
    description: { type: String, required: true },
    date: { type: Date, required: true, default: Date.now }
  },
  { timestamps: true }
);

// Mongoose model
const MongooseTransaction = mongoose.models.Transaction || mongoose.model('Transaction', schema);

if (process.env.ENV === 'test' || process.env.NODE_ENV === 'test') {
  module.exports = MongooseTransaction;
} else {
  // Use mock database in development mode
  const { Transaction } = require('../db/mockDatabase');
  module.exports = Transaction;
}
