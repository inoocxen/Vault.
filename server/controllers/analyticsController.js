const { getDbConnection } = require('../db/database');

// Helper function to get current YYYY-MM
const getCurrentMonthStr = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${m}`;
};

// Helper function to get previous YYYY-MM
const getPreviousMonthStr = (currentMonthStr) => {
  const [year, month] = currentMonthStr.split('-');
  let d = new Date(year, Number(month) - 1, 1);
  d.setMonth(d.getMonth() - 1);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${m}`;
};

// GET /api/analytics/breakdown
exports.getBreakdown = async (req, res) => {
  let db;
  try {
    const month = req.query.month || getCurrentMonthStr();
    db = await getDbConnection();

    const query = `
      SELECT c.name as category, COALESCE(SUM(t.amount), 0) as total
      FROM categories c
      LEFT JOIN transactions t ON c.id = t.category_id 
          AND t.type = 'EXPENSE' 
          AND strftime('%Y-%m', t.transaction_date) = ?
      WHERE c.type = 'EXPENSE'
      GROUP BY c.id
      ORDER BY total DESC;
    `;
    
    const breakdown = await db.all(query, [month]);

    res.json({
      status: "success",
      data: breakdown
    });

  } catch (error) {
    console.error('Error fetching analytics breakdown:', error);
    res.status(500).json({ status: "error", message: "Failed to fetch analytics breakdown." });
  }
};

// GET /api/analytics/kpi
exports.getKPI = async (req, res) => {
  let db;
  try {
    const month = req.query.month || getCurrentMonthStr();
    db = await getDbConnection();

    const query = `
      SELECT 
        COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS total_expense
      FROM transactions 
      WHERE strftime('%Y-%m', transaction_date) = ?;
    `;
    
    const result = await db.get(query, [month]);
    const income = result.total_income;
    const expense = result.total_expense;

    // Calculate Savings Rate
    let savingsRate = 0;
    if (income > 0) {
      savingsRate = ((income - expense) / income) * 100;
      // Handle negative savings rate if needed, but simple math allows negative % 
    }

    // Calculate Burn Rate
    // Determine days to divide by (if current month, divide by current day, else total days in month)
    const today = new Date();
    const currentMonth = getCurrentMonthStr();
    let daysToDivide = 30; // fallback
    
    if (month === currentMonth) {
      daysToDivide = today.getDate(); // Days passed so far
    } else {
      const [y, m] = month.split('-');
      daysToDivide = new Date(y, m, 0).getDate(); // Last day of that month
    }
    
    // Ensure we don't divide by 0 on the 1st of the month before any time has passed (use 1 as min)
    daysToDivide = Math.max(daysToDivide, 1);
    const burnRate = expense / daysToDivide;

    res.json({
      status: "success",
      data: {
        totalIncome: income,
        totalExpense: expense,
        savingsRate: Number(savingsRate.toFixed(2)),
        burnRate: Number(burnRate.toFixed(2))
      }
    });

  } catch (error) {
    console.error('Error fetching analytics KPI:', error);
    res.status(500).json({ status: "error", message: "Failed to fetch analytics KPI." });
  }
};

// GET /api/analytics/insights
exports.getInsights = async (req, res) => {
  let db;
  try {
    const currentMonth = req.query.month || getCurrentMonthStr();
    const prevMonth = getPreviousMonthStr(currentMonth);
    
    db = await getDbConnection();

    const query = `
      SELECT 
        COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS total_expense
      FROM transactions 
      WHERE strftime('%Y-%m', transaction_date) = ?;
    `;
    
    const [currentResult, prevResult] = await Promise.all([
      db.get(query, [currentMonth]),
      db.get(query, [prevMonth])
    ]);

    const curIncome = currentResult.total_income;
    const curExpense = currentResult.total_expense;
    const prevIncome = prevResult.total_income;
    const prevExpense = prevResult.total_expense;

    let insightMessage = "Everything looks stable. Keep logging your transactions.";
    let savingsRate = 0;

    if (curIncome > 0) {
      savingsRate = ((curIncome - curExpense) / curIncome) * 100;
    }

    // Logic for Reality Check
    if (prevIncome === 0 && prevExpense === 0) {
      // First month usage insights
      if (curExpense > curIncome && curIncome > 0) {
        insightMessage = "Warning: Your expenses have exceeded your income this month. Be careful!";
      } else if (savingsRate > 20) {
        insightMessage = "Great start! You're saving more than 20% of your income.";
      } else if (curIncome > 0) {
        insightMessage = "You're off to a good start! Keep tracking your expenses to build your financial history.";
      } else if (curExpense > 0) {
        insightMessage = "You've logged expenses but no income yet. Make sure to track all cash flows.";
      } else {
        insightMessage = "Not enough data for comparison. Keep logging your transactions.";
      }
    } else if (curExpense > curIncome) {
      insightMessage = "Warning: Your cash flow is negative this month. Time to review your expenses.";
    } else if (savingsRate > 20) {
      insightMessage = "Great job! You are maintaining a healthy savings rate of over 20%.";
    } else if (curExpense > prevExpense * 1.2) {
      insightMessage = "Watch out: Your expenses have increased significantly compared to last month.";
    }

    res.json({
      status: "success",
      data: {
        insight: insightMessage,
        currentMonth: {
          income: curIncome,
          expense: curExpense
        },
        previousMonth: {
          income: prevIncome,
          expense: prevExpense
        }
      }
    });

  } catch (error) {
    console.error('Error fetching analytics insights:', error);
    res.status(500).json({ status: "error", message: "Failed to fetch analytics insights." });
  }
};
