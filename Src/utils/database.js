import * as SQLite from 'expo-sqlite';
import currenciesData from '../data/currencies.json';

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

  return db;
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

export const CURRENCIES = currenciesData.currencies;
