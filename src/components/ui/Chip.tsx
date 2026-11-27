import { StyleSheet, View } from 'react-native';
import { colors, radius } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { AppText } from './Text';

interface Props {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  small?: boolean;
}

export function Chip({ label, selected, onPress, small }: Props) {
  return (
    <PressableScale
      onPress={onPress ?? (() => {})}
      haptic={Boolean(onPress)}
      style={[
        styles.base,
        small && styles.small,
        selected ? styles.selected : styles.idle,
      ]}
    >
      <AppText
        style={[
          styles.text,
          small && { fontSize: 11 },
          selected ? styles.textSelected : styles.textIdle,
        ]}
      >
        {label}
      </AppText>
    </PressableScale>
  );
}

interface RowProps {
  children: React.ReactNode;
}

export function ChipRow({ children }: RowProps) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { height: 28, paddingHorizontal: 10 },
  selected: { backgroundColor: colors.white, borderColor: colors.white },
  idle: { backgroundColor: colors.glass, borderColor: colors.line },
  text: { fontSize: 12, letterSpacing: 0.1 },
  textSelected: { color: colors.black, fontWeight: '600' },
  textIdle: { color: colors.textDim },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
