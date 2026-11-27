import { StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, glow, radius } from '@/theme/tokens';
import { PressableScale } from './PressableScale';

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  size?: number;
  color?: string;
  variant?: 'glass' | 'plain' | 'solid';
  style?: ViewStyle;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export function IconButton({
  icon,
  onPress,
  size = 40,
  color = colors.text,
  variant = 'glass',
  style,
  disabled,
  accessibilityLabel,
}: Props) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity: disabled ? 0.35 : 1,
        },
        variant === 'glass' && styles.glass,
        variant === 'solid' && styles.solid,
        style,
      ]}
    >
      <Ionicons name={icon} size={size * 0.44} color={variant === 'solid' ? colors.black : color} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  glass: {
    backgroundColor: colors.glass,
    borderColor: colors.line,
  },
  solid: {
    backgroundColor: colors.white,
    borderColor: colors.white,
    ...glow(0.22, 10),
  },
});
