import * as ImagePicker from 'expo-image-picker';

export type ReceiptSource = 'library' | 'camera';

export interface PickedReceiptImage {
  uri: string;
  mimeType: string | null;
}

export async function pickReceiptImage(source: ReceiptSource): Promise<PickedReceiptImage | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return null;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (result.canceled || !result.assets[0]) {
      return null;
    }
    const asset = result.assets[0];
    return { uri: asset.uri, mimeType: asset.mimeType ?? null };
  }

  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
  if (result.canceled || !result.assets[0]) {
    return null;
  }
  const asset = result.assets[0];
  return { uri: asset.uri, mimeType: asset.mimeType ?? null };
}
