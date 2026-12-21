// "Share to SnapAct": photos sent from Gallery, WhatsApp, Chrome… via Android's Share menu.
import Constants, { ExecutionEnvironment } from 'expo-constants';

/** Expo Go has no share target of its own, so the feature is switched off there (works in the APK). */
export const shareDisabled = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Set once a shared photo is being opened, so the launch intro does not navigate over it.
let handling = false;
export const isHandlingShare = () => handling;
export const setHandlingShare = (v: boolean) => {
  handling = v;
};

/** Android gives a plain path; the image tools want a file:// URI. */
export function toFileUri(path: string): string {
  return path.startsWith('/') ? `file://${path}` : path;
}
