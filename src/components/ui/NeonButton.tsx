import { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, glow, radius } from '@/theme/tokens';
import { AppText } from './Text';
import { PressableScale } from './PressableScale';

type Variant = 'primary' | 'ghost' | 'quiet' | 'outline';
type Size = 'sm' | 'md' | 'lg';

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  fullWidth?: boolean;
}

const sizes: Record<Size, { height: number; padding: number; fontSize: number }> = {
  sm: { height: 34, padding: 12, fontSize: 12 },
  md: { height: 44, padding: 18, fontSize: 13 },
  lg: { height: 54, padding: 22, fontSize: 15 },
};

export function NeonButton({
  label,
  onPress,
  variant = 'ghost',
  size = 'md',
  icon,
  iconRight,
  disabled,
  loading,
  style,
  fullWidth,
}: Props) {
  const config = sizes[size];
  const isPrimary = variant === 'primary';
  const textColor = isPrimary ? colors.black : colors.text;
  const iconColor = isPrimary ? colors.black : colors.text;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      haptic={!disabled}
      style={[
        styles.base,
        {
          height: config.height,
          paddingHorizontal: config.padding,
          opacity: disabled ? 0.4 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        variant === 'primary' && styles.primary,
        variant === 'ghost' && styles.ghost,
        variant === 'outline' && styles.outline,
        variant === 'quiet' && styles.quiet,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={iconColor} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={config.fontSize + 3} color={iconColor} /> : null}
          <AppText
            style={{
              fontFamily: fonts.semibold,
              fontSize: config.fontSize,
              color: textColor,
              letterSpacing: 0.1,
            }}
          >
            {label}
          </AppText>
          {iconRight ? (
            <Ionicons name={iconRight} size={config.fontSize + 2} color={iconColor} />
          ) : null}
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  primary: {
    backgroundColor: colors.white,
    borderColor: colors.white,
    ...glow(0.28, 14),
  },
  ghost: {
    backgroundColor: colors.glass,
    borderColor: colors.line,
  },
  outline: {
    backgroundColor: colors.transparent,
    borderColor: colors.lineStrong,
  },
  quiet: {
    backgroundColor: colors.transparent,
    borderColor: colors.transparent,
  },
});
