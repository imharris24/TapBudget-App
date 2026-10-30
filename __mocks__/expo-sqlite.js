const runResult = {
  lastInsertRowId: 1,
  changes: 1,
};

const db = {
  execAsync: jest.fn(async () => {}),
  runAsync: jest.fn(async () => runResult),
  getAllAsync: jest.fn(async () => []),
  getFirstAsync: jest.fn(async () => null),
  withTransactionAsync: jest.fn(async (fn) => fn()),
  closeAsync: jest.fn(async () => {}),
};

module.exports = {
  openDatabaseAsync: jest.fn(async () => db),
  openDatabaseSync: jest.fn(() => db),
  SQLiteProvider: (props) => props.children,
  SQLiteProviderProps: {},
  useSQLiteContext: jest.fn(() => db),
};
