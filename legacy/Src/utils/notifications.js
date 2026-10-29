/**
 * Reminder notifications — fires via native AlarmManager.setAlarmClock.
 *
 * Android dev/production build: native AlarmManager.setAlarmClock via
 *   tapbudget-reminder module. Shows notification from native code — no JS
 *   runtime required. Survives Doze mode and process death.
 *
 * Android Expo Go / fallback: expo-notifications with DAILY triggers.
 *
 * Both paths require notification permission + exact-alarm permission on
 * Android 12+.
 */
import { Platform, AppState, Alert, NativeModules } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as IntentLauncher from 'expo-intent-launcher';
import Constants from 'expo-constants';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { getReminderSettings } from './database';

const CHANNEL_ID = 'daily-reminder';
const REMINDER_ID = 'tapbudget-daily-reminder';
const REMINDER_CONFIG_KEY = '@tapbudget/reminderConfig';
const PENDING_SCHEDULE_KEY = '@tapbudget/reminderPendingSchedule';
const PERMISSION_PROMPT_KEY = '@tapbudget/permissionPromptsShown';
const PERMISSION_DECLINED_KEY = '@tapbudget/permissionPromptsDeclined';
const PROMPT_RETRY_DAYS = 7;

let NativeReminder = requireOptionalNativeModule('TapBudgetReminderService');
if (!NativeReminder && Platform.OS === 'android' && NativeModules.TapBudgetReminderService) {
  NativeReminder = NativeModules.TapBudgetReminderService;
}
if (NativeReminder) {
  console.log('[Reminders] Native module loaded');
} else {
  console.warn('[Reminders] Native module unavailable — using expo-notifications fallback');
}
const useNativeAndroid =
  Platform.OS === 'android' && typeof NativeReminder?.scheduleReminders === 'function';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function reminderContent() {
  return {
    title: 'TapBudget Reminder',
    body: "Don't forget to record your expenses and income for today!",
    sound: true,
    data: { type: 'daily-reminder' },
    ...(Platform.OS === 'android'
      ? {
          channelId: CHANNEL_ID,
          priority: Notifications.AndroidNotificationPriority.MAX,
        }
      : {}),
  };
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return true;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Daily Reminder',
      description: 'Reminds you to record your expenses and income',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      sound: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
    const channel = await Notifications.getNotificationChannelAsync(CHANNEL_ID);
    return channel?.importance !== Notifications.AndroidImportance.NONE;
  } catch (error) {
    console.error('[Reminders] Failed to create channel:', error);
    return false;
  }
}

export async function requestPermissions() {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: false, allowSound: true },
      });
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return false;
    return ensureChannel();
  } catch (error) {
    console.error('[Reminders] Permission request failed:', error);
    return false;
  }
}

export function canScheduleExactAlarms() {
  if (Platform.OS !== 'android') return true;
  try {
    return NativeReminder?.canScheduleExactAlarms?.() ?? null;
  } catch (_) {
    return null;
  }
}

export async function getBackgroundDeliveryStatus() {
  const notifications = await Notifications.getPermissionsAsync();
  if (notifications.status !== 'granted') {
    return { ready: false, reason: 'Notification permission not granted' };
  }
  if (Platform.OS === 'android') {
    const exact = canScheduleExactAlarms();
    if (exact === false) {
      return {
        ready: false,
        reason: 'Exact alarm permission required for reminders when app is closed',
      };
    }
    if (useNativeAndroid) {
      return { ready: true, reason: 'Native alarms active — works when app is closed' };
    }
    if (!NativeReminder) {
      return {
        ready: true,
        reason: 'Using expo-notifications (best effort when app is in background)',
      };
    }
    if (exact === null) {
      return {
        ready: true,
        reason: 'Grant exact alarms for reliable background delivery',
      };
    }
    return { ready: true, reason: 'Scheduled — works when app is closed' };
  }
  return { ready: true, reason: 'Scheduled — works when app is closed' };
}

export async function openExactAlarmSettings() {
  if (Platform.OS !== 'android') return;
  try {
    await IntentLauncher.startActivityAsync('android.settings.REQUEST_SCHEDULE_EXACT_ALARM');
  } catch (error) {
    console.error('[Reminders] Failed to open exact alarm settings:', error);
  }
}

export async function openBatteryOptimizationSettings() {
  if (Platform.OS !== 'android') return;
  try {
    const pkg =
      Constants.expoConfig?.android?.package || 'com.peachxtechnologies.tapbudget';
    await IntentLauncher.startActivityAsync(
      'android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
      { data: `package:${pkg}` }
    );
  } catch (error) {
    console.error('[Reminders] Failed to open battery settings:', error);
  }
}

function confirmAndOpenSettings({ title, message, confirmLabel, open }) {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Not Now', style: 'cancel', onPress: () => resolve(false) },
      {
        text: confirmLabel,
        onPress: async () => {
          try {
            await open();
          } catch (error) {
            console.error('[Reminders] Failed to open settings:', error);
          }
          resolve(true);
        },
      },
    ]);
  });
}

export async function requestPermissionsOnLaunch() {
  await requestPermissions();
  if (Platform.OS !== 'android') return;

  try {
    const prompted = await AsyncStorage.getItem(PERMISSION_PROMPT_KEY);
    if (prompted === 'true') return;

    if (canScheduleExactAlarms() !== false) return;

    // A declined prompt must not lock the user out forever: retry after a
    // cooldown instead of recording it as shown.
    const declinedAt = Number(await AsyncStorage.getItem(PERMISSION_DECLINED_KEY)) || 0;
    const retryAfter = declinedAt + PROMPT_RETRY_DAYS * 24 * 60 * 60 * 1000;
    if (declinedAt && Date.now() < retryAfter) return;

    const accepted = await confirmAndOpenSettings({
      title: 'Allow Alarms & Reminders',
      message:
        'TapBudget can send a daily reminder so you never miss logging your spending. To deliver reminders on time when the app is closed, allow "Alarms & reminders" for TapBudget on the next screen.',
      confirmLabel: 'Open Settings',
      open: openExactAlarmSettings,
    });

    if (accepted) {
      await AsyncStorage.setItem(PERMISSION_PROMPT_KEY, 'true');
      await AsyncStorage.removeItem(PERMISSION_DECLINED_KEY);
    } else {
      await AsyncStorage.setItem(PERMISSION_DECLINED_KEY, String(Date.now()));
    }
  } catch (error) {
    console.error('[Reminders] Permission prompt failed:', error);
  }
}

export async function ensureBackgroundDeliveryReady(settings) {
  if (Platform.OS !== 'android') return true;

  const exact = canScheduleExactAlarms();
  if (exact !== false) return true;

  await AsyncStorage.setItem(PENDING_SCHEDULE_KEY, JSON.stringify(settings));
  await openExactAlarmSettings();
  return false;
}

async function completePendingSchedule() {
  const raw = await AsyncStorage.getItem(PENDING_SCHEDULE_KEY);
  if (!raw) return;
  const exact = canScheduleExactAlarms();
  if (exact === false) return;
  await AsyncStorage.removeItem(PENDING_SCHEDULE_KEY);
  const settings = JSON.parse(raw);
  await doSchedule(settings);
}

export function nextOccurrence(day, hour, minute, after = new Date()) {
  const target = new Date(after);
  const currentDay = after.getDay();
  let daysUntil = (day - currentDay + 7) % 7;
  target.setDate(target.getDate() + daysUntil);
  target.setHours(hour, minute, 0, 0);
  if (target.getTime() <= after.getTime()) {
    target.setDate(target.getDate() + 7);
  }
  return target;
}

export function computeNextReminderDate(hour, minute, days, after = new Date()) {
  if (!days?.length) return null;
  let nearest = null;
  for (const day of days) {
    const candidate = nextOccurrence(day, hour, minute, after);
    if (!nearest || candidate < nearest) nearest = candidate;
  }
  return nearest;
}

async function persistReminderConfig(settings) {
  await AsyncStorage.setItem(REMINDER_CONFIG_KEY, JSON.stringify(settings));
}

async function readReminderConfig() {
  try {
    const raw = await AsyncStorage.getItem(REMINDER_CONFIG_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return getReminderSettings();
}

async function cancelExpoReminder() {
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
  } catch (_) {}
}

async function cancelNativeReminder() {
  if (!useNativeAndroid) return;
  try {
    await NativeReminder.cancelReminders();
  } catch (_) {}
}

async function cancelAllScheduled() {
  await cancelExpoReminder();
  await cancelNativeReminder();
}

async function scheduleViaNative(settings) {
  await cancelExpoReminder();
  await ensureChannel();
  await NativeReminder.scheduleReminders(settings.hour, settings.minute, settings.days);
  console.log(
    `[Reminders] Native alarms set for ${settings.days.length} day(s) at ${String(
      settings.hour
    ).padStart(2, '0')}:${String(settings.minute).padStart(2, '0')}`
  );
  return true;
}

async function scheduleViaExpo(settings) {
  await cancelExpoReminder();
  const channelReady = await ensureChannel();
  if (!channelReady) return false;

  const allDays =
    settings.days.length === 7 && [0, 1, 2, 3, 4, 5, 6].every((d) => settings.days.includes(d));

  if (allDays) {
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: reminderContent(),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: settings.hour,
        minute: settings.minute,
        channelId: CHANNEL_ID,
      },
    });
    console.log(`[Reminders] Expo daily alarm at ${settings.hour}:${settings.minute}`);
    return true;
  }

  const nextDate = computeNextReminderDate(settings.hour, settings.minute, settings.days);
  if (!nextDate) return false;

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: reminderContent(),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: nextDate,
      channelId: CHANNEL_ID,
    },
  });
  console.log(`[Reminders] Expo alarm at ${nextDate.toLocaleString()}`);
  return true;
}

async function doSchedule(settings) {
  if (!settings?.enabled || !settings.days?.length) {
    await cancelAllScheduled();
    return true;
  }

  await persistReminderConfig(settings);

  if (useNativeAndroid) {
    return scheduleViaNative(settings);
  }

  return scheduleViaExpo(settings);
}

export async function scheduleNextReminder(settings) {
  return doSchedule(settings);
}

export async function scheduleReminder(hour, minute, days) {
  return doSchedule({ enabled: true, hour, minute, days });
}

export async function cancelReminder() {
  await cancelAllScheduled();
}

export async function applyReminderSettings(settings) {
  await persistReminderConfig(settings);

  if (!settings?.enabled) {
    await cancelReminder();
    await AsyncStorage.removeItem(PENDING_SCHEDULE_KEY);
    return true;
  }

  const granted = await requestPermissions();
  if (!granted) return false;

  const backgroundReady = await ensureBackgroundDeliveryReady(settings);
  if (!backgroundReady) return false;

  return doSchedule(settings);
}

export async function getNextReminderPreview(settings) {
  if (!settings?.enabled || !settings.days?.length) return null;
  const allDays =
    settings.days.length === 7 && [0, 1, 2, 3, 4, 5, 6].every((d) => settings.days.includes(d));
  if (allDays) {
    const h = settings.hour % 12 || 12;
    const period = settings.hour >= 12 ? 'PM' : 'AM';
    return `Every day at ${h}:${String(settings.minute).padStart(2, '0')} ${period}`;
  }
  const next = computeNextReminderDate(settings.hour, settings.minute, settings.days);
  if (!next) return null;
  return next.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export async function ensureRemindersScheduled(settings) {
  if (!settings?.enabled || !settings.days?.length) return false;
  const granted = await requestPermissions();
  if (!granted) return false;
  if (Platform.OS === 'android' && canScheduleExactAlarms() === false) return false;
  return doSchedule(settings);
}

let appStateSubscription = null;

export function initReminderSystem() {
  if (appStateSubscription) return;

  appStateSubscription = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    completePendingSchedule().catch(() => {});
    readReminderConfig().then((settings) => {
      if (settings?.enabled) {
        doSchedule(settings).catch(() => {});
      }
    });
  });
}

export async function bootstrapReminders() {
  if (useNativeAndroid) {
    try {
      if (NativeReminder?.stopKeepAlive) await NativeReminder.stopKeepAlive();
    } catch (_) {}
  }

  initReminderSystem();

  const settings = await getReminderSettings();
  if (!settings) return;

  await persistReminderConfig(settings);

  if (settings.enabled) {
    await requestPermissions();
    await doSchedule(settings);
  } else {
    await cancelAllScheduled();
  }
}

export async function stopLegacyKeepAlive() {
  if (Platform.OS !== 'android') return;
  try {
    if (NativeReminder?.stopKeepAlive) await NativeReminder.stopKeepAlive();
  } catch (_) {}
}
