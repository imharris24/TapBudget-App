import { resolveColors, lightColors, darkColors } from '@/theme/semantic';
import { spacing, radius, borderWidth, shadows, typeScale, palette } from '@/theme';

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
    expect(lightColors.primary).not.toBe(darkColors.primary);
  });

  it('exposes a consistent spacing scale', () => {
    expect(spacing.xs).toBe(4);
    expect(spacing.sm).toBe(8);
    expect(spacing.md).toBe(16);
    expect(spacing.lg).toBe(24);
    expect(spacing.xxl).toBe(48);
  });

  it('exposes radius and border tokens per DESIGN.md', () => {
    expect(radius.sm).toBe(8);
    expect(radius.md).toBe(12);
    expect(radius.lg).toBe(16);
    expect(radius.xl).toBe(24);
    expect(radius.pill).toBe(9999);
    expect(borderWidth.hairline).toBe(1);
  });

  it('exposes soft layered shadow tokens', () => {
    for (const key of ['card', 'floating', 'modal'] as const) {
      const shadow = shadows[key];
      expect(shadow.shadowRadius).toBeGreaterThan(0);
      expect(shadow.shadowOffset.height).toBeGreaterThan(0);
    }
  });

  it('exposes the Teamly brand palette', () => {
    expect(palette.brand[500]).toBe('#00B549');
    expect(palette.brandDark[500]).toBe('#25D366');
    expect(palette.gray[900]).toBe('#0B121E');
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
