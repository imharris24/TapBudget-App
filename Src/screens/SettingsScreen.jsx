import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Platform, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import { getCurrency, setCurrency, CURRENCIES } from '../utils/database';
import { restoreDefaultCategories, deleteDefaultCategories } from '../data/categoriesStore';
import PageHeader from '../components/PageHeader';

const SettingsScreen = () => {
  const router = useRouter();
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [loading, setLoading] = useState(true);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pushNotifications, setPushNotifications] = useState(true);
  const [biometricLogin, setBiometricLogin] = useState(false);

  useEffect(() => {
    loadCurrency();
  }, []);

  const loadCurrency = async () => {
    try {
      const currency = await getCurrency();
      setSelectedCurrency(currency);
    } catch (error) {
      console.error('Error loading currency:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCurrencySelect = async (currencyCode) => {
    try {
      await setCurrency(currencyCode);
      setSelectedCurrency(currencyCode);
      setShowCurrencyModal(false);
    } catch (error) {
      console.error('Error saving currency:', error);
    }
  };

  const getCurrencyDisplay = () => {
    const currency = CURRENCIES.find(c => c.code === selectedCurrency);
    return currency ? `${currency.code} (${currency.symbol})` : 'USD ($)';
  };

  const SettingItem = ({ icon, title, description, value, showToggle, toggleValue, onToggle, onPress, showChevron }) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} disabled={!onPress && !showToggle}>
      <View style={styles.settingItemLeft}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon} size={24} color={Colors.primary} />
        </View>
        <View style={styles.settingTextContainer}>
          <Text style={styles.settingTitle}>{title}</Text>
          {description && <Text style={styles.settingDescription}>{description}</Text>}
        </View>
      </View>
      <View style={styles.settingItemRight}>
        {showToggle ? (
          <TouchableOpacity 
            style={[styles.toggle, toggleValue && styles.toggleActive]} 
            onPress={onToggle}
          >
            <View style={[styles.toggleKnob, toggleValue && styles.toggleKnobActive]} />
          </TouchableOpacity>
        ) : value ? (
          <View style={styles.valueContainer}>
            <Text style={styles.settingValue}>{value}</Text>
            {showChevron && <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />}
          </View>
        ) : showChevron ? (
          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        ) : null}
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <PageHeader title="Settings" />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Preferences Section */}
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.sectionCard}>
          <SettingItem
            icon="cash-outline"
            title="Currency"
            description="Base currency for budgets"
            value={getCurrencyDisplay()}
            showChevron
            onPress={() => { setShowCurrencyModal(true); setSearchQuery(''); }}
          />
        </View>

        {/* Category Management Section */}
        <Text style={styles.sectionTitle}>Category Management</Text>
        <View style={styles.sectionCard}>
          <SettingItem
            icon="pricetag-outline"
            title="Manage Categories"
            description="Organize income & expense categories"
            showChevron
            onPress={() => router.push('/screens/CategoriesScreen')}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="refresh-outline"
            title="Restore Default Categories"
            description="Add missing default categories back"
            showChevron
            onPress={() => {
              Alert.alert(
                'Restore Default Categories',
                'This will add any default categories that are missing. Your existing categories will not be affected.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Restore',
                    onPress: async () => {
                      const count = await restoreDefaultCategories();
                      Alert.alert('Restored', `${count} default categor${count === 1 ? 'y' : 'ies'} added.`);
                    },
                  },
                ]
              );
            }}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="trash-outline"
            title="Delete Default Categories"
            description="Remove unedited default categories only"
            showChevron
            onPress={() => {
              Alert.alert(
                'Delete Default Categories',
                'This will remove default categories that you haven\'t modified. Edited or custom categories will be kept.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      const count = await deleteDefaultCategories();
                      Alert.alert('Deleted', `${count} default categor${count === 1 ? 'y' : 'ies'} removed.`);
                    },
                  },
                ]
              );
            }}
          />
        </View>

        {/* Notifications Section */}
        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.sectionCard}>
          <SettingItem
            icon="notifications-outline"
            title="Push Notifications"
            description="Alerts for transactions & budgets"
            showToggle
            toggleValue={pushNotifications}
            onToggle={() => setPushNotifications(!pushNotifications)}
          />
        </View>

        {/* Security Section */}
        <Text style={styles.sectionTitle}>Security</Text>
        <View style={styles.sectionCard}>
          <SettingItem
            icon="finger-print-outline"
            title="Biometric Login"
            description="Use fingerprint or face ID"
            showToggle
            toggleValue={biometricLogin}
            onToggle={() => setBiometricLogin(!biometricLogin)}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="lock-closed-outline"
            title="Change PIN"
            showChevron
          />
        </View>

        {/* About Section */}
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.sectionCard}>
          <SettingItem
            icon="help-circle-outline"
            title="Help & Support"
            showChevron
          />
          <View style={styles.divider} />
          <SettingItem
            icon="document-text-outline"
            title="Privacy Policy"
            showChevron
          />
          <View style={styles.divider} />
          <SettingItem
            icon="document-outline"
            title="Terms of Service"
            showChevron
          />
        </View>

        {/* Reset App Button */}
        <TouchableOpacity style={styles.logoutButton}>
          <Text style={styles.logoutButtonText}>Reset App</Text>
        </TouchableOpacity>

        {/* App Version */}
        <Text style={styles.versionText}>TapBudget v1.0.0</Text>
      </ScrollView>

      {/* Currency Selection Modal */}
      <Modal
        visible={showCurrencyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCurrencyModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1}
          onPress={() => setShowCurrencyModal(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Currency</Text>
              <TouchableOpacity onPress={() => setShowCurrencyModal(false)}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Search currencies..."
              placeholderTextColor={Colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <ScrollView style={styles.currencyList}>
              {CURRENCIES.filter(c => 
                c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.code.toLowerCase().includes(searchQuery.toLowerCase())
              ).map((currency) => (
                <TouchableOpacity
                  key={currency.code}
                  style={[
                    styles.currencyItem,
                    selectedCurrency === currency.code && styles.currencyItemSelected,
                  ]}
                  onPress={() => handleCurrencySelect(currency.code)}
                >
                  <View style={styles.currencyInfo}>
                    <Text style={styles.currencySymbol}>{currency.symbol}</Text>
                    <Text style={styles.currencyCode}>{currency.code}</Text>
                  </View>
                  <Text style={styles.currencyName}>{currency.name}</Text>
                  {selectedCurrency === currency.code && (
                    <Ionicons name="checkmark" size={20} color={Colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginLeft: 20,
    marginBottom: 12,
    marginTop: 8,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  settingItemRight: {
    alignItems: 'flex-end',
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingValue: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginRight: 4,
  },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.textSecondary,
    padding: 2,
  },
  toggleActive: {
    backgroundColor: Colors.primary,
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  toggleKnobActive: {
    transform: [{ translateX: 20 }],
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.06)',
    marginLeft: 68,
  },
  logoutButton: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 8,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.error,
  },
  versionText: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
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
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  searchInput: {
    margin: 12,
    marginBottom: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.background,
    borderRadius: 12,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  currencyList: {
    maxHeight: 400,
  },
  currencyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  currencyItemSelected: {
    backgroundColor: Colors.background,
  },
  currencyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: '600',
    marginRight: 12,
    color: Colors.textPrimary,
  },
  currencyCode: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  currencyName: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginRight: 8,
  },
});

export default SettingsScreen;
