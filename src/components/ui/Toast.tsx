import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, glow, radius, space } from '@/theme/tokens';
import { useAppStore } from '@/store/appStore';
import { AppText } from './Text';

export function ToastHost() {
  const toast = useAppStore((state) => state.toast);
  const insets = useSafeAreaInsets();

  if (!toast) return null;

  return (
    <View pointerEvents="none" style={[styles.host, { bottom: insets.bottom + 84 }]}>
      <Animated.View
        key={toast.id}
        entering={FadeInDown.duration(260).springify().damping(18)}
        exiting={FadeOutDown.duration(180)}
        style={styles.toast}
      >
        <Ionicons
          name={toast.kind === 'success' ? 'checkmark-circle-outline' : toast.kind === 'warning' ? 'alert-circle-outline' : 'sparkles-outline'}
          size={17}
          color={colors.neon}
        />
        <AppText variant="small" style={styles.text} numberOfLines={3}>
          {toast.message}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    alignItems: 'center',
    zIndex: 100,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: 440,
    backgroundColor: 'rgba(10,10,10,0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 11,
    ...glow(0.16, 18),
  },
  text: { color: colors.text, flexShrink: 1 },
});
