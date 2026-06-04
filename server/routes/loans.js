const express = require('express');
const router = express.Router();
const loansController = require('../controllers/loansController');

// GET /api/loans
router.get('/', loansController.getLoans);

// POST /api/loans
router.post('/', loansController.createLoan);

// PUT /api/loans/:id/pay
router.put('/:id/pay', loansController.payLoan);

// DELETE /api/loans/:id
router.delete('/:id', loansController.deleteLoan);

module.exports = router;
