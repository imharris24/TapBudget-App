import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePreventRemove } from 'expo-router/build/react-navigation/core';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { Screen, TextField, PickerField, Button, ConfirmDialog, BottomSheet, IconButton } from '../components/ui';
import CATEGORY_ICONS from '../data/categoryIcons.json';
import ACCENT_COLORS from '../data/accentColors.json';
import { addCategory, updateCategory, deleteCategory as deleteCategoryStore } from '../data/categoriesStore';

/** Searchable icon list inside the native `BottomSheet` (`DESIGN.md` §5.12). */
const IconSheet = ({ visible, selectedValue, onSelect, onClose, accentColor }) => {
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!visible) setSearch('');
  }, [visible]);

  const filtered = CATEGORY_ICONS.filter(icon => {
    if (!search.trim()) return true;
    return icon.label.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <BottomSheet
      visible={visible}
      onDismiss={() => { setSearch(''); onClose(); }}
      title="Select Icon"
      snapPoints={['full']}
    >
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={18} color={Colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search icons..."
          placeholderTextColor={Colors.textMuted}
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="Search icons"
        />
        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearch('')}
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
        {filtered.length === 0 && (
          <Text style={styles.searchEmptyText}>No icons found</Text>
        )}
        {filtered.map((option) => {
          const isSelected = selectedValue === option.name;
          return (
            <TouchableOpacity
              key={option.name}
              style={[styles.pickerOption, isSelected && styles.pickerOptionActive]}
              onPress={() => { onSelect(option); onClose(); }}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              accessibilityLabel={option.label}
            >
              <Ionicons name={option.name} size={24} color={accentColor || Colors.textSecondary} style={styles.pickerOptionIcon} />
              <Text style={[styles.pickerOptionText, isSelected && styles.pickerOptionTextActive]}>
                {option.label}
              </Text>
              {isSelected && <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </BottomSheet>
  );
};

/** Hue-grouped color grid inside the native `BottomSheet`. */
const ColorSheet = ({ visible, selectedValue, onSelect, onClose }) => {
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
    <BottomSheet visible={visible} onDismiss={onClose} title="Select Color" snapPoints={['full']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {hueGroups.filter(g => g.colors.length > 0).map((group) => (
          <View key={group.label} style={styles.colorGroup}>
            <Text style={styles.colorGroupLabel}>{group.label}</Text>
            <View style={styles.colorGrid}>
              {group.colors.map((option) => {
                const isSelected = selectedValue === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.colorGridItem,
                      isSelected && styles.colorGridItemSelected,
                      { borderColor: isSelected ? option.value : 'transparent' },
                    ]}
                    onPress={() => { onSelect(option); onClose(); }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={option.name}
                  >
                    <View style={[styles.colorGridDot, { backgroundColor: option.value }]} />
                    {isSelected && (
                      <Ionicons name="checkmark" size={12} color={Colors.surface} style={styles.colorGridCheck} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </BottomSheet>
  );
};

/** Add/edit subcategory form inside the native `BottomSheet` (RN content). */
const SubSheet = ({ visible, subcategory, onSave, onClose, accentColor }) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('ellipsis-horizontal-outline');
  const [budget, setBudget] = useState('');
  const [localErrors, setLocalErrors] = useState({});

  useEffect(() => {
    if (visible) {
      setName(subcategory?.name || '');
      setIcon(subcategory?.icon || 'ellipsis-horizontal-outline');
      setBudget(subcategory?.monthly_budget?.toString() || '');
      setLocalErrors({});
    }
  }, [visible, subcategory]);

  const iconOptions = CATEGORY_ICONS.map((i) => ({ label: i.label, value: i.name }));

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
    <BottomSheet
      visible={visible}
      onDismiss={onClose}
      title={subcategory ? 'Edit Subcategory' : 'Add Subcategory'}
      snapPoints={['full']}
    >
      <TextField
        label="Name"
        value={name}
        onChangeText={(text) => { setName(text); if (localErrors.name) setLocalErrors({ ...localErrors, name: null }); }}
        placeholder="e.g. Groceries"
        error={localErrors.name}
        autoFocus
      />
      <TextField
        label="Monthly budget (optional)"
        value={budget}
        onChangeText={(text) => { setBudget(text); if (localErrors.budget) setLocalErrors({ ...localErrors, budget: null }); }}
        placeholder="0"
        keyboardType="decimal-pad"
        textAlignment="right"
        error={localErrors.budget}
      />
      <PickerField
        label="Icon"
        options={iconOptions}
        value={icon}
        onValueChange={setIcon}
        helper={accentColor ? 'Previewed with the category accent color.' : undefined}
      />
      <Button
        label={`${subcategory ? 'Update' : 'Add'} Subcategory`}
        onPress={handleSave}
        fullWidth
      />
    </BottomSheet>
  );
};

/** RN select row (APPEARANCE block): preview on the left, chevron on the right. */
const SelectRow = ({ label, onPress, accessibilityLabel, children }) => (
  <View style={styles.fieldContainer}>
    <Text style={styles.fieldLabel}>{label.toUpperCase()}</Text>
    <TouchableOpacity
      style={styles.selectInput}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ expanded: false }}
    >
      {children}
      <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
    </TouchableOpacity>
  </View>
);

const CategoryFormScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  let category = null;
  try {
    const rawCategory = Array.isArray(params.category) ? params.category[0] : params.category;
    if (rawCategory) {
      category = typeof rawCategory === 'string' ? JSON.parse(rawCategory) : rawCategory;
    }
  } catch (e) {
    category = null;
  }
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

  const isDirty = formData.name !== initialFormData.current.name ||
    formData.type !== initialFormData.current.type ||
    formData.icon !== initialFormData.current.icon ||
    formData.accentColor !== initialFormData.current.accentColor ||
    formData.monthlyBudget !== initialFormData.current.monthlyBudget ||
    JSON.stringify(subcategories) !== initialSubcategories.current;

  usePreventRemove(isEdit && isDirty, async ({ data }) => {
    const discard = await ConfirmDialog.confirmDestructive({
      title: 'Discard changes?',
      message: 'You have unsaved changes. Are you sure you want to discard them?',
      confirmLabel: 'Discard',
      cancelLabel: 'Stay',
    });
    if (discard) router.dispatch(data.action);
  });

  // Pure: returns the error message (or null) without touching state, so
  // validate() always sees the freshly computed value instead of a stale one.
  const getBudgetError = (value) => {
    if (!value.trim()) return null;
    if (!/^\d*(\.\d{0,2})?$/.test(value.trim())) return 'Enter a valid amount';
    return null;
  };

  const validateBudget = (value) => {
    const message = getBudgetError(value);
    setBudgetError(message);
    return message === null;
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Category name is required';
    }
    const budgetMessage = getBudgetError(formData.monthlyBudget);
    setBudgetError(budgetMessage);
    if (budgetMessage) {
      newErrors.monthlyBudget = budgetMessage;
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
      ConfirmDialog.alert('Error', 'Failed to save category. Please try again.');
      return;
    }

    setIsSaving(false);
    await ConfirmDialog.alert(
      isEdit ? 'Category Updated' : 'Category Created',
      isEdit ? 'Your category has been updated successfully.' : 'Your category has been created successfully.'
    );
    router.back();
  };

  const handleDelete = async () => {
    if (!category?.id) return;
    const confirmed = await ConfirmDialog.confirmDestructive({
      title: 'Delete Category',
      message: 'Are you sure you want to delete this category? This action cannot be undone.',
      confirmLabel: 'Delete',
    });
    if (!confirmed) return;

    try {
      await deleteCategoryStore(category.id);
      router.back();
    } catch (error) {
      ConfirmDialog.alert('Error', 'Failed to delete category.');
    }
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

  const handleRemoveSub = async (sub) => {
    const confirmed = await ConfirmDialog.confirmDestructive({
      title: 'Remove Subcategory',
      message: `Remove "${sub.name}" from this category?`,
      confirmLabel: 'Remove',
    });
    if (confirmed) {
      setSubcategories(prev => prev.filter(s => s.id !== sub.id));
    }
  };

  const handleTypeChange = async (newType) => {
    if (newType === formData.type) return;
    if (subcategories.length > 0) {
      const proceed = await ConfirmDialog.confirm({
        title: 'Change Category Type',
        message: 'Switching the type will not remove your subcategories, but budget tracking will be affected. Continue?',
        confirmLabel: 'Switch',
      });
      if (!proceed) return;
      setFormData({ ...formData, type: newType });
    } else {
      setFormData({ ...formData, type: newType });
    }
  };

  const selectedIcon = CATEGORY_ICONS.find(i => i.name === formData.icon);
  const selectedColor = ACCENT_COLORS.find(c => c.value === formData.accentColor);

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Screen
        title={isEdit ? 'Edit Category' : 'Create Category'}
        showBackArrow
        onBackPress={() => router.back()}
        contentContainerStyle={styles.formContainer}
        footer={
          <Button
            label={isEdit ? 'Update Category' : 'Create Category'}
            onPress={handleSave}
            loading={isSaving}
            fullWidth
          />
        }
      >
        {/* Type selector — brand segmented control, one RN block (H1) */}
        <View style={styles.fieldContainer}>
          <Text style={styles.fieldLabel}>CATEGORY TYPE</Text>
          <View style={styles.typeSelector} accessibilityRole="none" accessibilityLabel="Category type selector">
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

        {/* Native field stack — every field below is a native field (H1) */}
        <View style={styles.fieldStack}>
          <TextField
            label="Category name"
            value={formData.name}
            onChangeText={(text) => { setFormData({ ...formData, name: text }); if (errors.name) setErrors({ ...errors, name: null }); }}
            placeholder="e.g. Food & Dining"
            error={errors.name}
            autoFocus={!isEdit}
          />

          <TextField
            label="Monthly budget (optional)"
            value={formData.monthlyBudget}
            onChangeText={(text) => {
              setFormData({ ...formData, monthlyBudget: text });
              validateBudget(text);
              if (errors.monthlyBudget) setErrors({ ...errors, monthlyBudget: null });
            }}
            placeholder="0"
            keyboardType="decimal-pad"
            textAlignment="right"
            error={errors.monthlyBudget || budgetError}
            helper="Optional monthly spending target for this category."
          />
        </View>

        {/* APPEARANCE — RN block (color/icon previews + sheet pickers) */}
        <View style={styles.appearanceStack}>
          <SelectRow
            label="Accent color"
            onPress={() => setShowColorModal(true)}
            accessibilityLabel={selectedColor ? `Color: ${selectedColor.name}` : 'Select color'}
          >
            <View style={styles.previewRow}>
              <View style={[styles.colorPreviewDot, { backgroundColor: formData.accentColor }]} />
              <Text style={styles.selectInputText}>{selectedColor?.name || formData.accentColor}</Text>
            </View>
          </SelectRow>

          <SelectRow
            label="Category icon"
            onPress={() => setShowIconModal(true)}
            accessibilityLabel={selectedIcon ? `Icon: ${selectedIcon.label}` : 'Select icon'}
          >
            <View style={styles.previewRow}>
              <Ionicons name={formData.icon} size={22} color={formData.accentColor} style={styles.iconPreview} />
              <Text style={styles.selectInputText}>{selectedIcon?.label || formData.icon}</Text>
            </View>
          </SelectRow>
        </View>

        {/* SUBCATEGORIES — RN block */}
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
                    <IconButton
                      name="edit"
                      variant="plain"
                      color={Colors.textSecondary}
                      onPress={() => handleEditSub(sub)}
                      accessibilityLabel={`Edit ${sub.name}`}
                      size={18}
                    />
                    <IconButton
                      name="trash"
                      variant="plain"
                      color={Colors.error}
                      onPress={() => handleRemoveSub(sub)}
                      accessibilityLabel={`Remove ${sub.name}`}
                      size={18}
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {isEdit && (
          <View style={styles.actionsContainer}>
            <Button label="Delete Category" variant="destructive" fullWidth onPress={handleDelete} disabled={isSaving} />
          </View>
        )}
      </Screen>

      <ColorSheet
        visible={showColorModal}
        selectedValue={formData.accentColor}
        onSelect={(option) => setFormData({ ...formData, accentColor: option.value })}
        onClose={() => setShowColorModal(false)}
      />

      <IconSheet
        visible={showIconModal}
        selectedValue={formData.icon}
        onSelect={(option) => setFormData({ ...formData, icon: option.name })}
        onClose={() => setShowIconModal(false)}
        accentColor={formData.accentColor}
      />

      <SubSheet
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
    marginBottom: theme.spacing.xl,
  },
  appearanceStack: {
    gap: theme.spacing.xl,
    marginBottom: theme.spacing.xl,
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
    color: Colors.primaryDark,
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

  actionsContainer: {
    marginTop: theme.spacing.xxl,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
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
  searchEmptyText: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: theme.spacing.xxxl,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.lg - 2,
  },
  pickerOptionActive: {
    backgroundColor: '#F0FDFA',
    marginHorizontal: -theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.sm + 2,
  },
  pickerOptionIcon: {
    marginRight: theme.spacing.md,
  },
  pickerOptionText: {
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
    flex: 1,
  },
  pickerOptionTextActive: {
    color: Colors.primaryDark,
    fontWeight: '600',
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
