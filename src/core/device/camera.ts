import * as ImagePicker from 'expo-image-picker';

export type PhotoResult =
  | { kind: 'picked'; uri: string }
  | { kind: 'canceled' }
  | { kind: 'error'; message: string };

// Half quality keeps uploads small on a weak connection; a shop front doesn't need more.
const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5 };

export async function takeShopPhoto(): Promise<PhotoResult> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    return { kind: 'error', message: 'Camera not allowed. Turn on camera access in settings, or use the gallery.' };
  }
  try {
    return toResult(await ImagePicker.launchCameraAsync(OPTIONS));
  } catch {
    return { kind: 'error', message: 'No camera available. Choose a photo from the gallery instead.' };
  }
}

export async function pickShopPhoto(): Promise<PhotoResult> {
  try {
    return toResult(await ImagePicker.launchImageLibraryAsync(OPTIONS));
  } catch {
    return { kind: 'error', message: "Couldn't open the gallery." };
  }
}

function toResult(result: ImagePicker.ImagePickerResult): PhotoResult {
  return result.canceled ? { kind: 'canceled' } : { kind: 'picked', uri: result.assets[0].uri };
}
