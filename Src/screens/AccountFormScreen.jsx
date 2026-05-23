import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';
import ACCOUNT_TYPES from '../data/accountTypes.json';
import ACCENT_COLORS from '../data/accentColors.json';
import ACCOUNT_ICONS from '../data/accountIcons.json';

const AccountFormScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const account = params.account ? JSON.parse(params.account) : null;
  const mode = params.mode || 'create';
  const isEdit = mode === 'edit';

  const [formData, setFormData] = useState({
    name: account?.name || '',
    balance: account?.balance?.toString() || '0',
    targetAmount: account?.target?.toString() || '',
    type: account?.type || 'Checking',
    accentColor: account?.accentColor || '#3B82F6',
    icon: account?.icon || 'business',
  });

  const handleInfoPress = () => {
    Alert.alert(
      'Target Amount',
      'Set a savings goal for this account. This is optional and helps you track your progress towards your financial goals.',
      [{ text: 'Got it' }]
    );
  };

  const handleSave = () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter an account name');
      return;
    }

    const accountData = {
      id: account?.id || Date.now().toString(),
      ...formData,
      balance: parseFloat(formData.balance) || 0,
      bank: account?.bank || 'Custom Bank',
      lastFour: account?.lastFour || '0000',
    };

    // TODO: Save to your data store
    console.log('Saving account:', accountData);
    
    Alert.alert(
      isEdit ? 'Account Updated' : 'Account Created',
      isEdit ? 'Your account has been updated successfully.' : 'Your account has been created successfully.',
      [
        { text: 'OK', onPress: () => router.back() }
      ]
    );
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
          onPress: () => {
            // TODO: Delete from your data store
            console.log('Deleting account:', account?.id);
            router.back();
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <PageHeader 
        title="Create Account"
        showBackArrow={true}
        onBackPress={() => router.back()}
      />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.formContainer}>
          {/* Account Name */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>ACCOUNT NAME</Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              placeholder="Enter account name"
              placeholderTextColor="#94A3B8"
            />
          </View>

          {/* Target Amount */}
          <View style={styles.fieldContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>TARGET AMOUNT (OPTIONAL)</Text>
              <TouchableOpacity onPress={handleInfoPress} style={styles.infoIcon}>
                <Ionicons name="information-circle-outline" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              value={formData.targetAmount}
              onChangeText={(text) => setFormData({ ...formData, targetAmount: text })}
              placeholder="0.00"
              placeholderTextColor="#94A3B8"
              keyboardType="decimal-pad"
            />
          </View>

          {/* Current Balance (Edit mode only) */}
          {isEdit && (
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>CURRENT BALANCE</Text>
              <TextInput
                style={styles.input}
                value={formData.balance}
                onChangeText={(text) => setFormData({ ...formData, balance: text })}
                placeholder="0.00"
                placeholderTextColor="#94A3B8"
                keyboardType="decimal-pad"
              />
            </View>
          )}

          {/* Account Type */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>ACCOUNT TYPE</Text>
            <View style={styles.typeContainer}>
              {ACCOUNT_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    formData.type === type && styles.typeButtonActive,
                    { borderColor: formData.type === type ? Colors.primary : '#E2E8F0' }
                  ]}
                  onPress={() => setFormData({ ...formData, type })}
                >
                  <Text style={[
                    styles.typeButtonText,
                    formData.type === type && styles.typeButtonTextActive
                  ]}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Accent Color */}
          {!isEdit && (
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>ACCENT COLOR</Text>
              <View style={styles.colorContainer}>
                {ACCENT_COLORS.map((color) => (
                  <TouchableOpacity
                    key={color.name}
                    style={[
                      styles.colorButton,
                      formData.accentColor === color.value && styles.colorButtonActive,
                      { backgroundColor: color.value }
                    ]}
                    onPress={() => setFormData({ ...formData, accentColor: color.value })}
                  >
                    {formData.accentColor === color.value && (
                      <View style={styles.colorCheckmark}>
                        <Text style={styles.checkmarkText}>✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Account Icon */}
          {!isEdit && (
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>ACCOUNT ICON</Text>
              <View style={styles.iconContainer}>
                {ACCOUNT_ICONS.map((icon) => (
                  <TouchableOpacity
                    key={icon.name}
                    style={[
                      styles.iconButton,
                      formData.icon === icon.name && styles.iconButtonActive,
                      { borderColor: formData.icon === icon.name ? Colors.primary : '#E2E8F0' }
                    ]}
                    onPress={() => setFormData({ ...formData, icon: icon.name })}
                  >
                    <Ionicons 
                      name={icon.name} 
                      size={28} 
                      color={formData.icon === icon.name ? Colors.primary : '#64748B'} 
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Delete Account Button (Edit mode only) */}
        {isEdit && (
          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
            <Text style={styles.deleteButtonText}>Delete Account</Text>
          </TouchableOpacity>
        )}

        {/* Create Account Button (Create mode only) */}
        {!isEdit && (
          <TouchableOpacity 
            style={[styles.createButton, { backgroundColor: Colors.primary }]} 
            onPress={handleSave}
          >
            <Text style={styles.createButtonText}>Create Account</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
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
    padding: 20,
  },
  fieldContainer: {
    marginBottom: 24,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  infoIcon: {
    marginLeft: 8,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  typeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    minWidth: 100,
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#F0FDFA',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
  },
  typeButtonTextActive: {
    color: '#0D9488',
    fontWeight: '600',
  },
  colorContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorButtonActive: {
    borderWidth: 3,
    borderColor: '#0D9488',
  },
  colorCheckmark: {
    backgroundColor: 'white',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D9488',
  },
  iconContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  iconButton: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconButtonActive: {
    backgroundColor: '#F0FDFA',
  },
  deleteButton: {
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
  createButton: {
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default AccountFormScreen;
