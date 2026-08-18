import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useRef } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import PageHeader from '../components/PageHeader';
import CATEGORY_ICONS from '../data/categoryIcons.json';
import ACCENT_COLORS from '../data/accentColors.json';
import { addCategory, updateCategory, deleteCategory as deleteCategoryStore } from '../data/categoriesStore';

const SelectModal = ({ visible, title, options, selectedValue, onSelect, onClose, renderOption }) => {
  const insets = useSafeAreaInsets();
  return (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={styles.modalOverlay} onPress={onClose}>
      <Pressable style={[styles.modalContent, { paddingBottom: insets.bottom + theme.spacing.lg }]} onPress={() => {}}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle} numberOfLines={1} ellipsizeMode="tail">{title}</Text>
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
};

const SubcategoryModal = ({ visible, subcategory, onSave, onClose }) => {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(subcategory?.name || '');
  const [icon, setIcon] = useState(subcategory?.icon || 'ellipsis-horizontal-outline');
  const [budget, setBudget] = useState(subcategory?.monthly_budget?.toString() || '');
  const [showIconPicker, setShowIconPicker] = useState(false);

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Subcategory name is required');
      return;
    }
    onSave({
      name: name.trim(),
      icon,
      monthly_budget: budget.trim() ? parseFloat(budget) : 0,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={[styles.modalContent, { paddingBottom: insets.bottom + theme.spacing.lg }]} onPress={() => {}}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{subcategory ? 'Edit Subcategory' : 'Add Subcategory'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} style={styles.subFormScroll}>
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>NAME</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Groceries"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>MONTHLY BUDGET (OPTIONAL)</Text>
              <TextInput
                style={styles.input}
                value={budget}
                onChangeText={setBudget}
                placeholder="0"
                placeholderTextColor="#94A3B8"
                keyboardType="decimal-pad"
              />
            </View>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setShowIconPicker(true)}
              activeOpacity={0.7}
            >
              <View style={styles.previewRow}>
                <Ionicons name={icon} size={22} color="#64748B" style={styles.iconPreview} />
                <Text style={[styles.selectInputText, !icon && styles.selectPlaceholder]}>
                  {CATEGORY_ICONS.find(i => i.name === icon)?.label || 'Select icon...'}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={20} color="#94A3B8" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveSubButton} onPress={handleSave} activeOpacity={0.8}>
              <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
              <Text style={styles.saveSubButtonText}>{subcategory ? 'Update' : 'Add'} Subcategory</Text>
            </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </Pressable>

      <SelectModal
        visible={showIconPicker}
        title="Select Icon"
        options={CATEGORY_ICONS}
        selectedValue={icon}
        onSelect={(option) => { setIcon(option.name); setShowIconPicker(false); }}
        onClose={() => setShowIconPicker(false)}
        renderOption={(option, selected) => (
          <View style={styles.modalOptionRow}>
            <Ionicons name={option.name} size={24} color="#64748B" style={styles.modalIcon} />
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
    </Modal>
  );
};

const CategoryFormScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const category = params.category ? JSON.parse(params.category) : null;
  const mode = params.mode || 'create';
  const prefillType = params.type || 'expense';
  const isEdit = mode === 'edit';

  const [formData, setFormData] = useState({
    name: category?.name || '',
    type: category?.type || prefillType,
    icon: category?.icon || 'ellipsis-horizontal-outline',
    accentColor: category?.accent_color || '#3B82F6',
    monthlyBudget: category?.monthly_budget?.toString() || '',
  });

  const subRef = useRef(category?.subcategories ? [...category.subcategories] : []);
  const [subVersion, setSubVersion] = useState(0);

  const [showIconModal, setShowIconModal] = useState(false);
  const [showColorModal, setShowColorModal] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [subModalKey, setSubModalKey] = useState(0);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Category name is required';
    }
    if (formData.monthlyBudget.trim() && !/^\d+(\.\d{1,2})?$/.test(formData.monthlyBudget.trim())) {
      newErrors.monthlyBudget = 'Enter a valid number';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;

    const data = {
      name: formData.name.trim(),
      type: formData.type,
      icon: formData.icon,
      accentColor: formData.accentColor,
      monthly_budget: formData.monthlyBudget.trim() ? parseFloat(formData.monthlyBudget) : 0,
      subcategories: subRef.current
        .filter(s => s.name.trim())
        .map(s => ({
          ...s,
          monthly_budget: s.monthly_budget || 0,
        })),
    };

    try {
      if (isEdit && category?.id) {
        await updateCategory(category.id, data);
      } else {
        await addCategory(data);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save category. Please try again.');
      return;
    }

    Alert.alert(
      isEdit ? 'Category Updated' : 'Category Created',
      isEdit ? 'Your category has been updated successfully.' : 'Your category has been created successfully.',
      [{ text: 'OK', onPress: () => router.back() }]
    );
  };

  const handleDelete = () => {
    if (!category?.id) return;
    Alert.alert(
      'Delete Category',
      'Are you sure you want to delete this category? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCategoryStore(category.id);
              router.back();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete category.');
            }
          },
        },
      ]
    );
  };

  const handleAddSubcategory = (subData) => {
    if (editingSub) {
      subRef.current = subRef.current.map(s =>
        s.id === editingSub.id ? { ...s, ...subData } : s
      );
    } else {
      subRef.current = [...subRef.current, { id: Date.now() + Math.random(), ...subData }];
    }
    setSubVersion(v => v + 1);
    setEditingSub(null);
    setShowSubModal(false);
  };

  const handleEditSub = (sub) => {
    setEditingSub(sub);
    setSubModalKey(k => k + 1);
    setShowSubModal(true);
  };

  const handleRemoveSub = (sub) => {
    Alert.alert(
      'Remove Subcategory',
      `Remove "${sub.name}" from this category?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            subRef.current = subRef.current.filter(s => s.id !== sub.id);
            setSubVersion(v => v + 1);
          },
        },
      ]
    );
  };

  const selectedIcon = CATEGORY_ICONS.find(i => i.name === formData.icon);
  const selectedColor = ACCENT_COLORS.find(c => c.value === formData.accentColor);

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <PageHeader
        title={isEdit ? 'Edit Category' : 'Create Category'}
        showBackArrow={true}
        onBackPress={() => router.back()}
      />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.formContainer}>
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>CATEGORY TYPE</Text>
            <View style={styles.typeSelector}>
              <TouchableOpacity
                style={[styles.typeOption, formData.type === 'expense' && styles.typeOptionActiveExpense]}
                onPress={() => setFormData({ ...formData, type: 'expense' })}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="trending-down-outline"
                  size={18}
                  color={formData.type === 'expense' ? '#FFFFFF' : '#EF4444'}
                />
                <Text style={[styles.typeOptionText, formData.type === 'expense' && styles.typeOptionTextActive]}>
                  Expense
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeOption, formData.type === 'income' && styles.typeOptionActiveIncome]}
                onPress={() => setFormData({ ...formData, type: 'income' })}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="trending-up-outline"
                  size={18}
                  color={formData.type === 'income' ? '#FFFFFF' : '#10B981'}
                />
                <Text style={[styles.typeOptionText, formData.type === 'income' && styles.typeOptionTextActive]}>
                  Income
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>CATEGORY NAME</Text>
            <TextInput
              style={[styles.input, errors.name && styles.inputError]}
              value={formData.name}
              onChangeText={(text) => { setFormData({ ...formData, name: text }); if (errors.name) setErrors({ ...errors, name: null }); }}
              placeholder="e.g. Food & Dining"
              placeholderTextColor="#94A3B8"
            />
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
          </View>

          <View style={styles.fieldContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>MONTHLY BUDGET (OPTIONAL)</Text>
              <TouchableOpacity
                onPress={() => Alert.alert(
                  'Monthly Budget',
                  'Set a monthly spending target for this category. This helps you track your progress and stay on budget.'
                )}
                style={styles.infoIcon}
              >
                <Ionicons name="information-circle-outline" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.input, errors.monthlyBudget && styles.inputError]}
              value={formData.monthlyBudget}
              onChangeText={(text) => { setFormData({ ...formData, monthlyBudget: text }); if (errors.monthlyBudget) setErrors({ ...errors, monthlyBudget: null }); }}
              placeholder="0"
              placeholderTextColor="#94A3B8"
              keyboardType="decimal-pad"
            />
            {errors.monthlyBudget && <Text style={styles.errorText}>{errors.monthlyBudget}</Text>}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>ACCENT COLOR</Text>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setShowColorModal(true)}
              activeOpacity={0.7}
            >
              <View style={styles.previewRow}>
                <View style={[styles.colorPreviewDot, { backgroundColor: formData.accentColor }]} />
                <Text style={styles.selectInputText}>{selectedColor?.name || formData.accentColor}</Text>
              </View>
              <Ionicons name="chevron-down" size={20} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>CATEGORY ICON</Text>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setShowIconModal(true)}
              activeOpacity={0.7}
            >
              <View style={styles.previewRow}>
                <Ionicons name={formData.icon} size={22} color={formData.accentColor} style={styles.iconPreview} />
                <Text style={styles.selectInputText}>{selectedIcon?.label || formData.icon}</Text>
              </View>
              <Ionicons name="chevron-down" size={20} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          <View style={styles.subsection}>
            <View style={styles.subsectionHeader}>
              <Text style={styles.subsectionTitle}>SUBCATEGORIES</Text>
              <TouchableOpacity
                style={styles.addSubBtn}
                onPress={() => { setEditingSub(null); setSubModalKey(k => k + 1); setShowSubModal(true); }}
                activeOpacity={0.7}
              >
                <Ionicons name="add-circle" size={20} color={Colors.primary} />
                <Text style={styles.addSubBtnText}>Add</Text>
              </TouchableOpacity>
            </View>

            {subRef.current.length === 0 ? (
              <View key={`empty-${subVersion}`} style={styles.noSubs}>
                <Ionicons name="layers-outline" size={32} color="#CBD5E1" />
                <Text style={styles.noSubsText}>No subcategories yet</Text>
                <Text style={styles.noSubsSubtext}>Add subcategories to organize your transactions</Text>
              </View>
            ) : (
              <View key={`list-${subVersion}`} style={styles.subList}>
                {subRef.current.map((sub, index) => (
                  <View key={sub.id} style={[styles.subItem, index > 0 && styles.subItemBorder]}>
                    <View style={styles.subItemLeft}>
                      <Ionicons name={sub.icon || 'ellipsis-horizontal-outline'} size={20} color={formData.accentColor} />
                      <View style={styles.subItemTextWrap}>
                        <Text style={styles.subItemName} numberOfLines={1} ellipsizeMode="tail">{sub.name}</Text>
                        {sub.monthly_budget > 0 && (
                          <Text style={styles.subItemBudget} numberOfLines={1} ellipsizeMode="tail">${sub.monthly_budget}/mo</Text>
                        )}
                      </View>
                    </View>
                    <View style={styles.subItemActions}>
                      <TouchableOpacity onPress={() => handleEditSub(sub)} style={styles.subActionBtn}>
                        <Ionicons name="create-outline" size={18} color="#64748B" />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleRemoveSub(sub)} style={styles.subActionBtn}>
                        <Ionicons name="trash-outline" size={18} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>

        <View style={styles.actionsContainer}>
          {isEdit ? (
            <>
              <TouchableOpacity style={styles.updateButton} onPress={handleSave} activeOpacity={0.8}>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={styles.updateButtonText}>Update Category</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.8}>
                <Ionicons name="trash-outline" size={20} color="#DC2626" />
                <Text style={styles.deleteButtonText}>Delete Category</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={styles.createButton} onPress={handleSave} activeOpacity={0.8}>
              <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              <Text style={styles.createButtonText}>Create Category</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <SelectModal
        visible={showIconModal}
        title="Select Category Icon"
        options={CATEGORY_ICONS}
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

      <SubcategoryModal
        key={editingSub?.id || `new-${subModalKey}`}
        visible={showSubModal}
        subcategory={editingSub}
        onSave={handleAddSubcategory}
        onClose={() => { setShowSubModal(false); setEditingSub(null); }}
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
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  fieldLabel: {
    fontSize: theme.typography.fieldLabel.fontSize,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1,
    marginBottom: theme.spacing.sm,
  },
  infoIcon: {
    marginLeft: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    fontSize: theme.typography.input.fontSize,
    color: '#1E293B',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    fontSize: theme.typography.caption.fontSize - 1,
    color: '#EF4444',
    marginTop: theme.spacing.xs + 2,
    marginLeft: theme.spacing.xxs,
  },
  selectInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: rs(56),
  },
  selectInputText: {
    fontSize: theme.typography.input.fontSize,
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
  colorPreviewDot: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(12),
    marginRight: theme.spacing.sm + 2,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  iconPreview: {
    marginRight: theme.spacing.sm + 2,
  },

  typeSelector: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  typeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.lg - 2,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    gap: theme.spacing.sm,
  },
  typeOptionActiveExpense: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  typeOptionActiveIncome: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  typeOptionText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: '#1E293B',
  },
  typeOptionTextActive: {
    color: '#FFFFFF',
  },

  subsection: {
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  subsectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  subsectionTitle: {
    fontSize: theme.typography.fieldLabel.fontSize,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1,
  },
  addSubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radius.sm,
    backgroundColor: '#F0FDFA',
  },
  addSubBtnText: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '600',
    color: Colors.primary,
  },
  noSubs: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxxl,
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  noSubsText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: theme.spacing.md,
  },
  noSubsSubtext: {
    fontSize: theme.typography.caption.fontSize,
    color: '#CBD5E1',
    marginTop: theme.spacing.xs,
  },
  subList: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.md,
    overflow: 'hidden',
  },
  subItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.lg - 2,
    paddingHorizontal: theme.spacing.lg,
  },
  subItemBorder: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  subItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 2,
    flex: 1,
  },
  subItemTextWrap: {
    flex: 1,
  },
  subItemName: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '500',
    color: '#1E293B',
    flexShrink: 1,
  },
  subItemBudget: {
    fontSize: theme.typography.label.fontSize - 1,
    color: '#64748B',
    marginTop: 1,
  },
  subItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  subActionBtn: {
    padding: theme.spacing.xs + 2,
  },

  actionsContainer: {
    paddingHorizontal: theme.spacing.xxl,
    paddingBottom: theme.spacing.xxxl,
    gap: theme.spacing.md,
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
  deleteButton: {
    backgroundColor: '#FFFFFF',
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
    color: '#DC2626',
  },

  subFormScroll: {
    paddingHorizontal: theme.spacing.xxl,
  },
  saveSubButton: {
    backgroundColor: Colors.primary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg - 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  saveSubButtonText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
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
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '700',
    color: '#1E293B',
    flexShrink: 1,
  },
  modalCloseBtn: {
    padding: theme.spacing.xs,
  },
  modalOption: {
    paddingVertical: theme.spacing.lg - 2,
  },
  modalOptionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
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
    color: '#1E293B',
    flex: 1,
  },
  modalOptionTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  colorDot: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(14),
    marginRight: theme.spacing.md,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  modalIcon: {
    marginRight: theme.spacing.md,
  },
});

export default CategoryFormScreen;
