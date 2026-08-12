import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as IntentLauncher from 'expo-intent-launcher';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { getReminderSettings } from './database';

const CHANNEL_ID = 'daily-reminder';
const REMINDER_SYNC_TASK = 'tapbudget-reminder-sync';

// Native foreground-service module (modules/tapbudget-reminder). Keeps the app
// process alive so Android can't silently drop the scheduled alarm. Safely
// absent until the next native rebuild.
const TapBudgetReminderService = requireOptionalNativeModule('TapBudgetReminderService');

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureChannel() {
  if (Platform.OS !== 'android') return true;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Daily Reminder',
      description: 'Reminds you to record your expenses and income',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      sound: true,
    });
    // Android ignores importance changes on an already-existing channel, so
    // verify the effective channel is not blocked/disabled by the user.
    const channel = await Notifications.getNotificationChannelAsync(CHANNEL_ID);
    if (channel && channel.importance === Notifications.AndroidImportance.NONE) {
      console.warn(
        `[Reminders] Notification channel "${CHANNEL_ID}" is disabled by the user. Reminders will not be shown.`
      );
      return false;
    }
    return true;
  } catch (error) {
    console.error('Failed to create notification channel:', error);
    return false;
  }
}

export async function requestPermissions() {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.warn('Notification permission not granted:', finalStatus);
      return false;
    }
    return await ensureChannel();
  } catch (error) {
    console.error('Error requesting notification permissions:', error);
    return false;
  }
}

export async function scheduleReminder(hour, minute, days) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!days || days.length === 0) return true;

    const channelReady = await ensureChannel();
    if (!channelReady) return false;

    for (const day of days) {
      const weekday = day + 1;
      await Notifications.scheduleNotificationAsync({
        identifier: `${CHANNEL_ID}-${weekday}`,
        content: {
          title: 'TapBudget Reminder',
          body: "Don't forget to record your expenses and income for today!",
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          channelId: CHANNEL_ID,
          weekday,
          hour,
          minute,
        },
      });
    }

    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    console.log(
      `[Reminders] Scheduled ${scheduled.length} notification(s) for ${days.length} day(s) at ${String(
        hour
      ).padStart(2, '0')}:${String(minute).padStart(2, '0')}.`
    );
    return true;
  } catch (error) {
    console.error('Failed to schedule reminders:', error);
    return false;
  }
}

export async function cancelReminder() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    console.log('[Reminders] All scheduled notifications cancelled.');
  } catch (error) {
    console.error('Failed to cancel reminders:', error);
  }
}

/**
 * Verifies that the daily reminder is registered with the OS and (re)schedules
 * it if it isn't.
 *
 * Android drops an app's scheduled alarms when its process is killed, when the
 * device reboots (SCHEDULE_EXACT_ALARM is revoked until the user re-grants it)
 * or when aggressive battery managers clear them. This is why reminders can
 * silently stop firing while the app is closed. Re-registering every time the
 * app becomes active repairs the schedule without user intervention.
 */
export async function ensureRemindersScheduled(settings) {
  if (!settings || !settings.enabled || !settings.days || settings.days.length === 0) {
    return false;
  }

  const granted = await requestPermissions();
  if (!granted) return false;

  const expectedCount = settings.days.length;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const reminderCount = scheduled.filter((n) => n.identifier?.startsWith(`${CHANNEL_ID}-`)).length;
    if (reminderCount === expectedCount) {
      return true;
    }
  } catch (_) {}

  return scheduleReminder(settings.hour, settings.minute, settings.days);
}

export async function getScheduledReminderInfo() {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled
      .filter((n) => n.identifier?.startsWith(`${CHANNEL_ID}-`))
      .map((n) => ({
        identifier: n.identifier,
        weekday: n.trigger?.weekday ?? null,
        hour: n.trigger?.hour ?? null,
        minute: n.trigger?.minute ?? null,
      }));
  } catch (error) {
    console.error('Failed to read scheduled reminders:', error);
    return [];
  }
}

// Same as ensureRemindersScheduled but never shows the permission dialog, making
// it safe to run from a headless background task.
async function rescheduleRemindersWithoutPrompt(settings) {
  if (!settings || !settings.enabled || !settings.days || settings.days.length === 0) {
    return false;
  }
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return false;
  } catch (_) {
    return false;
  }
  return scheduleReminder(settings.hour, settings.minute, settings.days);
}

/**
 * Workaround / keep-alive for reminders.
 *
 * Android (and especially aggressive OEM battery managers) drops an app's
 * scheduled alarms when its process is killed or when the device reboots. This
 * background task re-registers the reminders on a regular cadence via
 * WorkManager, so even with the app fully closed the OS keeps a fresh alarm for
 * the next reminder time. The task runs headlessly without any UI.
 */
TaskManager.defineTask(REMINDER_SYNC_TASK, async () => {
  try {
    const reminder = await getReminderSettings();
    if (reminder?.enabled) {
      await rescheduleRemindersWithoutPrompt(reminder);
    }
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (error) {
    console.error('[Reminders] Background sync task failed:', error);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

async function startKeepAliveService() {
  try {
    if (Platform.OS === 'android' && TapBudgetReminderService?.startKeepAlive) {
      await TapBudgetReminderService.startKeepAlive();
    }
  } catch (error) {
    console.error('[Reminders] Failed to start keep-alive service:', error);
  }
}

async function stopKeepAliveService() {
  try {
    if (Platform.OS === 'android' && TapBudgetReminderService?.stopKeepAlive) {
      await TapBudgetReminderService.stopKeepAlive();
    }
  } catch (error) {
    console.error('[Reminders] Failed to stop keep-alive service:', error);
  }
}

export async function registerReminderBackgroundSync() {
  try {
    await BackgroundTask.registerTaskAsync(REMINDER_SYNC_TASK, { minimumInterval: 15 });
  } catch (error) {
    console.error('[Reminders] Failed to register background sync task:', error);
  }
  await startKeepAliveService();
}

export async function unregisterReminderBackgroundSync() {
  try {
    await BackgroundTask.unregisterTaskAsync(REMINDER_SYNC_TASK);
  } catch (_) {}
  await stopKeepAliveService();
}

export async function openBatteryOptimizationSettings() {
  if (Platform.OS !== 'android') return;
  try {
    await IntentLauncher.startActivityAsync(
      'android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS'
    );
  } catch (error) {
    console.error('Failed to open battery optimization settings:', error);
  }
}

export async function openExactAlarmSettings() {
  if (Platform.OS !== 'android') return;
  try {
    await IntentLauncher.startActivityAsync('android.settings.REQUEST_SCHEDULE_EXACT_ALARM');
  } catch (error) {
    console.error('Failed to open exact alarm settings:', error);
  }
}