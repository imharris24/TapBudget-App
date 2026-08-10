import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Platform, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import { getCurrency, setCurrency, CURRENCIES, getReminderSettings, setReminderSettings } from '../utils/database';
import { restoreDefaultCategories, deleteDefaultCategories } from '../data/categoriesStore';
import { requestPermissions, scheduleReminder, cancelReminder } from '../utils/notifications';
import PageHeader from '../components/PageHeader';

const SettingsScreen = () => {
  const router = useRouter();
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [loading, setLoading] = useState(true);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(20);
  const [reminderMinute, setReminderMinute] = useState(0);
  const [reminderDays, setReminderDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tempHour, setTempHour] = useState(20);
  const [tempMinute, setTempMinute] = useState(0);
  const [biometricLogin, setBiometricLogin] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const [currency, reminder] = await Promise.all([getCurrency(), getReminderSettings()]);
      setSelectedCurrency(currency);
      if (reminder) {
        setReminderEnabled(reminder.enabled);
        setReminderHour(reminder.hour);
        setReminderMinute(reminder.minute);
        setReminderDays(reminder.days);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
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

  const HOURS = Array.from({ length: 24 }, (_, i) => i);
  const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
  const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const formatTime = (hour, minute) => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const h = hour % 12 || 12;
    return `${h}:${minute.toString().padStart(2, '0')} ${period}`;
  };

  const getDaysSummary = (days) => {
    if (days.length === 7) return 'Every day';
    if (days.length === 5 && days.every(d => d >= 1 && d <= 5)) return 'Weekdays';
    if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends';
    return days.map(d => DAY_LABELS[d]).join(', ');
  };

  const handleReminderToggle = async (value) => {
    if (value) {
      const granted = await requestPermissions();
      if (!granted) {
        Alert.alert(
          'Permission Required',
          'Please enable notifications in your device settings to receive reminders.'
        );
        return;
      }
      setReminderEnabled(true);
      await setReminderSettings({ enabled: true, hour: reminderHour, minute: reminderMinute, days: reminderDays });
      await scheduleReminder(reminderHour, reminderMinute, reminderDays);
    } else {
      setReminderEnabled(false);
      await setReminderSettings({ enabled: false, hour: reminderHour, minute: reminderMinute, days: reminderDays });
      await cancelReminder();
    }
  };

  const toggleDay = (index) => {
    setReminderDays(prev => {
      const next = prev.includes(index)
        ? prev.filter(d => d !== index)
        : [...prev, index].sort();
      if (next.length === 0) return prev;
      return next;
    });
  };

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (reminderEnabled) {
      setReminderSettings({ enabled: true, hour: reminderHour, minute: reminderMinute, days: reminderDays });
      scheduleReminder(reminderHour, reminderMinute, reminderDays).catch(() => {});
    }
  }, [reminderDays]);

  const openTimePicker = () => {
    setTempHour(reminderHour);
    setTempMinute(reminderMinute);
    setShowTimePicker(true);
  };

  const handleSaveTime = async () => {
    setReminderHour(tempHour);
    setReminderMinute(tempMinute);
    setShowTimePicker(false);
    if (reminderEnabled) {
      await setReminderSettings({ enabled: true, hour: tempHour, minute: tempMinute, days: reminderDays });
      await scheduleReminder(tempHour, tempMinute, reminderDays);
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

        {/* Daily Reminder Section */}
        <Text style={styles.sectionTitle}>Daily Reminder</Text>
        <View style={styles.sectionCard}>
          <SettingItem
            icon="notifications-outline"
            title="Daily Reminder"
            description="Remind me to record expenses & income"
            showToggle
            toggleValue={reminderEnabled}
            onToggle={() => handleReminderToggle(!reminderEnabled)}
          />
          {reminderEnabled && (
            <>
              <View style={styles.divider} />
              <TouchableOpacity style={styles.settingItem} onPress={openTimePicker}>
                <View style={styles.settingItemLeft}>
                  <View style={styles.iconContainer}>
                    <Ionicons name="time-outline" size={24} color={Colors.primary} />
                  </View>
                  <View style={styles.settingTextContainer}>
                    <Text style={styles.settingTitle}>Reminder Time</Text>
                    <Text style={styles.settingDescription}>Time of day for the reminder</Text>
                  </View>
                </View>
                <View style={styles.settingItemRight}>
                  <View style={styles.valueContainer}>
                    <Text style={styles.settingValue}>{formatTime(reminderHour, reminderMinute)}</Text>
                    <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                  </View>
                </View>
              </TouchableOpacity>
              <View style={styles.divider} />
              <View style={styles.reminderDaysSection}>
                <View style={styles.reminderDaysHeader}>
                  <View style={styles.iconContainer}>
                    <Ionicons name="calendar-outline" size={24} color={Colors.primary} />
                  </View>
                  <View style={styles.settingTextContainer}>
                    <Text style={styles.settingTitle}>Repeat On</Text>
                    <Text style={styles.settingDescription}>{getDaysSummary(reminderDays)}</Text>
                  </View>
                </View>
                <View style={styles.daysRow}>
                  {DAY_LABELS.map((label, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.dayButton,
                        reminderDays.includes(index) && styles.dayButtonActive,
                      ]}
                      onPress={() => toggleDay(index)}
                    >
                      <Text style={[
                        styles.dayButtonText,
                        reminderDays.includes(index) && styles.dayButtonTextActive,
                      ]}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </>
          )}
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

      {/* Time Picker Modal */}
      <Modal
        visible={showTimePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTimePicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowTimePicker(false)}
        >
          <View style={styles.timePickerModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Reminder Time</Text>
              <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={styles.timePickerBody}>
              <View style={styles.timePickerColumn}>
                <Text style={styles.timePickerLabel}>Hour</Text>
                <ScrollView
                  style={styles.timePickerList}
                  showsVerticalScrollIndicator={false}
                  ref={ref => { if (ref) { const idx = tempHour; ref.scrollTo({ y: idx * 44 - 88, animated: false }); }}}
                >
                  {HOURS.map(h => (
                    <TouchableOpacity
                      key={h}
                      style={[styles.timeOption, tempHour === h && styles.timeOptionSelected]}
                      onPress={() => setTempHour(h)}
                    >
                      <Text style={[styles.timeOptionText, tempHour === h && styles.timeOptionTextSelected]}>
                        {h.toString().padStart(2, '0')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              <Text style={styles.timeSeparator}>:</Text>
              <View style={styles.timePickerColumn}>
                <Text style={styles.timePickerLabel}>Min</Text>
                <ScrollView
                  style={styles.timePickerList}
                  showsVerticalScrollIndicator={false}
                  ref={ref => { if (ref) { const idx = MINUTES.indexOf(tempMinute); ref.scrollTo({ y: idx * 44 - 88, animated: false }); }}}
                >
                  {MINUTES.map(m => (
                    <TouchableOpacity
                      key={m}
                      style={[styles.timeOption, tempMinute === m && styles.timeOptionSelected]}
                      onPress={() => setTempMinute(m)}
                    >
                      <Text style={[styles.timeOptionText, tempMinute === m && styles.timeOptionTextSelected]}>
                        {m.toString().padStart(2, '0')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveTime}>
              <Text style={styles.saveButtonText}>Set Time</Text>
            </TouchableOpacity>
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

  // Reminder Days
  reminderDaysSection: {
    padding: 16,
  },
  reminderDaysHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  dayButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButtonActive: {
    backgroundColor: Colors.primary,
  },
  dayButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  dayButtonTextActive: {
    color: '#FFFFFF',
  },

  // Time Picker Modal
  timePickerModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  timePickerBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 40,
  },
  timePickerColumn: {
    alignItems: 'center',
    flex: 1,
  },
  timePickerLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 8,
    fontWeight: '500',
  },
  timePickerList: {
    maxHeight: 220,
    width: '100%',
  },
  timeSeparator: {
    fontSize: 28,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginHorizontal: 8,
    marginTop: 24,
  },
  timeOption: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginVertical: 2,
  },
  timeOptionSelected: {
    backgroundColor: Colors.primary,
  },
  timeOptionText: {
    fontSize: 20,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  timeOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  saveButton: {
    marginHorizontal: 20,
    marginBottom: 34,
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default SettingsScreen;
