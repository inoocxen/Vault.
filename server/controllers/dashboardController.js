const { getDbConnection } = require('../db/database');

exports.getDashboardSummary = async (req, res) => {
  let db;
  try {
    db = await getDbConnection();

    // Query 1: Total Balance from all wallets
    const totalBalanceQuery = `
      SELECT COALESCE(SUM(balance), 0) AS total_balance 
      FROM wallets;
    `;
    const balancePromise = db.get(totalBalanceQuery);

    // Query 2: Cashflow of current month
    const cashflowQuery = `
      SELECT 
        COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS total_expense
      FROM transactions 
      WHERE strftime('%Y-%m', transaction_date) = strftime('%Y-%m', 'now', 'localtime');
    `;
    const cashflowPromise = db.get(cashflowQuery);

    // Query 3: Recent Records (limit 5)
    const recentRecordsQuery = `
      SELECT id, title, amount, type, transaction_date 
      FROM transactions 
      WHERE type != 'TRANSFER'
      ORDER BY transaction_date DESC LIMIT 5;
    `;
    const recentRecordsPromise = db.all(recentRecordsQuery);

    // Run all queries concurrently for performance
    const [balanceResult, cashflowResult, recentRecords] = await Promise.all([
      balancePromise,
      cashflowPromise,
      recentRecordsPromise
    ]);

    // Format and send response
    res.json({
      status: "success",
      data: {
        totalBalance: balanceResult.total_balance,
        monthlyIncome: cashflowResult.total_income,
        monthlyExpense: cashflowResult.total_expense,
        recentTransactions: recentRecords
      }
    });

  } catch (error) {
    console.error('Error fetching dashboard summary:', error);
    res.status(500).json({
      status: "error",
      message: "An internal server error occurred while fetching dashboard summary data."
    });
  }
};
