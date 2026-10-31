import { resolveConflict, shouldApplyRemote } from '../conflicts';

describe('resolveConflict (LWW)', () => {
  it('applies remote when no local record exists', () => {
    expect(resolveConflict(100, null)).toBe('remote');
    expect(shouldApplyRemote(100, null)).toBe(true);
  });

  it('applies the newer record', () => {
    expect(resolveConflict(200, 100)).toBe('remote');
    expect(shouldApplyRemote(200, 100)).toBe(true);
    expect(resolveConflict(100, 200)).toBe('local');
    expect(shouldApplyRemote(100, 200)).toBe(false);
  });

  it('keeps local on equal timestamps (no-op, idempotent)', () => {
    expect(resolveConflict(100, 100)).toBe('equal');
    expect(shouldApplyRemote(100, 100)).toBe(false);
  });
});
