import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

interface Props {
  trigger: number;
}

export function BirthFlash({ trigger }: Props) {
  const progress = useSharedValue(1);

  useEffect(() => {
    if (!trigger) return;
    progress.value = 0;
    progress.value = withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) });
  }, [progress, trigger]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: (1 - progress.value) * 0.9,
    transform: [{ scale: 0.2 + progress.value * 3.4 }],
  }));

  const coreStyle = useAnimatedStyle(() => ({
    opacity: progress.value < 0.18 ? 1 - progress.value / 0.18 : 0,
    transform: [{ scale: 0.4 + progress.value * 1.2 }],
  }));

  if (!trigger) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.center}>
        <Animated.View style={[styles.core, coreStyle]} />
        <Animated.View style={[styles.ring, ringStyle]} />
        <Animated.View style={[styles.ringSoft, ringStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  core: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#ffffff',
    shadowColor: '#ffffff',
    shadowOpacity: 1,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 0 },
  },
  ring: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1.4,
    borderColor: 'rgba(234,246,255,0.9)',
  },
  ringSoft: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 0.8,
    borderColor: 'rgba(255,255,255,0.35)',
  },
});
