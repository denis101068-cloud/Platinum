import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { BrainFile, Project } from '@/types';
import { childrenOf } from '@/lib/graph';
import { PlanetNode } from './PlanetNode';

interface OrbitalProps {
  radius: number;
  angle: number;
  speed: number;
  animated: boolean;
  children: React.ReactNode;
}

function OrbitalBody({ radius, angle, speed, animated, children }: OrbitalProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (animated && speed > 0) {
      const duration = Math.min(420000, (Math.PI * 2 * 1000) / speed);
      progress.value = withRepeat(
        withTiming(Math.PI * 2, { duration, easing: Easing.linear }),
        -1,
        false,
      );
    } else {
      progress.value = withTiming(0, { duration: 650, easing: Easing.inOut(Easing.cubic) });
    }
  }, [animated, progress, speed]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.cos(angle + progress.value) * radius },
      { translateY: Math.sin(angle + progress.value) * radius },
    ],
  }));

  return <Animated.View style={[styles.point, style]}>{children}</Animated.View>;
}

interface Props {
  project: Project;
  projects: Project[];
  files: BrainFile[];
  depth: number;
  selectedId: string | null;
  focusSet: Set<string> | null;
  showContinents: boolean;
  rotation: SharedValue<number>;
  animated: boolean;
  birthId?: string | null;
  performance: 'high' | 'low';
  index: number;
  onSelect: (project: Project) => void;
  onOpen: (project: Project) => void;
  onFilePress: (file: BrainFile) => void;
}

export const ProjectTreeNode = memo(function ProjectTreeNode({
  project,
  projects,
  files,
  depth,
  selectedId,
  focusSet,
  showContinents,
  rotation,
  animated,
  birthId,
  performance,
  index,
  onSelect,
  onOpen,
  onFilePress,
}: Props) {
  const children = childrenOf(projects, project.id);
  const projectFiles = files.filter((file) => file.projectId === project.id);
  const dimmed = Boolean(focusSet && !focusSet.has(project.id));
  const selected = selectedId === project.id;

  return (
    <View style={styles.point}>
      {children.map((child) => {
        const radius = child.orbitRadius || Math.hypot(child.position.x, child.position.y);
        return (
          <Svg
            key={`orbit-${child.id}`}
            pointerEvents="none"
            style={[styles.orbit, { left: -radius, top: -radius }]}
            width={radius * 2}
            height={radius * 2}
          >
            <Circle
              cx={radius}
              cy={radius}
              r={radius}
              stroke={selected ? 'rgba(234,246,255,0.22)' : 'rgba(255,255,255,0.075)'}
              strokeWidth={selected ? 0.8 : 0.6}
              strokeDasharray="1 7"
              fill="none"
            />
          </Svg>
        );
      })}

      <PlanetNode
        project={project}
        files={projectFiles}
        childrenCount={children.length}
        selected={selected}
        dimmed={dimmed}
        showContinents={showContinents && selected}
        rotation={rotation}
        birthPulse={birthId === project.id}
        delay={Math.min(depth * 110 + index * 45, 620)}
        animated={animated}
        onSelect={() => onSelect(project)}
        onOpen={() => onOpen(project)}
        onFilePress={onFilePress}
        performance={performance}
      />

      {children.map((child, childIndex) => (
        <OrbitalBody
          key={child.id}
          radius={child.orbitRadius || Math.hypot(child.position.x, child.position.y)}
          angle={Math.atan2(child.position.y, child.position.x)}
          speed={child.orbitSpeed}
          animated={animated}
        >
          <ProjectTreeNode
            project={child}
            projects={projects}
            files={files}
            depth={depth + 1}
            selectedId={selectedId}
            focusSet={focusSet}
            showContinents={showContinents}
            rotation={rotation}
            animated={animated}
            birthId={birthId}
            performance={performance}
            index={childIndex}
            onSelect={onSelect}
            onOpen={onOpen}
            onFilePress={onFilePress}
          />
        </OrbitalBody>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  point: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  },
  orbit: { position: 'absolute' },
});
