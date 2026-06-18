module.exports = {
  createTransaction: {
    $id: 'createTransaction',
    type: 'object',
    properties: {
      type: { type: 'string', enum: ['income', 'expense'] },
      amount: { type: 'number', minimum: 0.01 },
      description: { type: 'string', isNotEmpty: true, maxLength: 255 },
      date: { type: 'string' } // Allow generic date strings for flexibility
    },
    required: ['type', 'amount', 'description'],
    additionalProperties: false
  },
  updateTransaction: {
    $id: 'updateTransaction',
    type: 'object',
    properties: {
      type: { type: 'string', enum: ['income', 'expense'] },
      amount: { type: 'number', minimum: 0.01 },
      description: { type: 'string', isNotEmpty: true, maxLength: 255 },
      date: { type: 'string' }
    },
    additionalProperties: false
  }
};
