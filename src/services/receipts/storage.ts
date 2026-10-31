import { Directory, File, Paths } from 'expo-file-system';

import { newId } from '@/lib/id';

const RECEIPTS_DIR_NAME = 'receipts';

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/webp': 'webp',
};

export interface StoredReceiptImage {
  uri: string;
  mimeType: string | null;
}

function extensionFor(mimeType: string | null | undefined): string {
  if (mimeType) {
    const ext = EXTENSION_BY_MIME[mimeType.toLowerCase()];
    if (ext) {
      return ext;
    }
  }
  return 'jpg';
}

export function receiptsDirectory(): Directory {
  return new Directory(Paths.document, RECEIPTS_DIR_NAME);
}

export function ensureReceiptsDirectory(): Directory {
  const dir = receiptsDirectory();
  if (!dir.exists) {
    dir.create({ intermediates: true });
  }
  return dir;
}

export function receiptFileExists(uri: string): boolean {
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

export async function copyReceiptImage(
  sourceUri: string,
  mimeType: string | null | undefined,
): Promise<StoredReceiptImage> {
  const dir = ensureReceiptsDirectory();
  const filename = `${newId()}.${extensionFor(mimeType)}`;
  const destination = new File(dir, filename);
  const source = new File(sourceUri);
  await source.copy(destination);
  return { uri: destination.uri, mimeType: mimeType ?? null };
}

export async function deleteReceiptFile(uri: string): Promise<void> {
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // best-effort cleanup; the DB tombstone is the source of truth
  }
}

export async function readReceiptText(uri: string): Promise<string> {
  const file = new File(uri);
  if (!file.exists) {
    throw new Error('Receipt file not found');
  }
  return file.text();
}
