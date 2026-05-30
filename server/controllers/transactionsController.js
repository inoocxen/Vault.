const { getDbConnection } = require('../db/database');

// GET /api/transactions
exports.getTransactions = async (req, res) => {
  let db;
  try {
    const { wallet_id, category_id, type, search, limit = 50, offset = 0 } = req.query;
    db = await getDbConnection();

    let query = `
      SELECT t.id, t.wallet_id, t.category_id, t.title, t.amount, t.type, t.transaction_date, 
             w.name as wallet_name, c.name as category_name
      FROM transactions t
      LEFT JOIN wallets w ON t.wallet_id = w.id
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (wallet_id) {
      query += ` AND t.wallet_id = ?`;
      params.push(wallet_id);
    }
    if (category_id) {
      query += ` AND t.category_id = ?`;
      params.push(category_id);
    }
    if (type) {
      query += ` AND t.type = ?`;
      params.push(type);
    }
    if (search) {
      query += ` AND t.title LIKE ?`;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY t.transaction_date DESC LIMIT ? OFFSET ?`;
    params.push(Number(limit), Number(offset));

    const transactions = await db.all(query, params);

    // Get total count for pagination
    let countQuery = `SELECT COUNT(*) as total FROM transactions t WHERE 1=1`;
    const countParams = [];
    if (wallet_id) { countQuery += ` AND t.wallet_id = ?`; countParams.push(wallet_id); }
    if (category_id) { countQuery += ` AND t.category_id = ?`; countParams.push(category_id); }
    if (type) { countQuery += ` AND t.type = ?`; countParams.push(type); }
    if (search) { countQuery += ` AND t.title LIKE ?`; countParams.push(`%${search}%`); }
    
    const totalCountResult = await db.get(countQuery, countParams);

    res.json({
      status: "success",
      data: transactions,
      pagination: {
        total: totalCountResult.total,
        limit: Number(limit),
        offset: Number(offset)
      }
    });

  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ status: "error", message: "Failed to fetch transactions." });
  }
};

// POST /api/transactions
exports.createTransaction = async (req, res) => {
  let db;
  try {
    const { title, amount, type, category_id, wallet_id, transaction_date } = req.body;

    if (!title || !amount || (amount <= 0 && type !== 'TRANSFER') || !type || !wallet_id || !transaction_date) {
      return res.status(400).json({ status: "error", message: "All required fields must be provided and amount must be greater than 0 (except transfers)." });
    }

    if (!['INCOME', 'EXPENSE', 'TRANSFER'].includes(type)) {
      return res.status(400).json({ status: "error", message: "Type must be INCOME, EXPENSE, or TRANSFER." });
    }

    db = await getDbConnection();
    await db.run('BEGIN TRANSACTION');

    // Verify wallet
    const wallet = await db.get('SELECT id FROM wallets WHERE id = ?', [wallet_id]);
    if (!wallet) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Wallet not found." });
    }

    // Verify category
    if (category_id) {
      const category = await db.get('SELECT id FROM categories WHERE id = ?', [category_id]);
      if (!category) {
        await db.run('ROLLBACK');
        return res.status(404).json({ status: "error", message: "Category not found." });
      }
    }

    // Insert transaction
    const insertQuery = `
      INSERT INTO transactions (wallet_id, category_id, title, amount, type, transaction_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const result = await db.run(insertQuery, [wallet_id, category_id, title, amount, type, transaction_date]);

    // Update wallet balance
    let balanceChange = 0;
    if (type === 'INCOME') balanceChange = amount;
    else if (type === 'EXPENSE') balanceChange = -amount;
    else if (type === 'TRANSFER') balanceChange = amount;

    await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [balanceChange, wallet_id]);

    await db.run('COMMIT');

    const newTransaction = await db.get('SELECT * FROM transactions WHERE id = ?', [result.lastID]);

    res.status(201).json({
      status: "success",
      data: newTransaction,
      message: "Transaction created successfully."
    });

  } catch (error) {
    if (db) await db.run('ROLLBACK');
    console.error('Error creating transaction:', error);
    res.status(500).json({ status: "error", message: "Failed to create transaction." });
  }
};

// PUT /api/transactions/:id
exports.updateTransaction = async (req, res) => {
  let db;
  try {
    const txId = req.params.id;
    const { title, amount, type, category_id, wallet_id, transaction_date } = req.body;

    if (!title || !amount || (amount <= 0 && type !== 'TRANSFER') || !type || !wallet_id || !transaction_date) {
      return res.status(400).json({ status: "error", message: "All required fields must be provided and amount must be greater than 0 (except transfers)." });
    }

    db = await getDbConnection();
    await db.run('BEGIN TRANSACTION');

    // 1. Fetch existing transaction
    const oldTx = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
    if (!oldTx) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Transaction not found." });
    }

    // Verify new wallet & category
    const wallet = await db.get('SELECT id FROM wallets WHERE id = ?', [wallet_id]);
    if (!wallet) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "New Wallet not found." });
    }
    if (category_id) {
      const category = await db.get('SELECT id FROM categories WHERE id = ?', [category_id]);
      if (!category) {
        await db.run('ROLLBACK');
        return res.status(404).json({ status: "error", message: "New Category not found." });
      }
    }

    // 2. Reverse the old transaction's effect on the old wallet
    let revertAmount = 0;
    if (oldTx.type === 'INCOME') revertAmount = -oldTx.amount;
    else if (oldTx.type === 'EXPENSE') revertAmount = oldTx.amount;
    else if (oldTx.type === 'TRANSFER') revertAmount = -oldTx.amount;
    
    await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [revertAmount, oldTx.wallet_id]);

    // 3. Apply the new transaction's effect on the new wallet
    let applyAmount = 0;
    if (type === 'INCOME') applyAmount = amount;
    else if (type === 'EXPENSE') applyAmount = -amount;
    else if (type === 'TRANSFER') applyAmount = amount;
    
    await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [applyAmount, wallet_id]);

    // 4. Update the transaction record
    const updateQuery = `
      UPDATE transactions 
      SET wallet_id = ?, category_id = ?, title = ?, amount = ?, type = ?, transaction_date = ?
      WHERE id = ?
    `;
    await db.run(updateQuery, [wallet_id, category_id, title, amount, type, transaction_date, txId]);

    await db.run('COMMIT');

    const updatedTx = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);

    res.json({
      status: "success",
      data: updatedTx,
      message: "Transaction updated successfully."
    });

  } catch (error) {
    if (db) await db.run('ROLLBACK');
    console.error('Error updating transaction:', error);
    res.status(500).json({ status: "error", message: "Failed to update transaction." });
  }
};

// DELETE /api/transactions/:id
exports.deleteTransaction = async (req, res) => {
  let db;
  try {
    const txId = req.params.id;

    db = await getDbConnection();
    await db.run('BEGIN TRANSACTION');

    // 1. Fetch existing transaction
    const oldTx = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
    if (!oldTx) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Transaction not found." });
    }

    // 2. Reverse the transaction's effect on the wallet
    let revertAmount = 0;
    if (oldTx.type === 'INCOME') revertAmount = -oldTx.amount;
    else if (oldTx.type === 'EXPENSE') revertAmount = oldTx.amount;
    else if (oldTx.type === 'TRANSFER') revertAmount = -oldTx.amount;
    
    await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [revertAmount, oldTx.wallet_id]);

    // 3. Delete the transaction
    await db.run('DELETE FROM transactions WHERE id = ?', [txId]);

    await db.run('COMMIT');

    res.json({
      status: "success",
      message: "Transaction deleted successfully."
    });

  } catch (error) {
    if (db) await db.run('ROLLBACK');
    console.error('Error deleting transaction:', error);
    res.status(500).json({ status: "error", message: "Failed to delete transaction." });
  }
};
