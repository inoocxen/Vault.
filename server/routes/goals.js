const express = require('express');
const router = express.Router();
const goalsController = require('../controllers/goalsController');

// GET /api/goals
router.get('/', goalsController.getGoals);

// POST /api/goals
router.post('/', goalsController.createGoal);

// PUT /api/goals/:id/add-funds
router.put('/:id/add-funds', goalsController.addFundsToGoal);

// DELETE /api/goals/:id
router.delete('/:id', goalsController.deleteGoal);

module.exports = router;
