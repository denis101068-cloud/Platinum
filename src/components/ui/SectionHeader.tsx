import { StyleSheet, View } from 'react-native';
import { colors, space } from '@/theme/tokens';
import { AppText } from './Text';

interface Props {
  label: string;
  action?: React.ReactNode;
  style?: object;
}

export function SectionHeader({ label, action, style }: Props) {
  return (
    <View style={[styles.root, style]}>
      <AppText variant="micro" style={styles.label}>
        {label}
      </AppText>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xs,
    marginBottom: space.sm,
    minHeight: 18,
  },
  label: { color: colors.textFaint },
});
