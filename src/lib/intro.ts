import { getSetting, setSetting } from './settingsStorage';

const KEY = 'settings.introEnabled';

/** The launch animation is on unless the user switched it off in Settings. */
export function isIntroEnabled(): boolean {
  return getSetting(KEY) !== 'no';
}

export function setIntroEnabled(on: boolean): void {
  setSetting(KEY, on ? 'yes' : 'no');
}
