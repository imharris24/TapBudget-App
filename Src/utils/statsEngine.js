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
  const buckets = {};
  for (const t of transactions) {
    if (t.type !== 'debit' || !inRange(t.date, range)) continue;
    const key = `${t.category_id || 0}|${Math.round(num(t.amount) * 100)}`;
    if (!buckets[key]) buckets[key] = [];
    buckets[key].push(t.date.slice(0, 7));
  }
  const recurring = [];
  for (const [key, months] of Object.entries(buckets)) {
    const unique = [...new Set(months)];
    if (unique.length >= 2) {
      const [catId, amt] = key.split('|');
      const sample = transactions.find((t) => t.category_id === Number(catId) && Math.round(num(t.amount) * 100) === Number(amt));
      recurring.push({ amount: amt / 100, months: unique, category: sample?.category_name || 'Unknown', icon: sample?.category_icon || 'repeat-outline' });
    }
  }
  return recurring.sort((a, b) => b.months.length - a.months.length);
};

const toneColor = {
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
    recommendations.push({
      icon: 'save-outline',
      title: 'Raise your savings rate',
      message: `Aim to save at least 20% of income. You're currently at ${totals.savingsRate.toFixed(1)}%. Automating a transfer right after payday helps.`,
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
  if (!recommendations.length) {
    recommendations.push({
      icon: 'sparkles-outline',
      title: 'Keep up the good work',
      message: 'Your finances look well balanced. Maintaining this pattern builds healthy savings over time.',
    });
  }

  let score = 50;
  score += clamp(totals.savingsRate * 1.25, 0, 25);
  if (budgetUtil.length) {
    score += overBudget.length === 0 ? 10 : Math.max(0, 10 - overBudget.length * 3);
  } else {
    score += 2;
  }
  score += expenseChange <= 5 ? 8 : expenseChange <= 15 ? 4 : -8;
  if (incomeStable) score += 7;
  score += recurring.length <= 2 ? 3 : 0;
  if (monthlyIncomes.length < 2) score = Math.min(score, 70);
  if (!scoped.length) score = 0;
  score = Math.round(clamp(score, 0, 100));

  let scoreLabel = 'Needs Attention';
  if (score >= 80) scoreLabel = 'Excellent';
  else if (score >= 60) scoreLabel = 'Good';
  else if (score >= 40) scoreLabel = 'Fair';

  const summaryText = !scoped.length
    ? 'Add transactions to unlock your personalized financial analysis.'
    : `Based on ${scoped.length} transactions, your finances score ${score}/100 — ${scoreLabel.toLowerCase()}. Your net this period is ${formatMoney(totals.net, currencySymbol)}.`;

  return {
    score,
    scoreLabel,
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
