import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient as SvgLinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/theme/tokens';
import { mulberry32 } from '@/lib/utils';

interface Props {
  density?: 'sparse' | 'normal' | 'rich';
  nebula?: boolean;
  animated?: boolean;
}

export const CosmicBackdrop = memo(function CosmicBackdrop({
  density = 'normal',
  nebula = true,
  animated = false,
}: Props) {
  const { width, height } = useWindowDimensions();
  const glowOpacity = useSharedValue(0.55);

  useEffect(() => {
    if (animated) {
      glowOpacity.value = withRepeat(withTiming(1, { duration: 9000 }), -1, true);
    }
  }, [animated, glowOpacity]);

  const nebulaStyle = useAnimatedStyle(() => ({
    opacity: 0.55 + glowOpacity.value * 0.45,
  }));

  const stars = useMemo(() => {
    const count = density === 'sparse' ? 28 : density === 'rich' ? 110 : 64;
    const random = mulberry32(20261127 + count);
    return Array.from({ length: count }, () => {
      const bright = random();
      return {
        x: random() * width,
        y: random() * height,
        r: bright > 0.93 ? 1.5 + random() * 1.3 : 0.35 + random() * 0.9,
        opacity: 0.14 + bright * 0.55,
        halo: bright > 0.9,
      };
    });
  }, [density, width, height]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.black }]} />
      <Animated.View style={[StyleSheet.absoluteFill, nebulaStyle]}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="nebulaA" cx="78%" cy="8%" rx="70%" ry="55%">
              <Stop offset="0" stopColor="#eaf6ff" stopOpacity="0.075" />
              <Stop offset="0.45" stopColor="#b8d9ff" stopOpacity="0.022" />
              <Stop offset="1" stopColor="#000000" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="nebulaB" cx="12%" cy="88%" rx="60%" ry="50%">
              <Stop offset="0" stopColor="#d9e8ff" stopOpacity="0.05" />
              <Stop offset="1" stopColor="#000000" stopOpacity="0" />
            </RadialGradient>
            <SvgLinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.55" stopColor="#000000" stopOpacity="0" />
              <Stop offset="1" stopColor="#000000" stopOpacity="0.85" />
            </SvgLinearGradient>
          </Defs>
          {nebula ? (
            <>
              <Rect width={width} height={height} fill="url(#nebulaA)" />
              <Rect width={width} height={height} fill="url(#nebulaB)" />
            </>
          ) : null}
          <Ellipse
            cx={width * 0.5}
            cy={height * 0.46}
            rx={width * 0.62}
            ry={height * 0.3}
            stroke="rgba(255,255,255,0.025)"
            strokeWidth={1}
            fill="none"
          />
          {stars.map((star, index) => (
            <Circle
              key={index}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill={index % 5 === 0 ? '#eaf6ff' : '#f5f5f5'}
              opacity={star.opacity}
            />
          ))}
          {stars
            .filter((star) => star.halo)
            .slice(0, 8)
            .map((star, index) => (
              <Circle
                key={`halo-${index}`}
                cx={star.x}
                cy={star.y}
                r={star.r * 4}
                fill="#eaf6ff"
                opacity={0.07}
              />
            ))}
          <Rect width={width} height={height} fill="url(#fade)" />
        </Svg>
      </Animated.View>
    </View>
  );
});
