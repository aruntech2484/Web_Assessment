const supertest = require('supertest');
const app = require('../app');
const db = require('../db/connect-test');
const Transaction = require('../models/transaction');

let agent;

beforeAll(async () => await db.connect());
beforeEach(async () => {
  await db.clear();
  agent = supertest.agent(app);
});
afterEach(() => jest.clearAllMocks());
afterAll(async () => await db.close());

describe('Transactions CRUD API', () => {
  const sampleIncome = {
    type: 'income',
    amount: 1500,
    description: 'Monthly salary',
    date: new Date().toISOString()
  };

  const sampleExpense = {
    type: 'expense',
    amount: 120,
    description: 'Groceries store'
  };

  describe('POST /transactions', () => {
    test('Create transaction successfully', async () => {
      const res = await agent
        .post('/transactions')
        .send(sampleIncome)
        .expect(201);

      expect(res.body).toHaveProperty('_id');
      expect(res.body.userId).toBe('1'); // Mock user ID is '1'
      expect(res.body.type).toBe('income');
      expect(res.body.amount).toBe(1500);
      expect(res.body.description).toBe('Monthly salary');
    });

    test('Validation failure - missing parameters', async () => {
      const res = await agent
        .post('/transactions')
        .send({ type: 'income' })
        .expect(400);

      expect(res.body).toEqual(
        expect.objectContaining({
          error: 201, // MissingRequiredParameter
          message: 'Missing required parameters'
        })
      );
    });

    test('Validation failure - invalid type', async () => {
      const res = await agent
        .post('/transactions')
        .send({
          type: 'invalid_type',
          amount: 50,
          description: 'Test'
        })
        .expect(400);

      expect(res.body.error).toBe(200); // ValidationError
    });

    test('Validation failure - negative amount', async () => {
      const res = await agent
        .post('/transactions')
        .send({
          type: 'expense',
          amount: -10,
          description: 'Negative test'
        })
        .expect(400);

      expect(res.body.error).toBe(200); // ValidationError
    });
  });

  describe('GET /transactions', () => {
    test('Get transactions for current user', async () => {
      // Seed transactions
      await Transaction.create({ userId: '1', ...sampleIncome });
      await Transaction.create({ userId: '1', ...sampleExpense });
      await Transaction.create({ userId: '2', ...sampleIncome }); // Another user's transaction

      const res = await agent.get('/transactions').expect(200);

      expect(res.body).toHaveLength(2);
      expect(res.body[0].userId).toBe('1');
      expect(res.body[1].userId).toBe('1');
    });
  });

  describe('GET /transactions/:id', () => {
    test('Get transaction by id successfully', async () => {
      const doc = await Transaction.create({ userId: '1', ...sampleExpense });

      const res = await agent.get(`/transactions/${doc._id}`).expect(200);

      expect(res.body.description).toBe('Groceries store');
    });

    test('Get transaction by id - Not Found', async () => {
      const fakeId = '60c72b2f9b1d8e2518e99999';
      await agent.get(`/transactions/${fakeId}`).expect(404);
    });

    test('Get transaction by id - Unauthorized (belongs to other user)', async () => {
      const doc = await Transaction.create({ userId: '2', ...sampleExpense });

      await agent.get(`/transactions/${doc._id}`).expect(401);
    });
  });

  describe('PATCH /transactions/:id', () => {
    test('Update transaction successfully', async () => {
      const doc = await Transaction.create({ userId: '1', ...sampleExpense });

      const res = await agent
        .patch(`/transactions/${doc._id}`)
        .send({ amount: 150, description: 'Updated groceries' })
        .expect(200);

      expect(res.body.amount).toBe(150);
      expect(res.body.description).toBe('Updated groceries');
    });

    test('Update transaction - Unauthorized', async () => {
      const doc = await Transaction.create({ userId: '2', ...sampleExpense });

      await agent
        .patch(`/transactions/${doc._id}`)
        .send({ amount: 200 })
        .expect(401);
    });
  });

  describe('DELETE /transactions/:id', () => {
    test('Delete transaction successfully', async () => {
      const doc = await Transaction.create({ userId: '1', ...sampleExpense });

      await agent.delete(`/transactions/${doc._id}`).expect(200);

      const check = await Transaction.findById(doc._id);
      expect(check).toBeNull();
    });

    test('Delete transaction - Unauthorized', async () => {
      const doc = await Transaction.create({ userId: '2', ...sampleExpense });

      await agent.delete(`/transactions/${doc._id}`).expect(401);

      const check = await Transaction.findById(doc._id);
      expect(check).not.toBeNull();
    });
  });
});
