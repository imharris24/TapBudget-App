import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useEffect, useMemo, useRef } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import PageHeader from '../components/PageHeader';
import { getAccounts, getCategories, getCurrency, CURRENCIES, saveTransaction, updateTransaction, deleteTransaction as deleteTransactionDB, getTransactionById } from '../utils/database';
import { getTodayISO, formatFullDate, getMonthLabel, getMonthKey, shiftMonth } from '../utils/dateUtils';

const TYPE_OPTIONS = [
  { value: 'debit', label: 'Debit', icon: 'arrow-down-circle', color: Colors.debit },
  { value: 'credit', label: 'Credit', icon: 'arrow-up-circle', color: Colors.credit },
  { value: 'transfer', label: 'Transfer', icon: 'swap-horizontal', color: Colors.primary },
];

const SelectModal = ({ visible, title, options, selectedValue, onSelect, onClose, renderOption }) => {
  const insets = useSafeAreaInsets();
  return (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={styles.modalOverlay} onPress={onClose}>
      <Pressable style={[styles.modalContent, { paddingBottom: insets.bottom + theme.spacing.lg }]} onPress={() => {}}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle} numberOfLines={1} ellipsizeMode="tail">{title}</Text>
          <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
            <Ionicons name="close" size={24} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          {options.length === 0 && (
            <Text style={styles.modalEmpty}>No options available</Text>
          )}
          {options.map((option, index) => (
            <TouchableOpacity
              key={option.value ?? option.id ?? option}
              style={[
                styles.modalOption,
                index < options.length - 1 && styles.modalOptionBorder,
                (selectedValue === (option.value ?? option.id)) && styles.modalOptionActive,
              ]}
              onPress={() => {
                onSelect(option);
                onClose();
              }}
            >
              {renderOption ? renderOption(option, selectedValue) : (
                <Text style={[
                  styles.modalOptionText,
                  (selectedValue === (option.value ?? option.id)) && styles.modalOptionTextActive,
                ]}>
                  {option.label || option.name}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Pressable>
    </Pressable>
  </Modal>
  );
};

const DatePickerModal = ({ visible, value, onSelect, onClose }) => {
  const insets = useSafeAreaInsets();
  const [displayMonth, setDisplayMonth] = useState(getMonthKey(getTodayISO()));

  useEffect(() => {
    if (visible && value) setDisplayMonth(getMonthKey(value));
  }, [visible, value]);

  const todayISO = getTodayISO();
  const [y, m] = displayMonth.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1).getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const weeks = [];
  let cells = Array(firstDay).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const toISO = (day) => `${displayMonth}-${String(day).padStart(2, '0')}`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={[styles.modalContent, { paddingBottom: insets.bottom + theme.spacing.lg }]} onPress={() => {}}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Date</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.calendarNav}>
            <TouchableOpacity onPress={() => setDisplayMonth(shiftMonth(displayMonth, -1))} style={styles.calendarNavBtn} activeOpacity={0.7}>
              <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.calendarNavLabel}>{getMonthLabel(displayMonth)}</Text>
            <TouchableOpacity onPress={() => setDisplayMonth(shiftMonth(displayMonth, 1))} style={styles.calendarNavBtn} activeOpacity={0.7}>
              <Ionicons name="chevron-forward" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={styles.calendarWeekRow}>
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d, i) => (
              <Text key={i} style={styles.calendarWeekDay}>{d}</Text>
            ))}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} nestedScrollEnabled>
            {weeks.map((week, wi) => (
              <View key={wi} style={styles.calendarWeekRow}>
                {week.map((day, di) => {
                  if (day === null) return <View key={di} style={styles.calendarDay} />;
                  const dayISO = toISO(day);
                  const selected = dayISO === value;
                  const isToday = dayISO === todayISO;
                  return (
                    <TouchableOpacity
                      key={di}
                      style={[styles.calendarDay, selected && styles.calendarDaySelected]}
                      onPress={() => { onSelect(dayISO); onClose(); }}
                      activeOpacity={0.7}
                    >
                      <Text style={[
                        styles.calendarDayText,
                        selected && styles.calendarDayTextSelected,
                        isToday && !selected && styles.calendarDayTextToday,
                      ]}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </ScrollView>

          <TouchableOpacity
            style={styles.calendarTodayBtn}
            onPress={() => { onSelect(todayISO); onClose(); }}
            activeOpacity={0.7}
          >
            <Ionicons name="today-outline" size={16} color={Colors.primary} />
            <Text style={styles.calendarTodayText}>Today</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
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

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showToAccountModal, setShowToAccountModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSubcategoryModal, setShowSubcategoryModal] = useState(false);
  const [showDateModal, setShowDateModal] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const scrollViewRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [accs, cats, currency, transaction] = await Promise.all([
        getAccounts(),
        getCategories(),
        getCurrency(),
        isEdit ? getTransactionById(Number(transactionId)) : null,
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
      Alert.alert('Error', 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  const typeCategories = useMemo(
    () => categories.filter(c => c.type === (formData.type === 'credit' ? 'income' : 'expense')),
    [categories, formData.type]
  );

  const selectedAccount = accounts.find(a => a.id === formData.accountId);
  const selectedToAccount = accounts.find(a => a.id === formData.toAccountId);
  const selectedCategory = categories.find(c => c.id === formData.categoryId);
  const selectedSubcategory = selectedCategory?.subcategories?.find(s => s.id === formData.subcategoryId);

  const formatAmount = (amount) => `${currencySymbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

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
      Alert.alert(
        'No Accounts Yet',
        'Create an account first so you can add transactions.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Create Account', onPress: () => router.push('/screens/AccountFormScreen') },
        ]
      );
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
        Alert.alert(
          isEdit ? 'Transaction Updated' : 'Transaction Added',
          isEdit ? 'Your transaction has been updated successfully.' : 'Your transaction has been added successfully.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } catch (error) {
        Alert.alert('Error', 'Failed to save transaction. Please try again.');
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
        Alert.alert(
          'Negative Balance',
          `This transaction will bring "${sourceAccount.name}" to ${signed} (negative).\n\nDo you want to continue?`,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => setIsSaving(false) },
            { text: 'Proceed', onPress: performSave },
          ]
        );
        return;
      }
    }

    await performSave();
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTransactionDB(Number(transactionId));
              router.back();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete transaction.');
            }
          },
        },
      ]
    );
  };

  const setType = (type) => {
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
      Alert.alert(
        'Change Type',
        'Switching type will clear the selected category. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: applyType },
        ]
      );
      return;
    }

    applyType();
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <PageHeader title={isEdit ? 'Edit Transaction' : 'Add Transaction'} showBackArrow={true} onBackPress={() => router.back()} compact />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <PageHeader
        title={isEdit ? 'Edit Transaction' : 'Add Transaction'}
        showBackArrow={true}
        onBackPress={() => router.back()}
        compact
      />

      <ScrollView ref={scrollViewRef} style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={styles.formContainer}>
          {/* Type selector */}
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

          {/* Amount */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>AMOUNT</Text>
            <View style={[styles.amountInputWrap, errors.amount && styles.inputError]}>
              <Text style={styles.amountSymbol}>{currencySymbol}</Text>
              <TextInput
                style={styles.amountInput}
                value={formData.amount}
                onChangeText={(text) => { const cleaned = text.replace(/[^0-9.]/g, ''); setFormData({ ...formData, amount: cleaned }); if (errors.amount) setErrors({ ...errors, amount: null }); }}
                placeholder="0.00"
                placeholderTextColor={Colors.textDisabled}
                keyboardType="decimal-pad"
                autoFocus={!isEdit}
              />
            </View>
            {errors.amount && <Text style={styles.errorText}>{errors.amount}</Text>}
          </View>

          {/* Date */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>DATE</Text>
            <TouchableOpacity style={styles.selectInput} onPress={() => setShowDateModal(true)} activeOpacity={0.7}>
              <View style={styles.previewRow}>
                <Ionicons name="calendar-outline" size={20} color={Colors.textSecondary} style={styles.fieldIcon} />
                <Text style={styles.selectInputText}>{formatFullDate(formData.date)}</Text>
              </View>
              <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Account */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>{formData.type === 'transfer' ? 'FROM ACCOUNT' : 'ACCOUNT'}</Text>
            <TouchableOpacity style={[styles.selectInput, errors.account && styles.inputError]} onPress={() => setShowAccountModal(true)} activeOpacity={0.7}>
              <View style={styles.previewRow}>
                {selectedAccount ? (
                  <>
                    <View style={[styles.previewAccountIcon, { backgroundColor: selectedAccount.accent_color || '#0D9488' }]}>
                      <Ionicons name={selectedAccount.icon || 'wallet-outline'} size={16} color="#FFFFFF" />
                    </View>
                    <View style={styles.previewAccountInfo}>
                      <Text style={styles.selectInputText} numberOfLines={1} ellipsizeMode="tail">{selectedAccount.name}</Text>
                      <Text style={styles.previewAccountBalance}>Balance: {formatAmount(selectedAccount.balance)}</Text>
                    </View>
                  </>
                ) : (
                  <Text style={[styles.selectInputText, styles.selectPlaceholder]}>Select an account</Text>
                )}
              </View>
              <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
            {errors.account && <Text style={styles.errorText}>{errors.account}</Text>}
          </View>

          {/* To account for transfer */}
          {formData.type === 'transfer' && (
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>TO ACCOUNT</Text>
              <TouchableOpacity style={[styles.selectInput, errors.toAccount && styles.inputError]} onPress={() => setShowToAccountModal(true)} activeOpacity={0.7}>
                <View style={styles.previewRow}>
                  {selectedToAccount ? (
                    <>
                      <View style={[styles.previewAccountIcon, { backgroundColor: selectedToAccount.accent_color || '#0D9488' }]}>
                        <Ionicons name={selectedToAccount.icon || 'wallet-outline'} size={16} color="#FFFFFF" />
                      </View>
                      <View style={styles.previewAccountInfo}>
                        <Text style={styles.selectInputText} numberOfLines={1} ellipsizeMode="tail">{selectedToAccount.name}</Text>
                        <Text style={styles.previewAccountBalance}>Balance: {formatAmount(selectedToAccount.balance)}</Text>
                      </View>
                    </>
                  ) : (
                    <Text style={[styles.selectInputText, styles.selectPlaceholder]}>Select destination account</Text>
                  )}
                </View>
                <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
              </TouchableOpacity>
              {errors.toAccount && <Text style={styles.errorText}>{errors.toAccount}</Text>}
            </View>
          )}

          {/* Category */}
          {formData.type !== 'transfer' && (
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>CATEGORY</Text>
              <TouchableOpacity style={[styles.selectInput, errors.category && styles.inputError]} onPress={() => setShowCategoryModal(true)} activeOpacity={0.7}>
                <View style={styles.previewRow}>
                  {selectedCategory ? (
                    <>
                      <View style={[styles.previewCategoryIcon, { backgroundColor: selectedCategory.accent_color || '#0D9488' }]}>
                        <Ionicons name={selectedCategory.icon || 'pricetag-outline'} size={16} color="#FFFFFF" />
                      </View>
                      <Text style={styles.selectInputText} numberOfLines={1} ellipsizeMode="tail">{selectedCategory.name}</Text>
                    </>
                  ) : (
                    <Text style={[styles.selectInputText, styles.selectPlaceholder]}>Select a category</Text>
                  )}
                </View>
                <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
              </TouchableOpacity>
              {errors.category && <Text style={styles.errorText}>{errors.category}</Text>}
            </View>
          )}

          {/* Subcategory */}
          {formData.type !== 'transfer' && selectedCategory && selectedCategory.subcategories && selectedCategory.subcategories.length > 0 && (
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>SUBCATEGORY (OPTIONAL)</Text>
              <TouchableOpacity style={styles.selectInput} onPress={() => setShowSubcategoryModal(true)} activeOpacity={0.7}>
                <View style={styles.previewRow}>
                  {selectedSubcategory ? (
                    <>
                      <View style={[styles.previewCategoryIcon, { backgroundColor: selectedCategory.accent_color || '#0D9488' }]}>
                        <Ionicons name={selectedSubcategory.icon || 'ellipsis-horizontal-outline'} size={16} color="#FFFFFF" />
                      </View>
                      <Text style={styles.selectInputText} numberOfLines={1} ellipsizeMode="tail">{selectedSubcategory.name}</Text>
                    </>
                  ) : (
                    <Text style={[styles.selectInputText, styles.selectPlaceholder]}>Select a subcategory</Text>
                  )}
                </View>
                <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
          )}

          {/* Note */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>NOTE (OPTIONAL)</Text>
            <TextInput
              style={styles.input}
              value={formData.note}
              onChangeText={(text) => setFormData({ ...formData, note: text })}
              placeholder="Add a note..."
              placeholderTextColor={Colors.textMuted}
              multiline
              maxLength={500}
            />
          </View>
        </View>

        <View style={styles.actionsContainer}>
          {isEdit ? (
            <>
              <TouchableOpacity style={[styles.saveButton, isSaving && styles.saveButtonDisabled]} onPress={handleSave} activeOpacity={0.8} disabled={isSaving}>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={styles.saveButtonText}>Update Transaction</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.8}>
                <Ionicons name="trash-outline" size={20} color={Colors.errorDark} />
                <Text style={styles.deleteButtonText}>Delete Transaction</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={[styles.saveButton, isSaving && styles.saveButtonDisabled]} onPress={handleSave} activeOpacity={0.8} disabled={isSaving}>
              <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              <Text style={styles.saveButtonText}>{isSaving ? 'Saving...' : 'Add Transaction'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <SelectModal
        visible={showAccountModal}
        title={formData.type === 'transfer' ? 'Select From Account' : 'Select Account'}
        options={accounts}
        selectedValue={formData.accountId}
        onSelect={(option) => { setFormData({ ...formData, accountId: option.id }); if (errors.account) setErrors({ ...errors, account: null }); }}
        onClose={() => setShowAccountModal(false)}
        renderOption={(option, selected) => (
          <View style={styles.modalOptionRow}>
            <View style={[styles.modalAccountIcon, { backgroundColor: option.accent_color || '#0D9488' }]}>
              <Ionicons name={option.icon || 'wallet-outline'} size={20} color="#FFFFFF" />
            </View>
            <View style={styles.modalOptionInfo}>
              <Text style={[styles.modalOptionText, selected === option.id && styles.modalOptionTextActive]} numberOfLines={1}>{option.name}</Text>
              <Text style={styles.modalOptionSub}>{formatAmount(option.balance)}</Text>
            </View>
            {selected === option.id && <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />}
          </View>
        )}
      />

      <SelectModal
        visible={showToAccountModal}
        title="Select Destination Account"
        options={accounts.filter(a => a.id !== formData.accountId)}
        selectedValue={formData.toAccountId}
        onSelect={(option) => { setFormData({ ...formData, toAccountId: option.id }); if (errors.toAccount) setErrors({ ...errors, toAccount: null }); }}
        onClose={() => setShowToAccountModal(false)}
        renderOption={(option, selected) => (
          <View style={styles.modalOptionRow}>
            <View style={[styles.modalAccountIcon, { backgroundColor: option.accent_color || '#0D9488' }]}>
              <Ionicons name={option.icon || 'wallet-outline'} size={20} color="#FFFFFF" />
            </View>
            <View style={styles.modalOptionInfo}>
              <Text style={[styles.modalOptionText, selected === option.id && styles.modalOptionTextActive]} numberOfLines={1}>{option.name}</Text>
              <Text style={styles.modalOptionSub}>{formatAmount(option.balance)}</Text>
            </View>
            {selected === option.id && <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />}
          </View>
        )}
      />

      <SelectModal
        visible={showCategoryModal}
        title="Select Category"
        options={typeCategories}
        selectedValue={formData.categoryId}
        onSelect={(option) => setFormData({ ...formData, categoryId: option.id, subcategoryId: null })}
        onClose={() => setShowCategoryModal(false)}
        renderOption={(option, selected) => (
          <View style={styles.modalOptionRow}>
            <View style={[styles.modalAccountIcon, { backgroundColor: option.accent_color || '#0D9488' }]}>
              <Ionicons name={option.icon || 'pricetag-outline'} size={20} color="#FFFFFF" />
            </View>
            <View style={styles.modalOptionInfo}>
              <Text style={[styles.modalOptionText, selected === option.id && styles.modalOptionTextActive]} numberOfLines={1}>{option.name}</Text>
              {option.subcategories && option.subcategories.length > 0 && (
                <Text style={styles.modalOptionSub}>{option.subcategories.length} subcategor{option.subcategories.length === 1 ? 'y' : 'ies'}</Text>
              )}
            </View>
            {selected === option.id && <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />}
          </View>
        )}
      />

      <SelectModal
        visible={showSubcategoryModal}
        title="Select Subcategory"
        options={selectedCategory?.subcategories || []}
        selectedValue={formData.subcategoryId}
        onSelect={(option) => setFormData({ ...formData, subcategoryId: option.id })}
        onClose={() => setShowSubcategoryModal(false)}
        renderOption={(option, selected) => (
          <View style={styles.modalOptionRow}>
            <View style={[styles.modalAccountIcon, { backgroundColor: selectedCategory?.accent_color || '#0D9488' }]}>
              <Ionicons name={option.icon || 'ellipsis-horizontal-outline'} size={20} color="#FFFFFF" />
            </View>
            <View style={styles.modalOptionInfo}>
              <Text style={[styles.modalOptionText, selected === option.id && styles.modalOptionTextActive]} numberOfLines={1}>{option.name}</Text>
            </View>
            {selected === option.id && <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />}
          </View>
        )}
      />

      <DatePickerModal
        visible={showDateModal}
        value={formData.date}
        onSelect={(date) => setFormData({ ...formData, date })}
        onClose={() => setShowDateModal(false)}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  formContainer: {
    padding: theme.spacing.xxl,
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
  fieldIcon: {
    marginRight: theme.spacing.sm + 2,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
    borderWidth: 1.5,
    borderColor: Colors.border,
    textAlignVertical: 'top',
    minHeight: rs(56),
  },
  inputError: {
    borderColor: Colors.error,
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    fontSize: theme.typography.caption.fontSize - 1,
    color: Colors.error,
    marginTop: theme.spacing.xs + 2,
    marginLeft: theme.spacing.xxs,
  },
  selectInput: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: rs(56),
  },
  selectInputText: {
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
    flex: 1,
  },
  selectPlaceholder: {
    color: Colors.textMuted,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  previewAccountIcon: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.sm + 2,
  },
  previewAccountInfo: {
    flex: 1,
  },
  previewAccountBalance: {
    fontSize: theme.typography.label.fontSize,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  previewCategoryIcon: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.sm + 2,
  },

  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: theme.spacing.lg,
  },
  amountSymbol: {
    fontSize: theme.typography.heading.fontSize + 10,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginRight: theme.spacing.sm,
  },
  amountInput: {
    flex: 1,
    fontSize: theme.typography.display.fontSize - 2,
    fontWeight: '700',
    color: Colors.textPrimary,
    paddingVertical: theme.spacing.lg - 2,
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
    paddingHorizontal: theme.spacing.xxl,
    paddingBottom: theme.spacing.xxxl,
    gap: theme.spacing.md,
  },
  saveButton: {
    backgroundColor: Colors.primary,
    borderRadius: theme.radius.pill,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    ...theme.shadow.primary,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: theme.typography.button.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  deleteButton: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    borderWidth: 1.5,
    borderColor: '#FECACA',
  },
  deleteButtonText: {
    fontSize: theme.typography.button.fontSize,
    fontWeight: '600',
    color: Colors.errorDark,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: theme.radius.xxl + 4,
    borderTopRightRadius: theme.radius.xxl + 4,
    paddingHorizontal: theme.spacing.xxl,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  modalTitle: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  modalCloseBtn: {
    padding: theme.spacing.xs,
  },
  modalEmpty: {
    fontSize: theme.typography.caption.fontSize + 1,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: theme.spacing.xxl,
  },
  modalOption: {
    paddingVertical: theme.spacing.lg - 2,
  },
  modalOptionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.background,
  },
  modalOptionActive: {
    backgroundColor: '#F0FDFA',
    marginHorizontal: -theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.sm + 2,
  },
  modalOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalOptionInfo: {
    flex: 1,
  },
  modalOptionText: {
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
    flex: 1,
  },
  modalOptionTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  modalOptionSub: {
    fontSize: theme.typography.label.fontSize,
    color: Colors.textMuted,
    marginTop: 1,
  },
  modalAccountIcon: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(18),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },

  // Calendar
  calendarNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.lg,
  },
  calendarNavBtn: {
    padding: theme.spacing.sm,
  },
  calendarNavLabel: {
    fontSize: theme.typography.subheading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  calendarWeekRow: {
    flexDirection: 'row',
  },
  calendarWeekDay: {
    flex: 1,
    textAlign: 'center',
    fontSize: theme.typography.label.fontSize,
    fontWeight: '700',
    color: Colors.textMuted,
    paddingVertical: theme.spacing.sm,
  },
  calendarDay: {
    flex: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarDaySelected: {
    backgroundColor: Colors.primary,
    borderRadius: rs(22),
  },
  calendarDayText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  calendarDayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  calendarDayTextToday: {
    color: Colors.primary,
    fontWeight: '700',
  },
  calendarTodayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs + 2,
    paddingVertical: theme.spacing.lg,
    marginTop: theme.spacing.sm,
  },
  calendarTodayText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: Colors.primary,
  },
});

export default TransactionFormScreen;
