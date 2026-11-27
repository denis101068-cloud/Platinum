import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  black: '#000000',
  void: '#050505',
  panel: '#0a0a0a',
  panelRaised: '#101010',
  white: '#ffffff',
  text: '#f5f5f5',
  textDim: 'rgba(245,245,245,0.58)',
  textFaint: 'rgba(245,245,245,0.34)',
  neon: '#eaf6ff',
  ice: '#d9e8ff',
  frost: '#b8d9ff',
  glass: 'rgba(255,255,255,0.045)',
  glassStrong: 'rgba(255,255,255,0.08)',
  line: 'rgba(255,255,255,0.10)',
  lineSoft: 'rgba(255,255,255,0.06)',
  lineStrong: 'rgba(255,255,255,0.22)',
  warning: '#eaf6ff',
  overlay: 'rgba(0,0,0,0.72)',
  transparent: 'transparent',
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  mono: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
};

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
};

export const type: Record<string, TextStyle> = {
  display: {
    fontFamily: fonts.bold,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1.2,
    color: colors.text,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.5,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.2,
    color: colors.text,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  small: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textDim,
  },
  micro: {
    fontFamily: fonts.medium,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 1.4,
    color: colors.textFaint,
    textTransform: 'uppercase',
  },
  mono: {
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: colors.text,
  },
};

export const glow = (opacity = 0.55, radius = 16): ViewStyle => ({
  shadowColor: colors.neon,
  shadowOpacity: opacity,
  shadowRadius: radius,
  shadowOffset: { width: 0, height: 0 },
  elevation: Platform.OS === 'android' ? 0 : 6,
});

export const glassPanel: ViewStyle = {
  backgroundColor: colors.glass,
  borderWidth: 1,
  borderColor: colors.line,
  borderRadius: radius.lg,
};

export const hapticSafe = Platform.select({ ios: true, android: true, default: false });

export const layout = {
  screenPadding: 20,
  tabBarHeight: 64,
  maxContentWidth: 720,
  isTabletWidth: 700,
};
