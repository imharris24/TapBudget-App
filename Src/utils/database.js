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
  
  return db;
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

export const CURRENCIES = currenciesData.currencies;
