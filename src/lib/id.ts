import { randomUUID } from 'expo-crypto';

let fallbackCounter = 0;

export function newId(): string {
  try {
    const uuid = randomUUID();
    if (uuid && uuid !== '') {
      return uuid;
    }
  } catch {
    // fall through to fallback generation
  }
  fallbackCounter += 1;
  const randomPart = Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, '0');
  return `fallback-${Date.now().toString(36)}-${fallbackCounter.toString(36)}-${randomPart}`;
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
