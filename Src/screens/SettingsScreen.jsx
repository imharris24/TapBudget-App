import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Linking } from 'react-native';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { getCurrency, setCurrency, CURRENCIES, getReminderSettings, setReminderSettings } from '../utils/database';
import { requestPermissions, applyReminderSettings, openExactAlarmSettings, getNextReminderPreview, getBackgroundDeliveryStatus, canScheduleExactAlarms } from '../utils/notifications';
import { useSecurity } from '../context/SecurityContext';
import useReloadOnActive from '../utils/useReloadOnActive';
import {
  isBiometricAvailable,
  authenticateBiometric,
  enableBiometric,
  getBiometricLabel,
} from '../utils/security';
import {
  Screen,
  Card,
  ValueRow,
  SwitchRow,
  CheckboxRow,
  PickerField,
  GroupLabel,
  BottomSheet,
  TextField,
  ConfirmDialog,
  LoadingState,
} from '../components/ui';

const DAY_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Currency picker as a native `BottomSheet` (`ROADMAP` Phase 4): RN search
 * field + RN list rows live entirely inside the sheet's content (H1 — the
 * sheet is its own subtree, not interleaved with the settings rows).
 */
const CurrencySheet = ({ visible, selectedCurrency, onSelect, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!visible) setSearchQuery('');
  }, [visible]);

  const filtered = CURRENCIES.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <BottomSheet
      visible={visible}
      onDismiss={() => { setSearchQuery(''); onClose(); }}
      title="Select Currency"
      snapPoints={['full']}
    >
      <TextField
        label="Search"
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search currencies..."
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.currencyList}
      >
        {filtered.length === 0 ? (
          <View style={styles.currencyEmpty}>
            <Ionicons name="search-outline" size={32} color={Colors.textSecondary} />
            <Text style={styles.currencyEmptyText}>No currencies found</Text>
          </View>
        ) : (
          filtered.map((currency) => (
            <TouchableOpacity
              key={currency.code}
              style={[
                styles.currencyItem,
                selectedCurrency === currency.code && styles.currencyItemSelected,
              ]}
              onPress={() => onSelect(currency.code)}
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
    </BottomSheet>
  );
};

/** Brand-layer info row (status/preview cards only — no native rows here, H1). */
const InfoRow = ({ icon, title, description, onPress, warning = false }) => (
  <TouchableOpacity
    style={styles.settingItem}
    onPress={onPress}
    disabled={!onPress}
    activeOpacity={onPress ? 0.7 : 1}
  >
    <View style={styles.settingItemLeft}>
      <View style={[styles.iconContainer, warning && styles.iconContainerWarning]}>
        <Ionicons name={icon} size={24} color={warning ? '#D97706' : Colors.primary} />
      </View>
      <View style={styles.settingTextContainer}>
        <Text style={[styles.settingTitle, warning && styles.settingTitleWarning]}>{title}</Text>
        {description ? <Text style={styles.settingDescription}>{description}</Text> : null}
      </View>
    </View>
    {onPress ? <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} /> : null}
  </TouchableOpacity>
);

const SettingsScreen = () => {
  const router = useRouter();
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [loading, setLoading] = useState(true);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(20);
  const [reminderMinute, setReminderMinute] = useState(0);
  const [reminderDays, setReminderDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [nextReminderPreview, setNextReminderPreview] = useState('');
  const [deliveryStatus, setDeliveryStatus] = useState(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState('biometrics');
  const { pinEnabled, biometricEnabled, onSecuritySettingsChanged } = useSecurity();

  const previewRequestRef = useRef(0);

  const refreshReminderPreview = async (enabled, hour, minute, days) => {
    // Monotonic token: only the most recent request may write to state, so
    // rapid setting changes can't leave a stale preview behind.
    const requestId = ++previewRequestRef.current;
    if (!enabled) {
      setNextReminderPreview('');
      setDeliveryStatus(null);
      return;
    }
    try {
      const [preview, status] = await Promise.all([
        getNextReminderPreview({ enabled: true, hour, minute, days }),
        getBackgroundDeliveryStatus(),
      ]);
      if (requestId !== previewRequestRef.current) return;
      setNextReminderPreview(preview || '');
      setDeliveryStatus(status);
    } catch (error) {
      if (requestId !== previewRequestRef.current) return;
      console.warn('refreshReminderPreview failed', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [])
  );

  useEffect(() => () => {
    previewRequestRef.current += 1;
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
    } catch (error) {
      console.error('Error saving currency:', error);
    }
  };

  const getDaysSummary = (days) => {
    if (days.length === 7) return 'Every day';
    if (days.length === 5 && days.every(d => d >= 1 && d <= 5)) return 'Weekdays';
    if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends';
    return days.map(d => DAY_SHORT[d]).join(', ');
  };

  const formatTime = (hour, minute) => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const h = hour % 12 || 12;
    return `${h}:${minute.toString().padStart(2, '0')} ${period}`;
  };

  const handleReminderToggle = async (value) => {
    if (value) {
      const granted = await requestPermissions();
      if (!granted) {
        await ConfirmDialog.alert(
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
          await ConfirmDialog.alert(
            'Allow Alarms & Reminders',
            'TapBudget needs "Alarms & reminders" permission so reminders work when the app is closed. Enable it in the settings screen that just opened, then come back — reminders will schedule automatically.'
          );
          refreshReminderPreview(true, reminderHour, reminderMinute, reminderDays);
          return;
        }
        setReminderEnabled(false);
        await setReminderSettings({ ...settings, enabled: false });
        await ConfirmDialog.alert(
          'Reminder Disabled',
          'TapBudget could not schedule reminders. Please make sure notifications are enabled for TapBudget in your device settings, then try again.'
        );
        return;
      }
      refreshReminderPreview(true, reminderHour, reminderMinute, reminderDays);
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

  // Native time field (`@expo/ui` DateTimePicker via `PickerField`) replaces
  // the hand-rolled WheelColumn + modal; any minute is now selectable.
  const reminderTimeDate = new Date();
  reminderTimeDate.setHours(reminderHour, reminderMinute, 0, 0);

  const handleTimeChange = async (date) => {
    const hour24 = date.getHours();
    const minute = date.getMinutes();
    setReminderHour(hour24);
    setReminderMinute(minute);
    if (reminderEnabled) {
      const settings = { enabled: true, hour: hour24, minute, days: reminderDays };
      await setReminderSettings(settings);
      await applyReminderSettings(settings);
    }
  };

  const handleBiometricToggle = async (value) => {
    if (value) {
      const ok = await authenticateBiometric();
      if (!ok) {
        await ConfirmDialog.alert(
          'Biometric Authentication',
          'Authentication was not successful. Please try again.'
        );
        return;
      }
      await enableBiometric();
      await onSecuritySettingsChanged();
    } else {
      router.push({ pathname: '/VerifyPinScreen', params: { action: 'disableBiometric' } });
    }
  };

  const handleDisablePin = () => {
    router.push({ pathname: '/VerifyPinScreen', params: { action: 'disablePin' } });
  };

  const getCurrencyDisplay = () => {
    const currency = CURRENCIES.find(c => c.code === selectedCurrency);
    return currency ? `${currency.code} (${currency.symbol})` : '';
  };

  if (loading) {
    return (
      <Screen title="Settings" scroll={false}>
        <LoadingState />
      </Screen>
    );
  }

  const appVersion = Constants.expoConfig?.version || '1.0.0';

  return (
    <Screen title="Settings" contentContainerStyle={styles.scrollContent}>
      {/* Preferences — native card */}
      <Text style={styles.sectionTitle}>Preferences</Text>
      <Card padded={false}>
        <View style={styles.cardBody}>
          <ValueRow
            icon="cash"
            label="Currency"
            subtitle="Base currency for budgets"
            value={getCurrencyDisplay()}
            chevron
            onPress={() => setShowCurrencyModal(true)}
          />
        </View>
      </Card>

      {/* Daily Reminder — native card (switch + time picker + day checkboxes) */}
      <Text style={styles.sectionTitle}>Daily Reminder</Text>
      <Card padded={false}>
        <View style={styles.cardBody}>
          <SwitchRow
            label="Daily Reminder"
            subtitle="Remind me to record expenses & income"
            value={reminderEnabled}
            onValueChange={handleReminderToggle}
          />
          {reminderEnabled && (
            <>
              <PickerField
                label="Reminder time"
                mode="time"
                date={reminderTimeDate}
                onDateChange={handleTimeChange}
              />
              <GroupLabel>{`Repeat On · ${getDaysSummary(reminderDays)}`}</GroupLabel>
              {DAY_NAMES.map((name, index) => (
                <CheckboxRow
                  key={index}
                  label={name}
                  checked={reminderDays.includes(index)}
                  onCheckedChange={(checked) => {
                    if (!checked && reminderDays.length === 1) return;
                    toggleDay(index);
                  }}
                />
              ))}
            </>
          )}
        </View>
      </Card>

      {/* Reminder status — RN card (informational rows only, H1) */}
      {reminderEnabled && ((deliveryStatus && !deliveryStatus.ready) || nextReminderPreview) ? (
        <Card padded={false} style={styles.statusCard}>
          <View style={styles.cardBody}>
            {deliveryStatus && !deliveryStatus.ready && (
              <>
                <InfoRow icon="warning-outline" title="Setup Required" description={deliveryStatus.reason} warning />
                {Platform.OS === 'android' && (
                  <InfoRow icon="settings-outline" title="Allow Exact Alarms" onPress={openExactAlarmSettings} />
                )}
              </>
            )}
            {nextReminderPreview ? (
              <InfoRow icon="alarm-outline" title="Next Reminder" description={nextReminderPreview} />
            ) : null}
          </View>
        </Card>
      ) : null}

      {/* Security — native card */}
      <Text style={styles.sectionTitle}>Security</Text>
      <Card padded={false}>
        <View style={styles.cardBody}>
          <ValueRow
            icon="lock"
            label={pinEnabled ? 'Change PIN' : 'Set Up PIN'}
            subtitle={pinEnabled ? 'Update your security PIN' : 'Protect your app with a PIN'}
            chevron
            onPress={() => router.push(pinEnabled ? '/ChangePinScreen' : '/PinSetupScreen')}
          />
          {pinEnabled && (
            <>
              <SwitchRow
                label="Biometric Login"
                subtitle={
                  biometricAvailable
                    ? `Use ${biometricLabel} to unlock`
                    : 'Biometrics not available on this device'
                }
                value={biometricEnabled}
                onValueChange={handleBiometricToggle}
                disabled={!biometricAvailable}
              />
              <ValueRow
                icon="lockOpen"
                label="Disable PIN"
                subtitle="Remove the app lock"
                chevron
                onPress={handleDisablePin}
              />
            </>
          )}
        </View>
      </Card>

      {/* About — native card */}
      <Text style={styles.sectionTitle}>About</Text>
      <Card padded={false}>
        <View style={styles.cardBody}>
          <ValueRow
            icon="help"
            label="Help & Support"
            subtitle="FAQs and contact"
            chevron
            onPress={() => router.push({ pathname: '/LegalDocumentScreen', params: { type: 'help' } })}
          />
          <ValueRow
            icon="document"
            label="Privacy Policy"
            subtitle="How we handle your data"
            chevron
            onPress={() => Linking.openURL('https://tap-budget-app.vercel.app/')}
          />
          <ValueRow
            icon="document"
            label="Terms of Service"
            subtitle="Usage terms and conditions"
            chevron
            onPress={() => router.push({ pathname: '/LegalDocumentScreen', params: { type: 'terms' } })}
          />
        </View>
      </Card>

      <Text style={styles.versionText}>TapBudget v{appVersion}</Text>

      <CurrencySheet
        visible={showCurrencyModal}
        selectedCurrency={selectedCurrency}
        onSelect={handleCurrencySelect}
        onClose={() => setShowCurrencyModal(false)}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xxxl,
  },
  sectionTitle: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: theme.spacing.sm + 2,
    marginTop: theme.spacing.lg,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  cardBody: {
    padding: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  statusCard: {
    marginTop: theme.spacing.md,
  },
  versionText: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.xxl,
    marginBottom: theme.spacing.sm,
  },

  // RN info rows (status card only)
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.lg,
    borderRadius: theme.radius.sm,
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
  iconContainerWarning: {
    backgroundColor: '#FEF3C7',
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
  settingTitleWarning: {
    color: Colors.primaryDark,
  },
  settingDescription: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
  },

  // Currency sheet list (RN content inside the native sheet)
  currencyList: {
    maxHeight: rs(460),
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
});

export default SettingsScreen;
