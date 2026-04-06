export const COLORS = {
  primary: '#2c7da0',
  primaryDark: '#1a5f7a',
  primaryLight: '#e8f4fd',
  success: '#2a9d8f',
  successLight: '#e1f5ee',
  warning: '#e76f51',
  danger: '#e24b4a',
  purple: '#6d6875',
  yellow: '#e9c46a',
  gray: '#f5f5f5',
  grayDark: '#888',
  white: '#ffffff',
  black: '#1a1a1a',
} as const;

export type ColorKey = keyof typeof COLORS;
