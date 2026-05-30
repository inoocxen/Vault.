const express = require('express');
const router = express.Router();
const walletsController = require('../controllers/walletsController');

// GET /api/wallets
router.get('/', walletsController.getAllWallets);

// POST /api/wallets
router.post('/', walletsController.createWallet);

// POST /api/wallets/transfer
router.post('/transfer', walletsController.transferFunds);

// DELETE /api/wallets/:id
router.delete('/:id', walletsController.deleteWallet);

module.exports = router;
