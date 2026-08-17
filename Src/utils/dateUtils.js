const toLocalISO = (date) => {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
};

export const getTodayISO = () => toLocalISO(new Date());

export const addDays = (dateStr, days) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return toLocalISO(date);
};

export const getYesterdayISO = () => addDays(getTodayISO(), -1);

export const getMonthKey = (dateStr) => dateStr.slice(0, 7);

export const getCurrentMonthKey = () => getMonthKey(getTodayISO());

export const getMonthLabel = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

export const parseDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const formatDateLabel = (dateStr) => {
  const today = getTodayISO();
  if (dateStr === today) return 'Today';
  if (dateStr === getYesterdayISO()) return 'Yesterday';
  return parseDate(dateStr).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

export const formatFullDate = (dateStr) => {
  return parseDate(dateStr).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
};

export const formatShortDate = (dateStr) => {
  return parseDate(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const shiftMonth = (monthKey, delta) => {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1 + delta, 1);
  return toLocalISO(date).slice(0, 7);
};
