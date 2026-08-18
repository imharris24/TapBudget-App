import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Platform, Alert, TextInput, Keyboard, Pressable, ActivityIndicator, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useEffect, useRef, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { getCurrency, setCurrency, CURRENCIES, getReminderSettings, setReminderSettings } from '../utils/database';
import { requestPermissions, applyReminderSettings, openBatteryOptimizationSettings, openExactAlarmSettings, getNextReminderPreview, getBackgroundDeliveryStatus, canScheduleExactAlarms } from '../utils/notifications';
import PageHeader from '../components/PageHeader';
import { useSecurity } from '../context/SecurityContext';
import useReloadOnActive from '../utils/useReloadOnActive';
import {
  isBiometricAvailable,
  authenticateBiometric,
  enableBiometric,
  getBiometricLabel,
} from '../utils/security';

const WHEEL_ITEM_HEIGHT = 48;
const WHEEL_COLUMN_HEIGHT = WHEEL_ITEM_HEIGHT * 3;

const WheelColumn = ({ items, value, onChange, format, visible }) => {
  const scrollRef = useRef(null);
  const [offsetY, setOffsetY] = useState(0);
  const isUserScrolling = useRef(false);
  const snapTimer = useRef(null);

  const getIndexForValue = useCallback((val) => {
    let idx = items.indexOf(val);
    if (idx === -1 && items.length > 0) {
      idx = items.reduce(
        (best, item, i) => (Math.abs(item - val) < Math.abs(items[best] - val) ? i : best),
        0
      );
    }
    return Math.max(0, Math.min(items.length - 1, idx));
  }, [items]);

  const scrollToIndex = useCallback((idx, animated = true) => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ y: idx * WHEEL_ITEM_HEIGHT, animated });
    }
    setOffsetY(idx * WHEEL_ITEM_HEIGHT);
  }, []);

  useEffect(() => {
    if (visible) {
      const idx = getIndexForValue(value);
      requestAnimationFrame(() => scrollToIndex(idx, false));
    }
  }, [visible, getIndexForValue, scrollToIndex, value]);

  useEffect(() => {
    if (visible && !isUserScrolling.current) {
      const idx = getIndexForValue(value);
      scrollToIndex(idx, false);
    }
  }, [value, visible, getIndexForValue, scrollToIndex]);

  const snapToOffset = useCallback((y) => {
    const idx = Math.round(y / WHEEL_ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(items.length - 1, idx));
    scrollToIndex(clamped, true);
    if (items[clamped] !== value) onChange(items[clamped]);
  }, [items, value, onChange, scrollToIndex]);

  const handleScrollEnd = useCallback((e) => {
    isUserScrolling.current = false;
    snapToOffset(e.nativeEvent.contentOffset.y);
  }, [snapToOffset]);

  const handleScrollBegin = useCallback(() => {
    isUserScrolling.current = true;
    if (snapTimer.current) clearTimeout(snapTimer.current);
  }, []);

  const handleScrollEndDrag = useCallback((e) => {
    if (snapTimer.current) clearTimeout(snapTimer.current);
    snapTimer.current = setTimeout(() => {
      if (isUserScrolling.current) {
        handleScrollEnd(e);
      }
    }, 120);
  }, [handleScrollEnd]);

  useEffect(() => () => {
    if (snapTimer.current) clearTimeout(snapTimer.current);
  }, []);

  const center = WHEEL_COLUMN_HEIGHT / 2;

  return (
    <View style={styles.wheelColumn}>
      <ScrollView
        ref={scrollRef}
        style={styles.wheelScroll}
        contentContainerStyle={{ paddingVertical: WHEEL_ITEM_HEIGHT }}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        snapToAlignment="center"
        decelerationRate="fast"
        nestedScrollEnabled
        onScroll={(e) => setOffsetY(e.nativeEvent.contentOffset.y)}
        onScrollBeginDrag={handleScrollBegin}
        onMomentumScrollBegin={handleScrollBegin}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollEnd={handleScrollEnd}
        scrollEventThrottle={16}
      >
        {items.map((item, i) => {
          const itemCenter = i * WHEEL_ITEM_HEIGHT + WHEEL_ITEM_HEIGHT / 2;
          const distance = Math.abs(itemCenter - (offsetY + center)) / WHEEL_ITEM_HEIGHT;
          const scale = Math.max(0.82, 1 - distance * 0.12);
          const opacity = Math.max(0.35, 1 - distance * 0.32);
          const selected = item === value;
          return (
            <TouchableOpacity
              key={item}
              style={[styles.wheelItem, { transform: [{ scale }], opacity }]}
              onPress={() => {
                isUserScrolling.current = false;
                onChange(item);
                scrollToIndex(i, true);
              }}
              activeOpacity={0.6}
            >
              <Text style={[styles.wheelItemText, selected && styles.wheelItemTextSelected]}>
                {format(item)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.wheelSelectionBar} pointerEvents="none" />
      <LinearGradient pointerEvents="none" colors={['#F8FAFC', 'rgba(248,250,252,0)']} style={styles.wheelFadeTop} />
      <LinearGradient pointerEvents="none" colors={['rgba(248,250,252,0)', '#F8FAFC']} style={styles.wheelFadeBottom} />
    </View>
  );
};

const SettingsScreen = () => {
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [loading, setLoading] = useState(true);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(20);
  const [reminderMinute, setReminderMinute] = useState(0);
  const [reminderDays, setReminderDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [nextReminderPreview, setNextReminderPreview] = useState('');
  const [deliveryStatus, setDeliveryStatus] = useState(null);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tempHour12, setTempHour12] = useState(8);
  const [tempMinute, setTempMinute] = useState(0);
  const [tempPeriod, setTempPeriod] = useState('AM');
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState('biometrics');
  const { pinEnabled, biometricEnabled, onSecuritySettingsChanged } = useSecurity();

  const refreshReminderPreview = async (enabled, hour, minute, days) => {
    if (!enabled) {
      setNextReminderPreview('');
      setDeliveryStatus(null);
      return;
    }
    const [preview, status] = await Promise.all([
      getNextReminderPreview({ enabled: true, hour, minute, days }),
      getBackgroundDeliveryStatus(),
    ]);
    setNextReminderPreview(preview || '');
    setDeliveryStatus(status);
  };

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => setKeyboardHeight(e.endCoordinates.height));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    refreshReminderPreview(reminderEnabled, reminderHour, reminderMinute, reminderDays);
  }, [reminderEnabled, reminderHour, reminderMinute, reminderDays]);

  const loadSettings = async () => {
    try {
      const [currency, reminder, available, label] = await Promise.all([
        getCurrency(),
        getReminderSettings(),
        isBiometricAvailable(),
        getBiometricLabel(),
      ]);
      setSelectedCurrency(currency);
      setBiometricAvailable(available);
      setBiometricLabel(label);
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

  useReloadOnActive(() => {
    loadSettings();
    refreshReminderPreview(reminderEnabled, reminderHour, reminderMinute, reminderDays);
  });

  const handleCurrencySelect = async (currencyCode) => {
    try {
      await setCurrency(currencyCode);
      setSelectedCurrency(currencyCode);
      setShowCurrencyModal(false);
      setSearchQuery('');
    } catch (error) {
      console.error('Error saving currency:', error);
    }
  };

  const closeCurrencyModal = () => {
    setShowCurrencyModal(false);
    setSearchQuery('');
  };

  const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
  const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
  const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const formatTime = (hour, minute) => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const h = hour % 12 || 12;
    return `${h}:${minute.toString().padStart(2, '0')} ${period}`;
  };

  const formatTimePreview = (hour12, minute, period) =>
    `${hour12}:${minute.toString().padStart(2, '0')}`;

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
      const settings = { enabled: true, hour: reminderHour, minute: reminderMinute, days: reminderDays };
      setReminderEnabled(true);
      await setReminderSettings(settings);
      const scheduled = await applyReminderSettings(settings);
      if (!scheduled) {
        if (Platform.OS === 'android' && canScheduleExactAlarms() === false) {
          Alert.alert(
            'Allow Alarms & Reminders',
            'TapBudget needs "Alarms & reminders" permission so reminders work when the app is closed. Enable it in the settings screen that just opened, then come back — reminders will schedule automatically.',
            [{ text: 'OK' }]
          );
          refreshReminderPreview(true, reminderHour, reminderMinute, reminderDays);
          return;
        }
        setReminderEnabled(false);
        await setReminderSettings({ ...settings, enabled: false });
        Alert.alert(
          'Reminder Disabled',
          'TapBudget could not schedule reminders. Please make sure notifications are enabled for TapBudget in your device settings, then try again.'
        );
        return;
      }
      refreshReminderPreview(true, reminderHour, reminderMinute, reminderDays);
      if (Platform.OS === 'android') {
        try {
          const shown = await AsyncStorage.getItem('batteryGuidanceShown');
          if (shown !== 'true') {
            await AsyncStorage.setItem('batteryGuidanceShown', 'true');
            Alert.alert(
              'Background Reminders',
              'Allow notifications and "Alarms & reminders" for TapBudget so reminders fire when the app is closed. On Samsung/Xiaomi/Oppo also disable battery optimization for this app.',
              [
                { text: 'Not Now', style: 'cancel' },
                { text: 'Allow Exact Alarms', onPress: () => openExactAlarmSettings() },
                { text: 'Battery Settings', onPress: () => openBatteryOptimizationSettings() },
              ]
            );
          }
        } catch (_) {}
      }
    } else {
      const settings = { enabled: false, hour: reminderHour, minute: reminderMinute, days: reminderDays };
      setReminderEnabled(false);
      await setReminderSettings(settings);
      await applyReminderSettings(settings);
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
      const settings = { enabled: true, hour: reminderHour, minute: reminderMinute, days: reminderDays };
      setReminderSettings(settings);
      applyReminderSettings(settings).catch(() => {});
    }
  }, [reminderDays]);

  const openTimePicker = () => {
    const minuteOnGrid = MINUTES.includes(reminderMinute)
      ? reminderMinute
      : MINUTES.reduce((best, m) =>
          Math.abs(m - reminderMinute) < Math.abs(best - reminderMinute) ? m : best, MINUTES[0]);
    setTempHour12(reminderHour % 12 || 12);
    setTempMinute(minuteOnGrid);
    setTempPeriod(reminderHour >= 12 ? 'PM' : 'AM');
    setShowTimePicker(true);
  };

  const handleSaveTime = async () => {
    let hour24 = tempHour12 % 12;
    if (tempPeriod === 'PM') hour24 += 12;
    setReminderHour(hour24);
    setReminderMinute(tempMinute);
    setShowTimePicker(false);
    if (reminderEnabled) {
      const settings = { enabled: true, hour: hour24, minute: tempMinute, days: reminderDays };
      await setReminderSettings(settings);
      await applyReminderSettings(settings);
    }
  };

  const handleBiometricToggle = async (value) => {
    if (value) {
      const ok = await authenticateBiometric();
      if (!ok) {
        Alert.alert(
          'Biometric Authentication',
          'Authentication was not successful. Please try again.'
        );
        return;
      }
      await enableBiometric();
      await onSecuritySettingsChanged();
    } else {
      router.push({ pathname: '/screens/VerifyPinScreen', params: { action: 'disableBiometric' } });
    }
  };

  const handleDisablePin = () => {
    router.push({ pathname: '/screens/VerifyPinScreen', params: { action: 'disablePin' } });
  };

  const getCurrencyDisplay = () => {
    const currency = CURRENCIES.find(c => c.code === selectedCurrency);
    return currency ? `${currency.code} (${currency.symbol})` : 'USD ($)';
  };

  const SettingItem = ({ icon, title, description, value, showToggle, toggleValue, onToggle, onPress, showChevron, disabled }) => {
    const isDisabled = disabled || (!onPress && !showToggle);
    return (
    <TouchableOpacity style={[styles.settingItem, isDisabled && styles.settingItemDisabled]} onPress={onPress} disabled={isDisabled}>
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
            style={[styles.toggle, toggleValue && styles.toggleActive, isDisabled && styles.toggleDisabled]} 
            onPress={onToggle}
            disabled={isDisabled}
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
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right']}>
        <PageHeader title="Settings" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const filteredCurrencies = CURRENCIES.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const appVersion = Constants.expoConfig?.version || '1.0.0';

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <PageHeader title="Settings" />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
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
              {deliveryStatus && !deliveryStatus.ready && (
                <>
                  <View style={styles.settingItem}>
                    <View style={styles.settingItemLeft}>
                      <View style={[styles.iconContainer, { backgroundColor: '#FEF3C7' }]}>
                        <Ionicons name="warning-outline" size={24} color="#D97706" />
                      </View>
                      <View style={styles.settingTextContainer}>
                        <Text style={styles.settingTitle}>Setup Required</Text>
                        <Text style={styles.settingDescription}>{deliveryStatus.reason}</Text>
                      </View>
                    </View>
                  </View>
                  {Platform.OS === 'android' && (
                    <TouchableOpacity style={styles.settingItem} onPress={openExactAlarmSettings}>
                      <View style={styles.settingItemLeft}>
                        <View style={styles.iconContainer}>
                          <Ionicons name="settings-outline" size={24} color={Colors.primary} />
                        </View>
                        <View style={styles.settingTextContainer}>
                          <Text style={[styles.settingTitle, { color: Colors.primary }]}>Allow Exact Alarms</Text>
                        </View>
                      </View>
                      <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  )}
                  <View style={styles.divider} />
                </>
              )}
              {nextReminderPreview ? (
                <>
                  <View style={styles.settingItem}>
                    <View style={styles.settingItemLeft}>
                      <View style={styles.iconContainer}>
                        <Ionicons name="alarm-outline" size={24} color={Colors.primary} />
                      </View>
                      <View style={styles.settingTextContainer}>
                        <Text style={styles.settingTitle}>Next Reminder</Text>
                        <Text style={styles.settingDescription}>{nextReminderPreview}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.divider} />
                </>
              ) : null}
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
            icon="lock-closed-outline"
            title={pinEnabled ? 'Change PIN' : 'Set Up PIN'}
            description={pinEnabled ? 'Update your security PIN' : 'Protect your app with a PIN'}
            showChevron
            onPress={() => router.push(pinEnabled ? '/screens/ChangePinScreen' : '/screens/PinSetupScreen')}
          />
          {pinEnabled && (
            <>
              <View style={styles.divider} />
              <SettingItem
                icon="finger-print-outline"
                title="Biometric Login"
                description={
                  biometricAvailable
                    ? `Use ${biometricLabel} to unlock`
                    : 'Biometrics not available on this device'
                }
                showToggle
                toggleValue={biometricEnabled}
                onToggle={() => handleBiometricToggle(!biometricEnabled)}
                disabled={!biometricAvailable}
              />
              <View style={styles.divider} />
              <SettingItem
                icon="lock-open-outline"
                title="Disable PIN"
                description="Remove the app lock"
                showChevron
                onPress={handleDisablePin}
              />
            </>
          )}
        </View>

        {/* About Section */}
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.sectionCard}>
          <SettingItem
            icon="help-circle-outline"
            title="Help & Support"
            description="FAQs and contact"
            showChevron
            onPress={() => router.push({ pathname: '/screens/LegalDocumentScreen', params: { type: 'help' } })}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="document-text-outline"
            title="Privacy Policy"
            description="How we handle your data"
            showChevron
            onPress={() => router.push({ pathname: '/screens/LegalDocumentScreen', params: { type: 'privacy' } })}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="document-outline"
            title="Terms of Service"
            description="Usage terms and conditions"
            showChevron
            onPress={() => router.push({ pathname: '/screens/LegalDocumentScreen', params: { type: 'terms' } })}
          />
        </View>

        <Text style={styles.versionText}>TapBudget v{appVersion}</Text>
      </ScrollView>

      {/* Currency Selection Modal */}
      <Modal
        visible={showCurrencyModal}
        transparent
        animationType="slide"
        onRequestClose={closeCurrencyModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={closeCurrencyModal} />
          <View style={[
            styles.modalContent,
            { paddingBottom: insets.bottom },
            keyboardHeight > 0 && {
              height: Math.max(0, windowHeight - keyboardHeight - 8),
              maxHeight: Math.max(0, windowHeight - keyboardHeight - 8),
              marginBottom: keyboardHeight + 8,
              paddingTop: insets.top,
              minHeight: 0,
            },
          ]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Currency</Text>
              <TouchableOpacity onPress={closeCurrencyModal}>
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
              returnKeyType="search"
            />
            <ScrollView
              style={styles.currencyList}
              contentContainerStyle={filteredCurrencies.length === 0 ? styles.currencyEmptyContent : undefined}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {filteredCurrencies.length === 0 ? (
                <View style={styles.currencyEmpty}>
                  <Ionicons name="search-outline" size={32} color={Colors.textSecondary} />
                  <Text style={styles.currencyEmptyText}>No currencies found</Text>
                </View>
              ) : (
                filteredCurrencies.map((currency) => (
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
                    <Text style={styles.currencyName} numberOfLines={1} ellipsizeMode="tail">{currency.name}</Text>
                    <View style={styles.currencyCheckmark}>
                      {selectedCurrency === currency.code && (
                        <Ionicons name="checkmark" size={20} color={Colors.primary} />
                      )}
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Time Picker Modal */}
      <Modal
        visible={showTimePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTimePicker(false)}
      >
        <View style={styles.timePickerOverlay}>
          <TouchableOpacity
            style={styles.timePickerBackdrop}
            activeOpacity={1}
            onPress={() => setShowTimePicker(false)}
          />
          <View style={styles.timePickerModal}>
            <SafeAreaView edges={['bottom']}>
            <View style={styles.sheetGrabber} />
            <View style={styles.timePickerHeader}>
              <View style={styles.timePickerHeaderLeft}>
                <View style={styles.timeIconBadge}>
                  <Ionicons name="time-outline" size={20} color={Colors.primary} />
                </View>
                <View>
                  <Text style={styles.timePickerTitle}>Reminder Time</Text>
                  <Text style={styles.timePickerSubtitle}>When should we remind you?</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.closeButton} onPress={() => setShowTimePicker(false)}>
                <Ionicons name="close" size={20} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.timeHero}>
              <Text style={styles.timeHeroText}>
                {formatTimePreview(tempHour12, tempMinute, tempPeriod)}
                <Text style={styles.timeHeroPeriod}> {tempPeriod}</Text>
              </Text>
            </View>

            <View style={styles.wheelsContainer}>
              <View style={styles.wheelsRow}>
                <WheelColumn
                  items={HOURS_12}
                  value={tempHour12}
                  onChange={setTempHour12}
                  format={(h) => h.toString().padStart(2, '0')}
                  visible={showTimePicker}
                />
                <Text style={styles.wheelColon}>:</Text>
                <WheelColumn
                  items={MINUTES}
                  value={tempMinute}
                  onChange={setTempMinute}
                  format={(m) => m.toString().padStart(2, '0')}
                  visible={showTimePicker}
                />
              </View>
            </View>

            <View style={styles.periodToggle}>
              {['AM', 'PM'].map((period) => (
                <TouchableOpacity
                  key={period}
                  style={[styles.periodButton, tempPeriod === period && styles.periodButtonActive]}
                  onPress={() => setTempPeriod(period)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.periodButtonText, tempPeriod === period && styles.periodButtonTextActive]}>
                    {period}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.saveButton} onPress={handleSaveTime}>
              <Ionicons name="checkmark" size={18} color="#FFFFFF" />
              <Text style={styles.saveButtonText}>Set Time</Text>
            </TouchableOpacity>
            </SafeAreaView>
          </View>
        </View>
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
  scrollContent: {
    paddingBottom: theme.spacing.xxxl,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
  },
  sectionTitle: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginLeft: theme.spacing.xxl,
    marginBottom: theme.spacing.sm + 2,
    marginTop: theme.spacing.sm,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    marginHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.xl,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.lg,
  },
  settingItemDisabled: {
    opacity: 0.45,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: rs(40),
    height: rs(40),
    borderRadius: theme.radius.md,
    backgroundColor: Colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '500',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: theme.typography.caption.fontSize,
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
    fontSize: theme.typography.caption.fontSize + 1,
    color: Colors.textSecondary,
    marginRight: theme.spacing.xs,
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
  toggleDisabled: {
    opacity: 0.5,
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    ...theme.shadow.sm,
  },
  toggleKnobActive: {
    transform: [{ translateX: 20 }],
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.06)',
    marginLeft: rs(68),
  },
  versionText: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.xxl,
    marginBottom: theme.spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: theme.radius.xxl + 4,
    borderTopRightRadius: theme.radius.xxl + 4,
    maxHeight: '70%',
    minHeight: 280,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.xxl,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  modalTitle: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  searchInput: {
    margin: theme.spacing.md,
    marginBottom: theme.spacing.xs,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm + 2,
    backgroundColor: Colors.background,
    borderRadius: theme.radius.md,
    fontSize: theme.typography.input.fontSize - 1,
    color: Colors.textPrimary,
  },
  currencyList: {
    flexGrow: 1,
    flexShrink: 1,
  },
  currencyEmptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  currencyEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xl * 2,
    gap: theme.spacing.sm,
  },
  currencyEmptyText: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
  },
  currencyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  currencyItemSelected: {
    backgroundColor: Colors.background,
  },
  currencyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  currencySymbol: {
    fontSize: theme.typography.heading.fontSize + 2,
    fontWeight: '600',
    marginRight: theme.spacing.md,
    color: Colors.textPrimary,
  },
  currencyCode: {
    fontSize: theme.typography.input.fontSize,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  currencyName: {
    flex: 1,
    fontSize: theme.typography.caption.fontSize + 1,
    color: Colors.textSecondary,
  },
  currencyCheckmark: {
    flexShrink: 0,
    width: 24,
    height: 24,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },

  // Reminder Days
  reminderDaysSection: {
    padding: theme.spacing.lg,
  },
  reminderDaysHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  daysRow: {
    flexDirection: 'row',
    gap: theme.spacing.xs + 2,
  },
  dayButton: {
    flex: 1,
    maxWidth: rs(40),
    aspectRatio: 1,
    borderRadius: rs(20),
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButtonActive: {
    backgroundColor: Colors.primary,
  },
  dayButtonText: {
    fontSize: theme.typography.body.fontSize - 1,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  dayButtonTextActive: {
    color: '#FFFFFF',
  },

  // Time Picker Modal
  timePickerOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  timePickerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.55)',
  },
  timePickerModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: theme.radius.xxl + 4,
    borderTopRightRadius: theme.radius.xxl + 4,
  },
  sheetGrabber: {
    alignSelf: 'center',
    width: rs(40),
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(30,41,59,0.12)',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
  },
  timePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.xxl,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  timePickerHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  timeIconBadge: {
    width: rs(40),
    height: rs(40),
    borderRadius: theme.radius.md,
    backgroundColor: 'rgba(13,148,136,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timePickerTitle: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  timePickerSubtitle: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeButton: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeHero: {
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
  },
  timeHeroText: {
    fontSize: 52,
    fontWeight: '800',
    letterSpacing: -1,
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  timeHeroPeriod: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.primary,
  },
  wheelsContainer: {
    marginHorizontal: theme.spacing.xxl,
    backgroundColor: Colors.background,
    borderRadius: theme.radius.xxl,
    borderWidth: 1,
    borderColor: 'rgba(13,148,136,0.08)',
    paddingVertical: theme.spacing.md,
  },
  wheelsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  wheelColumn: {
    height: WHEEL_COLUMN_HEIGHT,
    width: rs(84),
    alignItems: 'center',
  },
  wheelScroll: {
    flex: 1,
    width: '100%',
  },
  wheelItem: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelItemText: {
    fontSize: 22,
    fontWeight: '600',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  wheelItemTextSelected: {
    color: Colors.primary,
    fontWeight: '700',
  },
  wheelSelectionBar: {
    position: 'absolute',
    top: WHEEL_ITEM_HEIGHT,
    left: 6,
    right: 6,
    height: WHEEL_ITEM_HEIGHT,
    backgroundColor: 'rgba(13,148,136,0.08)',
    borderRadius: theme.radius.md,
  },
  wheelFadeTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: rs(28),
  },
  wheelFadeBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: rs(28),
  },
  wheelColon: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  periodToggle: {
    flexDirection: 'row',
    alignSelf: 'center',
    marginTop: theme.spacing.xxl,
    backgroundColor: Colors.background,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xs,
  },
  periodButton: {
    paddingHorizontal: theme.spacing.lg + 10,
    paddingVertical: theme.spacing.sm + 2,
    borderRadius: theme.radius.sm + 3,
  },
  periodButtonActive: {
    backgroundColor: Colors.primary,
    ...theme.shadow.primary,
  },
  periodButtonText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  periodButtonTextActive: {
    color: '#FFFFFF',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginHorizontal: theme.spacing.xxl,
    marginTop: theme.spacing.xxl,
    marginBottom: theme.spacing.lg,
    backgroundColor: Colors.primary,
    paddingVertical: theme.spacing.lg,
    borderRadius: theme.radius.pill,
    ...theme.shadow.primary,
  },
  saveButtonText: {
    fontSize: theme.typography.button.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default SettingsScreen;
