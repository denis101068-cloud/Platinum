import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/theme/tokens';

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

interface Props {
  size?: number;
  animated?: boolean;
  intensity?: number;
  dimmed?: boolean;
}

export const BlackHole = memo(function BlackHole({
  size = 300,
  animated = true,
  intensity = 1,
  dimmed = false,
}: Props) {
  const spin = useSharedValue(0);
  const dash = useSharedValue(0);
  const breathe = useSharedValue(0);
  const particleSpin = useSharedValue(0);

  useEffect(() => {
    if (!animated) {
      spin.value = 0;
      dash.value = 0;
      breathe.value = 0;
      particleSpin.value = 0;
      return;
    }
    spin.value = withRepeat(
      withTiming(360, { duration: 110000, easing: Easing.linear }),
      -1,
      false,
    );
    dash.value = withRepeat(
      withTiming(-360, { duration: 24000, easing: Easing.linear }),
      -1,
      false,
    );
    breathe.value = withRepeat(
      withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    particleSpin.value = withRepeat(
      withTiming(360, { duration: 48000, easing: Easing.linear }),
      -1,
      false,
    );
  }, [animated, breathe, dash, particleSpin, spin]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  const particleStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${particleSpin.value}deg` }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: (0.82 + breathe.value * 0.18) * (dimmed ? 0.35 : 1),
    transform: [{ scale: 1 + breathe.value * 0.018 }],
  }));

  const dashProps = useAnimatedProps(() => ({
    strokeDashoffset: dash.value,
  }));

  return (
    <View style={[styles.root, { width: size, height: size, opacity: dimmed ? 0.45 : 1 }]}>
      <Animated.View style={[StyleSheet.absoluteFill, haloStyle]}>
        <Svg width={size} height={size} viewBox="0 0 280 280">
          <Defs>
            <RadialGradient id="bhHalo" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#ffffff" stopOpacity={0.34 * intensity} />
              <Stop offset="0.22" stopColor="#eaf6ff" stopOpacity={0.18 * intensity} />
              <Stop offset="0.5" stopColor="#b8d9ff" stopOpacity={0.06 * intensity} />
              <Stop offset="1" stopColor="#000000" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="bhCore" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="1" />
              <Stop offset="0.45" stopColor="#ffffff" stopOpacity="0.98" />
              <Stop offset="0.75" stopColor="#eaf6ff" stopOpacity="0.82" />
              <Stop offset="1" stopColor="#d9e8ff" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="bhDisk" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
              <Stop offset="0.72" stopColor="#ffffff" stopOpacity={0.55 * intensity} />
              <Stop offset="0.86" stopColor="#eaf6ff" stopOpacity={0.2 * intensity} />
              <Stop offset="1" stopColor="#000000" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <Circle cx={140} cy={140} r={138} fill="url(#bhHalo)" />

          <Ellipse
            cx={140}
            cy={140}
            rx={112}
            ry={108}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={0.8}
            fill="none"
          />
          <Ellipse
            cx={140}
            cy={140}
            rx={96}
            ry={93}
            stroke="rgba(255,255,255,0.13)"
            strokeWidth={0.7}
            fill="none"
          />

          <G transform="rotate(-17 140 140)">
            <Ellipse
              cx={140}
              cy={140}
              rx={118}
              ry={26}
              stroke="rgba(255,255,255,0.18)"
              strokeWidth={9}
              fill="none"
            />
            <Ellipse
              cx={140}
              cy={140}
              rx={118}
              ry={26}
              stroke="rgba(234,246,255,0.5)"
              strokeWidth={1}
              fill="none"
            />
            <AnimatedEllipse
              cx={140}
              cy={140}
              rx={118}
              ry={26}
              stroke="rgba(255,255,255,0.92)"
              strokeWidth={1.7}
              strokeDasharray="1 9"
              animatedProps={dashProps}
              fill="none"
            />
            <Ellipse
              cx={140}
              cy={140}
              rx={94}
              ry={19}
              stroke="rgba(255,255,255,0.28)"
              strokeWidth={0.8}
              fill="none"
            />
          </G>

          <G transform="rotate(26 140 140)">
            <Ellipse
              cx={140}
              cy={140}
              rx={84}
              ry={17}
              stroke="rgba(234,246,255,0.22)"
              strokeWidth={5}
              fill="none"
            />
            <Ellipse
              cx={140}
              cy={140}
              rx={84}
              ry={17}
              stroke="rgba(255,255,255,0.55)"
              strokeWidth={0.8}
              fill="none"
            />
          </G>

          <Circle cx={140} cy={140} r={64} fill="url(#bhCore)" opacity={0.42 * intensity} />
          <Circle cx={140} cy={140} r={47} fill="url(#bhCore)" />
          <Circle
            cx={140}
            cy={140}
            r={50.5}
            stroke="rgba(255,255,255,0.95)"
            strokeWidth={1.4}
            fill="none"
          />
          <Circle cx={140} cy={140} r={44} fill="#ffffff" opacity={0.96} />

          <Ellipse
            cx={140}
            cy={112}
            rx={62}
            ry={7}
            stroke="rgba(255,255,255,0.3)"
            strokeWidth={0.9}
            fill="none"
          />
          <Ellipse
            cx={140}
            cy={168}
            rx={58}
            ry={6}
            stroke="rgba(255,255,255,0.2)"
            strokeWidth={0.8}
            fill="none"
          />
        </Svg>
      </Animated.View>

      {animated ? (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, styles.center, ringStyle]} pointerEvents="none">
            <Svg width={size} height={size} viewBox="0 0 280 280">
              <Circle
                cx={140}
                cy={140}
                r={124}
                stroke="rgba(234,246,255,0.16)"
                strokeWidth={0.7}
                strokeDasharray="1 14"
                fill="none"
              />
              <Circle cx={140} cy={14} r={1.7} fill="#ffffff" />
            </Svg>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.center, particleStyle]} pointerEvents="none">
            <Svg width={size} height={size} viewBox="0 0 280 280">
              <Circle cx={140} cy={140} r={105} stroke="rgba(255,255,255,0.05)" strokeWidth={0.6} fill="none" />
              <Circle cx={245} cy={140} r={1.4} fill="#eaf6ff" opacity={0.9} />
              <Circle cx={140} cy={35} r={1.1} fill="#ffffff" opacity={0.7} />
            </Svg>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
