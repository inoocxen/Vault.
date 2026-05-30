const { getDbConnection } = require('../db/database');

// GET /api/wallets
exports.getAllWallets = async (req, res) => {
  let db;
  try {
    db = await getDbConnection();
    const wallets = await db.all('SELECT id, name, balance FROM wallets ORDER BY created_at ASC;');
    
    res.json({
      status: "success",
      data: wallets
    });
  } catch (error) {
    console.error('Error fetching wallets:', error);
    res.status(500).json({ status: "error", message: "Failed to fetch wallets." });
  }
};

// POST /api/wallets
exports.createWallet = async (req, res) => {
  let db;
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ status: "error", message: "Wallet name is required." });
    }

    db = await getDbConnection();
    const result = await db.run('INSERT INTO wallets (name, balance) VALUES (?, 0);', [name]);
    
    // Fetch the newly created wallet
    const newWallet = await db.get('SELECT id, name, balance FROM wallets WHERE id = ?', [result.lastID]);

    res.status(201).json({
      status: "success",
      data: newWallet
    });
  } catch (error) {
    console.error('Error creating wallet:', error);
    res.status(500).json({ status: "error", message: "Failed to create wallet." });
  }
};

// POST /api/wallets/transfer
exports.transferFunds = async (req, res) => {
  let db;
  try {
    const { from_wallet_id, to_wallet_id, amount } = req.body;

    if (!from_wallet_id || !to_wallet_id || !amount || amount <= 0) {
      return res.status(400).json({ status: "error", message: "Invalid transfer parameters." });
    }
    if (from_wallet_id === to_wallet_id) {
      return res.status(400).json({ status: "error", message: "Cannot transfer to the same wallet." });
    }

    db = await getDbConnection();
    
    // Start Transaction
    await db.run('BEGIN TRANSACTION');

    // 1. Check if source wallet has enough balance
    const sourceWallet = await db.get('SELECT balance FROM wallets WHERE id = ?', [from_wallet_id]);
    if (!sourceWallet) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Source wallet not found." });
    }
    if (sourceWallet.balance < amount) {
      await db.run('ROLLBACK');
      return res.status(400).json({ status: "error", message: "Insufficient funds in source wallet." });
    }

    // Check if destination wallet exists
    const destWallet = await db.get('SELECT id FROM wallets WHERE id = ?', [to_wallet_id]);
    if (!destWallet) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Destination wallet not found." });
    }

    // 2. Deduct from source
    await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?;', [amount, from_wallet_id]);
    
    // 3. Add to destination
    await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?;', [amount, to_wallet_id]);

    // 4. Insert transaction records
    const insertTxQuery = `
      INSERT INTO transactions (wallet_id, title, amount, type, transaction_date) 
      VALUES (?, 'Internal Transfer', ?, 'TRANSFER', datetime('now', 'localtime'));
    `;
    // For source: negative amount
    await db.run(insertTxQuery, [from_wallet_id, -amount]);
    // For destination: positive amount
    await db.run(insertTxQuery, [to_wallet_id, amount]);

    // Commit Transaction
    await db.run('COMMIT');

    res.json({
      status: "success",
      message: "Transfer completed successfully."
    });

  } catch (error) {
    if (db) {
      await db.run('ROLLBACK');
    }
    console.error('Error during transfer:', error);
    res.status(500).json({ status: "error", message: "An internal error occurred during transfer." });
  }
};

// DELETE /api/wallets/:id
exports.deleteWallet = async (req, res) => {
  let db;
  try {
    const { id } = req.params;
    db = await getDbConnection();
    
    // Check if wallet exists and balance is 0
    const wallet = await db.get('SELECT balance FROM wallets WHERE id = ?', [id]);
    if (!wallet) {
      return res.status(404).json({ status: "error", message: "Wallet not found." });
    }
    
    if (wallet.balance > 0) {
      return res.status(400).json({ status: "error", message: "Cannot delete wallet with existing balance." });
    }

    // Delete wallet
    await db.run('DELETE FROM wallets WHERE id = ?', [id]);

    res.json({
      status: "success",
      message: "Wallet deleted successfully."
    });
  } catch (error) {
    console.error('Error deleting wallet:', error);
    res.status(500).json({ status: "error", message: "Failed to delete wallet." });
  }
};
