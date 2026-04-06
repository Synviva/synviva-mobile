import { Platform } from 'react-native';

export const F = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
} as const;

export const FONT_FAMILY = Platform.select({
  android: 'Roboto',
  ios: 'System',
  default: 'System',
});

export type FontSize = keyof typeof F;
