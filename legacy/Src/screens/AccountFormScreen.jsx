import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  KeyboardAvoidingView, Platform, BackHandler,
} from 'react-native';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { Screen, TextField, PickerField, Button, ConfirmDialog, BottomSheet } from '../components/ui';
import ACCOUNT_TYPES from '../data/accountTypes.json';
import ACCENT_COLORS from '../data/accentColors.json';
import ACCOUNT_ICONS from '../data/accountIcons.json';
import { saveAccount, updateAccount, deleteAccount as deleteAccountDB } from '../utils/database';

/**
 * Searchable grid picker inside the native `BottomSheet` (`DESIGN.md` §5.12).
 * Used by the APPEARANCE section (accent color / icon), which stays React
 * Native end-to-end so the previews render next to native fields (H1).
 */
const GridPickerSheet = ({
  visible, title, options, selectedValue, onSelect, onClose, columns = 5, renderOption,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!visible) setSearchQuery('');
  }, [visible]);

  const filtered = searchQuery
    ? options.filter((option) => {
        const label = (option.label || option.name || (typeof option === 'string' ? option : '')).toLowerCase();
        return label.includes(searchQuery.toLowerCase());
      })
    : options;

  const itemWidth = `${100 / columns}%`;

  return (
    <BottomSheet
      visible={visible}
      onDismiss={() => { setSearchQuery(''); onClose(); }}
      title={title}
      snapPoints={['full']}
    >
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color={Colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search..."
          placeholderTextColor={Colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoFocus
          accessibilityLabel="Search options"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            style={styles.searchClear}
            hitSlop={13}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {filtered.map((option) => {
            const key = option.value || option.name || option;
            const isSelected = selectedValue === key;
            return (
              <TouchableOpacity
                key={key}
                style={[styles.gridItem, { width: itemWidth }, isSelected && styles.gridItemSelected]}
                onPress={() => { onSelect(option); onClose(); }}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={option.label || option.name || option}
              >
                {renderOption(option, isSelected)}
              </TouchableOpacity>
            );
          })}
        </View>
        {filtered.length === 0 && (
          <Text style={styles.gridEmptyText}>No results found</Text>
        )}
      </ScrollView>
    </BottomSheet>
  );
};

/** RN select row (APPEARANCE section): preview on the left, chevron on the right. */
const SelectRow = ({ label, onPress, error, children }) => (
  <View style={styles.fieldContainer}>
    <Text style={styles.fieldLabel}>{label.toUpperCase()}</Text>
    <TouchableOpacity
      style={[styles.selectInput, error && styles.selectInputError]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: false }}
    >
      {children}
      <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
    </TouchableOpacity>
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
  </View>
);

const AccountFormScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();

  let account = null;
  try {
    account = params.account ? JSON.parse(params.account) : null;
  } catch (e) {
    account = null;
  }

  const mode = params.mode || 'create';
  const isEdit = mode === 'edit';

  const [formData, setFormData] = useState({
    name: account?.name || '',
    accountNumber: account?.accountNumber || account?.account_number || '',
    balance: account?.balance?.toString() || '0',
    targetAmount: account?.targetAmount || account?.target_amount?.toString() || '',
    type: account?.type || 'Checking',
    accentColor: account?.accentColor || account?.accent_color || '#3B82F6',
    icon: account?.icon || 'wallet-outline',
  });

  const initialDataRef = useRef(formData);
  const hasChanges = JSON.stringify(formData) !== JSON.stringify(initialDataRef.current);

  const [showColorModal, setShowColorModal] = useState(false);
  const [showIconModal, setShowIconModal] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const typeOptions = ACCOUNT_TYPES.map((t) => ({ label: t, value: t }));
  const colorName = ACCENT_COLORS.find((c) => c.value === formData.accentColor)?.name || formData.accentColor;
  const iconLabel = ACCOUNT_ICONS.find((i) => i.name === formData.icon)?.label || formData.icon;

  const updateField = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: null }));
  }, []);

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Account name is required';
    } else if (!/^[a-zA-Z0-9\s\-'.&]{2,50}$/.test(formData.name.trim())) {
      newErrors.name = 'Name must be 2-50 characters (letters, numbers, spaces, & - \' .)';
    }

    if (!formData.balance.trim()) {
      newErrors.balance = 'Balance is required';
    } else if (!/^\d+(\.\d{1,2})?$/.test(formData.balance.trim())) {
      newErrors.balance = 'Enter a valid number (up to 2 decimal places)';
    }

    if (formData.targetAmount.trim() && !/^\d+(\.\d{1,2})?$/.test(formData.targetAmount.trim())) {
      newErrors.targetAmount = 'Enter a valid target amount';
    }

    if (!formData.type) {
      newErrors.type = 'Please select an account type';
    }

    if (!formData.accentColor) {
      newErrors.accentColor = 'Please select an accent color';
    }

    if (!formData.icon) {
      newErrors.icon = 'Please select an account icon';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || isSaving) return;

    setIsSaving(true);

    const accountData = {
      ...formData,
      name: formData.name.trim(),
      accountNumber: formData.accountNumber.trim(),
      balance: parseFloat(formData.balance) || 0,
      targetAmount: formData.targetAmount.trim() ? parseFloat(formData.targetAmount) : 0,
      bank: account?.bank || '',
      lastFour: account?.lastFour || account?.last_four || '0000',
    };

    try {
      if (isEdit && account?.id) {
        await updateAccount(account.id, accountData);
      } else {
        await saveAccount(accountData);
      }

      await ConfirmDialog.alert(
        isEdit ? 'Account Updated' : 'Account Created',
        isEdit ? 'Your account has been updated successfully.' : 'Your account has been created successfully.'
      );
      router.back();
    } catch (error) {
      await ConfirmDialog.alert('Error', 'Failed to save account. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = await ConfirmDialog.confirmDestructive({
      title: 'Delete Account',
      message: 'Are you sure you want to delete this account? This action cannot be undone.',
      confirmLabel: 'Delete',
    });
    if (!confirmed) return;

    try {
      if (account?.id) {
        await deleteAccountDB(account.id);
      }
      router.back();
    } catch (error) {
      ConfirmDialog.alert('Error', 'Failed to delete account.');
    }
  };

  const handleBack = useCallback(async () => {
    if (hasChanges) {
      const discard = await ConfirmDialog.confirmDestructive({
        title: 'Unsaved Changes',
        message: 'You have unsaved changes that will be lost.',
        confirmLabel: 'Discard',
        cancelLabel: 'Stay',
      });
      if (discard) router.back();
    } else {
      router.back();
    }
  }, [hasChanges, router]);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (hasChanges) {
        handleBack();
        return true;
      }
      return false;
    });
    return () => backHandler.remove();
  }, [hasChanges, handleBack]);

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Screen
        title={isEdit ? 'Edit Account' : 'Create Account'}
        showBackArrow
        onBackPress={handleBack}
        contentContainerStyle={styles.formContainer}
        footer={
          <Button
            label={isEdit ? 'Update Account' : 'Create Account'}
            onPress={handleSave}
            loading={isSaving}
            fullWidth
          />
        }
      >
        {/* DETAILS — native field stack: every row below is a native field (H1) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>DETAILS</Text>
          <View style={styles.sectionDivider} />
        </View>

        <View style={styles.fieldStack}>
          <TextField
            label="Account name"
            value={formData.name}
            onChangeText={(text) => updateField('name', text)}
            placeholder="e.g. Main Savings"
            error={errors.name}
            autoFocus={!isEdit}
          />

          <PickerField
            label="Account type"
            options={typeOptions}
            value={formData.type}
            onValueChange={(nextValue) => updateField('type', nextValue)}
            error={errors.type}
            placeholder="Select an account type"
          />

          <TextField
            label="Account number (optional)"
            value={formData.accountNumber}
            onChangeText={(text) => updateField('accountNumber', text)}
            placeholder="e.g. ****1234"
          />

          <TextField
            label="Current balance"
            value={formData.balance}
            onChangeText={(text) => updateField('balance', text)}
            placeholder="0.00"
            keyboardType="decimal-pad"
            textAlignment="right"
            error={errors.balance}
          />

          <TextField
            label="Target amount (optional)"
            value={formData.targetAmount}
            onChangeText={(text) => updateField('targetAmount', text)}
            placeholder="0.00"
            keyboardType="decimal-pad"
            textAlignment="right"
            error={errors.targetAmount}
            helper="Optional savings goal for this account."
          />
        </View>

        {/* APPEARANCE — RN section (color/icon previews + searchable grid sheets) */}
        <View style={[styles.sectionHeader, styles.sectionHeaderTop]}>
          <Text style={styles.sectionTitle}>APPEARANCE</Text>
          <View style={styles.sectionDivider} />
        </View>

        <View style={styles.appearanceStack}>
          <SelectRow label="Accent color" onPress={() => setShowColorModal(true)} error={errors.accentColor}>
            <View style={styles.previewRow}>
              <View style={[styles.colorPreviewDot, { backgroundColor: formData.accentColor }]} />
              <Text style={styles.selectInputText}>{colorName}</Text>
            </View>
          </SelectRow>

          <SelectRow label="Account icon" onPress={() => setShowIconModal(true)} error={errors.icon}>
            <View style={styles.previewRow}>
              <Ionicons
                name={formData.icon}
                size={22}
                color={formData.accentColor || Colors.textSecondary}
                style={styles.iconPreview}
              />
              <Text style={styles.selectInputText}>{iconLabel}</Text>
            </View>
          </SelectRow>
        </View>

        {isEdit && (
          <View style={styles.actionsContainer}>
            <Button
              label="Delete Account"
              variant="destructive"
              fullWidth
              onPress={handleDelete}
              disabled={isSaving}
            />
          </View>
        )}
      </Screen>

      <GridPickerSheet
        visible={showColorModal}
        title="Accent Color"
        options={ACCENT_COLORS}
        selectedValue={formData.accentColor}
        onSelect={(option) => updateField('accentColor', option.value)}
        onClose={() => setShowColorModal(false)}
        columns={7}
        renderOption={(option, isSelected) => (
          <View style={[styles.gridColorDot, { backgroundColor: option.value }, isSelected && styles.gridColorDotSelected]}>
            {isSelected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
          </View>
        )}
      />

      <GridPickerSheet
        visible={showIconModal}
        title="Account Icon"
        options={ACCOUNT_ICONS}
        selectedValue={formData.icon}
        onSelect={(option) => updateField('icon', option.name)}
        onClose={() => setShowIconModal(false)}
        columns={5}
        renderOption={(option, isSelected) => (
          <View style={[styles.gridIconItem, isSelected && styles.gridIconItemSelected]}>
            <Ionicons
              name={option.name}
              size={24}
              color={isSelected ? Colors.primary : (formData.accentColor || Colors.textSecondary)}
            />
          </View>
        )}
      />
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  sectionHeaderTop: {
    marginTop: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: theme.typography.fieldLabel.fontSize,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  sectionDivider: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
  },
  fieldStack: {
    gap: theme.spacing.lg,
  },
  appearanceStack: {
    gap: theme.spacing.xl,
  },
  fieldContainer: {
    marginBottom: 0,
  },
  fieldLabel: {
    fontSize: theme.typography.fieldLabel.fontSize,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 1,
    marginBottom: theme.spacing.sm,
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
  selectInputError: {
    borderColor: Colors.error,
    backgroundColor: '#FEF2F2',
  },
  selectInputText: {
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
    flex: 1,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  colorPreviewDot: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(12),
    marginRight: theme.spacing.sm + 2,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  iconPreview: {
    marginRight: theme.spacing.sm + 2,
  },
  actionsContainer: {
    marginTop: theme.spacing.xxl,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchIcon: {
    marginRight: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
  },
  searchClear: {
    padding: theme.spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: theme.spacing.sm,
  },
  gridItem: {
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
  },
  gridItemSelected: {
    backgroundColor: Colors.primary + '15',
  },
  gridEmptyText: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: theme.spacing.xxxl,
  },
  gridColorDot: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(18),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  gridColorDotSelected: {
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  gridIconItem: {
    width: rs(48),
    height: rs(48),
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  gridIconItemSelected: {
    backgroundColor: Colors.primary + '15',
    borderColor: Colors.primary,
  },
});

export default AccountFormScreen;
