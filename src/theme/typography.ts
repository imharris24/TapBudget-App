import { Platform, type TextStyle } from 'react-native';

const systemMono = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const fontFamilies = {
  display: undefined as string | undefined,
  body: undefined as string | undefined,
  mono: systemMono,
} as const;

interface TypeStyle {
  fontSize: number;
  lineHeight: number;
  fontWeight: TextStyle['fontWeight'];
}

export const typeScale = {
  display: { fontSize: 40, lineHeight: 44, fontWeight: '700' },
  title1: { fontSize: 28, lineHeight: 32, fontWeight: '700' },
  title2: { fontSize: 22, lineHeight: 26, fontWeight: '700' },
  title3: { fontSize: 18, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  caption: { fontSize: 14, lineHeight: 18, fontWeight: '400' },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  mono: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
} satisfies Record<string, TypeStyle>;
