import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useEffect, useMemo } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';
import { getAccounts, getCategories, getCurrency, CURRENCIES, saveTransaction, updateTransaction, deleteTransaction as deleteTransactionDB, getTransactionById } from '../utils/database';
import { getTodayISO, formatFullDate, getMonthLabel, getMonthKey, shiftMonth } from '../utils/dateUtils';

const TYPE_OPTIONS = [
  { value: 'debit', label: 'Debit', icon: 'arrow-down-circle', color: '#EF4444' },
  { value: 'credit', label: 'Credit', icon: 'arrow-up-circle', color: '#10B981' },
  { value: 'transfer', label: 'Transfer', icon: 'swap-horizontal', color: Colors.primary },
];

const SelectModal = ({ visible, title, options, selectedValue, onSelect, onClose, renderOption }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={styles.modalOverlay} onPress={onClose}>
      <Pressable style={styles.modalContent} onPress={() => {}}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle} numberOfLines={1} ellipsizeMode="tail">{title}</Text>
          <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
            <Ionicons name="close" size={24} color="#64748B" />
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

const DatePickerModal = ({ visible, value, onSelect, onClose }) => {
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
        <Pressable style={styles.modalContent} onPress={() => {}}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Date</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={24} color="#64748B" />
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
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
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
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [loading, setLoading] = useState(true);
  const [oldTransaction, setOldTransaction] = useState(null);

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showToAccountModal, setShowToAccountModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSubcategoryModal, setShowSubcategoryModal] = useState(false);
  const [showDateModal, setShowDateModal] = useState(false);
  const [errors, setErrors] = useState({});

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
      setCurrencySymbol(cur?.symbol || '$');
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

    if (!validate()) return;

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
            { text: 'Cancel', style: 'cancel' },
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

  if (loading) {
    return (
      <View style={styles.container}>
        <PageHeader title={isEdit ? 'Edit Transaction' : 'Add Transaction'} showBackArrow={true} onBackPress={() => router.back()} />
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
      />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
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
                onChangeText={(text) => { setFormData({ ...formData, amount: text }); if (errors.amount) setErrors({ ...errors, amount: null }); }}
                placeholder="0.00"
                placeholderTextColor="#CBD5E1"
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
                <Ionicons name="calendar-outline" size={20} color="#64748B" style={styles.fieldIcon} />
                <Text style={styles.selectInputText}>{formatFullDate(formData.date)}</Text>
              </View>
              <Ionicons name="chevron-down" size={20} color="#94A3B8" />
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
              <Ionicons name="chevron-down" size={20} color="#94A3B8" />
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
                <Ionicons name="chevron-down" size={20} color="#94A3B8" />
              </TouchableOpacity>
              {errors.toAccount && <Text style={styles.errorText}>{errors.toAccount}</Text>}
            </View>
          )}

          {/* Category */}
          {formData.type !== 'transfer' && (
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>CATEGORY</Text>
              <TouchableOpacity style={styles.selectInput} onPress={() => setShowCategoryModal(true)} activeOpacity={0.7}>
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
                <Ionicons name="chevron-down" size={20} color="#94A3B8" />
              </TouchableOpacity>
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
                <Ionicons name="chevron-down" size={20} color="#94A3B8" />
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
              placeholderTextColor="#94A3B8"
              multiline
            />
          </View>
        </View>

        <View style={styles.actionsContainer}>
          {isEdit ? (
            <>
              <TouchableOpacity style={styles.updateButton} onPress={handleSave} activeOpacity={0.8}>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={styles.updateButtonText}>Update Transaction</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.8}>
                <Ionicons name="trash-outline" size={20} color="#DC2626" />
                <Text style={styles.deleteButtonText}>Delete Transaction</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={styles.createButton} onPress={handleSave} activeOpacity={0.8}>
              <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              <Text style={styles.createButtonText}>Add Transaction</Text>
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
    padding: 24,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1,
    marginBottom: 8,
  },
  fieldIcon: {
    marginRight: 10,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    fontSize: 16,
    color: Colors.textPrimary,
    borderWidth: 1.5,
    borderColor: Colors.border,
    textAlignVertical: 'top',
    minHeight: 56,
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 6,
    marginLeft: 2,
  },
  selectInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectInputText: {
    fontSize: 16,
    color: '#1E293B',
    flex: 1,
  },
  selectPlaceholder: {
    color: '#94A3B8',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  previewAccountIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  previewAccountInfo: {
    flex: 1,
  },
  previewAccountBalance: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  previewCategoryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 16,
  },
  amountSymbol: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 32,
    fontWeight: '700',
    color: '#1E293B',
    paddingVertical: 14,
  },

  typeSelector: {
    flexDirection: 'row',
    gap: 10,
  },
  typeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    gap: 6,
  },
  typeOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  typeOptionTextActive: {
    color: '#FFFFFF',
  },

  actionsContainer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 12,
  },
  createButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
      },
      android: { elevation: 4 },
    }),
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  updateButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
      },
      android: { elevation: 4 },
    }),
  },
  updateButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  deleteButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#FECACA',
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#64748B',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    flexShrink: 1,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalEmpty: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    paddingVertical: 24,
  },
  modalOption: {
    paddingVertical: 14,
  },
  modalOptionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  modalOptionActive: {
    backgroundColor: '#F0FDFA',
    marginHorizontal: -12,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  modalOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalOptionInfo: {
    flex: 1,
  },
  modalOptionText: {
    fontSize: 16,
    color: '#1E293B',
    flex: 1,
  },
  modalOptionTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  modalOptionSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 1,
  },
  modalAccountIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  // Calendar
  calendarNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  calendarNavBtn: {
    padding: 8,
  },
  calendarNavLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  calendarWeekRow: {
    flexDirection: 'row',
  },
  calendarWeekDay: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    paddingVertical: 8,
  },
  calendarDay: {
    flex: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarDaySelected: {
    backgroundColor: Colors.primary,
    borderRadius: 22,
  },
  calendarDayText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1E293B',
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
    gap: 6,
    paddingVertical: 16,
    marginTop: 8,
  },
  calendarTodayText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
});

export default TransactionFormScreen;
