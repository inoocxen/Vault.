const { getDbConnection } = require('../db/database');

// ==========================================
// CATEGORIES API
// ==========================================

// GET /api/categories
exports.getCategories = async (req, res) => {
  let db;
  try {
    db = await getDbConnection();
    const categories = await db.all('SELECT * FROM categories ORDER BY type ASC, name ASC;');
    
    // Group them for frontend convenience
    const grouped = {
      INCOME: categories.filter(c => c.type === 'INCOME'),
      EXPENSE: categories.filter(c => c.type === 'EXPENSE'),
      TRANSFER: categories.filter(c => c.type === 'TRANSFER')
    };

    res.json({
      status: "success",
      data: grouped
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ status: "error", message: "Failed to fetch categories." });
  }
};

// POST /api/categories
exports.createCategory = async (req, res) => {
  let db;
  try {
    const { name, type } = req.body;
    if (!name || !type || !['INCOME', 'EXPENSE', 'TRANSFER'].includes(type)) {
      return res.status(400).json({ status: "error", message: "Invalid parameters. 'name' and 'type' (INCOME/EXPENSE/TRANSFER) are required." });
    }

    db = await getDbConnection();
    const result = await db.run('INSERT INTO categories (name, type) VALUES (?, ?)', [name, type]);
    const newCategory = await db.get('SELECT * FROM categories WHERE id = ?', [result.lastID]);

    res.status(201).json({
      status: "success",
      data: newCategory,
      message: "Category created successfully."
    });
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ status: "error", message: "Failed to create category." });
  }
};

// PUT /api/categories/:id
exports.updateCategory = async (req, res) => {
  let db;
  try {
    const catId = req.params.id;
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({ status: "error", message: "Category 'name' is required." });
    }

    db = await getDbConnection();
    await db.run('UPDATE categories SET name = ? WHERE id = ?', [name, catId]);
    const updated = await db.get('SELECT * FROM categories WHERE id = ?', [catId]);

    res.json({
      status: "success",
      data: updated,
      message: "Category updated successfully."
    });
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ status: "error", message: "Failed to update category." });
  }
};

// DELETE /api/categories/:id
exports.deleteCategory = async (req, res) => {
  let db;
  try {
    const catId = req.params.id;
    db = await getDbConnection();

    // Check if category is used in transactions
    const checkUsage = await db.get('SELECT COUNT(*) as count FROM transactions WHERE category_id = ?', [catId]);
    if (checkUsage && checkUsage.count > 0) {
      return res.status(400).json({ 
        status: "error", 
        message: "Cannot delete this category because it is currently used by existing transactions. Please reassign those transactions first." 
      });
    }

    await db.run('DELETE FROM categories WHERE id = ?', [catId]);

    res.json({
      status: "success",
      message: "Category deleted successfully."
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ status: "error", message: "Failed to delete category." });
  }
};

// ==========================================
// SETTINGS API
// ==========================================

// GET /api/settings
exports.getSettings = async (req, res) => {
  let db;
  try {
    db = await getDbConnection();
    const settings = await db.get('SELECT * FROM settings LIMIT 1;');
    res.json({
      status: "success",
      data: settings || {}
    });
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ status: "error", message: "Failed to fetch settings." });
  }
};

// PUT /api/settings
exports.updateSettings = async (req, res) => {
  let db;
  try {
    const { currency, timezone, theme } = req.body;
    db = await getDbConnection();

    // Assuming we only have 1 settings row (id=1)
    await db.run('UPDATE settings SET currency = ?, timezone = ?, theme = ? WHERE id = 1', [currency, timezone, theme]);
    const updatedSettings = await db.get('SELECT * FROM settings WHERE id = 1');

    res.json({
      status: "success",
      data: updatedSettings,
      message: "Settings updated successfully."
    });
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ status: "error", message: "Failed to update settings." });
  }
};

// ==========================================
// DATA MANAGEMENT API
// ==========================================

// GET /api/data/export
exports.exportData = async (req, res) => {
  let db;
  try {
    db = await getDbConnection();
    
    // Fetch all relevant data
    const [transactions, wallets, goals, categories, settings] = await Promise.all([
      db.all('SELECT * FROM transactions'),
      db.all('SELECT * FROM wallets'),
      db.all('SELECT * FROM goals'),
      db.all('SELECT * FROM categories'),
      db.get('SELECT * FROM settings LIMIT 1')
    ]);

    const exportPayload = {
      export_date: new Date().toISOString(),
      data: {
        settings,
        wallets,
        categories,
        goals,
        transactions
      }
    };

    // Sending as JSON, allowing client to parse/convert to CSV
    res.json({
      status: "success",
      data: exportPayload
    });
  } catch (error) {
    console.error('Error exporting data:', error);
    res.status(500).json({ status: "error", message: "Failed to export data." });
  }
};

// POST /api/data/reset
exports.resetData = async (req, res) => {
  let db;
  try {
    db = await getDbConnection();
    
    await db.run('BEGIN TRANSACTION');

    // 1. Delete all transactions
    await db.run('DELETE FROM transactions');
    
    // 2. Delete all goals
    await db.run('DELETE FROM goals');

    // 3. Reset all wallet balances to 0
    await db.run('UPDATE wallets SET balance = 0, updated_at = CURRENT_TIMESTAMP');

    // Note: Settings and Categories are kept intact

    await db.run('COMMIT');

    res.json({
      status: "success",
      message: "All financial data has been completely reset to zero state. Categories and settings were preserved."
    });
  } catch (error) {
    if (db) await db.run('ROLLBACK');
    console.error('Error resetting data:', error);
    res.status(500).json({ status: "error", message: "Failed to reset data." });
  }
};
