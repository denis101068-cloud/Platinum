import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '@/theme/tokens';
import { AppText } from './Text';

interface Props {
  value: string | number;
  label: string;
}

export function StatPill({ value, label }: Props) {
  return (
    <View style={styles.root}>
      <AppText style={styles.value}>{value}</AppText>
      <AppText style={styles.label}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    alignItems: 'center',
    gap: 2,
  },
  value: { fontSize: 17, fontWeight: '600', color: colors.text, letterSpacing: -0.3 },
  label: { fontSize: 10, color: colors.textFaint, letterSpacing: 0.4, textTransform: 'uppercase' },
});
