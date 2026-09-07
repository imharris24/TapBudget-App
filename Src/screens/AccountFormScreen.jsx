import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Alert, Modal, Pressable, KeyboardAvoidingView, Platform, BackHandler,
} from 'react-native';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import PageHeader from '../components/PageHeader';
import ACCOUNT_TYPES from '../data/accountTypes.json';
import ACCENT_COLORS from '../data/accentColors.json';
import ACCOUNT_ICONS from '../data/accountIcons.json';
import { saveAccount, updateAccount, deleteAccount as deleteAccountDB } from '../utils/database';

const ERROR_LIGHT_BG = '#FEF2F2';

const InlineTooltip = ({ text }) => {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.tooltipWrapper}>
      <TouchableOpacity
        onPress={() => setVisible(!visible)}
        style={styles.infoIcon}
        accessibilityRole="button"
        accessibilityLabel="More information"
        accessibilityState={{ expanded: visible }}
      >
        <Ionicons name="information-circle-outline" size={18} color={Colors.textSecondary} />
      </TouchableOpacity>
      {visible && (
        <View style={styles.tooltip}>
          <Text style={styles.tooltipText}>{text}</Text>
        </View>
      )}
    </View>
  );
};

const SelectModal = ({
  visible, title, options, selectedValue, onSelect, onClose,
  renderOption, searchable, grid, gridColumns,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!visible) setSearchQuery('');
  }, [visible]);

  const filteredOptions = searchable && searchQuery
    ? options.filter((o) => {
        const label = (o.label || o.name || (typeof o === 'string' ? o : '')).toLowerCase();
        return label.includes(searchQuery.toLowerCase());
      })
    : options;

  const handleClose = () => {
    setSearchQuery('');
    onClose();
  };

  const handleSelect = (option) => {
    onSelect(option);
    setSearchQuery('');
    onClose();
  };

  const gridItemWidth = grid ? `${100 / (gridColumns || 5)}%` : undefined;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <Pressable style={styles.modalOverlay} onPress={handleClose}>
        <Pressable
          style={[styles.modalContent, { paddingBottom: insets.bottom + theme.spacing.lg }]}
          onPress={() => {}}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={handleClose} style={styles.modalCloseBtn} accessibilityLabel="Close">
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {searchable && (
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
                  accessibilityLabel="Clear search"
                >
                  <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          )}

          {grid ? (
            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalGridScroll}>
              <View style={styles.modalGrid}>
                {filteredOptions.map((option) => {
                  const key = option.value || option.name || option;
                  const isSelected = selectedValue === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      style={[
                        styles.modalGridItem,
                        { width: gridItemWidth },
                        isSelected && styles.modalGridItemSelected,
                      ]}
                      onPress={() => handleSelect(option)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                      accessibilityLabel={option.label || option.name || option}
                    >
                      {renderOption ? renderOption(option, selectedValue) : (
                        <Text style={[styles.modalGridText, isSelected && styles.modalOptionTextActive]}>
                          {option.label || option.name || option}
                        </Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              {filteredOptions.map((option, index) => {
                const key = option.value || option.name || option;
                const isSelected = selectedValue === key;
                return (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.modalOption,
                      index < filteredOptions.length - 1 && styles.modalOptionBorder,
                      isSelected && styles.modalOptionActive,
                    ]}
                    onPress={() => handleSelect(option)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                  >
                    {renderOption ? renderOption(option, selectedValue) : (
                      <Text style={[styles.modalOptionText, isSelected && styles.modalOptionTextActive]}>
                        {option.label || option.name || option}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
              {filteredOptions.length === 0 && (
                <View style={styles.modalEmptyState}>
                  <Text style={styles.modalEmptyText}>No results found</Text>
                </View>
              )}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const SelectField = ({ label, value, displayValue, onPress, renderPreview, accessibilityLabel }) => (
  <View style={styles.fieldContainer}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TouchableOpacity
      style={styles.selectInput}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ expanded: false }}
    >
      {renderPreview ? renderPreview(value) : (
        <Text style={[styles.selectInputText, !displayValue && styles.selectPlaceholder]}>
          {displayValue || 'Select...'}
        </Text>
      )}
      <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
    </TouchableOpacity>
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

  const [showTypeModal, setShowTypeModal] = useState(false);
  const [showColorModal, setShowColorModal] = useState(false);
  const [showIconModal, setShowIconModal] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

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

      Alert.alert(
        isEdit ? 'Account Updated' : 'Account Created',
        isEdit ? 'Your account has been updated successfully.' : 'Your account has been created successfully.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to save account. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete this account? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (account?.id) {
                await deleteAccountDB(account.id);
              }
              router.back();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete account.');
            }
          },
        },
      ]
    );
  };

  const handleBack = useCallback(() => {
    if (hasChanges) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes that will be lost.',
        [
          { text: 'Stay', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => router.back() },
        ]
      );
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
      <PageHeader
        title={isEdit ? 'Edit Account' : 'Create Account'}
        showBackArrow={true}
        onBackPress={handleBack}
      />

      <View style={styles.contentArea}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.formContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>DETAILS</Text>
              <View style={styles.sectionDivider} />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>ACCOUNT NAME</Text>
              <TextInput
                style={[styles.input, errors.name && styles.inputError]}
                value={formData.name}
                onChangeText={(text) => updateField('name', text)}
                placeholder="e.g. Main Savings"
                placeholderTextColor={Colors.textMuted}
                autoFocus={!isEdit}
                accessibilityLabel="Account name"
                accessibilityRole="text"
              />
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

            <SelectField
              label="ACCOUNT TYPE"
              value={formData.type}
              onPress={() => setShowTypeModal(true)}
              accessibilityLabel="Select account type"
              renderPreview={(val) => (
                <View style={styles.previewRow}>
                  <View style={styles.previewChip}>
                    <Text style={styles.previewChipText}>{val}</Text>
                  </View>
                </View>
              )}
            />

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>ACCOUNT NUMBER (OPTIONAL)</Text>
              <TextInput
                style={styles.input}
                value={formData.accountNumber}
                onChangeText={(text) => updateField('accountNumber', text)}
                placeholder="e.g. ****1234"
                placeholderTextColor={Colors.textMuted}
                keyboardType="default"
                accessibilityLabel="Account number"
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>CURRENT BALANCE</Text>
              <TextInput
                style={[styles.input, errors.balance && styles.inputError]}
                value={formData.balance}
                onChangeText={(text) => updateField('balance', text)}
                placeholder="0.00"
                placeholderTextColor={Colors.textMuted}
                keyboardType="decimal-pad"
                accessibilityLabel="Current balance"
              />
              {errors.balance && <Text style={styles.errorText}>{errors.balance}</Text>}
            </View>

            <View style={styles.fieldContainer}>
              <View style={styles.labelRow}>
                <Text style={styles.fieldLabel}>TARGET AMOUNT (OPTIONAL)</Text>
                <InlineTooltip text="Set a savings goal for this account. This is optional and helps you track your progress towards your financial goals." />
              </View>
              <TextInput
                style={[styles.input, errors.targetAmount && styles.inputError]}
                value={formData.targetAmount}
                onChangeText={(text) => updateField('targetAmount', text)}
                placeholder="0.00"
                placeholderTextColor={Colors.textMuted}
                keyboardType="decimal-pad"
                accessibilityLabel="Target amount"
              />
              {errors.targetAmount && <Text style={styles.errorText}>{errors.targetAmount}</Text>}
            </View>

            <View style={[styles.sectionHeader, styles.sectionHeaderTop]}>
              <Text style={styles.sectionTitle}>APPEARANCE</Text>
              <View style={styles.sectionDivider} />
            </View>

            <SelectField
              label="ACCENT COLOR"
              value={formData.accentColor}
              onPress={() => setShowColorModal(true)}
              accessibilityLabel="Select accent color"
              renderPreview={(val) => {
                const color = ACCENT_COLORS.find((c) => c.value === val);
                return (
                  <View style={styles.previewRow}>
                    <View style={[styles.colorPreviewDot, { backgroundColor: val }]} />
                    <Text style={styles.selectInputText}>{color?.name || val}</Text>
                  </View>
                );
              }}
            />

            <SelectField
              label="ACCOUNT ICON"
              value={formData.icon}
              onPress={() => setShowIconModal(true)}
              accessibilityLabel="Select account icon"
              renderPreview={(val) => {
                const icon = ACCOUNT_ICONS.find((i) => i.name === val);
                return (
                  <View style={styles.previewRow}>
                    <Ionicons name={val} size={22} color={formData.accentColor || Colors.textSecondary} style={styles.iconPreview} />
                    <Text style={styles.selectInputText}>{icon?.label || val}</Text>
                  </View>
                );
              }}
            />
          </View>
        </ScrollView>

        <View style={styles.actionsContainer}>
          {isEdit ? (
            <>
              <TouchableOpacity
                style={[styles.updateButton, isSaving && styles.buttonDisabled]}
                onPress={handleSave}
                activeOpacity={0.8}
                disabled={isSaving}
                accessibilityLabel="Update account"
                accessibilityRole="button"
                accessibilityState={{ disabled: isSaving, busy: isSaving }}
              >
                {isSaving ? (
                  <Ionicons name="hourglass" size={20} color="#FFFFFF" />
                ) : (
                  <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                )}
                <Text style={styles.updateButtonText}>{isSaving ? 'Updating...' : 'Update Account'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={handleDelete}
                activeOpacity={0.8}
                disabled={isSaving}
                accessibilityLabel="Delete account"
                accessibilityRole="button"
                accessibilityState={{ disabled: isSaving }}
              >
                <Ionicons name="trash-outline" size={20} color={Colors.errorDark} />
                <Text style={styles.deleteButtonText}>Delete Account</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.createButton, isSaving && styles.buttonDisabled]}
              onPress={handleSave}
              activeOpacity={0.8}
              disabled={isSaving}
              accessibilityLabel="Create account"
              accessibilityRole="button"
              accessibilityState={{ disabled: isSaving, busy: isSaving }}
            >
              {isSaving ? (
                <Ionicons name="hourglass" size={20} color="#FFFFFF" />
              ) : (
                <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              )}
              <Text style={styles.createButtonText}>{isSaving ? 'Creating...' : 'Create Account'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <SelectModal
        visible={showTypeModal}
        title="Select Account Type"
        options={ACCOUNT_TYPES.map((t) => ({ label: t, value: t }))}
        selectedValue={formData.type}
        onSelect={(option) => updateField('type', option.value)}
        onClose={() => setShowTypeModal(false)}
        searchable
        renderOption={(option, selected) => (
          <View style={styles.modalOptionRow}>
            <Text style={[styles.modalOptionText, selected === option.value && styles.modalOptionTextActive]}>
              {option.label}
            </Text>
            {selected === option.value && (
              <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
            )}
          </View>
        )}
      />

      <SelectModal
        visible={showColorModal}
        title="Select Accent Color"
        options={ACCENT_COLORS}
        selectedValue={formData.accentColor}
        onSelect={(option) => updateField('accentColor', option.value)}
        onClose={() => setShowColorModal(false)}
        searchable
        grid
        gridColumns={7}
        renderOption={(option, selected) => (
          <View style={[styles.gridColorDot, { backgroundColor: option.value }, selected === option.value && styles.gridColorDotSelected]}>
            {selected === option.value && (
              <Ionicons name="checkmark" size={14} color="#FFFFFF" />
            )}
          </View>
        )}
      />

      <SelectModal
        visible={showIconModal}
        title="Select Account Icon"
        options={ACCOUNT_ICONS}
        selectedValue={formData.icon}
        onSelect={(option) => updateField('icon', option.name)}
        onClose={() => setShowIconModal(false)}
        searchable
        grid
        gridColumns={5}
        renderOption={(option, selected) => (
          <View style={[styles.gridIconItem, selected === option.name && styles.gridIconItemSelected]}>
            <Ionicons
              name={option.name}
              size={24}
              color={selected === option.name ? Colors.primary : (formData.accentColor || Colors.textSecondary)}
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
  contentArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  formContainer: {
    padding: theme.spacing.xxl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  sectionHeaderTop: {
    marginTop: theme.spacing.lg,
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
  fieldContainer: {
    marginBottom: theme.spacing.xl,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldLabel: {
    fontSize: theme.typography.fieldLabel.fontSize,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 1,
    marginBottom: theme.spacing.sm,
  },
  infoIcon: {
    marginLeft: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  tooltipWrapper: {
    position: 'relative',
  },
  tooltip: {
    position: 'absolute',
    top: 28,
    left: -8,
    backgroundColor: Colors.textPrimary,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.md,
    maxWidth: rs(260),
    zIndex: 10,
    ...theme.shadow.md,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: theme.typography.caption.fontSize,
    lineHeight: rs(18),
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  inputError: {
    borderColor: Colors.error,
    backgroundColor: ERROR_LIGHT_BG,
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
  previewChip: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  previewChipText: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '600',
    color: Colors.primary,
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
    paddingHorizontal: theme.spacing.xxl,
    paddingBottom: theme.spacing.xxxl,
    paddingTop: theme.spacing.md,
    gap: theme.spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.borderLight,
  },
  createButton: {
    backgroundColor: Colors.primary,
    borderRadius: theme.radius.pill,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    ...theme.shadow.primary,
  },
  createButtonText: {
    fontSize: theme.typography.button.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  updateButton: {
    backgroundColor: Colors.primary,
    borderRadius: theme.radius.pill,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    ...theme.shadow.primary,
  },
  updateButtonText: {
    fontSize: theme.typography.button.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  deleteButton: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.pill,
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
    maxHeight: '70%',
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
  },
  modalCloseBtn: {
    padding: theme.spacing.xs,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: theme.radius.md,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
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
  modalGridScroll: {
    maxHeight: '60%',
  },
  modalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: theme.spacing.sm,
  },
  modalGridItem: {
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
  },
  modalGridItemSelected: {
    backgroundColor: Colors.primary + '15',
  },
  modalGridText: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textPrimary,
    textAlign: 'center',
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
  modalOptionText: {
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
    flex: 1,
  },
  modalOptionTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  modalEmptyState: {
    paddingVertical: theme.spacing.xxxl,
    alignItems: 'center',
  },
  modalEmptyText: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textMuted,
  },
});

export default AccountFormScreen;
