import { memo, useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BrainFile, Project } from '@/types';
import { colors, fonts } from '@/theme/tokens';
import { AppText } from '@/components/ui/Text';
import { continentLayout, planetGlow, planetSize } from '@/lib/graph';
import { BlackHole } from './BlackHole';

interface Props {
  project: Project;
  files: BrainFile[];
  childrenCount: number;
  selected: boolean;
  dimmed: boolean;
  showContinents: boolean;
  rotation: SharedValue<number>;
  birthPulse?: boolean;
  delay?: number;
  animated: boolean;
  onSelect: () => void;
  onOpen: () => void;
  onFilePress: (file: BrainFile) => void;
  performance: 'high' | 'low';
}

export const PlanetNode = memo(function PlanetNode({
  project,
  files,
  childrenCount,
  selected,
  dimmed,
  showContinents,
  rotation,
  birthPulse,
  delay = 0,
  animated,
  onSelect,
  onOpen,
  onFilePress,
  performance,
}: Props) {
  const size = planetSize(project, files.length, childrenCount);
  const glow = planetGlow(project, files, []);
  const isRoot = project.type === 'root';
  const box = Math.max(size * 2.9, 54);
  const center = box / 2;
  const gradientId = useMemo(() => `planet-${project.id.replace(/[^a-zA-Z0-9]/g, '')}`, [project.id]);
  const clipId = `${gradientId}-clip`;

  const entrance = useSharedValue(0);
  const pulse = useSharedValue(0);
  const burst = useSharedValue(0);

  useEffect(() => {
    entrance.value = withDelay(
      delay,
      withSpring(1, { damping: 13, stiffness: 110, mass: 0.8 }),
    );
  }, [delay, entrance]);

  useEffect(() => {
    if (selected && animated) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
    } else {
      pulse.value = withTiming(0, { duration: 300 });
    }
  }, [animated, pulse, selected]);

  useEffect(() => {
    if (birthPulse) {
      burst.value = 0;
      burst.value = withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) });
    }
  }, [birthPulse, burst]);

  const birthStyle = useAnimatedStyle(() => ({
    opacity: entrance.value * (dimmed ? 0.28 : 1),
    transform: [{ scale: 0.25 + entrance.value * 0.75 }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.035 }],
  }));

  const labelStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-rotation.value}deg` }],
  }));

  const burstStyle = useAnimatedStyle(() => ({
    opacity: (1 - burst.value) * 0.8,
    transform: [{ scale: 0.5 + burst.value * 2.6 }],
  }));

  const continents = useMemo(
    () => files.map((file, index) => ({ file, shape: continentLayout(file, index, size) })),
    [files, size],
  );

  const label = project.name;
  const labelWidth = Math.min(Math.max(size * 3.4, 76), 132);

  return (
    <Animated.View
      style={[
        styles.point,
        { width: box, height: box + 26, marginLeft: -box / 2, marginTop: -center },
        birthStyle,
      ]}
    >
      <Animated.View style={[{ width: box, height: box }, pulseStyle]}>
        {birthPulse ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.burst,
              {
                width: size * 2.2,
                height: size * 2.2,
                borderRadius: size * 1.1,
                left: center - size * 1.1,
                top: center - size * 1.1,
              },
              burstStyle,
            ]}
          />
        ) : null}

        {isRoot ? (
          <Pressable
            onPress={onSelect}
            onLongPress={onOpen}
            hitSlop={16}
            style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}
            accessibilityRole="button"
            accessibilityLabel={`Проект ${project.name}`}
          >
            <BlackHole
              size={Math.min(box * 0.98, 226)}
              animated={animated}
              intensity={0.95}
              dimmed={dimmed}
            />
          </Pressable>
        ) : (
          <Pressable
            onPress={onSelect}
            onLongPress={onOpen}
            hitSlop={14}
            style={{ width: box, height: box }}
            accessibilityRole="button"
            accessibilityLabel={`Проект ${project.name}`}
          >
            <Svg width={box} height={box} viewBox={`0 0 ${box} ${box}`}>
              <Defs>
                <RadialGradient id={gradientId} cx="35%" cy="28%" rx="76%" ry="76%">
                  <Stop offset="0" stopColor="#ffffff" stopOpacity={0.25 + glow * 0.72} />
                  <Stop offset="0.28" stopColor="#f5f5f5" stopOpacity={0.55 + glow * 0.32} />
                  <Stop offset="0.58" stopColor="#c9c9c9" stopOpacity={0.32} />
                  <Stop offset="0.82" stopColor="#5a5a5a" stopOpacity={0.2} />
                  <Stop offset="1" stopColor="#050505" stopOpacity={0.08} />
                </RadialGradient>
                <RadialGradient id={`${gradientId}-glow`} cx="50%" cy="50%" rx="50%" ry="50%">
                  <Stop offset="0.36" stopColor="#eaf6ff" stopOpacity={0.3 + glow * 0.4} />
                  <Stop offset="0.6" stopColor="#b8d9ff" stopOpacity={0.12} />
                  <Stop offset="1" stopColor="#000000" stopOpacity={0} />
                </RadialGradient>
                <ClipPath id={clipId}>
                  <Circle cx={center} cy={center} r={size} />
                </ClipPath>
              </Defs>

              <Circle cx={center} cy={center} r={size * 1.42} fill={`url(#${gradientId}-glow)`} />
              <Circle cx={center} cy={center} r={size} fill={`url(#${gradientId})`} />
              <Circle
                cx={center}
                cy={center}
                r={size}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth={0.8}
                fill="none"
              />

              <G clipPath={`url(#${clipId})`}>
                <Ellipse
                  cx={center - size * 0.2}
                  cy={center + size * 0.18}
                  rx={size * 0.78}
                  ry={size * 0.28}
                  stroke="rgba(0,0,0,0.18)"
                  strokeWidth={1.2}
                  fill="none"
                  transform={`rotate(-18 ${center} ${center})`}
                />
                <Ellipse
                  cx={center + size * 0.24}
                  cy={center - size * 0.25}
                  rx={size * 0.55}
                  ry={size * 0.2}
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth={0.8}
                  fill="none"
                  transform={`rotate(24 ${center} ${center})`}
                />
                {showContinents
                  ? continents.map(({ file, shape }) => (
                      <G key={file.id}>
                        <Path
                          d={shape.path}
                          fill="#ffffff"
                          opacity={0.13 + shape.brightness * 0.72}
                          stroke="rgba(255,255,255,0.28)"
                          strokeWidth={0.4}
                          transform={`translate(${center - size} ${center - size})`}
                        />
                        <Circle
                          cx={center - size + shape.cx}
                          cy={center - size + shape.cy}
                          r={Math.max(shape.rx, shape.ry) + 5}
                          fill="rgba(255,255,255,0.001)"
                          onPress={() => onFilePress(file)}
                        />
                      </G>
                    ))
                  : null}
              </G>

              {selected ? (
                <>
                  <Circle
                    cx={center}
                    cy={center}
                    r={size + 4.5}
                    stroke="rgba(234,246,255,0.8)"
                    strokeWidth={0.9}
                    fill="none"
                  />
                  <Circle
                    cx={center}
                    cy={center}
                    r={size + 9}
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth={0.7}
                    strokeDasharray="1 6"
                    fill="none"
                  />
                </>
              ) : null}

              {project.type === 'subproject' ? (
                <Circle
                  cx={center + size * 0.52}
                  cy={center - size * 0.48}
                  r={1.4}
                  fill="#ffffff"
                  opacity={0.6}
                />
              ) : null}
            </Svg>
          </Pressable>
        )}

        {isRoot ? null : (
          <View
            style={[
              styles.fileDot,
              {
                left: center + size * 0.72,
                top: center - size * 0.72,
                opacity: files.length ? 0.9 : 0,
              },
            ]}
          >
            <AppText style={styles.fileDotText}>{files.length}</AppText>
          </View>
        )}
      </Animated.View>

      <Animated.View
        style={[styles.labelWrap, { width: labelWidth, left: center - labelWidth / 2 }, labelStyle]}
        pointerEvents="none"
      >
        <AppText
          numberOfLines={1}
          style={[
            styles.label,
            isRoot && styles.rootLabel,
            selected && styles.labelSelected,
            project.type === 'subproject' && styles.subLabel,
          ]}
        >
          {isRoot ? label.toUpperCase() : label}
        </AppText>
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  point: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
  },
  labelWrap: {
    position: 'absolute',
    top: '100%',
    marginTop: 4,
    alignItems: 'center',
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 13,
    color: 'rgba(245,245,245,0.66)',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  rootLabel: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    letterSpacing: 2.4,
    color: 'rgba(245,245,245,0.9)',
  },
  labelSelected: { color: colors.white },
  subLabel: { fontSize: 9, color: 'rgba(245,245,245,0.5)' },
  fileDot: {
    position: 'absolute',
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileDotText: {
    fontFamily: fonts.mono,
    fontSize: 8,
    color: colors.text,
    lineHeight: 10,
  },
  burst: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(234,246,255,0.9)',
    backgroundColor: 'rgba(234,246,255,0.08)',
  },
});
