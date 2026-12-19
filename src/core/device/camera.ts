import * as ImagePicker from 'expo-image-picker';

import type { PhotoCapture } from '../domain/proof';

// Camera only, no gallery: a gallery photo could be old or taken somewhere else.
// Half quality keeps uploads small on a weak connection; a shop front doesn't need more.
const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, allowsEditing: false };

export async function takeShopPhoto(): Promise<PhotoCapture> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    return { kind: 'error', message: 'Camera access is needed for the shop photo. Allow it for this app in settings.' };
  }
  try {
    const result = await ImagePicker.launchCameraAsync(OPTIONS);
    return result.canceled ? { kind: 'canceled' } : { kind: 'picked', uri: result.assets[0].uri };
  } catch {
    return { kind: 'error', message: "Couldn't open the camera." };
  }
}
