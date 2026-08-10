import * as SQLite from 'expo-sqlite';
import currenciesData from '../data/currencies.json';
import DEFAULT_CATEGORIES from '../data/dummyCategories.json';

const DB_NAME = 'tapbudget.db';

let db = null;

export const getDatabase = async () => {
  if (db) return db;
  
  db = await SQLite.openDatabaseAsync(DB_NAME);
  
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT NOT NULL
    );
  `);
  
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      balance REAL DEFAULT 0,
      type TEXT NOT NULL DEFAULT 'Checking',
      accent_color TEXT DEFAULT '#3B82F6',
      icon TEXT DEFAULT 'wallet-outline',
      target_amount REAL DEFAULT 0,
      bank TEXT DEFAULT '',
      last_four TEXT DEFAULT '0000',
      account_number TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
  `);

  try {
    await db.execAsync(`ALTER TABLE accounts ADD COLUMN account_number TEXT DEFAULT ''`);
  } catch (_) {}

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      icon TEXT DEFAULT 'pricetag-outline',
      accent_color TEXT DEFAULT '#3B82F6',
      monthly_budget REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS subcategories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      icon TEXT DEFAULT 'ellipsis-horizontal-outline',
      monthly_budget REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );
  `);

  await seedDefaultCategories(db);

  return db;
};

const seedDefaultCategories = async (database) => {
  const count = await database.getFirstAsync('SELECT COUNT(*) as count FROM categories');
  if (count.count > 0) return;

  for (const cat of DEFAULT_CATEGORIES) {
    const result = await database.runAsync(
      `INSERT INTO categories (name, type, icon, accent_color, monthly_budget) VALUES (?, ?, ?, ?, ?)`,
      [cat.name, cat.type, cat.icon, cat.accent_color, cat.monthly_budget || 0]
    );
    const categoryId = result.lastInsertRowId;

    if (cat.subcategories) {
      for (const sub of cat.subcategories) {
        await database.runAsync(
          `INSERT INTO subcategories (category_id, name, icon, monthly_budget) VALUES (?, ?, ?, ?)`,
          [categoryId, sub.name, sub.icon, sub.monthly_budget || 0]
        );
      }
    }
  }
};

export const getAccounts = async () => {
  const database = await getDatabase();
  return await database.getAllAsync('SELECT * FROM accounts ORDER BY created_at DESC');
};

export const getAccountById = async (id) => {
  const database = await getDatabase();
  return await database.getFirstAsync('SELECT * FROM accounts WHERE id = ?', [id]);
};

export const saveAccount = async (accountData) => {
  const database = await getDatabase();
  const result = await database.runAsync(
    `INSERT INTO accounts (name, balance, type, accent_color, icon, target_amount, bank, last_four, account_number)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      accountData.name,
      accountData.balance || 0,
      accountData.type || 'Checking',
      accountData.accentColor || '#3B82F6',
      accountData.icon || 'wallet-outline',
      accountData.targetAmount || 0,
      accountData.bank || '',
      accountData.lastFour || '0000',
      accountData.accountNumber || '',
    ]
  );
  return result.lastInsertRowId;
};

export const updateAccount = async (id, accountData) => {
  const database = await getDatabase();
  await database.runAsync(
    `UPDATE accounts SET name = ?, balance = ?, type = ?, accent_color = ?, icon = ?, target_amount = ?, bank = ?, last_four = ?, account_number = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [
      accountData.name,
      accountData.balance || 0,
      accountData.type || 'Checking',
      accountData.accentColor || '#3B82F6',
      accountData.icon || 'wallet-outline',
      accountData.targetAmount || 0,
      accountData.bank || '',
      accountData.lastFour || '0000',
      accountData.accountNumber || '',
      id,
    ]
  );
};

export const deleteAccount = async (id) => {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM accounts WHERE id = ?', [id]);
};

export const getCurrency = async () => {
  const database = await getDatabase();
  const result = await database.getFirstAsync(
    'SELECT value FROM settings WHERE key = ?',
    ['currency']
  );
  return result ? result.value : 'USD';
};

export const setCurrency = async (currency) => {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    ['currency', currency]
  );
};

export const getOnboardingStatus = async () => {
  const database = await getDatabase();
  const result = await database.getFirstAsync(
    'SELECT value FROM settings WHERE key = ?',
    ['hasCompletedOnboarding']
  );
  return result ? result.value === 'true' : false;
};

export const setOnboardingStatus = async () => {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    ['hasCompletedOnboarding', 'true']
  );
};

export const getCategories = async () => {
  const database = await getDatabase();
  const rows = await database.getAllAsync('SELECT * FROM categories ORDER BY type, name');
  for (const row of rows) {
    row.subcategories = await database.getAllAsync(
      'SELECT * FROM subcategories WHERE category_id = ? ORDER BY id',
      [row.id]
    );
  }
  return rows;
};

export const getCategoriesByType = async (type) => {
  const all = await getCategories();
  return all.filter(c => c.type === type);
};

export const getCategoryById = async (id) => {
  const database = await getDatabase();
  const category = await database.getFirstAsync('SELECT * FROM categories WHERE id = ?', [id]);
  if (category) {
    category.subcategories = await database.getAllAsync(
      'SELECT * FROM subcategories WHERE category_id = ? ORDER BY id',
      [id]
    );
  }
  return category;
};

export const saveCategory = async (data) => {
  const database = await getDatabase();
  const result = await database.runAsync(
    `INSERT INTO categories (name, type, icon, accent_color, monthly_budget) VALUES (?, ?, ?, ?, ?)`,
    [data.name, data.type, data.icon || 'ellipsis-horizontal-outline', data.accentColor || '#3B82F6', data.monthly_budget || 0]
  );
  const categoryId = result.lastInsertRowId;

  if (data.subcategories) {
    for (const sub of data.subcategories) {
      await database.runAsync(
        `INSERT INTO subcategories (category_id, name, icon, monthly_budget) VALUES (?, ?, ?, ?)`,
        [categoryId, sub.name, sub.icon || 'ellipsis-horizontal-outline', sub.monthly_budget || 0]
      );
    }
  }

  return categoryId;
};

export const updateCategory = async (id, data) => {
  const database = await getDatabase();
  await database.runAsync(
    `UPDATE categories SET name = ?, type = ?, icon = ?, accent_color = ?, monthly_budget = ?, updated_at = datetime('now') WHERE id = ?`,
    [data.name, data.type, data.icon || 'ellipsis-horizontal-outline', data.accentColor || '#3B82F6', data.monthly_budget || 0, id]
  );

  await database.runAsync('DELETE FROM subcategories WHERE category_id = ?', [id]);

  if (data.subcategories) {
    for (const sub of data.subcategories) {
      await database.runAsync(
        `INSERT INTO subcategories (category_id, name, icon, monthly_budget) VALUES (?, ?, ?, ?)`,
        [id, sub.name, sub.icon || 'ellipsis-horizontal-outline', sub.monthly_budget || 0]
      );
    }
  }
};

export const deleteCategory = async (id) => {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM subcategories WHERE category_id = ?', [id]);
  await database.runAsync('DELETE FROM categories WHERE id = ?', [id]);
};

const subMatchesDefault = (dbSub, defaultSub) => {
  return dbSub.name === defaultSub.name
    && (dbSub.icon || 'ellipsis-horizontal-outline') === (defaultSub.icon || 'ellipsis-horizontal-outline')
    && (dbSub.monthly_budget || 0) === (defaultSub.monthly_budget || 0);
};

const categoryIsUneditedDefault = (dbCat, dbSubs, defaultCat) => {
  if (dbCat.name !== defaultCat.name) return false;
  if (dbCat.type !== defaultCat.type) return false;
  if ((dbCat.icon || 'ellipsis-horizontal-outline') !== (defaultCat.icon || 'ellipsis-horizontal-outline')) return false;
  if ((dbCat.accent_color || '#3B82F6') !== (defaultCat.accent_color || '#3B82F6')) return false;
  if ((dbCat.monthly_budget || 0) !== (defaultCat.monthly_budget || 0)) return false;

  const defaults = defaultCat.subcategories || [];
  if (dbSubs.length !== defaults.length) return false;

  for (let i = 0; i < defaults.length; i++) {
    if (!subMatchesDefault(dbSubs[i], defaults[i])) return false;
  }

  return true;
};

export const restoreDefaultCategories = async () => {
  const database = await getDatabase();
  const existing = await database.getAllAsync('SELECT name, type FROM categories');
  const existingKeyed = new Set(existing.map(r => `${r.name}|${r.type}`));
  let restored = 0;

  for (const cat of DEFAULT_CATEGORIES) {
    if (existingKeyed.has(`${cat.name}|${cat.type}`)) continue;

    const result = await database.runAsync(
      `INSERT INTO categories (name, type, icon, accent_color, monthly_budget) VALUES (?, ?, ?, ?, ?)`,
      [cat.name, cat.type, cat.icon, cat.accent_color, cat.monthly_budget || 0]
    );
    const catId = result.lastInsertRowId;

    for (const sub of (cat.subcategories || [])) {
      await database.runAsync(
        `INSERT INTO subcategories (category_id, name, icon, monthly_budget) VALUES (?, ?, ?, ?)`,
        [catId, sub.name, sub.icon || 'ellipsis-horizontal-outline', sub.monthly_budget || 0]
      );
    }
    restored++;
  }

  return restored;
};

export const deleteDefaultCategories = async () => {
  const database = await getDatabase();
  const allCats = await database.getAllAsync('SELECT * FROM categories');
  let deleted = 0;

  for (const dbCat of allCats) {
    const defaultCat = DEFAULT_CATEGORIES.find(d => d.name === dbCat.name && d.type === dbCat.type);
    if (!defaultCat) continue;

    const dbSubs = await database.getAllAsync(
      'SELECT * FROM subcategories WHERE category_id = ? ORDER BY id',
      [dbCat.id]
    );

    if (!categoryIsUneditedDefault(dbCat, dbSubs, defaultCat)) continue;

    await database.runAsync('DELETE FROM subcategories WHERE category_id = ?', [dbCat.id]);
    await database.runAsync('DELETE FROM categories WHERE id = ?', [dbCat.id]);
    deleted++;
  }

  return deleted;
};

export const CURRENCIES = currenciesData.currencies;

export const getReminderSettings = async () => {
  const database = await getDatabase();
  const result = await database.getFirstAsync(
    'SELECT value FROM settings WHERE key = ?',
    ['reminderSettings']
  );
  if (!result) return null;
  try {
    return JSON.parse(result.value);
  } catch {
    return null;
  }
};

export const setReminderSettings = async (settings) => {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    ['reminderSettings', JSON.stringify(settings)]
  );
};
