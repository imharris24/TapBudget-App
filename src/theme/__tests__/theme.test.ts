import { resolveColors, lightColors, darkColors } from '@/theme/semantic';
import { spacing, radius, borderWidth, typeScale } from '@/theme';

describe('theme tokens', () => {
  it('resolves light colors for light scheme', () => {
    expect(resolveColors('light')).toEqual(lightColors);
  });

  it('resolves dark colors for dark scheme', () => {
    expect(resolveColors('dark')).toEqual(darkColors);
  });

  it('keeps light and dark themes distinct', () => {
    expect(lightColors.background).not.toBe(darkColors.background);
    expect(lightColors.text).not.toBe(darkColors.text);
  });

  it('exposes a consistent spacing scale', () => {
    expect(spacing.xs).toBe(4);
    expect(spacing.sm).toBe(8);
    expect(spacing.md).toBe(16);
    expect(spacing.lg).toBe(24);
    expect(spacing.xxl).toBe(48);
  });

  it('exposes radius and border tokens', () => {
    expect(radius.pill).toBe(999);
    expect(borderWidth.strong).toBe(2);
  });

  it('defines a complete type scale with paired sizes', () => {
    for (const key of Object.keys(typeScale)) {
      const style = typeScale[key as keyof typeof typeScale];
      expect(style.fontSize).toBeGreaterThan(0);
      expect(style.lineHeight).toBeGreaterThanOrEqual(style.fontSize);
      expect(style.fontWeight).toBeTruthy();
    }
  });
});
