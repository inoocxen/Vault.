const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');

// Categories
router.get('/categories', settingsController.getCategories);
router.post('/categories', settingsController.createCategory);
router.put('/categories/:id', settingsController.updateCategory);
router.delete('/categories/:id', settingsController.deleteCategory);

// Settings
router.get('/settings', settingsController.getSettings);
router.put('/settings', settingsController.updateSettings);

// Data Management
router.get('/data/export', settingsController.exportData);
router.post('/data/reset', settingsController.resetData);

module.exports = router;
