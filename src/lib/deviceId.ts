import { getSetting, setSetting } from './settingsStorage';

const KEY = 'device.id';

/** A random id for this install, used only so the server can rate-limit per phone. Not linked to you. */
export function getDeviceId(): string {
  let id = getSetting(KEY);
  if (!id) {
    id = Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('');
    setSetting(KEY, id);
  }
  return id;
}
