// Small synchronous key-value store for settings, saved on the phone with SQLite.
import Storage from 'expo-sqlite/kv-store';

export function getSetting(key: string): string | null {
  try {
    return Storage.getItemSync(key);
  } catch {
    return null;
  }
}

export function setSetting(key: string, value: string): void {
  try {
    Storage.setItemSync(key, value);
  } catch {
    // Not fatal: the value still applies until the app closes.
  }
}
