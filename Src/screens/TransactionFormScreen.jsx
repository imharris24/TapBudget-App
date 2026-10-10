import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useMemo, useRef, useCallback } from 'react';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { Screen, TextField, PickerField, Button, ConfirmDialog, LoadingState } from '../components/ui';
import { getAccounts, getCategories, getCurrency, CURRENCIES, saveTransaction, updateTransaction, deleteTransaction as deleteTransactionDB, getTransactionById } from '../utils/database';
import { getTodayISO } from '../utils/dateUtils';

const TYPE_OPTIONS = [
  { value: 'debit', label: 'Debit', icon: 'arrow-down-circle', color: Colors.debit },
  { value: 'credit', label: 'Credit', icon: 'arrow-up-circle', color: Colors.credit },
  { value: 'transfer', label: 'Transfer', icon: 'swap-horizontal', color: Colors.primary },
];

const toISODate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Stored dates are 'YYYY-MM-DD'; parse as a *local* date so the picker never
// shifts a day across time zones.
const parseISODate = (value) => {
  if (!value) return undefined;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return new Date(value);
  return new Date(y, m - 1, d);
};

const TransactionFormScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const transactionId = params.id;
  const prefillType = params.type || 'debit';
  const isEdit = !!transactionId;

  const [formData, setFormData] = useState({
    type: prefillType,
    amount: '',
    accountId: null,
    toAccountId: null,
    categoryId: null,
    subcategoryId: null,
    note: '',
    date: getTodayISO(),
  });

  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [loading, setLoading] = useState(true);
  const [oldTransaction, setOldTransaction] = useState(null);

  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const scrollViewRef = useRef(null);

  const initialisedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      // First focus loads the full form (including the transaction being
      // edited); later focuses only refresh the account/category lists so a
      // newly created account shows up without clobbering in-progress input.
      const includeTransaction = !initialisedRef.current;
      initialisedRef.current = true;
      loadData({ includeTransaction });
    }, [])
  );

  const loadData = async ({ includeTransaction = true } = {}) => {
    try {
      const [accs, cats, currency, transaction] = await Promise.all([
        getAccounts(),
        getCategories(),
        getCurrency(),
        includeTransaction && isEdit ? getTransactionById(Number(transactionId)) : null,
      ]);
      const cur = CURRENCIES.find(c => c.code === currency);
      setCurrencySymbol(cur?.symbol || '');
      setAccounts(accs);
      setCategories(cats);
      if (transaction) {
        setOldTransaction(transaction);
        setFormData({
          type: transaction.type,
          amount: transaction.amount?.toString() || '',
          accountId: transaction.account_id,
          toAccountId: transaction.to_account_id || null,
          categoryId: transaction.category_id || null,
          subcategoryId: transaction.subcategory_id || null,
          note: transaction.note || '',
          date: transaction.date,
        });
      }
    } catch (error) {
      ConfirmDialog.alert('Error', 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  const typeCategories = useMemo(
    () => categories.filter(c => c.type === (formData.type === 'credit' ? 'income' : 'expense')),
    [categories, formData.type]
  );

  const selectedCategory = categories.find(c => c.id === formData.categoryId);

  const formatAmount = (amount) => `${currencySymbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  const accountLabel = (a) => `${a.name} · ${formatAmount(a.balance)}`;

  const accountOptions = useMemo(
    () => accounts.map(a => ({ label: accountLabel(a), value: a.id })),
    [accounts, currencySymbol]
  );

  const toAccountOptions = useMemo(
    () => accounts.filter(a => a.id !== formData.accountId).map(a => ({ label: accountLabel(a), value: a.id })),
    [accounts, formData.accountId, currencySymbol]
  );

  const categoryOptions = useMemo(
    () => typeCategories.map(c => ({
      label: c.subcategories?.length
        ? `${c.name} · ${c.subcategories.length} subcategor${c.subcategories.length === 1 ? 'y' : 'ies'}`
        : c.name,
      value: c.id,
    })),
    [typeCategories]
  );

  const subcategoryOptions = useMemo(
    () => (selectedCategory?.subcategories || []).map(s => ({ label: s.name, value: s.id })),
    [selectedCategory]
  );

  // Reverts the old transaction's effect on an account and applies the new one,
  // returning the projected balance. Used to warn before a balance goes negative.
  const getProjectedBalance = (account, oldTx, newData) => {
    let balance = Number(account.balance) || 0;
    const amount = Number(newData.amount) || 0;

    if (oldTx) {
      const isOldSource = oldTx.account_id === account.id;
      const isOldDest = oldTx.to_account_id === account.id;
      if (oldTx.type === 'debit' && isOldSource) balance += oldTx.amount;
      else if (oldTx.type === 'credit' && isOldSource) balance -= oldTx.amount;
      else if (oldTx.type === 'transfer' && isOldSource) balance += oldTx.amount;
      else if (oldTx.type === 'transfer' && isOldDest) balance -= oldTx.amount;
    }

    const isNewSource = newData.accountId === account.id;
    const isNewDest = newData.toAccountId === account.id;
    if (newData.type === 'debit' && isNewSource) balance -= amount;
    else if (newData.type === 'credit' && isNewSource) balance += amount;
    else if (newData.type === 'transfer' && isNewSource) balance -= amount;
    else if (newData.type === 'transfer' && isNewDest) balance += amount;

    return balance;
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.amount.trim()) {
      newErrors.amount = 'Amount is required';
    } else if (!/^\d+(\.\d{1,2})?$/.test(formData.amount.trim()) || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Enter a valid amount greater than 0';
    }

    if (!formData.accountId) {
      newErrors.account = 'Please select an account';
    }

    if (formData.type === 'transfer') {
      if (!formData.toAccountId) {
        newErrors.toAccount = 'Please select the destination account';
      } else if (formData.toAccountId === formData.accountId) {
        newErrors.toAccount = 'Destination must be different from the source account';
      }
    } else if (!formData.categoryId) {
      newErrors.category = 'Please select a category';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (accounts.length === 0) {
      const createAccount = await ConfirmDialog.confirm({
        title: 'No Accounts Yet',
        message: 'Create an account first so you can add transactions.',
        confirmLabel: 'Create Account',
      });
      if (createAccount) router.push('/AccountFormScreen');
      return;
    }

    if (!validate()) {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    setIsSaving(true);

    const data = {
      type: formData.type,
      amount: parseFloat(formData.amount),
      accountId: formData.accountId,
      toAccountId: formData.type === 'transfer' ? formData.toAccountId : null,
      categoryId: formData.type === 'transfer' ? null : formData.categoryId,
      subcategoryId: formData.type === 'transfer' ? null : formData.subcategoryId,
      note: formData.note.trim(),
      date: formData.date,
    };

    const performSave = async () => {
      try {
        if (isEdit) {
          await updateTransaction(Number(transactionId), data);
        } else {
          await saveTransaction(data);
        }
        await ConfirmDialog.alert(
          isEdit ? 'Transaction Updated' : 'Transaction Added',
          isEdit ? 'Your transaction has been updated successfully.' : 'Your transaction has been added successfully.'
        );
        router.back();
      } catch (error) {
        await ConfirmDialog.alert('Error', 'Failed to save transaction. Please try again.');
      } finally {
        setIsSaving(false);
      }
    };

    // Warn before pushing an account into a negative balance
    const sourceAccount = accounts.find(a => a.id === data.accountId);
    if (sourceAccount && (data.type === 'debit' || data.type === 'transfer')) {
      const projected = getProjectedBalance(sourceAccount, isEdit ? oldTransaction : null, data);
      if (projected < 0) {
        const signed = `${projected < 0 ? '-' : ''}${formatAmount(projected)}`;
        const proceed = await ConfirmDialog.confirm({
          title: 'Negative Balance',
          message: `This transaction will bring "${sourceAccount.name}" to ${signed} (negative). Do you want to continue?`,
          confirmLabel: 'Proceed',
        });
        if (!proceed) {
          setIsSaving(false);
          return;
        }
        await performSave();
        return;
      }
    }

    await performSave();
  };

  const handleDelete = async () => {
    const confirmed = await ConfirmDialog.confirmDestructive({
      title: 'Delete Transaction',
      message: 'Are you sure you want to delete this transaction? This action cannot be undone.',
      confirmLabel: 'Delete',
    });
    if (!confirmed) return;

    try {
      await deleteTransactionDB(Number(transactionId));
      router.back();
    } catch (error) {
      ConfirmDialog.alert('Error', 'Failed to delete transaction.');
    }
  };

  const setType = async (type) => {
    const isTransfer = type === 'transfer';
    const hasCategory = formData.categoryId && !isTransfer;

    const applyType = () => {
      let categoryId = formData.categoryId;
      let subcategoryId = formData.subcategoryId;

      if (isTransfer || (categoryId && selectedCategory && selectedCategory.type !== type)) {
        categoryId = null;
        subcategoryId = null;
      }

      setFormData({
        ...formData,
        type,
        toAccountId: isTransfer ? formData.toAccountId : null,
        categoryId,
        subcategoryId,
      });
    };

    if (hasCategory && formData.type !== type) {
      const proceed = await ConfirmDialog.confirm({
        title: 'Change Type',
        message: 'Switching type will clear the selected category. Continue?',
        confirmLabel: 'Continue',
      });
      if (!proceed) return;
    }

    applyType();
  };

  const screenTitle = isEdit ? 'Edit Transaction' : 'Add Transaction';

  if (loading) {
    return (
      <Screen
        title={screenTitle}
        showBackArrow
        onBackPress={() => router.back()}
        compact
        scroll={false}
      >
        <LoadingState />
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Screen
        title={screenTitle}
        showBackArrow
        onBackPress={() => router.back()}
        compact
        contentContainerStyle={styles.formContainer}
        scrollViewRef={scrollViewRef}
        footer={
          <Button
            label={isEdit ? 'Update Transaction' : 'Add Transaction'}
            onPress={handleSave}
            loading={isSaving}
            fullWidth
          />
        }
      >
        {/* Type selector — brand segmented control (kept RN as one block, H1) */}
        <View style={styles.fieldContainer}>
          <Text style={styles.fieldLabel}>TRANSACTION TYPE</Text>
          <View style={styles.typeSelector}>
            {TYPE_OPTIONS.map(option => {
              const active = formData.type === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.typeOption, active && { backgroundColor: option.color, borderColor: option.color }]}
                  onPress={() => setType(option.value)}
                  activeOpacity={0.7}
                >
                  <Ionicons name={option.icon} size={18} color={active ? '#FFFFFF' : option.color} />
                  <Text style={[styles.typeOptionText, active && styles.typeOptionTextActive]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Native field stack — every field below is a native component (H1) */}
        <View style={styles.fieldStack}>
          <TextField
            label="Amount"
            prefix={currencySymbol}
            textAlignment="right"
            keyboardType="decimal-pad"
            value={formData.amount}
            onChangeText={(text) => { const cleaned = text.replace(/[^0-9.]/g, ''); setFormData({ ...formData, amount: cleaned }); if (errors.amount) setErrors({ ...errors, amount: null }); }}
            placeholder="0.00"
            error={errors.amount}
            autoFocus={!isEdit}
          />

          <PickerField
            label="Date"
            mode="date"
            date={parseISODate(formData.date)}
            onDateChange={(nextDate) => setFormData({ ...formData, date: toISODate(nextDate) })}
          />

          <PickerField
            label={formData.type === 'transfer' ? 'From Account' : 'Account'}
            options={accountOptions}
            value={formData.accountId}
            onValueChange={(nextValue) => { setFormData({ ...formData, accountId: nextValue }); if (errors.account) setErrors({ ...errors, account: null }); }}
            error={errors.account}
            placeholder="Select an account"
          />

          {formData.type === 'transfer' && (
            <PickerField
              label="To Account"
              options={toAccountOptions}
              value={formData.toAccountId}
              onValueChange={(nextValue) => { setFormData({ ...formData, toAccountId: nextValue }); if (errors.toAccount) setErrors({ ...errors, toAccount: null }); }}
              error={errors.toAccount}
              placeholder="Select destination account"
            />
          )}

          {formData.type !== 'transfer' && (
            <PickerField
              label="Category"
              options={categoryOptions}
              value={formData.categoryId}
              onValueChange={(nextValue) => { setFormData({ ...formData, categoryId: nextValue, subcategoryId: null }); if (errors.category) setErrors({ ...errors, category: null }); }}
              error={errors.category}
              placeholder="Select a category"
            />
          )}

          {formData.type !== 'transfer' && selectedCategory && selectedCategory.subcategories && selectedCategory.subcategories.length > 0 && (
            <PickerField
              label="Subcategory (optional)"
              options={subcategoryOptions}
              value={formData.subcategoryId}
              onValueChange={(nextValue) => setFormData({ ...formData, subcategoryId: nextValue })}
              placeholder="Select a subcategory"
            />
          )}

          <TextField
            label="Note (optional)"
            value={formData.note}
            onChangeText={(text) => setFormData({ ...formData, note: text })}
            placeholder="Add a note..."
            multiline
            maxLength={500}
          />
        </View>

        {isEdit && (
          <View style={styles.actionsContainer}>
            <Button label="Delete Transaction" variant="destructive" fullWidth onPress={handleDelete} />
          </View>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  formContainer: {
    paddingTop: theme.spacing.xl,
  },
  fieldContainer: {
    marginBottom: theme.spacing.xl,
  },
  fieldLabel: {
    fontSize: theme.typography.fieldLabel.fontSize,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 1,
    marginBottom: theme.spacing.sm,
  },
  fieldStack: {
    gap: theme.spacing.lg,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: theme.spacing.sm + 2,
  },
  typeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.lg - 2,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    gap: theme.spacing.xs + 2,
  },
  typeOptionText: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  typeOptionTextActive: {
    color: '#FFFFFF',
  },
  actionsContainer: {
    marginTop: theme.spacing.xxl,
  },
});

export default TransactionFormScreen;
