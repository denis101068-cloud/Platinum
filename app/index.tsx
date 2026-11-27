import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { colors, fonts } from '@/theme/tokens';
import { useAppStore } from '@/store/appStore';
import { CosmicBackdrop } from '@/components/ui/CosmicBackdrop';
import { BlackHole } from '@/components/cosmos/BlackHole';
import { AppText } from '@/components/ui/Text';

export default function LaunchScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const onboardingDone = useAppStore((state) => state.settings.onboardingDone);
  const [ready, setReady] = useState(false);
  const navigated = useRef(false);
  const core = useSharedValue(0);
  const text = useSharedValue(0);
  const line = useSharedValue(0);

  useEffect(() => {
    core.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) });
    text.value = withDelay(700, withTiming(1, { duration: 700 }));
    line.value = withDelay(500, withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.quad) }));
    const timer = setTimeout(() => setReady(true), 1650);
    return () => clearTimeout(timer);
  }, [core, line, text]);

  useEffect(() => {
    if (!ready || !hydrated || navigated.current) return;
    navigated.current = true;
    router.replace(onboardingDone ? '/(tabs)' : '/onboarding');
  }, [hydrated, onboardingDone, ready, router]);

  const coreStyle = useAnimatedStyle(() => ({
    opacity: core.value,
    transform: [{ scale: 0.12 + core.value * 0.88 }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: text.value,
    transform: [{ translateY: 8 - text.value * 8 }],
  }));

  const lineStyle = useAnimatedStyle(() => ({
    opacity: line.value * 0.7,
    transform: [{ scaleX: line.value }],
  }));

  return (
    <View style={styles.root}>
      <CosmicBackdrop density="normal" nebula animated />
      <View style={styles.center}>
        <Animated.View style={[styles.core, coreStyle]}>
          <BlackHole size={280} animated intensity={1} />
        </Animated.View>
        <Animated.View style={[styles.textWrap, textStyle]}>
          <AppText style={styles.brand}>NEBULA BRAIN</AppText>
          <AppText style={styles.tagline}>Второй мозг · локально · в космосе</AppText>
        </Animated.View>
      </View>
      <View style={styles.footer}>
        <View style={styles.lineTrack}>
          <Animated.View style={[styles.lineFill, lineStyle]} />
        </View>
        <AppText style={styles.footerText}>Инициализация локальной вселенной</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center', flex: 1, marginTop: -30 },
  core: { width: 280, height: 280, alignItems: 'center', justifyContent: 'center' },
  textWrap: { alignItems: 'center', marginTop: 6, gap: 6 },
  brand: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    letterSpacing: 7,
    color: colors.white,
  },
  tagline: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    letterSpacing: 0.8,
    color: colors.textFaint,
  },
  footer: {
    position: 'absolute',
    bottom: 64,
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  lineTrack: {
    width: 120,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  lineFill: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(234,246,255,0.8)',
  },
  footerText: {
    fontFamily: fonts.regular,
    fontSize: 9,
    letterSpacing: 1.2,
    color: 'rgba(245,245,245,0.28)',
    textTransform: 'uppercase',
  },
});
