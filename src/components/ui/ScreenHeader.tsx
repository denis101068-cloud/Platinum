import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, layout, space } from '@/theme/tokens';
import { AppText } from './Text';
import { IconButton } from './IconButton';

interface Props {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  right?: ReactNode;
  large?: boolean;
  onBack?: () => void;
}

export function ScreenHeader({ title, subtitle, showBack, right, large, onBack }: Props) {
  const router = useRouter();
  return (
    <View style={styles.root}>
      <View style={styles.row}>
        <View style={styles.left}>
          {showBack ? (
            <IconButton
              icon="chevron-back"
              onPress={() => (onBack ? onBack() : router.back())}
              size={38}
              accessibilityLabel="Назад"
            />
          ) : null}
          <View style={styles.titles}>
            <AppText
              variant={large ? 'display' : 'title'}
              numberOfLines={1}
              style={large ? styles.large : undefined}
            >
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="small" numberOfLines={1} style={styles.subtitle}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
        </View>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: space.sm,
    paddingBottom: space.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 42,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  titles: { flex: 1 },
  large: { fontSize: 30, lineHeight: 34 },
  subtitle: { marginTop: 3, color: colors.textFaint },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
