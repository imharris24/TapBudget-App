import { Alert, Platform } from 'react-native';

/**
 * One confirmation API for the whole app (`DESIGN.md` §5.11).
 *
 * Titles state the outcome (`Delete Default Categories`), messages state the
 * consequence, buttons state the verb. Destructive confirms render with the
 * platform's destructive style and sit last (cancel-side per platform
 * convention handled by the platform).
 *
 * @param {object} options
 * @param {string} options.title Outcome-stating title.
 * @param {string} [options.message] Consequence of the action.
 * @param {string} [options.confirmLabel='Confirm'] Verb button label.
 * @param {string} [options.cancelLabel='Cancel']
 * @param {boolean} [options.destructive=false]
 * @param {boolean} [options.closeOnOverlay=true] Android: tapping outside resolves `false`.
 * @returns {Promise<boolean>} `true` when the user confirms.
 */
export function confirm({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  closeOnOverlay = true,
}) {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (value) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };

    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => settle(false) },
        { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => settle(true) },
      ],
      {
        cancelable: closeOnOverlay,
        onDismiss: () => settle(false),
        userInterfaceStyle: 'light',
      }
    );
  });
}

/**
 * Convenience wrapper for the common destructive case.
 * @param {Parameters<typeof confirm>[0]} options
 */
export function confirmDestructive(options) {
  return confirm({ ...options, destructive: true });
}

/**
 * Plain informational alert with a single OK button.
 * @param {string} title
 * @param {string} [message]
 */
export function alert(title, message) {
  return new Promise((resolve) => {
    Alert.alert(title, message, [{ text: 'OK', onPress: () => resolve(true) }], {
      cancelable: true,
      onDismiss: () => resolve(true),
      userInterfaceStyle: Platform.OS === 'ios' ? 'light' : undefined,
    });
  });
}

export default { confirm, confirmDestructive, alert };
