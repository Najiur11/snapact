import * as ImagePicker from 'expo-image-picker';

import { prepareImage, type PreparedImage } from './prepareImage';

/**
 * Opens the phone's photo picker with Android's built-in crop step.
 * Android's photo picker needs no storage permission. Returns null if the user cancels.
 */
export async function pickFromGallery(): Promise<PreparedImage | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsEditing: true, // Android shows a crop screen after picking
    quality: 1, // we compress once, ourselves, in prepareImage
  });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  return prepareImage(asset.uri, asset.width, asset.height);
}
