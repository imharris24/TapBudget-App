import { decryptSyncPayload, encryptSyncPayload } from '../crypto';

describe('sync payload crypto', () => {
  it('round-trips a payload through the sync data key', async () => {
    const plaintext = JSON.stringify({ id: 'tx1', amount: 1250, note: 'coffee' });
    const ciphertext = await encryptSyncPayload(plaintext);
    expect(ciphertext).not.toContain('coffee');
    expect(await decryptSyncPayload(ciphertext)).toBe(plaintext);
  });

  it('produces distinct ciphertexts for the same plaintext (random IV)', async () => {
    const plaintext = JSON.stringify({ id: 'tx1' });
    const a = await encryptSyncPayload(plaintext);
    const b = await encryptSyncPayload(plaintext);
    expect(a).not.toBe(b);
  });
});
