const Transaction = require('../models/transaction');
const { SendData, ServerError, NotFound, Unauthorized } = require('../helpers/response');

/**
 * Retrieve all transactions belonging to the authenticated user.
 * @route GET /transactions
 * @group Transactions - Operations related to expenses and incomes
 * @returns {Array.<Object>} 200 - An array of transaction objects
 * @returns {Error} 500 - System error
 */
exports.get = async (req, res, next) => {
  try {
    const userId = req.user.id;
    // Querying database for transactions belonging to currently logged-in user
    const list = await Transaction.find({ userId });
    return next(SendData(list));
  } catch (err) {
    return next(ServerError(err));
  }
};

/**
 * Get a specific transaction by its ID (owner check enforced).
 * @route GET /transactions/:id
 * @param {string} req.params.id - The ID of the transaction to retrieve
 * @returns {Object} 200 - The requested transaction object
 * @returns {Error} 404 - Transaction not found
 * @returns {Error} 401 - Unauthorized access (ownership check failed)
 * @returns {Error} 500 - System error
 */
exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    // Fetch transaction by ID
    const item = await Transaction.findById(id);
    if (!item) return next(NotFound());
    
    // Ownership check: Ensure the transaction belongs to the logged-in user
    if (item.userId !== userId) return next(Unauthorized());
    
    return next(SendData(item));
  } catch (err) {
    return next(ServerError(err));
  }
};

/**
 * Create a new expense or income transaction entry.
 * @route POST /transactions
 * @param {Object} req.body - The transaction details
 * @param {string} req.body.type - Type of transaction ('income' or 'expense')
 * @param {number} req.body.amount - Numeric amount (must be positive)
 * @param {string} req.body.description - Text context of transaction
 * @param {string} [req.body.date] - Optional transaction date-time string
 * @returns {Object} 201 - The created transaction object
 * @returns {Error} 400 - Validation or missing parameters error
 * @returns {Error} 500 - System error
 */
exports.create = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { type, amount, description, date } = req.body;
    
    // Persist new entry in DB
    const newDoc = await Transaction.create({
      userId,
      type,
      amount,
      description,
      date: date ? new Date(date) : new Date()
    });
    return next(SendData(newDoc, 201));
  } catch (err) {
    return next(ServerError(err));
  }
};

/**
 * Update an existing transaction entry (owner check enforced).
 * @route PATCH /transactions/:id
 * @param {string} req.params.id - The ID of the transaction to update
 * @param {Object} req.body - Fields to update (type, amount, description, date)
 * @returns {Object} 200 - The updated transaction object
 * @returns {Error} 404 - Transaction not found
 * @returns {Error} 401 - Unauthorized access
 * @returns {Error} 400 - Validation error
 * @returns {Error} 500 - System error
 */
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { type, amount, description, date } = req.body;
    
    // Check if the transaction exists
    const item = await Transaction.findById(id);
    if (!item) return next(NotFound());
    
    // Ownership check: Ensure users can only update their own records
    if (item.userId !== userId) return next(Unauthorized());
    
    // Dynamically construct update data based on provided request body properties
    const updateData = {};
    if (type !== undefined) updateData.type = type;
    if (amount !== undefined) updateData.amount = amount;
    if (description !== undefined) updateData.description = description;
    if (date !== undefined) updateData.date = new Date(date);
    
    // Perform update and return new document
    const updated = await Transaction.findByIdAndUpdate(id, updateData, { new: true });
    return next(SendData(updated));
  } catch (err) {
    return next(ServerError(err));
  }
};

/**
 * Delete a transaction entry by its ID (owner check enforced).
 * @route DELETE /transactions/:id
 * @param {string} req.params.id - The ID of the transaction to delete
 * @returns {Object} 200 - Success message
 * @returns {Error} 404 - Transaction not found
 * @returns {Error} 401 - Unauthorized access
 * @returns {Error} 500 - System error
 */
exports.delete = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    // Check if transaction exists
    const item = await Transaction.findById(id);
    if (!item) return next(NotFound());
    
    // Ownership check: Ensure users can only delete their own records
    if (item.userId !== userId) return next(Unauthorized());
    
    // Remove transaction from DB
    await Transaction.findByIdAndDelete(id);
    return next(SendData({ message: 'Transaction deleted successfully' }));
  } catch (err) {
    return next(ServerError(err));
  }
};

