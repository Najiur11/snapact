import { getSetting, setSetting } from './settingsStorage';

const KEY = 'onboarding.done';

export function isOnboarded(): boolean {
  return getSetting(KEY) === 'yes';
}

export function markOnboarded(): void {
  setSetting(KEY, 'yes');
}
