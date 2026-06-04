const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');
const os = require('os');
const fs = require('fs');

const getAppDataPath = () => {
  const appName = 'dashboard-economic';
  if (process.platform === 'win32') {
    return path.join(os.homedir(), 'AppData', 'Roaming', appName);
  } else if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', appName);
  }
  return path.join(os.homedir(), '.config', appName);
};

const defaultDbDir = getAppDataPath();
if (!fs.existsSync(defaultDbDir)) {
  fs.mkdirSync(defaultDbDir, { recursive: true });
}

let currentDbPath = path.join(defaultDbDir, 'finance.sqlite');

function setDbPath(customPath) {
  if (customPath) {
    currentDbPath = path.join(customPath, 'finance.sqlite');
  }
}

async function getDbConnection() {
  const db = await open({
    filename: currentDbPath,
    driver: sqlite3.Database
  });
  return db;
}

async function initializeDb(dbPath) {
  setDbPath(dbPath);
  const db = await getDbConnection();

  // Enable foreign keys
  await db.exec('PRAGMA foreign_keys = ON;');

  // Create Tables
  await db.exec(`
    CREATE TABLE IF NOT EXISTS wallets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      balance REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('INCOME', 'EXPENSE', 'TRANSFER')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wallet_id INTEGER NOT NULL,
      to_wallet_id INTEGER,
      category_id INTEGER,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('INCOME', 'EXPENSE', 'TRANSFER')),
      transaction_date DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (wallet_id) REFERENCES wallets (id) ON DELETE CASCADE,
      FOREIGN KEY (to_wallet_id) REFERENCES wallets (id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL DEFAULT 0,
      deadline DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      currency TEXT DEFAULT 'THB',
      timezone TEXT DEFAULT 'Asia/Bangkok',
      theme TEXT DEFAULT 'dark'
    );

    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      type TEXT NOT NULL CHECK(type IN ('PAYABLE', 'RECEIVABLE')),
      status TEXT DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'CLOSED')),
      due_date DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Performance Indexes
    CREATE INDEX IF NOT EXISTS idx_transactions_wallet_id ON transactions(wallet_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_category_id ON transactions(category_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);
    CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);
  `);

  // Seed Default Data
  const walletCount = await db.get('SELECT COUNT(*) as count FROM wallets');
  if (walletCount.count === 0) {
    await db.run('INSERT INTO wallets (name, balance) VALUES (?, ?)', ['Main Wallet', 0]);
  }

  const categoryCount = await db.get('SELECT COUNT(*) as count FROM categories');
  // Removed mock data seeding to enforce Zero State

  const settingsCount = await db.get('SELECT COUNT(*) as count FROM settings');
  if (settingsCount.count === 0) {
    await db.run('INSERT INTO settings (currency, timezone, theme) VALUES (?, ?, ?)', ['THB', 'Asia/Bangkok', 'dark']);
  }

  // Migration for Categories CHECK constraint
  try {
    const categoryCheck = await db.get("SELECT sql FROM sqlite_master WHERE type='table' AND name='categories'");
    if (categoryCheck && categoryCheck.sql.includes("CHECK(type IN ('INCOME', 'EXPENSE'))")) {
      await db.exec(`
        PRAGMA foreign_keys = OFF;
        CREATE TABLE IF NOT EXISTS categories_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          type TEXT NOT NULL CHECK(type IN ('INCOME', 'EXPENSE', 'TRANSFER')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        INSERT INTO categories_new SELECT * FROM categories;
        DROP TABLE categories;
        ALTER TABLE categories_new RENAME TO categories;
        PRAGMA foreign_keys = ON;
      `);
      console.log("Database migration: categories table check constraint updated to allow TRANSFER.");
    }
  } catch (err) {
    console.error("Migration error for categories table:", err);
  }

  // Migration for transactions to_wallet_id
  try {
    const tableInfo = await db.all("PRAGMA table_info(transactions)");
    const hasToWalletId = tableInfo.some(col => col.name === 'to_wallet_id');
    if (!hasToWalletId) {
      await db.exec(`
        PRAGMA foreign_keys = OFF;
        CREATE TABLE IF NOT EXISTS transactions_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          wallet_id INTEGER NOT NULL,
          to_wallet_id INTEGER,
          category_id INTEGER,
          title TEXT NOT NULL,
          amount REAL NOT NULL,
          type TEXT NOT NULL CHECK(type IN ('INCOME', 'EXPENSE', 'TRANSFER')),
          transaction_date DATETIME NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (wallet_id) REFERENCES wallets (id) ON DELETE CASCADE,
          FOREIGN KEY (to_wallet_id) REFERENCES wallets (id) ON DELETE CASCADE,
          FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE
        );
        INSERT INTO transactions_new (id, wallet_id, category_id, title, amount, type, transaction_date, created_at)
        SELECT id, wallet_id, category_id, title, amount, type, transaction_date, created_at FROM transactions;
        DROP TABLE transactions;
        ALTER TABLE transactions_new RENAME TO transactions;
        PRAGMA foreign_keys = ON;
      `);
      console.log("Database migration: Added to_wallet_id to transactions table.");
    }
  } catch (err) {
    console.error("Migration error for transactions table:", err);
  }

  return db;
}

module.exports = {
  getDbConnection,
  initializeDb
};
