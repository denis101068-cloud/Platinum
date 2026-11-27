import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse } from 'react-native-svg';
import { colors, space } from '@/theme/tokens';
import { AppText } from './Text';
import { NeonButton } from './NeonButton';

interface Props {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({ title, description, actionLabel, onAction }: Props) {
  return (
    <View style={styles.root}>
      <View style={styles.orb}>
        <Svg width={150} height={150}>
          <Ellipse cx={75} cy={75} rx={68} ry={28} stroke="rgba(255,255,255,0.12)" strokeWidth={1} fill="none" transform="rotate(-24 75 75)" />
          <Ellipse cx={75} cy={75} rx={54} ry={22} stroke="rgba(255,255,255,0.08)" strokeWidth={1} fill="none" transform="rotate(32 75 75)" />
          <Circle cx={75} cy={75} r={22} fill="rgba(234,246,255,0.08)" />
          <Circle cx={75} cy={75} r={10} fill="#f5f5f5" />
          <Circle cx={137} cy={54} r={2.5} fill="#eaf6ff" />
          <Circle cx={30} cy={104} r={1.8} fill="#d9e8ff" opacity={0.8} />
        </Svg>
      </View>
      <AppText variant="subtitle" center style={styles.title}>
        {title}
      </AppText>
      <AppText variant="small" center style={styles.description}>
        {description}
      </AppText>
      {actionLabel && onAction ? (
        <NeonButton label={actionLabel} onPress={onAction} variant="outline" size="md" style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xxl,
    paddingVertical: space.xxxl,
    gap: space.sm,
  },
  orb: { marginBottom: space.sm, opacity: 0.9 },
  title: { color: colors.text },
  description: { maxWidth: 290, color: colors.textDim, lineHeight: 19 },
  action: { marginTop: space.lg },
});
