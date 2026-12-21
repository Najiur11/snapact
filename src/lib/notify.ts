import { Alert } from 'react-native';

export function notify(title: string, message: string): void {
  Alert.alert(title, message);
}

/** Ask before a destructive action. Resolves true only if the user confirms. */
export function confirmAsync(title: string, message: string, confirmLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

export const comingSoon = (what: string) => notify('Coming soon', `${what} will be added in a later phase.`);

/** Up to three choices in one dialog. Resolves the chosen key, or null if dismissed. */
export function chooseAsync<K extends string>(title: string, message: string, choices: { key: K; label: string; cancel?: boolean }[]): Promise<K | null> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      choices.map((c) => ({ text: c.label, style: c.cancel ? 'cancel' : 'default', onPress: () => resolve(c.cancel ? null : c.key) })),
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}
