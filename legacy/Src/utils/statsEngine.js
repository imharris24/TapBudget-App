const num = (v) => {
  const n = Number(v);
  return isFinite(n) ? n : 0;
};

export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toISODate = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const daysBetween = (a, b) =>
  Math.max(0, Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000));

export const formatMoney = (amount, symbol = '$') => {
  const v = num(amount);
  const isNegative = v < 0;
  return `${isNegative ? '-' : ''}${symbol}${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const shortNumber = (v) => {
  const abs = Math.abs(v);
  if (abs >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${(v / 1e3).toFixed(abs >= 10000 ? 0 : 1)}k`;
  return `${Math.round(v)}`;
};

export const getPeriods = () => [
  { value: 'all', label: 'All Time' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
];

export const getPeriodRange = (period) => {
  const today = new Date();
  const end = toISODate(today);
  let start = null;
  if (period === 'week') {
    const day = today.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    start = toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + mondayOffset));
  } else if (period === 'month') {
    start = toISODate(new Date(today.getFullYear(), today.getMonth(), 1));
  } else if (period === 'year') {
    start = toISODate(new Date(today.getFullYear(), 0, 1));
  }
  return { start, end };
};

export const getPeriodMonths = (period, range, transactions) => {
  if (period !== 'all') {
    return { week: 1, month: 1, year: 12 }[period] || 1;
  }
  const dates = transactions.map((t) => t.date).filter(Boolean);
  if (!dates.length) return 1;
  const first = dates.reduce((a, b) => (a < b ? a : b));
  return Math.max(1, Math.min(24, Math.ceil(daysBetween(first, range.end || toISODate(new Date())) / 30)));
};

export const inRange = (dateStr, range) => {
  if (!dateStr) return false;
  if (range.start && dateStr < range.start) return false;
  if (range.end && dateStr > range.end) return false;
  return true;
};

export const computeTotals = (transactions) => {
  let income = 0;
  let expense = 0;
  let transfer = 0;
  let count = 0;
  for (const t of transactions) {
    const amount = num(t.amount);
    if (t.type === 'credit') {
      income += amount;
      count += 1;
    } else if (t.type === 'debit') {
      expense += amount;
      count += 1;
    } else if (t.type === 'transfer') {
      transfer += amount;
    }
  }
  const net = income - expense;
  const savingsRate = income > 0 ? Math.max(0, Math.min(100, (net / income) * 100)) : 0;
  return { income, expense, transfer, net, count, savingsRate };
};

export const computeAverages = (transactions, range, endDate) => {
  const list = transactions.filter((t) => inRange(t.date, range) && (t.type === 'debit' || t.type === 'credit'));
  const expenseList = list.filter((t) => t.type === 'debit');
  const incomeList = list.filter((t) => t.type === 'credit');
  const expenseTotal = expenseList.reduce((s, t) => s + num(t.amount), 0);
  const incomeTotal = incomeList.reduce((s, t) => s + num(t.amount), 0);

  let start = range.start;
  if (!start) {
    const dates = list.map((t) => t.date).filter(Boolean);
    start = dates.length ? dates.reduce((a, b) => (a < b ? a : b)) : endDate;
  }
  const end = range.end || endDate;
  const days = Math.max(1, daysBetween(start, end) + 1);

  return {
    count: list.length,
    expenseCount: expenseList.length,
    incomeCount: incomeList.length,
    avgTransaction: list.length ? (expenseTotal + incomeTotal) / list.length : 0,
    avgExpenseTransaction: expenseList.length ? expenseTotal / expenseList.length : 0,
    avgDailyExpense: expenseTotal / days,
    avgDailyIncome: incomeTotal / days,
    days,
  };
};

export const computeMonthlySeries = (transactions, range) => {
  const buckets = {};
  for (const t of transactions) {
    if (!inRange(t.date, range)) continue;
    const mk = (t.date || '').slice(0, 7);
    if (!mk) continue;
    if (!buckets[mk]) buckets[mk] = { income: 0, expense: 0 };
    if (t.type === 'credit') buckets[mk].income += num(t.amount);
    else if (t.type === 'debit') buckets[mk].expense += num(t.amount);
  }

  const keys = Object.keys(buckets).sort();
  if (!keys.length) return [];
  const first = keys[0];
  const last = range.end ? range.end.slice(0, 7) : keys[keys.length - 1];
  const [fy, fm] = first.split('-').map(Number);
  const [ly, lm] = last.split('-').map(Number);

  const series = [];
  let y = fy;
  let m = fm;
  while (y < ly || (y === ly && m <= lm)) {
    const mk = `${y}-${String(m).padStart(2, '0')}`;
    const b = buckets[mk] || { income: 0, expense: 0 };
    series.push({
      monthKey: mk,
      label: MONTH_LABELS[m - 1],
      income: b.income,
      expense: b.expense,
      net: b.income - b.expense,
    });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    if (series.length > 36) break;
  }
  return series;
};

export const computeRecentTrends = (transactions, months = 6) => {
  const today = new Date();
  const startMonth = new Date(today.getFullYear(), today.getMonth() - (months - 1), 1);
  const range = {
    start: toISODate(startMonth),
    end: toISODate(today),
  };
  return computeMonthlySeries(transactions, range);
};

export const computeDailySeries = (transactions, days = 30) => {
  const today = new Date();
  const buckets = {};
  const out = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    buckets[toISODate(d)] = { income: 0, expense: 0 };
  }
  for (const t of transactions) {
    const b = buckets[t.date];
    if (!b) continue;
    if (t.type === 'credit') b.income += num(t.amount);
    else if (t.type === 'debit') b.expense += num(t.amount);
  }
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const iso = toISODate(d);
    out.push({ date: iso, day: d.getDate(), income: buckets[iso].income, expense: buckets[iso].expense });
  }
  return out;
};

export const computeCategoryBreakdown = (transactions, type, range, maxEntries = 8) => {
  const isExpense = type === 'expense';
  const map = {};
  for (const t of transactions) {
    if (t.type === 'transfer' || !inRange(t.date, range)) continue;
    if (isExpense && t.type !== 'debit') continue;
    if (!isExpense && t.type !== 'credit') continue;
    const key = t.category_id ? String(t.category_id) : `none-${t.category_name || 'Uncategorized'}`;
    if (!map[key]) {
      map[key] = {
        total: 0,
        count: 0,
        name: t.category_name || 'Uncategorized',
        color: t.category_accent_color || '#94A3B8',
        icon: t.category_icon || null,
      };
    }
    map[key].total += num(t.amount);
    map[key].count += 1;
  }

  let entries = Object.values(map).sort((a, b) => b.total - a.total);
  const grand = entries.reduce((s, e) => s + e.total, 0) || 1;

  if (entries.length > maxEntries) {
    const top = entries.slice(0, maxEntries - 1);
    const rest = entries.slice(maxEntries - 1);
    const otherTotal = rest.reduce((s, e) => s + e.total, 0);
    const otherCount = rest.reduce((s, e) => s + e.count, 0);
    top.push({ name: 'Other', color: '#CBD5E1', icon: 'ellipsis-horizontal-outline', total: otherTotal, count: otherCount });
    entries = top;
  }

  return entries.map((e) => ({ ...e, percent: (e.total / grand) * 100 }));
};

export const computeSubcategoryBreakdown = (transactions, range, limit = 6) => {
  const map = {};
  for (const t of transactions) {
    if (t.type !== 'debit' || !inRange(t.date, range)) continue;
    const key = t.subcategory_name || 'General';
    if (!map[key]) {
      map[key] = { total: 0, count: 0, name: key, color: t.category_accent_color || '#94A3B8' };
    }
    map[key].total += num(t.amount);
    map[key].count += 1;
  }
  let entries = Object.values(map).sort((a, b) => b.total - a.total);
  if (entries.length > limit) entries = entries.slice(0, limit);
  const grand = entries.reduce((s, e) => s + e.total, 0) || 1;
  return entries.map((e) => ({ ...e, percent: (e.total / grand) * 100 }));
};

export const computeAccountFlows = (transactions, accounts, range) => {
  const result = accounts.map((a) => ({
    id: a.id,
    name: a.name,
    icon: a.icon || 'wallet-outline',
    color: a.accent_color || '#0D9488',
    balance: num(a.balance),
    income: 0,
    expense: 0,
    count: 0,
  }));
  const byId = new Map(result.map((r) => [String(r.id), r]));
  for (const t of transactions) {
    if (!inRange(t.date, range)) continue;
    const amount = num(t.amount);
    if (t.type === 'debit') {
      const acc = byId.get(String(t.account_id));
      if (acc) {
        acc.expense += amount;
        acc.count += 1;
      }
    } else if (t.type === 'credit') {
      const acc = byId.get(String(t.account_id));
      if (acc) {
        acc.income += amount;
        acc.count += 1;
      }
    } else if (t.type === 'transfer') {
      const from = byId.get(String(t.account_id));
      const to = byId.get(String(t.to_account_id));
      if (from) from.expense += amount;
      if (to) to.income += amount;
    }
  }
  return result.filter((r) => r.income > 0 || r.expense > 0);
};

export const computeWeekdayBreakdown = (transactions, range) => {
  const totals = [0, 0, 0, 0, 0, 0, 0];
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const t of transactions) {
    if (t.type !== 'debit' || !inRange(t.date, range)) continue;
    const [y, m, d] = t.date.split('-').map(Number);
    if (!y) continue;
    const day = new Date(y, m - 1, d).getDay();
    totals[day] += num(t.amount);
    counts[day] += 1;
  }
  const max = Math.max(...totals, 1);
  return WEEKDAY_LABELS.map((label, i) => ({
    label,
    total: totals[i],
    count: counts[i],
    percent: (totals[i] / max) * 100,
  }));
};

export const computeTopTransactions = (transactions, type, range, limit = 5) =>
  transactions
    .filter((t) => t.type === type && inRange(t.date, range))
    .sort((a, b) => num(b.amount) - num(a.amount))
    .slice(0, limit);

export const computeBudgetUtilization = (categories, transactions, range, periodMonths) => {
  const spentByCat = {};
  for (const t of transactions) {
    if (t.type !== 'debit' || !inRange(t.date, range) || !t.category_id) continue;
    spentByCat[t.category_id] = (spentByCat[t.category_id] || 0) + num(t.amount);
  }
  const months = Math.max(1, periodMonths);
  return categories
    .filter((c) => c.type === 'expense' && num(c.monthly_budget) > 0)
    .map((c) => {
      const spent = spentByCat[c.id] || 0;
      const budget = num(c.monthly_budget);
      const monthly = spent / months;
      const percent = budget > 0 ? (monthly / budget) * 100 : 0;
      return {
        id: c.id,
        name: c.name,
        icon: c.icon || 'pricetag-outline',
        color: c.accent_color || '#0D9488',
        budget,
        spent,
        monthly,
        percent: Math.min(percent, 100),
      };
    })
    .sort((a, b) => b.percent - a.percent);
};

const niceCeil = (v) => {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  let nice = 10;
  if (n <= 1) nice = 1;
  else if (n <= 2) nice = 2;
  else if (n <= 2.5) nice = 2.5;
  else if (n <= 5) nice = 5;
  return nice * pow;
};

export const niceMax = niceCeil;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export const detectRecurring = (transactions, range) => {
  const debitTxns = transactions.filter((t) => t.type === 'debit' && inRange(t.date, range));
  const candidates = {};

  for (const t of debitTxns) {
    const amt = num(t.amount);
    const name = (t.category_name || t.subcategory_name || '').toLowerCase().trim();
    const key = name || `amt-${Math.round(amt * 100)}`;
    if (!candidates[key]) candidates[key] = [];
    candidates[key].push({ ...t, amt, day: new Date(t.date).getDay(), dateNum: new Date(t.date).getTime() });
  }

  const recurring = [];
  for (const [, txns] of Object.entries(candidates)) {
    if (txns.length < 2) continue;
    txns.sort((a, b) => a.dateNum - b.dateNum);
    const amounts = txns.map((t) => t.amt);
    const avg = amounts.reduce((s, v) => s + v, 0) / amounts.length;
    if (avg <= 0) continue;
    const withinTolerance = amounts.filter((a) => Math.abs(a - avg) / avg <= 0.05).length;
    const confidence = withinTolerance / amounts.length;
    if (confidence < 0.6) continue;

    const monthKeys = txns.map((t) => t.date.slice(0, 7));
    const uniqueMonths = [...new Set(monthKeys)];

    const dayCounts = {};
    for (const t of txns) { dayCounts[t.day] = (dayCounts[t.day] || 0) + 1; }
    const maxDayCount = Math.max(...Object.values(dayCounts), 0);
    const weekdayTxns = txns.filter((t) => t.day >= 1 && t.day <= 5).length;
    const weekendTxns = txns.filter((t) => t.day === 0 || t.day === 6).length;
    let pattern = 'monthly';
    if (txns.length >= 8 && weekdayTxns / txns.length > 0.8) pattern = 'weekly';
    else if (txns.length >= 4 && maxDayCount >= 2) pattern = 'bi-weekly';
    else if (uniqueMonths.length >= 2) pattern = 'monthly';

    const sample = txns[0];
    const daysBetweenTxns = [];
    for (let i = 1; i < txns.length; i++) {
      daysBetweenTxns.push(Math.round((txns[i].dateNum - txns[i - 1].dateNum) / 86400000));
    }
    const avgInterval = daysBetweenTxns.length ? daysBetweenTxns.reduce((s, v) => s + v, 0) / daysBetweenTxns.length : 30;

    recurring.push({
      amount: Math.round(avg * 100) / 100,
      months: uniqueMonths,
      category: sample.category_name || 'Unknown',
      icon: sample.category_icon || 'repeat-outline',
      confidence: Math.round(confidence * 100),
      pattern,
      avgIntervalDays: Math.round(avgInterval),
      occurrences: txns.length,
    });
  }
  return recurring.sort((a, b) => b.confidence - a.confidence || b.occurrences - a.occurrences);
};

export const computeTrendDirection = (values) => {
  if (values.length < 2) return { direction: 'flat', slope: 0, acceleration: 0 };
  const n = values.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumX2 += i * i;
  }
  const denom = n * sumX2 - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const meanY = sumY / n;
  const slopeNorm = meanY !== 0 ? slope / Math.abs(meanY) : 0;

  let acceleration = 0;
  if (n >= 3) {
    const half = Math.floor(n / 2);
    const firstHalf = values.slice(0, half);
    const secondHalf = values.slice(half);
    const avgFirst = firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length;
    const avgSecond = secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length;
    acceleration = avgFirst !== 0 ? (avgSecond - avgFirst) / Math.abs(avgFirst) : 0;
  }

  const direction = slopeNorm > 0.05 ? 'rising' : slopeNorm < -0.05 ? 'falling' : 'flat';
  return { direction, slope, slopeNorm, acceleration };
};

export const computeRollingAverage = (values, window = 3) => {
  if (!values.length) return [];
  const result = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - window + 1);
    const slice = values.slice(start, i + 1);
    result.push(slice.reduce((s, v) => s + v, 0) / slice.length);
  }
  return result;
};

export const computeWeekendWeekdaySplit = (transactions, range) => {
  let weekendExpense = 0, weekdayExpense = 0, weekendCount = 0, weekdayCount = 0;
  for (const t of transactions) {
    if (t.type !== 'debit' || !inRange(t.date, range)) continue;
    const [, m, d] = t.date.split('-').map(Number);
    const day = new Date(m - 1 + '-' + d + '-' + t.date.slice(0, 4)).getDay();
    const isWeekend = day === 0 || day === 6;
    if (isWeekend) { weekendExpense += num(t.amount); weekendCount++; }
    else { weekdayExpense += num(t.amount); weekdayCount++; }
  }
  return {
    weekendExpense, weekdayExpense, weekendCount, weekdayCount,
    weekendAvg: weekendCount ? weekendExpense / weekendCount : 0,
    weekdayAvg: weekdayCount ? weekdayExpense / weekdayCount : 0,
  };
};

export const computeCategoryConcentration = (categoryBreakdown) => {
  if (!categoryBreakdown.length) return { top1Percent: 0, top3Percent: 0, herfindahlIndex: 0, isConcentrated: false };
  const top1Percent = categoryBreakdown[0]?.percent || 0;
  const top3Percent = categoryBreakdown.slice(0, 3).reduce((s, c) => s + c.percent, 0);
  const hhi = categoryBreakdown.reduce((s, c) => s + Math.pow(c.percent, 2), 0);
  return { top1Percent, top3Percent, herfindahlIndex: hhi, isConcentrated: top1Percent > 50 };
};

export const detectSpendingVelocity = (trends) => {
  if (trends.length < 3) return { velocity: 0, isAccelerating: false, recentChange: 0 };
  const recent3 = trends.slice(-3).map((t) => t.expense);
  const prev3 = trends.slice(-6, -3).map((t) => t.expense);
  const recentAvg = recent3.reduce((s, v) => s + v, 0) / recent3.length;
  const prevAvg = prev3.length ? prev3.reduce((s, v) => s + v, 0) / prev3.length : recentAvg;
  const recentChange = prevAvg > 0 ? ((recentAvg - prevAvg) / prevAvg) * 100 : 0;
  const velocity = recent3.length >= 2 ? recent3[recent3.length - 1] - recent3[0] : 0;
  return { velocity, isAccelerating: recentChange > 15, recentChange };
};

export const computeIncomeDiversification = (transactions, range) => {
  const incomeByCategory = {};
  for (const t of transactions) {
    if (t.type !== 'credit' || !inRange(t.date, range)) continue;
    const cat = t.category_name || 'Other';
    incomeByCategory[cat] = (incomeByCategory[cat] || 0) + num(t.amount);
  }
  const entries = Object.entries(incomeByCategory).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0) || 1;
  const topSourcePercent = entries.length ? (entries[0][1] / total) * 100 : 0;
  return { sources: entries.length, topSourcePercent, topSource: entries[0]?.[0] || 'None', isDiversified: entries.length >= 3 && topSourcePercent < 70 };
};

const toneColorMap = {
  positive: '#059669',
  warning: '#D97706',
  neutral: '#0D9488',
};

export const analyzeFinances = ({ transactions, accounts, categories, range, period = 'all', currencySymbol = '' }) => {
  const scoped = transactions.filter((t) => inRange(t.date, range));
  const totals = computeTotals(scoped);
  const averages = computeAverages(scoped, range, range.end || '');
  const trends = computeMonthlySeries(scoped, range);
  const prevMonthKey = shiftMonthKey(trends[trends.length - 1]?.monthKey || '', -1);
  const curr = trends[trends.length - 1];
  const prev = trends.find((t) => t.monthKey === prevMonthKey);

  const expenseChange = curr && prev && prev.expense > 0
    ? ((curr.expense - prev.expense) / prev.expense) * 100
    : 0;
  const incomeChange = curr && prev && prev.income > 0
    ? ((curr.income - prev.income) / prev.income) * 100
    : 0;

  const categoriesBreakdown = computeCategoryBreakdown(scoped, 'expense', range, 8);
  const topCategory = categoriesBreakdown[0];
  const budgetUtil = computeBudgetUtilization(categories, scoped, range, getPeriodMonths(period, range, scoped));
  const overBudget = budgetUtil.filter((b) => b.percent >= 100);
  const recurring = detectRecurring(scoped, range);

  const monthlyIncomes = trends.filter((t) => t.income > 0).map((t) => t.income);
  const incomeStability = computeCV(monthlyIncomes);
  const incomeStable = monthlyIncomes.length >= 2 && incomeStability <= 0.35;

  const avgExpenseTxn = averages.avgExpenseTransaction || 1;
  const largestExpense = computeTopTransactions(scoped, 'debit', range, 1)[0];
  const largestIncome = computeTopTransactions(scoped, 'credit', range, 1)[0];
  const anomalies = [];

  if (largestExpense && largestExpense.amount > avgExpenseTxn * 4) {
    anomalies.push({
      icon: 'alert-circle-outline',
      title: 'Large single expense detected',
      message: `${largestExpense.category_name || 'Expense'} of ${formatMoney(largestExpense.amount, currencySymbol)} is ${Math.round(largestExpense.amount / avgExpenseTxn)}x your average transaction.`,
    });
  }
  if (largestIncome && averages.avgIncomeTransaction > 0 && largestIncome.amount > averages.avgIncomeTransaction * 4) {
    anomalies.push({
      icon: 'flash-outline',
      title: 'Unusual income spike',
      message: `${largestIncome.category_name || 'Income'} of ${formatMoney(largestIncome.amount, currencySymbol)} is notably higher than your typical credits.`,
    });
  }

  const peakDay = computeWeekdayBreakdown(scoped, range).sort((a, b) => b.total - a.total)[0];
  if (peakDay && peakDay.total > 0) {
    anomalies.push({
      icon: 'calendar-outline',
      title: `${peakDay.label} is your biggest spending day`,
      message: `You spend ${formatMoney(peakDay.total, currencySymbol)} on ${peakDay.label}s — ${Math.round((peakDay.total / (totals.expense || 1)) * 100)}% of period expenses.`,
    });
  }

  const weekendSplit = computeWeekendWeekdaySplit(scoped, range);
  if (weekendSplit.weekendCount >= 3 && weekendSplit.weekdayCount >= 3) {
    const weekendAvg = weekendSplit.weekendAvg;
    const weekdayAvg = weekendSplit.weekdayAvg;
    if (weekdayAvg > 0) {
      const ratio = weekendAvg / weekdayAvg;
      if (ratio > 1.5) {
        anomalies.push({
          icon: 'sunny-outline',
          title: 'Weekend spending is higher',
          message: `Your weekend average (${formatMoney(weekendAvg, currencySymbol)}) is ${Math.round((ratio - 1) * 100)}% above weekday spending (${formatMoney(weekdayAvg, currencySymbol)}).`,
        });
      } else if (ratio < 0.5) {
        anomalies.push({
          icon: 'briefcase-outline',
          title: 'Weekday spending dominates',
          message: `You spend ${Math.round((1 - ratio) * 100)}% more on weekdays. Most of your spending happens ${Math.round(weekendSplit.weekdayCount / (weekendSplit.weekdayCount + weekendSplit.weekendCount) * 100)}% on workdays.`,
        });
      }
    }
  }

  const spendingVelocity = detectSpendingVelocity(trends);
  if (spendingVelocity.isAccelerating && trends.length >= 3) {
    anomalies.push({
      icon: 'speedometer-outline',
      title: 'Spending is accelerating',
      message: `Expenses rose ${spendingVelocity.recentChange.toFixed(1)}% over the last 3 months. This pace may be unsustainable.`,
    });
  }
  if (spendingVelocity.isAccelerating && spendingVelocity.recentChange > 30 && trends.length >= 3) {
    anomalies.push({
      icon: 'warning-outline',
      title: 'Rapid spending increase',
      message: `A ${spendingVelocity.recentChange.toFixed(1)}% surge in spending suggests lifestyle creep. Review recent changes to stay on track.`,
    });
  }

  const trendInfo = computeTrendDirection(trends.map((t) => t.expense));
  if (trendInfo.direction === 'rising' && trends.length >= 4) {
    const firstHalf = trends.slice(0, Math.floor(trends.length / 2));
    const secondHalf = trends.slice(Math.floor(trends.length / 2));
    const firstAvg = firstHalf.reduce((s, t) => s + t.expense, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((s, t) => s + t.expense, 0) / secondHalf.length;
    if (firstAvg > 0) {
      const totalRise = ((secondAvg - firstAvg) / firstAvg) * 100;
      if (totalRise > 20) {
        anomalies.push({
          icon: 'trending-up-outline',
          title: 'Upward spending trend',
          message: `Spending has trended up ${totalRise.toFixed(1)}% over ${trends.length} months. Consider if this aligns with your goals.`,
        });
      }
    }
  }

  const concentration = computeCategoryConcentration(categoriesBreakdown);
  if (concentration.isConcentrated) {
    anomalies.push({
      icon: 'pie-chart-outline',
      title: 'High category concentration',
      message: `${topCategory?.name || 'Top category'} alone is ${concentration.top1Percent.toFixed(0)}% of spending. Diversifying could reduce risk.`,
    });
  }
  if (concentration.top1Percent > 35 && concentration.top1Percent <= 50) {
    anomalies.push({
      icon: 'alert-circle-outline',
      title: 'Category concentration',
      message: `Top 3 categories account for ${concentration.top3Percent.toFixed(0)}% of total spending.`,
    });
  }

  const incomeDivers = computeIncomeDiversification(scoped, range);
  if (!incomeDivers.isDiversified && incomeDivers.sources >= 1) {
    anomalies.push({
      icon: 'git-branch-outline',
      title: 'Income source concentration',
      message: `${incomeDivers.topSourcePercent.toFixed(0)}% of income comes from ${incomeDivers.topSource}. Consider diversifying income streams.`,
    });
  }

  const findings = [];
  findings.push({
    icon: 'pie-chart-outline',
    tone: 'positive',
    title: 'Savings rate',
    message: `You kept ${totals.savingsRate.toFixed(1)}% of your income this period (${formatMoney(totals.net, currencySymbol)} net of ${formatMoney(totals.income, currencySymbol)}).`,
  });
  if (topCategory) {
    findings.push({
      icon: topCategory.icon || 'pricetag-outline',
      tone: topCategory.percent > 35 ? 'warning' : 'neutral',
      title: `${topCategory.name} is your top expense`,
      message: `${topCategory.name} accounts for ${topCategory.percent.toFixed(1)}% of spending (${formatMoney(topCategory.total, currencySymbol)}).`,
    });
  }
  if (curr && prev) {
    const direction = expenseChange >= 0 ? 'up' : 'down';
    findings.push({
      icon: 'trending-up-outline',
      tone: expenseChange > 20 ? 'warning' : expenseChange < -10 ? 'positive' : 'neutral',
      title: `Expenses are ${expenseChange >= 0 ? 'rising' : 'falling'}`,
      message: `Monthly expenses moved ${direction} ${Math.abs(expenseChange).toFixed(1)}% compared to the previous month.`,
    });
  }
  if (monthlyIncomes.length >= 2) {
    findings.push({
      icon: incomeStable ? 'shield-checkmark-outline' : 'warning-outline',
      tone: incomeStable ? 'positive' : 'warning',
      title: incomeStable ? 'Income is stable' : 'Income fluctuates',
      message: incomeStable
        ? 'Your monthly income is consistent, which makes planning easier.'
        : `Your income varies by up to ${(incomeStability * 100).toFixed(0)}% month to month.`,
    });
  }
  if (averages.days > 0) {
    findings.push({
      icon: 'calendar-outline',
      tone: 'neutral',
      title: 'Average daily spend',
      message: `You spend an average of ${formatMoney(averages.avgDailyExpense, currencySymbol)} per day across ${averages.days} day(s).`,
    });
  }
  if (recurring.length) {
    findings.push({
      icon: 'repeat-outline',
      tone: 'neutral',
      title: `${recurring.length} recurring charge${recurring.length === 1 ? '' : 's'} found`,
      message: `Repeated ${formatMoney(recurring[0].amount, currencySymbol)} payments detected on ${recurring[0].category || 'a category'}.`,
    });
  }

  const recommendations = [];
  if (totals.savingsRate < 20) {
    const suggestedAmount = totals.income > 0 ? formatMoney(totals.income * 0.2, currencySymbol) : '';
    recommendations.push({
      icon: 'save-outline',
      title: 'Raise your savings rate',
      message: `Aim to save at least 20% of income. You're currently at ${totals.savingsRate.toFixed(1)}%.${suggestedAmount ? ` Try saving ${suggestedAmount}/month.` : ''} Automating a transfer right after payday helps.`,
    });
  }
  if (topCategory && topCategory.percent > 35) {
    recommendations.push({
      icon: 'shuffle-outline',
      title: `Rein in ${topCategory.name}`,
      message: `Over a third of spending goes to ${topCategory.name}. Setting a monthly budget here could curb overspending.`,
    });
  }
  if (overBudget.length) {
    recommendations.push({
      icon: 'speedometer-outline',
      title: 'Review overspent categories',
      message: `${overBudget.map((b) => b.name).join(', ')} exceeded their budgets. Consider trimming them or raising realistic limits.`,
    });
  }
  if (expenseChange > 20) {
    recommendations.push({
      icon: 'trending-up-outline',
      title: 'Watch rising expenses',
      message: `Spending climbed ${expenseChange.toFixed(1)}% month over month. Review recent large purchases for the cause.`,
    });
  }
  if (recurring.length) {
    const totalMonthly = recurring.reduce((s, r) => s + num(r.amount), 0);
    recommendations.push({
      icon: 'card-outline',
      title: 'Audit your subscriptions',
      message: `${recurring.length} recurring charge(s) total about ${formatMoney(totalMonthly, currencySymbol)}/month. Cancelling unused ones is easy savings.`,
    });
  }
  const budgetless = categories.filter((c) => c.type === 'expense' && num(c.monthly_budget) <= 0);
  if (budgetless.length) {
    recommendations.push({
      icon: 'pricetag-outline',
      title: 'Set category budgets',
      message: `${budgetless.length} expense categor${budgetless.length === 1 ? 'y' : 'ies'} have no budget. Budgets turn data into limits.`,
    });
  }

  const hasSavingsAccount = accounts.some((a) => (a.name || '').toLowerCase().includes('saving') || (a.type || '').toLowerCase().includes('savings'));
  if (!hasSavingsAccount && totals.savingsRate >= 20) {
    recommendations.push({
      icon: 'shield-checkmark-outline',
      title: 'Build an emergency fund',
      message: `Open a dedicated savings account. Aim for 3-6 months of expenses (${formatMoney(averages.avgDailyExpense * 90, currencySymbol)}).`,
    });
  }
  if (!hasSavingsAccount && totals.savingsRate < 20) {
    recommendations.push({
      icon: 'shield-outline',
      title: 'Start an emergency fund',
      message: `Even ${formatMoney(averages.avgDailyExpense * 30, currencySymbol)} in savings covers a month of expenses. Build from there.`,
    });
  }

  if (!incomeDivers.isDiversified && incomeDivers.sources >= 1) {
    recommendations.push({
      icon: 'git-branch-outline',
      title: 'Diversify income',
      message: `${incomeDivers.topSourcePercent.toFixed(0)}% of income comes from ${incomeDivers.topSource}. Exploring side income could reduce financial risk.`,
    });
  }

  if (spendingVelocity.isAccelerating && trends.length >= 3) {
    recommendations.push({
      icon: 'speedometer-outline',
      title: 'Slow spending momentum',
      message: `Spending is accelerating at ${spendingVelocity.recentChange.toFixed(1)}%. Set a weekly spending limit to regain control.`,
    });
  }

  const currentMonth = new Date().getMonth();
  const isHolidaySeason = currentMonth === 10 || currentMonth === 11;
  const isYearEnd = currentMonth === 11;
  if (isHolidaySeason) {
    recommendations.push({
      icon: 'gift-outline',
      title: 'Holiday spending ahead',
      message: `Set a holiday budget now. Holiday spending often exceeds 30% of monthly budgets. Plan gifts and gatherings in advance.`,
    });
  }
  if (isYearEnd && totals.savingsRate < 30) {
    recommendations.push({
      icon: 'calendar-outline',
      title: 'Year-end financial review',
      message: `Review your year. Max out retirement contributions if possible and check for unused flex spending.`,
    });
  }

  if (recurring.length >= 3) {
    const sortedRecurring = [...recurring].sort((a, b) => a.amount - b.amount);
    const smallest = sortedRecurring[0];
    if (smallest && smallest.amount > 0) {
      recommendations.push({
        icon: 'cut-outline',
        title: 'Cut smallest recurring cost',
        message: `Cancelling ${formatMoney(smallest.amount, currencySymbol)}/month on ${smallest.category} saves ${formatMoney(smallest.amount * 12, currencySymbol)}/year.`,
      });
    }
  }

  const clusterMonths = {};
  for (const r of recurring) {
    for (const m of r.months) {
      clusterMonths[m] = (clusterMonths[m] || 0) + 1;
    }
  }
  const clusterMonth = Object.entries(clusterMonths).sort((a, b) => b[1] - a[1])[0];
  if (clusterMonth && clusterMonth[1] >= 4) {
    recommendations.push({
      icon: 'calendar-outline',
      title: 'Batch bill payments',
      message: `${clusterMonth[1]} recurring charges hit in ${clusterMonth[0]}. Staggering them could smooth monthly cash flow.`,
    });
  }

  if (totals.savingsRate >= 30 && trends.length >= 3) {
    const avgMonthlySavings = totals.net / Math.max(1, trends.length);
    const annualProjection = avgMonthlySavings * 12;
    recommendations.push({
      icon: 'flag-outline',
      title: 'Set a savings goal',
      message: `At this rate you'll save ~${formatMoney(annualProjection, currencySymbol)}/year. Consider a specific goal to stay motivated.`,
    });
  }

  if (trends.length >= 6) {
    const recentMonths = trends.slice(-3).map((t) => t.expense);
    const olderMonths = trends.slice(-6, -3).map((t) => t.expense);
    const recentAvg = recentMonths.reduce((s, v) => s + v, 0) / recentMonths.length;
    const olderAvg = olderMonths.reduce((s, v) => s + v, 0) / olderMonths.length;
    if (olderAvg > 0 && recentAvg < olderAvg * 0.85) {
      const saved = olderAvg - recentAvg;
      recommendations.push({
        icon: 'trophy-outline',
        title: 'Nice spending reduction',
        message: `You've cut spending by ${formatMoney(saved, currencySymbol)}/month vs 3 months ago. Keep it up!`,
      });
    }
  }

  if (!recommendations.length) {
    recommendations.push({
      icon: 'sparkles-outline',
      title: 'Keep up the good work',
      message: 'Your finances look well balanced. Maintaining this pattern builds healthy savings over time.',
    });
  }

  let score = 50;
  const scoreBreakdown = [];

  const savingsContribution = clamp(totals.savingsRate * 1.25, 0, 25);
  score += savingsContribution;
  scoreBreakdown.push({ factor: 'Savings Rate', points: Math.round(savingsContribution), maxPoints: 25, detail: `${totals.savingsRate.toFixed(1)}% saved` });

  let budgetContribution;
  if (budgetUtil.length) {
    budgetContribution = overBudget.length === 0 ? 10 : Math.max(0, 10 - overBudget.length * 3);
  } else {
    budgetContribution = 2;
  }
  score += budgetContribution;
  scoreBreakdown.push({ factor: 'Budget Adherence', points: Math.round(budgetContribution), maxPoints: 10, detail: overBudget.length ? `${overBudget.length} over budget` : 'On track' });

  let expenseContribution;
  if (expenseChange <= 5) expenseContribution = 8;
  else if (expenseChange <= 15) expenseContribution = 4;
  else expenseContribution = -8;
  score += expenseContribution;
  scoreBreakdown.push({ factor: 'Expense Trend', points: Math.round(expenseContribution), maxPoints: 8, detail: `${expenseChange >= 0 ? '+' : ''}${expenseChange.toFixed(1)}% change` });

  const incomeContribution = incomeStable ? 7 : 0;
  score += incomeContribution;
  scoreBreakdown.push({ factor: 'Income Stability', points: Math.round(incomeContribution), maxPoints: 7, detail: incomeStable ? 'Stable' : 'Variable' });

  const recurringContribution = recurring.length <= 2 ? 3 : 0;
  score += recurringContribution;
  scoreBreakdown.push({ factor: 'Recurring Costs', points: Math.round(recurringContribution), maxPoints: 3, detail: `${recurring.length} recurring` });

  if (monthlyIncomes.length < 2) score = Math.min(score, 70);
  if (!scoped.length) score = 0;
  score = Math.round(clamp(score, 0, 100));

  const prevScore = prev ? (() => {
    const prevTotals = computeTotals(trends.filter((t) => t.monthKey === prevMonthKey));
    let ps = 50;
    const prevSavingsContribution = clamp(prevTotals.savingsRate * 1.25, 0, 25);
    ps += prevSavingsContribution;
    ps += prevTotals.savingsRate >= 20 ? 10 : 2;
    ps += expenseChange <= 5 ? 8 : expenseChange <= 15 ? 4 : -8;
    if (incomeStable) ps += 7;
    ps += recurring.length <= 2 ? 3 : 0;
    return Math.round(clamp(ps, 0, 100));
  })() : null;

  let scoreLabel = 'Needs Attention';
  if (score >= 80) scoreLabel = 'Excellent';
  else if (score >= 60) scoreLabel = 'Good';
  else if (score >= 40) scoreLabel = 'Fair';

  const scoreTrend = prevScore !== null ? score - prevScore : null;

  const summaryText = !scoped.length
    ? 'Add transactions to unlock your personalized financial analysis.'
    : `Based on ${scoped.length} transactions, your finances score ${score}/100 — ${scoreLabel.toLowerCase()}. Your net this period is ${formatMoney(totals.net, currencySymbol)}.${scoreTrend !== null ? ` That's ${scoreTrend >= 0 ? '+' : ''}${scoreTrend} from last month.` : ''}`;

  return {
    score,
    scoreLabel,
    scoreBreakdown,
    scoreTrend,
    prevScore,
    summaryText,
    totals,
    averages,
    topCategory,
    expenseChange,
    incomeChange,
    trends,
    overBudget,
    recurring,
    findings,
    recommendations,
    anomalies,
    weekendSplit,
    spendingVelocity,
    trendInfo,
    concentration,
    incomeDiversification: incomeDivers,
  };
};

const shiftMonthKey = (monthKey, delta) => {
  if (!monthKey) return '';
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const computeCV = (values) => {
  if (!values.length) return 1;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  if (!mean) return 1;
  const variance = values.reduce((s, v) => s + (v - mean) * (v - mean), 0) / values.length;
  return Math.sqrt(variance) / mean;
};

export const CHART_PALETTE = ['#0D9488', '#F59E0B', '#3B82F6', '#8B5CF6', '#EF4444', '#10B981', '#EC4899', '#6366F1', '#F97316', '#14B8A6'];
