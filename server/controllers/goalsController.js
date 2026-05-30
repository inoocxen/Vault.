const { getDbConnection } = require('../db/database');

// GET /api/goals
exports.getGoals = async (req, res) => {
  let db;
  try {
    db = await getDbConnection();
    const goals = await db.all('SELECT * FROM goals ORDER BY deadline ASC;');
    
    // Enrich data with computed properties
    const enrichedGoals = goals.map(g => {
      let progress_percentage = 0;
      if (g.target_amount > 0) {
        progress_percentage = (g.current_amount / g.target_amount) * 100;
      }
      
      const remaining_amount = Math.max(g.target_amount - g.current_amount, 0);
      const status = g.current_amount >= g.target_amount ? 'COMPLETED' : 'IN_PROGRESS';
      
      return {
        ...g,
        progress_percentage: Number(progress_percentage.toFixed(2)),
        remaining_amount,
        status
      };
    });

    res.json({
      status: "success",
      data: enrichedGoals
    });
  } catch (error) {
    console.error('Error fetching goals:', error);
    res.status(500).json({ status: "error", message: "Failed to fetch goals." });
  }
};

// POST /api/goals
exports.createGoal = async (req, res) => {
  let db;
  try {
    const { title, target_amount, deadline } = req.body;

    if (!title || !target_amount || !deadline) {
      return res.status(400).json({ status: "error", message: "Title, target_amount, and deadline are required." });
    }

    if (target_amount <= 0) {
      return res.status(400).json({ status: "error", message: "Target amount must be greater than 0." });
    }

    const deadlineDate = new Date(deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (deadlineDate < today) {
      return res.status(400).json({ status: "error", message: "Deadline cannot be in the past." });
    }

    db = await getDbConnection();
    
    const insertQuery = `
      INSERT INTO goals (title, target_amount, current_amount, deadline) 
      VALUES (?, ?, 0, ?)
    `;
    const result = await db.run(insertQuery, [title, target_amount, deadline]);
    
    const newGoal = await db.get('SELECT * FROM goals WHERE id = ?', [result.lastID]);

    res.status(201).json({
      status: "success",
      data: newGoal,
      message: "Goal created successfully."
    });
  } catch (error) {
    console.error('Error creating goal:', error);
    res.status(500).json({ status: "error", message: "Failed to create goal." });
  }
};

// PUT /api/goals/:id/add-funds
exports.addFundsToGoal = async (req, res) => {
  let db;
  try {
    const goalId = req.params.id;
    const { amount_to_add, wallet_id } = req.body;

    if (!amount_to_add || amount_to_add <= 0 || !wallet_id) {
      return res.status(400).json({ status: "error", message: "amount_to_add (>0) and wallet_id are required." });
    }

    db = await getDbConnection();
    await db.run('BEGIN TRANSACTION');

    // 1. Verify goal
    const goal = await db.get('SELECT * FROM goals WHERE id = ?', [goalId]);
    if (!goal) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Goal not found." });
    }

    // 2. Verify wallet and check balance
    const wallet = await db.get('SELECT * FROM wallets WHERE id = ?', [wallet_id]);
    if (!wallet) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Wallet not found." });
    }
    
    if (wallet.balance < amount_to_add) {
      await db.run('ROLLBACK');
      return res.status(400).json({ status: "error", message: "Insufficient funds in the selected wallet." });
    }

    // 3. Deduct from wallet
    await db.run('UPDATE wallets SET balance = balance - ? WHERE id = ?', [amount_to_add, wallet_id]);

    // 4. Add to goal current_amount
    await db.run('UPDATE goals SET current_amount = current_amount + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [amount_to_add, goalId]);

    // 5. Record transaction as an EXPENSE (Goal Contribution)
    const title = `Goal Contribution: ${goal.title}`;
    const insertTxQuery = `
      INSERT INTO transactions (wallet_id, title, amount, type, transaction_date)
      VALUES (?, ?, ?, 'EXPENSE', datetime('now', 'localtime'))
    `;
    await db.run(insertTxQuery, [wallet_id, title, amount_to_add]);

    await db.run('COMMIT');

    const updatedGoal = await db.get('SELECT * FROM goals WHERE id = ?', [goalId]);

    res.json({
      status: "success",
      data: updatedGoal,
      message: "Funds added to goal successfully."
    });

  } catch (error) {
    if (db) await db.run('ROLLBACK');
    console.error('Error adding funds to goal:', error);
    res.status(500).json({ status: "error", message: "Failed to add funds to goal." });
  }
};

// DELETE /api/goals/:id
exports.deleteGoal = async (req, res) => {
  let db;
  try {
    const goalId = req.params.id;
    // We require a refund wallet if there are funds to return.
    const { refund_wallet_id } = req.body;

    db = await getDbConnection();
    await db.run('BEGIN TRANSACTION');

    const goal = await db.get('SELECT * FROM goals WHERE id = ?', [goalId]);
    if (!goal) {
      await db.run('ROLLBACK');
      return res.status(404).json({ status: "error", message: "Goal not found." });
    }

    // If goal has funds, refund them to the specified wallet
    if (goal.current_amount > 0) {
      if (!refund_wallet_id) {
        await db.run('ROLLBACK');
        return res.status(400).json({ status: "error", message: "refund_wallet_id is required because the goal has accumulated funds." });
      }

      const wallet = await db.get('SELECT id FROM wallets WHERE id = ?', [refund_wallet_id]);
      if (!wallet) {
        await db.run('ROLLBACK');
        return res.status(404).json({ status: "error", message: "Refund wallet not found." });
      }

      // Refund the money
      await db.run('UPDATE wallets SET balance = balance + ? WHERE id = ?', [goal.current_amount, refund_wallet_id]);
      
      // We could record a transaction for the refund, but let's keep it simple or log it as INCOME
      const title = `Goal Refund: ${goal.title}`;
      const insertTxQuery = `
        INSERT INTO transactions (wallet_id, title, amount, type, transaction_date)
        VALUES (?, ?, ?, 'INCOME', datetime('now', 'localtime'))
      `;
      await db.run(insertTxQuery, [refund_wallet_id, title, goal.current_amount]);
    }

    // Delete the goal
    await db.run('DELETE FROM goals WHERE id = ?', [goalId]);

    await db.run('COMMIT');

    res.json({
      status: "success",
      message: "Goal deleted and funds refunded successfully (if any)."
    });

  } catch (error) {
    if (db) await db.run('ROLLBACK');
    console.error('Error deleting goal:', error);
    res.status(500).json({ status: "error", message: "Failed to delete goal." });
  }
};
