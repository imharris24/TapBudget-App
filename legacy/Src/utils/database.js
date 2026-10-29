import * as SQLite from 'expo-sqlite';
import currenciesData from '../data/currencies.json';
import DEFAULT_CATEGORIES from '../data/dummyCategories.json';

const DB_NAME = 'tapbudget.db';

let db = null;
let opening = null;

export const closeDatabase = async () => {
  try {
    if (db) {
      await db.closeAsync();
    }
  } catch (_) {}
  db = null;
  opening = null;
};

export const getDatabase = async () => {
  if (db) return db;
  // Guard against concurrent opens racing to create the connection.
  if (opening) return opening;

  opening = (async () => {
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

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('debit', 'credit', 'transfer')),
      amount REAL NOT NULL DEFAULT 0,
      account_id INTEGER NOT NULL,
      to_account_id INTEGER,
      category_id INTEGER,
      subcategory_id INTEGER,
      note TEXT DEFAULT '',
      date TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
      FOREIGN KEY (to_account_id) REFERENCES accounts(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
      FOREIGN KEY (subcategory_id) REFERENCES subcategories(id) ON DELETE SET NULL
    );
  `);

  await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date)`);
  await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id)`);

  await seedDefaultCategories(db);
  await seedDefaultAccount(db);

  return db;
  })();
  return opening;
};

const isClosedConnectionError = (error) => {
  const message = error && (error.message || String(error));
  return /closed|not open/i.test(message);
};

const withDatabase = async (task) => {
  try {
    const database = await getDatabase();
    return await task(database);
  } catch (error) {
    // The connection can be closed while the app is suspended in the
    // background (Android kills/recreates the native context). Queries then
    // fail and screens would stay empty. Reopen the database and retry once.
    if (!isClosedConnectionError(error)) throw error;
    await closeDatabase();
    const database = await getDatabase();
    return await task(database);
  }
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

const seedDefaultAccount = async (database) => {
  const existing = await database.getFirstAsync(
    "SELECT id FROM accounts WHERE name = 'Cash' AND type = 'Cash' LIMIT 1"
  );
  if (existing) return;

  await database.runAsync(
    `INSERT INTO accounts (name, balance, type, icon, accent_color)
     VALUES ('Cash', 0, 'Cash', 'wallet-outline', '#0D9488')`
  );
};

export const getAccounts = () =>
  withDatabase((database) => database.getAllAsync('SELECT * FROM accounts ORDER BY created_at DESC'));

export const getAccountById = (id) =>
  withDatabase((database) => database.getFirstAsync('SELECT * FROM accounts WHERE id = ?', [id]));

export const saveAccount = (accountData) =>
  withDatabase(async (database) => {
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
  });

export const updateAccount = (id, accountData) =>
  withDatabase((database) =>
    database.runAsync(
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
    )
  );

export const deleteAccount = (id) =>
  withDatabase((database) => database.runAsync('DELETE FROM accounts WHERE id = ?', [id]));

export const getCurrency = () =>
  withDatabase(async (database) => {
    const result = await database.getFirstAsync(
      'SELECT value FROM settings WHERE key = ?',
      ['currency']
    );
    return result ? result.value : 'USD';
  });

export const setCurrency = (currency) =>
  withDatabase((database) =>
    database.runAsync(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      ['currency', currency]
    )
  );

export const getOnboardingStatus = () =>
  withDatabase(async (database) => {
    const result = await database.getFirstAsync(
      'SELECT value FROM settings WHERE key = ?',
      ['hasCompletedOnboarding']
    );
    return result ? result.value === 'true' : false;
  });

export const setOnboardingStatus = () =>
  withDatabase((database) =>
    database.runAsync(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      ['hasCompletedOnboarding', 'true']
    )
  );

export const getCategories = () =>
  withDatabase(async (database) => {
    const rows = await database.getAllAsync('SELECT * FROM categories ORDER BY type, name');
    for (const row of rows) {
      row.subcategories = await database.getAllAsync(
        'SELECT * FROM subcategories WHERE category_id = ? ORDER BY id',
        [row.id]
      );
    }
    return rows;
  });

export const getCategoriesByType = async (type) => {
  const all = await getCategories();
  return all.filter(c => c.type === type);
};

export const getCategoryById = (id) =>
  withDatabase(async (database) => {
    const category = await database.getFirstAsync('SELECT * FROM categories WHERE id = ?', [id]);
    if (category) {
      category.subcategories = await database.getAllAsync(
        'SELECT * FROM subcategories WHERE category_id = ? ORDER BY id',
        [id]
      );
    }
    return category;
  });

export const saveCategory = (data) =>
  withDatabase(async (database) => {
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
  });

export const updateCategory = (id, data) =>
  withDatabase(async (database) => {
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
  });

export const deleteCategory = (id) =>
  withDatabase(async (database) => {
    await database.runAsync('DELETE FROM subcategories WHERE category_id = ?', [id]);
    await database.runAsync('DELETE FROM categories WHERE id = ?', [id]);
  });

const TRANSACTION_SELECT = `
  SELECT t.*,
    a.name AS account_name, a.icon AS account_icon, a.accent_color AS account_accent_color,
    ta.name AS to_account_name, ta.icon AS to_account_icon,
    c.name AS category_name, c.icon AS category_icon, c.accent_color AS category_accent_color,
    s.name AS subcategory_name
  FROM transactions t
  LEFT JOIN accounts a ON a.id = t.account_id
  LEFT JOIN accounts ta ON ta.id = t.to_account_id
  LEFT JOIN categories c ON c.id = t.category_id
  LEFT JOIN subcategories s ON s.id = t.subcategory_id
`;

const applyTransactionImpact = async (database, transaction, multiplier, options = {}) => {
  const { strict = true } = options;
  const amount = Number(transaction.amount) || 0;
  if (amount === 0) return;

  // Validate before touching SQL: an undefined id would bind as NULL and the
  // WHERE clause would match nothing, silently leaving balances unchanged.
  const accountId = Number(transaction.account_id);
  if (!Number.isInteger(accountId) || accountId <= 0) {
    if (strict) {
      throw new Error('applyTransactionImpact: invalid or missing account_id');
    }
    // Reversing a legacy row that never had a valid account: there is no
    // balance to give back, but the row itself must stay manageable.
    console.warn('applyTransactionImpact: skipped balance impact, invalid account_id');
    return;
  }

  if (transaction.type === 'debit') {
    await database.runAsync(
      `UPDATE accounts SET balance = balance - (? * ?), updated_at = datetime('now') WHERE id = ?`,
      [amount, multiplier, accountId]
    );
  } else if (transaction.type === 'credit') {
    await database.runAsync(
      `UPDATE accounts SET balance = balance + (? * ?), updated_at = datetime('now') WHERE id = ?`,
      [amount, multiplier, accountId]
    );
  } else if (transaction.type === 'transfer') {
    await database.runAsync(
      `UPDATE accounts SET balance = balance - (? * ?), updated_at = datetime('now') WHERE id = ?`,
      [amount, multiplier, accountId]
    );
    const toAccountId = Number(transaction.to_account_id);
    if (Number.isInteger(toAccountId) && toAccountId > 0) {
      await database.runAsync(
        `UPDATE accounts SET balance = balance + (? * ?), updated_at = datetime('now') WHERE id = ?`,
        [amount, multiplier, toAccountId]
      );
    }
  }
};

const transactionToImpact = (data) => ({
  type: data.type,
  amount: Number(data.amount) || 0,
  account_id: data.account_id || data.accountId,
  to_account_id: data.to_account_id || data.toAccountId || null,
});

export const getTransactions = (filters = {}) =>
  withDatabase(async (database) => {
    const conditions = [];
    const params = [];

    if (filters.accountId) {
      conditions.push('(t.account_id = ? OR t.to_account_id = ?)');
      params.push(filters.accountId, filters.accountId);
    }
    if (filters.type) {
      conditions.push('t.type = ?');
      params.push(filters.type);
    }
    if (filters.search) {
      conditions.push(
        '(t.note LIKE ? OR c.name LIKE ? OR s.name LIKE ? OR a.name LIKE ? OR ta.name LIKE ?)'
      );
      const like = `%${filters.search}%`;
      params.push(like, like, like, like, like);
    }
    if (filters.monthKey) {
      conditions.push('substr(t.date, 1, 7) = ?');
      params.push(filters.monthKey);
    }

    let sql = TRANSACTION_SELECT;
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY t.date DESC, t.id DESC';
    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    return await database.getAllAsync(sql, params);
  });

export const getTransactionById = (id) =>
  withDatabase((database) =>
    database.getFirstAsync(
      `${TRANSACTION_SELECT} WHERE t.id = ?`,
      [id]
    )
  );

export const getMonthSummary = (monthKey) =>
  withDatabase(async (database) => {
    const rows = await database.getAllAsync(
      `SELECT type, SUM(amount) AS total FROM transactions WHERE substr(date, 1, 7) = ? GROUP BY type`,
      [monthKey]
    );
    let income = 0;
    let expense = 0;
    for (const row of rows) {
      if (row.type === 'credit') income = row.total || 0;
      else if (row.type === 'debit') expense = row.total || 0;
    }
    return { income, expense, net: income - expense };
  });

export const saveTransaction = (data) =>
  withDatabase(async (database) => {
    let id = null;
    // One transaction so the INSERT and the balance impact commit together —
    // a dropped connection rolls back both instead of leaving a duplicate row.
    await database.withTransactionAsync(async () => {
      const result = await database.runAsync(
        `INSERT INTO transactions (type, amount, account_id, to_account_id, category_id, subcategory_id, note, date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.type,
          Number(data.amount) || 0,
          data.accountId,
          data.toAccountId || null,
          data.categoryId || null,
          data.subcategoryId || null,
          data.note || '',
          data.date,
        ]
      );
      id = result.lastInsertRowId;
      await applyTransactionImpact(database, transactionToImpact({ ...data, id }), 1);
    });
    return id;
  });

export const updateTransaction = (id, data) =>
  withDatabase(async (database) => {
    await database.withTransactionAsync(async () => {
      const old = await database.getFirstAsync('SELECT * FROM transactions WHERE id = ?', [id]);
      if (!old) throw new Error('Transaction not found');

      await applyTransactionImpact(database, old, -1, { strict: false });

      await database.runAsync(
        `UPDATE transactions
         SET type = ?, amount = ?, account_id = ?, to_account_id = ?, category_id = ?, subcategory_id = ?, note = ?, date = ?, updated_at = datetime('now')
         WHERE id = ?`,
        [
          data.type,
          Number(data.amount) || 0,
          data.accountId,
          data.toAccountId || null,
          data.categoryId || null,
          data.subcategoryId || null,
          data.note || '',
          data.date,
          id,
        ]
      );

      await applyTransactionImpact(database, transactionToImpact(data), 1);
    });
  });

export const deleteTransaction = (id) =>
  withDatabase(async (database) => {
    await database.withTransactionAsync(async () => {
      const old = await database.getFirstAsync('SELECT * FROM transactions WHERE id = ?', [id]);
      if (!old) return;
      await applyTransactionImpact(database, old, -1, { strict: false });
      await database.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
    });
  });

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

export const restoreDefaultCategories = () =>
  withDatabase(async (database) => {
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
  });

export const deleteDefaultCategories = () =>
  withDatabase(async (database) => {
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
  });

export const CURRENCIES = currenciesData.currencies;

export const resetDatabase = async () => {
  try {
    await closeDatabase();
    await SQLite.deleteDatabaseAsync(DB_NAME);
  } catch (_) {}
};

export const getReminderSettings = () =>
  withDatabase(async (database) => {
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
  });

export const setReminderSettings = (settings) =>
  withDatabase((database) =>
    database.runAsync(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      ['reminderSettings', JSON.stringify(settings)]
    )
  );
