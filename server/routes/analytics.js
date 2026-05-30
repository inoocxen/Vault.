const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');

// GET /api/analytics/breakdown
router.get('/breakdown', analyticsController.getBreakdown);

// GET /api/analytics/kpi
router.get('/kpi', analyticsController.getKPI);

// GET /api/analytics/insights
router.get('/insights', analyticsController.getInsights);

module.exports = router;
