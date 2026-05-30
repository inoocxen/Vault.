const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');

let currentDbPath = path.join(__dirname, 'finance.sqlite');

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
      category_id INTEGER,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('INCOME', 'EXPENSE', 'TRANSFER')),
      transaction_date DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (wallet_id) REFERENCES wallets (id) ON DELETE CASCADE,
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

  return db;
}

module.exports = {
  getDbConnection,
  initializeDb
};
