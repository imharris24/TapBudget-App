import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, Pressable, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
import { useState, useEffect, useRef } from 'react';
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

const IconPickerModal = ({ visible, selectedValue, onSelect, onClose, accentColor }) => {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!visible) setSearch('');
  }, [visible]);

  const filtered = CATEGORY_ICONS.filter(icon => {
    if (!search.trim()) return true;
    return icon.label.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={[styles.modalContent, { paddingBottom: insets.bottom + theme.spacing.lg }]} onPress={() => {}}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Icon</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.iconSearchContainer}>
            <Ionicons name="search-outline" size={18} color={Colors.textMuted} style={styles.iconSearchIcon} />
            <TextInput
              style={styles.iconSearchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search icons..."
              placeholderTextColor={Colors.textMuted}
              autoCorrect={false}
              autoCapitalize="none"
              accessibilityLabel="Search icons"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')} style={styles.iconSearchClear}>
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            {filtered.length === 0 && (
              <View style={styles.iconSearchEmpty}>
                <Text style={styles.iconSearchEmptyText}>No icons found</Text>
              </View>
            )}
            {filtered.map((option) => (
              <TouchableOpacity
                key={option.name}
                style={[
                  styles.iconPickerOption,
                  selectedValue === option.name && styles.iconPickerOptionActive,
                ]}
                onPress={() => { onSelect(option); onClose(); }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selectedValue === option.name }}
                accessibilityLabel={option.label}
              >
                <Ionicons name={option.name} size={24} color={accentColor || Colors.textSecondary} style={styles.modalIcon} />
                <Text style={[
                  styles.modalOptionText,
                  selectedValue === option.name && styles.modalOptionTextActive,
                ]}>{option.label}</Text>
                {selectedValue === option.name && (
                  <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const ColorPickerGrid = ({ visible, selectedValue, onSelect, onClose }) => {
  const insets = useSafeAreaInsets();

  const hueGroups = [
    { label: 'Neutral', colors: ACCENT_COLORS.filter(c => /^(Slate|Gray)/.test(c.name)) },
    { label: 'Red', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Red')) },
    { label: 'Orange', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Orange')) },
    { label: 'Amber', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Amber')) },
    { label: 'Yellow', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Yellow')) },
    { label: 'Lime', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Lime')) },
    { label: 'Green', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Green') || c.name.startsWith('Emerald')) },
    { label: 'Teal', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Teal')) },
    { label: 'Cyan', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Cyan') || c.name.startsWith('Sky')) },
    { label: 'Blue', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Blue') || c.name.startsWith('Indigo')) },
    { label: 'Purple', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Violet') || c.name.startsWith('Purple') || c.name.startsWith('Fuchsia')) },
    { label: 'Pink', colors: ACCENT_COLORS.filter(c => c.name.startsWith('Pink') || c.name.startsWith('Rose')) },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={[styles.modalContent, { paddingBottom: insets.bottom + theme.spacing.lg }]} onPress={() => {}}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Color</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            {hueGroups.filter(g => g.colors.length > 0).map((group) => (
              <View key={group.label} style={styles.colorGroup}>
                <Text style={styles.colorGroupLabel}>{group.label}</Text>
                <View style={styles.colorGrid}>
                  {group.colors.map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.colorGridItem,
                        selectedValue === option.value && styles.colorGridItemSelected,
                        { borderColor: selectedValue === option.value ? option.value : 'transparent' },
                      ]}
                      onPress={() => { onSelect(option); onClose(); }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selectedValue === option.value }}
                      accessibilityLabel={option.name}
                    >
                      <View style={[styles.colorGridDot, { backgroundColor: option.value }]} />
                      {selectedValue === option.value && (
                        <Ionicons name="checkmark" size={12} color={Colors.surface} style={styles.colorGridCheck} />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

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

const SubcategoryModal = ({ visible, subcategory, onSave, onClose, accentColor }) => {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('ellipsis-horizontal-outline');
  const [budget, setBudget] = useState('');
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [localErrors, setLocalErrors] = useState({});

  useEffect(() => {
    if (visible) {
      setName(subcategory?.name || '');
      setIcon(subcategory?.icon || 'ellipsis-horizontal-outline');
      setBudget(subcategory?.monthly_budget?.toString() || '');
      setLocalErrors({});
    }
  }, [visible, subcategory]);

  const handleSave = () => {
    const newErrors = {};
    if (!name.trim()) {
      newErrors.name = 'Subcategory name is required';
    }
    if (budget.trim() && !/^\d*(\.\d{0,2})?$/.test(budget.trim())) {
      newErrors.budget = 'Enter a valid amount';
    }
    if (Object.keys(newErrors).length > 0) {
      setLocalErrors(newErrors);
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
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} style={styles.subFormScroll}>
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>NAME</Text>
              <TextInput
                style={[styles.input, localErrors.name && styles.inputError]}
                value={name}
                onChangeText={(text) => { setName(text); if (localErrors.name) setLocalErrors({ ...localErrors, name: null }); }}
                placeholder="e.g. Groceries"
                placeholderTextColor={Colors.textMuted}
                autoFocus
                accessibilityLabel="Subcategory name"
              />
              {localErrors.name && <Text style={styles.errorText}>{localErrors.name}</Text>}
            </View>
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>MONTHLY BUDGET (OPTIONAL)</Text>
              <TextInput
                style={[styles.input, localErrors.budget && styles.inputError]}
                value={budget}
                onChangeText={(text) => { setBudget(text); if (localErrors.budget) setLocalErrors({ ...localErrors, budget: null }); }}
                placeholder="0"
                placeholderTextColor={Colors.textMuted}
                keyboardType="decimal-pad"
                accessibilityLabel="Monthly budget"
              />
              {localErrors.budget && <Text style={styles.errorText}>{localErrors.budget}</Text>}
            </View>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setShowIconPicker(true)}
              activeOpacity={0.7}
              accessibilityLabel="Select icon"
            >
              <View style={styles.previewRow}>
                <Ionicons name={icon} size={22} color={accentColor || Colors.textSecondary} style={styles.iconPreview} />
                <Text style={[styles.selectInputText, !icon && styles.selectPlaceholder]}>
                  {CATEGORY_ICONS.find(i => i.name === icon)?.label || 'Select icon...'}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveSubButton} onPress={handleSave} activeOpacity={0.8} accessibilityLabel={subcategory ? 'Update subcategory' : 'Add subcategory'}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.surface} />
              <Text style={styles.saveSubButtonText}>{subcategory ? 'Update' : 'Add'} Subcategory</Text>
            </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </Pressable>

      <IconPickerModal
        visible={showIconPicker}
        selectedValue={icon}
        onSelect={(option) => { setIcon(option.name); setShowIconPicker(false); }}
        onClose={() => setShowIconPicker(false)}
        accentColor={accentColor}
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
  const nameInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: category?.name || '',
    type: category?.type || prefillType,
    icon: category?.icon || 'ellipsis-horizontal-outline',
    accentColor: category?.accent_color || '#3B82F6',
    monthlyBudget: category?.monthly_budget?.toString() || '',
  });
  const initialFormData = useRef(formData);
  const initialSubcategories = useRef(category?.subcategories ? JSON.stringify(category.subcategories) : '[]');

  const [subcategories, setSubcategories] = useState(category?.subcategories || []);

  const [showIconModal, setShowIconModal] = useState(false);
  const [showColorModal, setShowColorModal] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [budgetError, setBudgetError] = useState(null);

  useEffect(() => {
    if (!isEdit) {
      nameInputRef.current?.focus();
    }
  }, []);

  const isDirty = formData.name !== initialFormData.current.name ||
    formData.type !== initialFormData.current.type ||
    formData.icon !== initialFormData.current.icon ||
    formData.accentColor !== initialFormData.current.accentColor ||
    formData.monthlyBudget !== initialFormData.current.monthlyBudget ||
    JSON.stringify(subcategories) !== initialSubcategories.current;

  useEffect(() => {
    if (!isEdit) return;
    const unsubscribe = router.beforeRemove((e) => {
      if (!isDirty) return;
      e.preventDefault();
      Alert.alert(
        'Discard changes?',
        'You have unsaved changes. Are you sure you want to discard them?',
        [
          { text: 'Stay', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => router.dispatch(e.data.action) },
        ]
      );
    });
    return unsubscribe;
  }, [isDirty, isEdit, router]);

  const validateBudget = (value) => {
    if (!value.trim()) {
      setBudgetError(null);
      return true;
    }
    if (!/^\d*(\.\d{0,2})?$/.test(value.trim())) {
      setBudgetError('Enter a valid amount');
      return false;
    }
    setBudgetError(null);
    return true;
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Category name is required';
    }
    if (!validateBudget(formData.monthlyBudget)) {
      newErrors.monthlyBudget = budgetError;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    if (isSaving) return;
    setIsSaving(true);

    const data = {
      name: formData.name.trim(),
      type: formData.type,
      icon: formData.icon,
      accentColor: formData.accentColor,
      monthly_budget: formData.monthlyBudget.trim() ? parseFloat(formData.monthlyBudget) : 0,
      subcategories: subcategories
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
      setIsSaving(false);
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
      setSubcategories(prev => prev.map(s =>
        s.id === editingSub.id ? { ...s, ...subData } : s
      ));
    } else {
      setSubcategories(prev => [...prev, { id: Date.now() + Math.random(), ...subData }]);
    }
    setEditingSub(null);
    setShowSubModal(false);
  };

  const handleEditSub = (sub) => {
    setEditingSub(sub);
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
            setSubcategories(prev => prev.filter(s => s.id !== sub.id));
          },
        },
      ]
    );
  };

  const handleTypeChange = (newType) => {
    if (newType === formData.type) return;
    if (subcategories.length > 0) {
      Alert.alert(
        'Change Category Type',
        'Switching the type will not remove your subcategories, but budget tracking will be affected. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Switch', onPress: () => setFormData({ ...formData, type: newType }) },
        ]
      );
    } else {
      setFormData({ ...formData, type: newType });
    }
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

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        accessibilityRole="form"
      >
        <View style={styles.formContainer}>
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>CATEGORY TYPE</Text>
            <View style={styles.typeSelector} accessibilityRole="radiogroup">
              <TouchableOpacity
                style={[styles.typeOption, formData.type === 'expense' && styles.typeOptionActiveExpense]}
                onPress={() => handleTypeChange('expense')}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ checked: formData.type === 'expense' }}
                accessibilityLabel="Expense category"
              >
                <Ionicons
                  name="trending-down-outline"
                  size={18}
                  color={formData.type === 'expense' ? Colors.surface : Colors.error}
                />
                <Text style={[styles.typeOptionText, formData.type === 'expense' && styles.typeOptionTextActive]}>
                  Expense
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeOption, formData.type === 'income' && styles.typeOptionActiveIncome]}
                onPress={() => handleTypeChange('income')}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ checked: formData.type === 'income' }}
                accessibilityLabel="Income category"
              >
                <Ionicons
                  name="trending-up-outline"
                  size={18}
                  color={formData.type === 'income' ? Colors.surface : Colors.credit}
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
              ref={nameInputRef}
              style={[styles.input, errors.name && styles.inputError]}
              value={formData.name}
              onChangeText={(text) => { setFormData({ ...formData, name: text }); if (errors.name) setErrors({ ...errors, name: null }); }}
              placeholder="e.g. Food & Dining"
              placeholderTextColor={Colors.textMuted}
              accessibilityLabel="Category name"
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
                accessibilityLabel="Budget information"
                accessibilityRole="button"
              >
                <Ionicons name="information-circle-outline" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.input, (errors.monthlyBudget || budgetError) && styles.inputError]}
              value={formData.monthlyBudget}
              onChangeText={(text) => {
                setFormData({ ...formData, monthlyBudget: text });
                validateBudget(text);
                if (errors.monthlyBudget) setErrors({ ...errors, monthlyBudget: null });
              }}
              placeholder="0"
              placeholderTextColor={Colors.textMuted}
              keyboardType="decimal-pad"
              accessibilityLabel="Monthly budget"
            />
            {(errors.monthlyBudget || budgetError) && <Text style={styles.errorText}>{errors.monthlyBudget || budgetError}</Text>}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>ACCENT COLOR</Text>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setShowColorModal(true)}
              activeOpacity={0.7}
              accessibilityLabel={selectedColor ? `Color: ${selectedColor.name}` : 'Select color'}
              accessibilityRole="button"
            >
              <View style={styles.previewRow}>
                <View style={[styles.colorPreviewDot, { backgroundColor: formData.accentColor }]} />
                <Text style={styles.selectInputText}>{selectedColor?.name || formData.accentColor}</Text>
              </View>
              <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>CATEGORY ICON</Text>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setShowIconModal(true)}
              activeOpacity={0.7}
              accessibilityLabel={selectedIcon ? `Icon: ${selectedIcon.label}` : 'Select icon'}
              accessibilityRole="button"
            >
              <View style={styles.previewRow}>
                <Ionicons name={formData.icon} size={22} color={formData.accentColor} style={styles.iconPreview} />
                <Text style={styles.selectInputText}>{selectedIcon?.label || formData.icon}</Text>
              </View>
              <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.subsection}>
            <View style={styles.subsectionHeader}>
              <Text style={styles.subsectionTitle}>SUBCATEGORIES</Text>
              <TouchableOpacity
                style={styles.addSubBtn}
                onPress={() => { setEditingSub(null); setShowSubModal(true); }}
                activeOpacity={0.7}
                accessibilityLabel="Add subcategory"
                accessibilityRole="button"
              >
                <Ionicons name="add-circle" size={20} color={Colors.primary} />
                <Text style={styles.addSubBtnText}>Add</Text>
              </TouchableOpacity>
            </View>

            {subcategories.length === 0 ? (
              <View style={styles.noSubs}>
                <Ionicons name="layers-outline" size={32} color={Colors.textDisabled} />
                <Text style={styles.noSubsText}>No subcategories yet</Text>
                <Text style={styles.noSubsSubtext}>Add subcategories to organize your transactions</Text>
              </View>
            ) : (
              <View style={styles.subList}>
                {subcategories.map((sub, index) => (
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
                      <TouchableOpacity onPress={() => handleEditSub(sub)} style={styles.subActionBtn} accessibilityLabel={`Edit ${sub.name}`}>
                        <Ionicons name="create-outline" size={18} color={Colors.textSecondary} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleRemoveSub(sub)} style={styles.subActionBtn} accessibilityLabel={`Remove ${sub.name}`}>
                        <Ionicons name="trash-outline" size={18} color={Colors.error} />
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
              <TouchableOpacity
                style={[styles.updateButton, isSaving && styles.buttonDisabled]}
                onPress={handleSave}
                activeOpacity={0.8}
                disabled={isSaving}
                accessibilityLabel="Update category"
                accessibilityState={{ disabled: isSaving }}
              >
                <Ionicons name="checkmark-circle" size={20} color={Colors.surface} />
                <Text style={styles.updateButtonText}>{isSaving ? 'Updating...' : 'Update Category'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.8} accessibilityLabel="Delete category">
                <Ionicons name="trash-outline" size={20} color={Colors.errorDark} />
                <Text style={styles.deleteButtonText}>Delete Category</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.createButton, isSaving && styles.buttonDisabled]}
              onPress={handleSave}
              activeOpacity={0.8}
              disabled={isSaving}
              accessibilityLabel="Create category"
              accessibilityState={{ disabled: isSaving }}
            >
              <Ionicons name="add-circle" size={20} color={Colors.surface} />
              <Text style={styles.createButtonText}>{isSaving ? 'Creating...' : 'Create Category'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <IconPickerModal
        visible={showIconModal}
        selectedValue={formData.icon}
        onSelect={(option) => setFormData({ ...formData, icon: option.name })}
        onClose={() => setShowIconModal(false)}
        accentColor={formData.accentColor}
      />

      <ColorPickerGrid
        visible={showColorModal}
        selectedValue={formData.accentColor}
        onSelect={(option) => setFormData({ ...formData, accentColor: option.value })}
        onClose={() => setShowColorModal(false)}
      />

      <SubcategoryModal
        visible={showSubModal}
        subcategory={editingSub}
        onSave={handleAddSubcategory}
        onClose={() => { setShowSubModal(false); setEditingSub(null); }}
        accentColor={formData.accentColor}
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
    color: Colors.textSecondary,
    letterSpacing: 1,
    marginBottom: theme.spacing.sm,
  },
  infoIcon: {
    marginLeft: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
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
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    gap: theme.spacing.sm,
  },
  typeOptionActiveExpense: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
  typeOptionActiveIncome: {
    backgroundColor: Colors.credit,
    borderColor: Colors.credit,
  },
  typeOptionText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  typeOptionTextActive: {
    color: Colors.surface,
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
    color: Colors.textSecondary,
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
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  noSubsText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: theme.spacing.md,
  },
  noSubsSubtext: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textDisabled,
    marginTop: theme.spacing.xs,
  },
  subList: {
    backgroundColor: Colors.surface,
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
    borderTopColor: Colors.borderLight,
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
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  subItemBudget: {
    fontSize: theme.typography.label.fontSize - 1,
    color: Colors.textSecondary,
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
    color: Colors.surface,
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
    color: Colors.surface,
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
  buttonDisabled: {
    opacity: 0.6,
  },

  subFormScroll: {
    paddingHorizontal: theme.spacing.xxl,
  },
  saveSubButton: {
    backgroundColor: Colors.primary,
    borderRadius: theme.radius.pill,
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
    color: Colors.surface,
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
    color: Colors.textPrimary,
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
    borderColor: Colors.border,
  },
  modalIcon: {
    marginRight: theme.spacing.md,
  },

  iconSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconSearchIcon: {
    marginRight: theme.spacing.sm,
  },
  iconSearchInput: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
  },
  iconSearchClear: {
    padding: theme.spacing.xs,
  },
  iconSearchEmpty: {
    paddingVertical: theme.spacing.xxxl,
    alignItems: 'center',
  },
  iconSearchEmptyText: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textMuted,
  },
  iconPickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.lg - 2,
  },
  iconPickerOptionActive: {
    backgroundColor: '#F0FDFA',
    marginHorizontal: -theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.sm + 2,
  },

  colorGroup: {
    marginBottom: theme.spacing.md,
  },
  colorGroupLabel: {
    fontSize: theme.typography.fieldLabel.fontSize,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: theme.spacing.sm,
    letterSpacing: 0.5,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  colorGridItem: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(22),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
  },
  colorGridItemSelected: {
    borderWidth: 2.5,
  },
  colorGridDot: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
  },
  colorGridCheck: {
    position: 'absolute',
  },
});

export default CategoryFormScreen;
