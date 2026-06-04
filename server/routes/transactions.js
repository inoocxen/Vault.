const express = require('express');
const router = express.Router();
const transactionsController = require('../controllers/transactionsController');

// GET /api/transactions
router.get('/', transactionsController.getTransactions);

// POST /api/transactions
router.post('/', transactionsController.createTransaction);

// POST /api/transactions/batch
router.post('/batch', transactionsController.batchCreateTransactions);

// PUT /api/transactions/:id
router.put('/:id', transactionsController.updateTransaction);

// DELETE /api/transactions/:id
router.delete('/:id', transactionsController.deleteTransaction);

module.exports = router;
