import { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius } from '@/theme/tokens';

interface Props {
  children: ReactNode;
  style?: ViewStyle;
  padding?: number;
  glowBorder?: boolean;
}

export function GlassCard({ children, style, padding = 16, glowBorder }: Props) {
  return (
    <View style={[styles.base, { padding }, glowBorder && styles.glow, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
  },
  glow: {
    borderColor: 'rgba(234,246,255,0.28)',
    shadowColor: colors.neon,
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
  },
});
