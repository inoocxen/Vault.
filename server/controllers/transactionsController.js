const { getDbConnection } = require('../db/database');

// GET /api/transactions
exports.getTransactions = async (req, res, next) => {
  let db;
  try {
    const { wallet_id, category_id, type, search, limit = 50, offset = 0 } = req.query;
    db = await getDbConnection();

    let query = `
      SELECT t.id, t.wallet_id, t.to_wallet_id, t.category_id, t.title, t.amount, t.type, t.transaction_date, 
             w.name as wallet_name, c.name as category_name, w2.name as to_wallet_name
      FROM transactions t
      LEFT JOIN wallets w ON t.wallet_id = w.id
      LEFT JOIN wallets w2 ON t.to_wallet_id = w2.id
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (wallet_id) {
      query += ` AND (t.wallet_id = ? OR t.to_wallet_id = ?)`;
      params.push(wallet_id, wallet_id);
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
    if (wallet_id) { countQuery += ` AND (t.wallet_id = ? OR t.to_wallet_id = ?)`; countParams.push(wallet_id, wallet_id); }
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
    next(error);
  }
};

// POST /api/transactions
exports.createTransaction = async (req, res, next) => {
  let db;
  try {
    const { title, amount, type, category_id, wallet_id, to_wallet_id, transaction_date } = req.body;

    if (!title || amount == null || amount <= 0 || !type || !wallet_id || !transaction_date) {
      return res.status(400).json({ status: "error", message: "All required fields must be provided and amount > 0." });
    }
    if (!['INCOME', 'EXPENSE', 'TRANSFER'].includes(type)) {
      return res.status(400).json({ status: "error", message: "Invalid transaction type." });
    }
    if (type === 'TRANSFER' && !to_wallet_id) {
      return res.status(400).json({ status: "error", message: "Transfer requires a destination wallet." });
    }
    if (type === 'TRANSFER' && wallet_id === to_wallet_id) {
      return res.status(400).json({ status: "error", message: "Cannot transfer to the same wallet." });
    }

    db = await getDbConnection();
    await db.run('BEGIN TRANSACTION');

    const wallet = await db.get('SELECT id FROM wallets WHERE id = ?', [wallet_id]);
    if (!wallet) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Source wallet not found." });
    }

    if (type === 'TRANSFER') {
      const toWallet = await db.get('SELECT id FROM wallets WHERE id = ?', [to_wallet_id]);
      if (!toWallet) {
        await db.run('ROLLBACK');
        return res.status(404).json({ status: "error", message: "Destination wallet not found." });
      }
    }

    const insertQuery = `
      INSERT INTO transactions (wallet_id, to_wallet_id, category_id, title, amount, type, transaction_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const result = await db.run(insertQuery, [wallet_id, type === 'TRANSFER' ? to_wallet_id : null, category_id, title, amount, type, transaction_date]);

    if (type === 'INCOME') {
      await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [amount, wallet_id]);
    } else if (type === 'EXPENSE') {
      await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?', [amount, wallet_id]);
    } else if (type === 'TRANSFER') {
      await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?', [amount, wallet_id]);
      await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [amount, to_wallet_id]);
    }

    await db.run('COMMIT');

    const newTransaction = await db.get('SELECT * FROM transactions WHERE id = ?', [result.lastID]);
    res.status(201).json({ status: "success", data: newTransaction, message: "Transaction created." });

  } catch (error) {
    if (db) await db.run('ROLLBACK');
    next(error);
  }
};

// PUT /api/transactions/:id
exports.updateTransaction = async (req, res, next) => {
  let db;
  try {
    const txId = req.params.id;
    const { title, amount, type, category_id, wallet_id, to_wallet_id, transaction_date } = req.body;

    if (!title || amount == null || amount <= 0 || !type || !wallet_id || !transaction_date) {
      return res.status(400).json({ status: "error", message: "All required fields must be provided and amount > 0." });
    }
    if (type === 'TRANSFER' && !to_wallet_id) {
      return res.status(400).json({ status: "error", message: "Transfer requires a destination wallet." });
    }

    db = await getDbConnection();
    await db.run('BEGIN TRANSACTION');

    const oldTx = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
    if (!oldTx) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Transaction not found." });
    }

    // 1. Revert Old Transaction
    if (oldTx.type === 'INCOME') {
      await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?', [oldTx.amount, oldTx.wallet_id]);
    } else if (oldTx.type === 'EXPENSE') {
      await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [oldTx.amount, oldTx.wallet_id]);
    } else if (oldTx.type === 'TRANSFER') {
      await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [oldTx.amount, oldTx.wallet_id]);
      await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?', [oldTx.amount, oldTx.to_wallet_id]);
    }

    // 2. Apply New Transaction
    if (type === 'INCOME') {
      await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [amount, wallet_id]);
    } else if (type === 'EXPENSE') {
      await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?', [amount, wallet_id]);
    } else if (type === 'TRANSFER') {
      await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?', [amount, wallet_id]);
      await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [amount, to_wallet_id]);
    }

    const updateQuery = `
      UPDATE transactions 
      SET wallet_id = ?, to_wallet_id = ?, category_id = ?, title = ?, amount = ?, type = ?, transaction_date = ?
      WHERE id = ?
    `;
    await db.run(updateQuery, [wallet_id, type === 'TRANSFER' ? to_wallet_id : null, category_id, title, amount, type, transaction_date, txId]);

    await db.run('COMMIT');

    const updatedTx = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
    res.json({ status: "success", data: updatedTx, message: "Transaction updated." });

  } catch (error) {
    if (db) await db.run('ROLLBACK');
    next(error);
  }
};

// DELETE /api/transactions/:id
exports.deleteTransaction = async (req, res, next) => {
  let db;
  try {
    const txId = req.params.id;
    db = await getDbConnection();
    await db.run('BEGIN TRANSACTION');

    const oldTx = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
    if (!oldTx) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Transaction not found." });
    }

    if (oldTx.type === 'INCOME') {
      await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?', [oldTx.amount, oldTx.wallet_id]);
    } else if (oldTx.type === 'EXPENSE') {
      await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [oldTx.amount, oldTx.wallet_id]);
    } else if (oldTx.type === 'TRANSFER') {
      await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [oldTx.amount, oldTx.wallet_id]);
      await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?', [oldTx.amount, oldTx.to_wallet_id]);
    }

    await db.run('DELETE FROM transactions WHERE id = ?', [txId]);
    await db.run('COMMIT');

    res.json({ status: "success", message: "Transaction deleted." });

  } catch (error) {
    if (db) await db.run('ROLLBACK');
    next(error);
  }
};

// POST /api/transactions/batch
exports.batchCreateTransactions = async (req, res, next) => {
  let db;
  try {
    const { transactions } = req.body;
    if (!Array.isArray(transactions) || transactions.length === 0) {
      return res.status(400).json({ status: "error", message: "Transactions array is required." });
    }

    db = await getDbConnection();
    await db.run('BEGIN TRANSACTION');

    const walletCache = {}; // name -> id
    const categoryCache = {}; // name_type -> id

    for (const tx of transactions) {
      const { title, amount, type, wallet_name, category_name, transaction_date } = tx;
      
      const parsedAmount = Number(amount);
      if (!title || isNaN(parsedAmount) || parsedAmount <= 0 || !type || !wallet_name || !transaction_date) {
        throw new Error("Missing required fields or invalid amount in one of the rows.");
      }
      if (!['INCOME', 'EXPENSE'].includes(type.toUpperCase())) {
        throw new Error("Batch import currently only supports INCOME and EXPENSE types.");
      }
      
      const txType = type.toUpperCase();

      // Handle Wallet
      const wKey = wallet_name.toLowerCase().trim();
      let wallet_id = walletCache[wKey];
      if (!wallet_id) {
        const existingW = await db.get('SELECT id FROM wallets WHERE LOWER(name) = ?', [wKey]);
        if (existingW) {
          wallet_id = existingW.id;
        } else {
          const resW = await db.run('INSERT INTO wallets (name, balance) VALUES (?, ?)', [wallet_name.trim(), 0]);
          wallet_id = resW.lastID;
        }
        walletCache[wKey] = wallet_id;
      }

      // Handle Category
      let category_id = null;
      if (category_name) {
        const cKey = `${category_name.toLowerCase().trim()}_${txType}`;
        category_id = categoryCache[cKey];
        if (!category_id) {
          const existingC = await db.get('SELECT id FROM categories WHERE LOWER(name) = ? AND type = ?', [category_name.toLowerCase().trim(), txType]);
          if (existingC) {
            category_id = existingC.id;
          } else {
            const resC = await db.run('INSERT INTO categories (name, type) VALUES (?, ?)', [category_name.trim(), txType]);
            category_id = resC.lastID;
          }
          categoryCache[cKey] = category_id;
        }
      }

      // Insert Transaction
      const insertQuery = `
        INSERT INTO transactions (wallet_id, category_id, title, amount, type, transaction_date)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      await db.run(insertQuery, [wallet_id, category_id, title, parsedAmount, txType, transaction_date]);

      // Update Wallet Balance
      if (txType === 'INCOME') {
        await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [parsedAmount, wallet_id]);
      } else {
        await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?', [parsedAmount, wallet_id]);
      }
    }

    await db.run('COMMIT');
    res.status(201).json({ status: "success", message: `Successfully imported ${transactions.length} transactions.` });

  } catch (error) {
    if (db) await db.run('ROLLBACK');
    error.status = 400; // Client error format usually
    next(error);
  }
};
