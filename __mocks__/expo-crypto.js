let uuidCounter = 0;

module.exports = {
  getRandomBytesAsync: jest.fn(async (size) => new Uint8Array(size)),
  getRandomValues: jest.fn((array) => {
    for (let i = 0; i < array.length; i += 1) {
      array[i] = Math.floor(Math.random() * 256);
    }
    return array;
  }),
  randomUUID: jest.fn(() => {
    uuidCounter += 1;
    return `00000000-0000-4000-8000-${uuidCounter.toString(16).padStart(12, '0')}`;
  }),
  digestStringAsync: jest.fn(async () => 'digest'),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
};
