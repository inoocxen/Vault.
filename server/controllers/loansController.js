const { getDbConnection } = require('../db/database');

// GET /api/loans
exports.getLoans = async (req, res, next) => {
  try {
    const db = await getDbConnection();
    const loans = await db.all('SELECT * FROM loans ORDER BY created_at DESC');
    res.json({ status: "success", data: loans });
  } catch (error) {
    next(error);
  }
};

// POST /api/loans
exports.createLoan = async (req, res, next) => {
  try {
    const { title, amount, type, due_date } = req.body;
    
    if (!title || !amount || !type) {
      const error = new Error("Missing required fields: title, amount, type");
      error.status = 400;
      throw error;
    }
    
    if (!['PAYABLE', 'RECEIVABLE'].includes(type.toUpperCase())) {
      const error = new Error("Invalid type. Must be PAYABLE or RECEIVABLE.");
      error.status = 400;
      throw error;
    }

    const db = await getDbConnection();
    const query = `
      INSERT INTO loans (title, amount, paid_amount, type, status, due_date)
      VALUES (?, ?, 0, ?, 'ACTIVE', ?)
    `;
    const result = await db.run(query, [title, Number(amount), type.toUpperCase(), due_date || null]);
    
    res.status(201).json({ 
      status: "success", 
      message: "Loan created successfully.",
      data: { id: result.lastID }
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/loans/:id/pay
exports.payLoan = async (req, res, next) => {
  try {
    const loanId = req.params.id;
    const { amount } = req.body;
    
    const payment = Number(amount);
    if (isNaN(payment) || payment <= 0) {
      const error = new Error("Invalid payment amount.");
      error.status = 400;
      throw error;
    }

    const db = await getDbConnection();
    const loan = await db.get('SELECT * FROM loans WHERE id = ?', [loanId]);
    
    if (!loan) {
      const error = new Error("Loan not found.");
      error.status = 404;
      throw error;
    }

    const newPaidAmount = loan.paid_amount + payment;
    const newStatus = newPaidAmount >= loan.amount ? 'CLOSED' : 'ACTIVE';

    await db.run(
      'UPDATE loans SET paid_amount = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [Math.min(newPaidAmount, loan.amount), newStatus, loanId]
    );

    res.json({ status: "success", message: "Loan payment recorded." });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/loans/:id
exports.deleteLoan = async (req, res, next) => {
  try {
    const db = await getDbConnection();
    const result = await db.run('DELETE FROM loans WHERE id = ?', [req.params.id]);
    
    if (result.changes === 0) {
      const error = new Error("Loan not found.");
      error.status = 404;
      throw error;
    }
    
    res.json({ status: "success", message: "Loan deleted." });
  } catch (error) {
    next(error);
  }
};
