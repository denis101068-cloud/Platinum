import { Text as RNText, TextProps, TextStyle } from 'react-native';
import { colors, fonts } from '@/theme/tokens';

type Variant =
  | 'display'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'small'
  | 'micro'
  | 'mono'
  | 'button';

const variants: Record<Variant, TextStyle> = {
  display: {
    fontFamily: fonts.bold,
    fontSize: 34,
    lineHeight: 39,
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
  button: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 17,
    letterSpacing: 0.1,
    color: colors.text,
  },
};

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  center?: boolean;
}

export function AppText({ variant = 'body', color, center, style, ...props }: AppTextProps) {
  return (
    <RNText
      {...props}
      style={[variants[variant], color ? { color } : null, center ? { textAlign: 'center' } : null, style]}
    />
  );
}
