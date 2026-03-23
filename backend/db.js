const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join('/app/data', 'finance.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    is_admin INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS salary (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount REAL NOT NULL,
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    notes TEXT,
    UNIQUE(month, year)
  );

  CREATE TABLE IF NOT EXISTS fixed_expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    due_day INTEGER,
    notes TEXT,
    active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS variable_expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    date TEXT NOT NULL,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS shopping_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    quantity REAL DEFAULT 1,
    unit TEXT DEFAULT 'ud',
    estimated_price REAL,
    actual_price REAL,
    category TEXT NOT NULL,
    store TEXT,
    date TEXT,
    checked INTEGER DEFAULT 0,
    in_list INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS price_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name TEXT NOT NULL,
    price REAL NOT NULL,
    store TEXT,
    date TEXT NOT NULL,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp TEXT NOT NULL
  );
`);

// Add user_id column to all data tables (idempotent)
const tables = ['salary', 'fixed_expenses', 'variable_expenses', 'shopping_items', 'price_history', 'chat_messages'];
for (const table of tables) {
  try {
    db.exec(`ALTER TABLE ${table} ADD COLUMN user_id INTEGER REFERENCES users(id)`);
  } catch (e) {
    // Column already exists
  }
}

// Per-user unique salary constraint
try {
  db.exec(`CREATE UNIQUE INDEX idx_salary_user_month_year ON salary(user_id, month, year)`);
} catch (e) {
  // Index already exists
}

// Savings goals & profiles table
db.exec(`
  CREATE TABLE IF NOT EXISTS savings_goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    target_amount REAL,
    profile TEXT DEFAULT 'equilibrio',
    UNIQUE(user_id, month, year)
  );
`);

// Auto-assign orphan data to the first admin user
const admin = db.prepare('SELECT id FROM users WHERE is_admin = 1').get();
if (admin) {
  for (const table of tables) {
    db.prepare(`UPDATE ${table} SET user_id = ? WHERE user_id IS NULL`).run(admin.id);
  }
}

module.exports = db;
