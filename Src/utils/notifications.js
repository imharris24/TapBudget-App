import { Platform } from 'react-native';

let Notifications = null;

function ensureNotifications() {
  if (Notifications) return true;
  try {
    Notifications = require('expo-' + 'notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    return true;
  } catch (_) {
    return false;
  }
}

export async function requestPermissions() {
  if (!ensureNotifications()) return false;
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return false;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('daily-reminder', {
        name: 'Daily Reminder',
        description: 'Reminds you to record your expenses and income',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        sound: true,
      });
    }
    return true;
  } catch (_) {
    return false;
  }
}

export async function scheduleReminder(hour, minute, days) {
  if (!ensureNotifications()) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!days || days.length === 0) return;
    for (const day of days) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'TapBudget Reminder',
          body: "Don't forget to record your expenses and income for today!",
          sound: true,
        },
        trigger: {
          type: 'weekly',
          weekday: day + 1,
          hour,
          minute,
        },
      });
    }
  } catch (_) {}
}

export async function cancelReminder() {
  if (!ensureNotifications()) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (_) {}
}
