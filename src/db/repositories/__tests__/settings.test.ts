import { setupRepos } from '../../test-utils/helpers';

describe('settings repository', () => {
  it('gets and sets values with upsert', async () => {
    const { settings } = await setupRepos();
    expect(await settings.get('theme')).toBeNull();
    await settings.set('theme', 'dark');
    expect(await settings.get('theme')).toBe('dark');
    await settings.set('theme', 'light');
    expect(await settings.get('theme')).toBe('light');
  });

  it('round-trips JSON values', async () => {
    const { settings } = await setupRepos();
    await settings.setJson('prefs', { a: 1, b: 'x' });
    expect(await settings.getJson<{ a: number; b: string }>('prefs')).toEqual({ a: 1, b: 'x' });
    expect(await settings.getJson('missing')).toBeNull();
  });

  it('removes a key', async () => {
    const { settings } = await setupRepos();
    await settings.set('k', 'v');
    await settings.remove('k');
    expect(await settings.get('k')).toBeNull();
  });
});
