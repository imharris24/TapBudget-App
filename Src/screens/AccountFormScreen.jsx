import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';
import ACCOUNT_TYPES from '../data/accountTypes.json';
import ACCENT_COLORS from '../data/accentColors.json';
import ACCOUNT_ICONS from '../data/accountIcons.json';
import { saveAccount, updateAccount, deleteAccount as deleteAccountDB } from '../utils/database';

const SelectModal = ({ visible, title, options, selectedValue, onSelect, onClose, renderOption }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={styles.modalOverlay} onPress={onClose}>
      <Pressable style={styles.modalContent} onPress={() => {}}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
            <Ionicons name="close" size={24} color="#64748B" />
          </TouchableOpacity>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          {options.map((option, index) => (
            <TouchableOpacity
              key={option.value || option.name || option}
              style={[
                styles.modalOption,
                index < options.length - 1 && styles.modalOptionBorder,
                (selectedValue === (option.value || option.name || option)) && styles.modalOptionActive,
              ]}
              onPress={() => {
                onSelect(option);
                onClose();
              }}
            >
              {renderOption ? renderOption(option, selectedValue) : (
                <Text style={[
                  styles.modalOptionText,
                  (selectedValue === (option.value || option.name || option)) && styles.modalOptionTextActive,
                ]}>
                  {option.label || option.name || option}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Pressable>
    </Pressable>
  </Modal>
);

const SelectField = ({ label, value, displayValue, onPress, renderPreview }) => (
  <View style={styles.fieldContainer}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TouchableOpacity style={styles.selectInput} onPress={onPress} activeOpacity={0.7}>
      {renderPreview ? renderPreview(value) : (
        <Text style={[styles.selectInputText, !displayValue && styles.selectPlaceholder]}>
          {displayValue || 'Select...'}
        </Text>
      )}
      <Ionicons name="chevron-down" size={20} color="#94A3B8" />
    </TouchableOpacity>
  </View>
);

const AccountFormScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const account = params.account ? JSON.parse(params.account) : null;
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

  const [showTypeModal, setShowTypeModal] = useState(false);
  const [showColorModal, setShowColorModal] = useState(false);
  const [showIconModal, setShowIconModal] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Account name is required';
    } else if (!/^[a-zA-Z0-9\s\-'&.,]{2,50}$/.test(formData.name.trim())) {
      newErrors.name = 'Name must be 2-50 characters (letters, numbers, spaces, & - \' .)';
    }

    if (!formData.balance.trim()) {
      newErrors.balance = 'Balance is required';
    } else if (!/^-?\d+(\.\d{1,2})?$/.test(formData.balance.trim())) {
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
    if (!validate()) return;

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

  const selectedType = ACCOUNT_TYPES.find(t => t === formData.type);
  const selectedColor = ACCENT_COLORS.find(c => c.value === formData.accentColor);
  const selectedIcon = ACCOUNT_ICONS.find(i => i.name === formData.icon);

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <PageHeader
        title={isEdit ? 'Edit Account' : 'Create Account'}
        showBackArrow={true}
        onBackPress={() => router.back()}
      />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.formContainer}>
          <SelectField
            label="ACCOUNT TYPE"
            value={formData.type}
            onPress={() => setShowTypeModal(true)}
            renderPreview={(val) => (
              <View style={styles.previewRow}>
                <View style={styles.previewChip}>
                  <Text style={styles.previewChipText}>{val}</Text>
                </View>
              </View>
            )}
          />

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>ACCOUNT NAME</Text>
            <TextInput
              style={[styles.input, errors.name && styles.inputError]}
              value={formData.name}
              onChangeText={(text) => { setFormData({ ...formData, name: text }); if (errors.name) setErrors({ ...errors, name: null }); }}
              placeholder="e.g. Main Savings"
              placeholderTextColor="#94A3B8"
            />
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>ACCOUNT NUMBER (OPTIONAL)</Text>
            <TextInput
              style={styles.input}
              value={formData.accountNumber}
              onChangeText={(text) => setFormData({ ...formData, accountNumber: text })}
              placeholder="e.g. ****1234"
              placeholderTextColor="#94A3B8"
              keyboardType="default"
            />
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>CURRENT BALANCE</Text>
            <TextInput
              style={[styles.input, errors.balance && styles.inputError]}
              value={formData.balance}
              onChangeText={(text) => { setFormData({ ...formData, balance: text }); if (errors.balance) setErrors({ ...errors, balance: null }); }}
              placeholder="0.00"
              placeholderTextColor="#94A3B8"
              keyboardType="decimal-pad"
            />
            {errors.balance && <Text style={styles.errorText}>{errors.balance}</Text>}
          </View>

          <View style={styles.fieldContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>TARGET AMOUNT (OPTIONAL)</Text>
              <TouchableOpacity
                onPress={() => Alert.alert(
                  'Target Amount',
                  'Set a savings goal for this account. This is optional and helps you track your progress towards your financial goals.'
                )}
                style={styles.infoIcon}
              >
                <Ionicons name="information-circle-outline" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.input, errors.targetAmount && styles.inputError]}
              value={formData.targetAmount}
              onChangeText={(text) => { setFormData({ ...formData, targetAmount: text }); if (errors.targetAmount) setErrors({ ...errors, targetAmount: null }); }}
              placeholder="0.00"
              placeholderTextColor="#94A3B8"
              keyboardType="decimal-pad"
            />
            {errors.targetAmount && <Text style={styles.errorText}>{errors.targetAmount}</Text>}
          </View>

          <SelectField
            label="ACCENT COLOR"
            value={formData.accentColor}
            onPress={() => setShowColorModal(true)}
            renderPreview={(val) => {
              const color = ACCENT_COLORS.find(c => c.value === val);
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
            renderPreview={(val) => {
              const icon = ACCOUNT_ICONS.find(i => i.name === val);
              return (
                <View style={styles.previewRow}>
                  <Ionicons name={val} size={22} color={formData.accentColor || '#64748B'} style={styles.iconPreview} />
                  <Text style={styles.selectInputText}>{icon?.label || val}</Text>
                </View>
              );
            }}
          />
        </View>

        <View style={styles.actionsContainer}>
          {isEdit ? (
            <>
              <TouchableOpacity style={styles.updateButton} onPress={handleSave} activeOpacity={0.8}>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={styles.updateButtonText}>Update Account</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.8}>
                <Ionicons name="trash-outline" size={20} color="#DC2626" />
                <Text style={styles.deleteButtonText}>Delete Account</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={styles.createButton} onPress={handleSave} activeOpacity={0.8}>
              <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              <Text style={styles.createButtonText}>Create Account</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <SelectModal
        visible={showTypeModal}
        title="Select Account Type"
        options={ACCOUNT_TYPES.map(t => ({ label: t, value: t }))}
        selectedValue={formData.type}
        onSelect={(option) => setFormData({ ...formData, type: option.value })}
        onClose={() => setShowTypeModal(false)}
        renderOption={(option, selected) => (
          <View style={styles.modalOptionRow}>
            <Text style={[
              styles.modalOptionText,
              selected === option.value && styles.modalOptionTextActive,
            ]}>{option.label}</Text>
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
        onSelect={(option) => setFormData({ ...formData, accentColor: option.value })}
        onClose={() => setShowColorModal(false)}
        renderOption={(option, selected) => (
          <View style={styles.modalOptionRow}>
            <View style={[styles.colorDot, { backgroundColor: option.value }]} />
            <Text style={[
              styles.modalOptionText,
              selected === option.value && styles.modalOptionTextActive,
            ]}>{option.name}</Text>
            {selected === option.value && (
              <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
            )}
          </View>
        )}
      />

      <SelectModal
        visible={showIconModal}
        title="Select Account Icon"
        options={ACCOUNT_ICONS}
        selectedValue={formData.icon}
        onSelect={(option) => setFormData({ ...formData, icon: option.name })}
        onClose={() => setShowIconModal(false)}
        renderOption={(option, selected) => (
          <View style={styles.modalOptionRow}>
            <Ionicons name={option.name} size={24} color={formData.accentColor || '#64748B'} style={styles.modalIcon} />
            <Text style={[
              styles.modalOptionText,
              selected === option.name && styles.modalOptionTextActive,
            ]}>{option.label}</Text>
            {selected === option.name && (
              <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
            )}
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
  scrollView: {
    flex: 1,
  },
  formContainer: {
    padding: 24,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1,
    marginBottom: 8,
  },
  infoIcon: {
    marginLeft: 8,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    fontSize: 16,
    color: Colors.textPrimary,
    borderWidth: 1.5,
    borderColor: Colors.border,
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
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.border,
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
  previewChip: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  previewChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0D9488',
  },
  colorPreviewDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  iconPreview: {
    marginRight: 10,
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
    maxHeight: '70%',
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
  },
  modalCloseBtn: {
    padding: 4,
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
  modalOptionText: {
    fontSize: 16,
    color: '#1E293B',
    flex: 1,
  },
  modalOptionTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  modalIcon: {
    marginRight: 12,
  },
});

export default AccountFormScreen;
