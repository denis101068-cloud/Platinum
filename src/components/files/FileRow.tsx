import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/theme/tokens';
import { BrainFile } from '@/types';
import { formatBytes, relativeTime } from '@/lib/utils';
import { PressableScale } from '@/components/ui/PressableScale';
import { AppText } from '@/components/ui/Text';

interface Props {
  file: BrainFile;
  projectName?: string;
  onPress: () => void;
  onLongPress?: () => void;
  showProject?: boolean;
}

export function FileRow({ file, projectName, onPress, onLongPress, showProject = true }: Props) {
  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onLongPress}
      haptic
      style={styles.root}
    >
      <View style={styles.badge}>
        <AppText style={styles.badgeText} numberOfLines={1}>
          {file.extension.slice(0, 4).toUpperCase()}
        </AppText>
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <AppText numberOfLines={1} style={styles.name}>
            {file.name}
          </AppText>
          {file.isFavorite ? (
            <Ionicons name="star" size={11} color={colors.neon} style={styles.star} />
          ) : null}
        </View>
        <AppText numberOfLines={1} style={styles.meta}>
          {showProject && projectName ? `${projectName} · ` : ''}
          {relativeTime(file.updatedAt)} · {formatBytes(file.content.length)}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={14} color="rgba(245,245,245,0.22)" />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    marginBottom: 7,
  },
  badge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.035)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 8.5,
    color: 'rgba(234,246,255,0.8)',
    letterSpacing: 0.3,
  },
  body: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontFamily: fonts.medium, fontSize: 13.5, color: colors.text, flexShrink: 1 },
  star: { marginTop: 1 },
  meta: { fontFamily: fonts.regular, fontSize: 10.5, color: colors.textFaint },
});
