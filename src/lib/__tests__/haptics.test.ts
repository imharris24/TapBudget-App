import * as Haptics from 'expo-haptics';

import { hapticFeedback } from '../haptics';

jest.mock('expo-haptics');

describe('hapticFeedback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('fires a light impact by default', async () => {
    await hapticFeedback();
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  });

  it('fires the requested impact style', async () => {
    await hapticFeedback('heavy');
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Heavy);
  });

  it('fires a selection tick', async () => {
    await hapticFeedback('selection');
    expect(Haptics.selectionAsync).toHaveBeenCalled();
  });

  it('fires a success notification', async () => {
    await hapticFeedback('success');
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  it('swallows native errors', async () => {
    jest.mocked(Haptics.impactAsync).mockRejectedValue(new Error('no vibrator'));
    await expect(hapticFeedback('medium')).resolves.toBeUndefined();
  });
});
