import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeInDown,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, glassPanel, glow, radius, space } from '@/theme/tokens';
import { AppText } from '@/components/ui/Text';
import { IconButton } from '@/components/ui/IconButton';
import { NeonButton } from '@/components/ui/NeonButton';
import { CosmicBackdrop } from '@/components/ui/CosmicBackdrop';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAppStore } from '@/store/appStore';
import { usePerformanceMode } from '@/hooks/usePerformanceMode';
import {
  childrenOf,
  descendantsOf,
  formatLabel,
  projectPath,
  projectWorldPosition,
  rootProject,
  templateLabel,
} from '@/lib/graph';
import { BrainFile, Project } from '@/types';
import { clamp, formatBytes, pluralRu } from '@/lib/utils';
import { ProjectTreeNode } from './ProjectTreeNode';
import { BirthFlash } from './BirthFlash';

export function GraphScene() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const params = useLocalSearchParams<{ birth?: string }>();
  const projects = useAppStore((state) => state.projects);
  const files = useAppStore((state) => state.files);
  const links = useAppStore((state) => state.links);
  const showToast = useAppStore((state) => state.showToast);
  const lastBirthId = useAppStore((state) => state.lastBirthId);
  const clearBirth = useAppStore((state) => state.clearBirth);
  const performance = usePerformanceMode();
  const birthId = params.birth || lastBirthId;

  const root = rootProject(projects);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const [layout, setLayout] = useState({ width, height });
  const lastBirth = useRef<string | null>(null);

  const selected = selectedId ? projects.find((project) => project.id === selectedId) ?? null : null;

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);
  const panStartX = useSharedValue(0);
  const panStartY = useSharedValue(0);
  const pinchStart = useSharedValue(1);
  const rotationStart = useSharedValue(0);

  const initialScale = useMemo(() => {
    const usableWidth = layout.width - 44;
    return clamp(usableWidth / 430, 0.72, 1.08);
  }, [layout.width]);

  useEffect(() => {
    scale.value = withTiming(initialScale, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [initialScale, scale]);

  useEffect(() => {
    if (birthId && birthId !== lastBirth.current) {
      lastBirth.current = birthId;
      setFlashKey((value) => value + 1);
      const timer = setTimeout(() => {
        setFlashKey(0);
        clearBirth();
      }, 1750);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [birthId, clearBirth]);

  useAnimatedReaction(
    () => scale.value > 1.42,
    (isZoomed, previous) => {
      if (isZoomed !== previous) runOnJS(setZoomed)(isZoomed);
    },
  );

  const resetCamera = useCallback(() => {
    setFocusMode(false);
    setSelectedId(null);
    scale.value = withTiming(initialScale, { duration: 550, easing: Easing.out(Easing.cubic) });
    tx.value = withTiming(0, { duration: 550, easing: Easing.out(Easing.cubic) });
    ty.value = withTiming(0, { duration: 550, easing: Easing.out(Easing.cubic) });
    rotation.value = withTiming(0, { duration: 550, easing: Easing.out(Easing.cubic) });
  }, [initialScale, rotation, scale, tx, ty]);

  const focusOn = useCallback(
    (project: Project, targetScale?: number) => {
      const position = projectWorldPosition(project, projects);
      const nextScale = targetScale ?? (project.type === 'root' ? 1.02 : 1.62);
      rotation.value = withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) });
      scale.value = withTiming(nextScale, { duration: 650, easing: Easing.out(Easing.cubic) });
      tx.value = withTiming(-position.x * nextScale, {
        duration: 650,
        easing: Easing.out(Easing.cubic),
      });
      ty.value = withTiming(-position.y * nextScale, {
        duration: 650,
        easing: Easing.out(Easing.cubic),
      });
    },
    [projects, rotation, scale, tx, ty],
  );

  const handleSelect = useCallback(
    (project: Project) => {
      setSelectedId(project.id);
      if (focusMode) focusOn(project);
    },
    [focusMode, focusOn],
  );

  const handleOpen = useCallback(
    (project: Project) => {
      router.push(`/project/${project.id}`);
    },
    [router],
  );

  const handleFile = useCallback(
    (file: BrainFile) => {
      router.push(`/file/${file.id}`);
    },
    [router],
  );

  const toggleFocus = useCallback(() => {
    if (!selected) {
      if (root) {
        setSelectedId(root.id);
        setFocusMode(true);
        focusOn(root);
      } else {
        showToast('Сначала выберите планету', 'info');
      }
      return;
    }
    const next = !focusMode;
    setFocusMode(next);
    if (next) {
      focusOn(selected);
    } else {
      resetCamera();
    }
  }, [focusMode, focusOn, resetCamera, root, selected, showToast]);

  const openPalette = useCallback(() => {
    router.push('/search?command=1');
  }, [router]);

  const panGesture = Gesture.Pan()
    .minDistance(8)
    .maxPointers(1)
    .onStart(() => {
      panStartX.value = tx.value;
      panStartY.value = ty.value;
    })
    .onUpdate((event) => {
      tx.value = panStartX.value + event.translationX;
      ty.value = panStartY.value + event.translationY;
    })
    .onEnd(() => {
      const limitX = Math.max(180, layout.width * 1.15);
      const limitY = Math.max(180, layout.height * 1.15);
      if (Math.abs(tx.value) > limitX || Math.abs(ty.value) > limitY) {
        tx.value = withSpring(clamp(tx.value, -limitX, limitX), { damping: 20 });
        ty.value = withSpring(clamp(ty.value, -limitY, limitY), { damping: 20 });
      }
    });

  const pinchGesture = Gesture.Pinch()
    .onStart(() => {
      pinchStart.value = scale.value;
    })
    .onUpdate((event) => {
      scale.value = clamp(pinchStart.value * event.scale, 0.52, 3.4);
    })
    .onEnd(() => {
      if (scale.value < 0.6) {
        scale.value = withSpring(0.6, { damping: 20 });
      }
    });

  const rotationGesture = Gesture.Rotation()
    .onStart(() => {
      rotationStart.value = rotation.value;
    })
    .onUpdate((event) => {
      rotation.value = clamp(rotationStart.value + (event.rotation * 180) / Math.PI, -24, 24);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      runOnJS(resetCamera)();
    });

  const paletteGesture = Gesture.Pan()
    .activeOffsetY(14)
    .failOffsetX([-28, 28])
    .onEnd((event) => {
      if (event.translationY > 36) runOnJS(openPalette)();
    });

  const composed = Gesture.Simultaneous(panGesture, pinchGesture, rotationGesture, doubleTap);

  const cameraStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value },
      { rotate: `${rotation.value}deg` },
    ],
  }));

  const focusSet = useMemo(() => {
    if (!focusMode || !selected) return null;
    const ids = new Set<string>();
    ids.add(selected.id);
    descendantsOf(projects, selected.id).forEach((project) => ids.add(project.id));
    projectPath(projects, selected.id).forEach((project) => ids.add(project.id));
    return ids;
  }, [focusMode, projects, selected]);

  const animatedOrbits = performance === 'high' && !focusMode;
  const selectedFiles = selected ? files.filter((file) => file.projectId === selected.id) : [];
  const selectedChildren = selected ? childrenOf(projects, selected.id) : [];
  const selectedSize = selectedFiles.reduce((sum, file) => sum + file.content.length, 0);

  const linkPaths = useMemo(() => {
    if (!layout.width || performance === 'low') return [];
    return links
      .map((link) => {
        const from = projects.find((project) => project.id === link.fromProjectId);
        const to = projects.find((project) => project.id === link.toProjectId);
        if (!from || !to) return null;
        const a = projectWorldPosition(from, projects);
        const b = projectWorldPosition(to, projects);
        const ax = layout.width / 2 + a.x;
        const ay = layout.height / 2 + a.y;
        const bx = layout.width / 2 + b.x;
        const by = layout.height / 2 + b.y;
        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2;
        const cx = mx + (layout.width / 2 - mx) * 0.22;
        const cy = my + (layout.height / 2 - my) * 0.22;
        return { id: link.id, d: `M ${ax} ${ay} Q ${cx} ${cy} ${bx} ${by}` };
      })
      .filter((item): item is { id: string; d: string } => Boolean(item));
  }, [layout.height, layout.width, links, performance, projects]);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width: w, height: h } = event.nativeEvent.layout;
    if (w && h) setLayout({ width: w, height: h });
  };

  if (!root) {
    return (
      <View style={styles.root} onLayout={onLayout}>
        <CosmicBackdrop density="sparse" />
        <EmptyState
          title="Ядро не найдено"
          description="Локальная база пуста или недоступна. Перезапустите приложение или сбросьте демо-данные в настройках."
          actionLabel="Настройки"
          onAction={() => router.push('/(tabs)/settings')}
        />
      </View>
    );
  }

  return (
    <View style={styles.root} onLayout={onLayout}>
      <CosmicBackdrop density={performance === 'low' ? 'sparse' : 'normal'} />

      <GestureDetector gesture={composed}>
        <Animated.View style={[StyleSheet.absoluteFill, cameraStyle]}>
          {linkPaths.length ? (
            <Svg width={layout.width} height={layout.height} style={StyleSheet.absoluteFill} pointerEvents="none">
              {linkPaths.map((path) => (
                <Path
                  key={path.id}
                  d={path.d}
                  stroke="rgba(234,246,255,0.14)"
                  strokeWidth={0.8}
                  strokeDasharray="1 7"
                  fill="none"
                />
              ))}
            </Svg>
          ) : null}
          <View style={[styles.origin, { left: layout.width / 2, top: layout.height / 2 }]}>
            <ProjectTreeNode
              project={root}
              projects={projects}
              files={files}
              depth={0}
              selectedId={selectedId}
              focusSet={focusSet}
              showContinents={zoomed}
              rotation={rotation}
              animated={animatedOrbits}
              birthId={birthId}
              performance={performance}
              index={0}
              onSelect={handleSelect}
              onOpen={handleOpen}
              onFilePress={handleFile}
            />
          </View>
        </Animated.View>
      </GestureDetector>

      <BirthFlash trigger={flashKey} />

      <View pointerEvents="box-none" style={[styles.top, { paddingTop: insets.top + 2 }]}>
        <GestureDetector gesture={paletteGesture}>
          <View style={styles.dragZone}>
            <View style={styles.grabber} />
          </View>
        </GestureDetector>

        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <AppText variant="micro" style={styles.kicker}>
              Ядро системы
            </AppText>
            <AppText style={styles.rootName} numberOfLines={1}>
              {root.name}
            </AppText>
            <AppText variant="small" style={styles.stats}>
              {projects.filter((project) => project.type === 'project').length} планет ·{' '}
              {projects.filter((project) => project.type === 'subproject').length} спутников ·{' '}
              {files.length} файлов
            </AppText>
          </View>
          <View style={styles.headerActions}>
            {performance === 'low' ? (
              <View style={styles.eco}>
                <Ionicons name="leaf-outline" size={11} color={colors.textDim} />
                <AppText style={styles.ecoText}>ЭКО</AppText>
              </View>
            ) : null}
            <IconButton icon="search" onPress={openPalette} accessibilityLabel="Поиск" />
            <IconButton
              icon="terminal-outline"
              onPress={openPalette}
              accessibilityLabel="Командная строка"
            />
          </View>
        </View>
      </View>

      <View pointerEvents="box-none" style={[styles.actions, { bottom: insets.bottom + (selected ? 208 : 128) }]}>
        <IconButton
          icon="add"
          variant="solid"
          size={48}
          onPress={() => router.push('/new-project')}
          accessibilityLabel="Создать проект"
        />
        <IconButton
          icon="document-text-outline"
          size={44}
          onPress={() =>
            router.push({
              pathname: '/new-file',
              params: { projectId: selected?.id ?? root.id },
            })
          }
          accessibilityLabel="Создать файл"
        />
        <IconButton
          icon={focusMode ? 'scan' : 'scan-outline'}
          size={44}
          onPress={toggleFocus}
          accessibilityLabel="Режим фокуса"
        />
        <IconButton
          icon="locate-outline"
          size={44}
          onPress={resetCamera}
          accessibilityLabel="Сбросить камеру"
        />
      </View>

      {selected ? (
        <Animated.View
          key={selected.id}
          entering={FadeInDown.duration(280).springify().damping(20)}
          style={[styles.card, { bottom: insets.bottom + 82 }]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleWrap}>
              <AppText variant="micro" style={styles.cardKicker}>
                {selected.type === 'root'
                  ? 'Ядро'
                  : selected.type === 'project'
                    ? 'Планета'
                    : 'Спутник'}
                {'  ·  '}
                {formatLabel(selected.format)}
              </AppText>
              <AppText variant="subtitle" numberOfLines={1} style={styles.cardTitle}>
                {selected.name}
              </AppText>
            </View>
            <Pressable
              onPress={() => setSelectedId(null)}
              hitSlop={12}
              accessibilityLabel="Закрыть карточку"
            >
              <Ionicons name="close" size={18} color={colors.textDim} />
            </Pressable>
          </View>

          <View style={styles.cardMeta}>
            <AppText variant="small">
              {selectedFiles.length}{' '}
              {pluralRu(selectedFiles.length, 'файл', 'файла', 'файлов')} ·{' '}
              {selectedChildren.length}{' '}
              {pluralRu(selectedChildren.length, 'спутник', 'спутника', 'спутников')} ·{' '}
              {formatBytes(selectedSize)}
            </AppText>
            <AppText variant="small" style={styles.template}>
              {templateLabel(selected.template)}
            </AppText>
          </View>

          <View style={styles.cardButtons}>
            <NeonButton
              label="Открыть"
              icon="arrow-forward"
              variant="primary"
              size="sm"
              onPress={() => handleOpen(selected)}
            />
            <NeonButton
              label="Файл"
              icon="add"
              variant="ghost"
              size="sm"
              onPress={() =>
                router.push({ pathname: '/new-file', params: { projectId: selected.id } })
              }
            />
            <NeonButton
              label={focusMode ? 'Вся система' : 'Фокус'}
              icon={focusMode ? 'contract-outline' : 'expand-outline'}
              variant="ghost"
              size="sm"
              onPress={toggleFocus}
            />
          </View>
        </Animated.View>
      ) : (
        <View pointerEvents="none" style={[styles.hint, { bottom: insets.bottom + 96 }]}>
          <AppText style={styles.hintText}>
            Тап — выбрать · Pinch — масштаб · Свайп вниз — поиск
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, overflow: 'hidden' },
  origin: { position: 'absolute', width: 0, height: 0 },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    paddingHorizontal: space.lg,
  },
  dragZone: { height: 26, alignItems: 'center', justifyContent: 'center' },
  grabber: {
    width: 42,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 4,
  },
  headerText: { flex: 1 },
  kicker: { color: 'rgba(234,246,255,0.5)' },
  rootName: {
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -1.2,
    color: colors.white,
    marginTop: 1,
  },
  stats: { marginTop: 3, color: colors.textFaint, fontSize: 11 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 2 },
  eco: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    height: 22,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  ecoText: { fontFamily: fonts.mono, fontSize: 8, color: colors.textDim, letterSpacing: 0.6 },
  actions: {
    position: 'absolute',
    right: space.lg,
    gap: 10,
    alignItems: 'center',
  },
  card: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    ...glassPanel,
    backgroundColor: 'rgba(8,8,8,0.92)',
    padding: space.lg,
    gap: 10,
    ...glow(0.12, 24),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTitleWrap: { flex: 1 },
  cardKicker: { color: colors.textFaint, fontSize: 9 },
  cardTitle: { marginTop: 2, color: colors.white },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  template: { color: colors.textFaint, fontSize: 11 },
  cardButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  hint: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  hintText: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    color: colors.textFaint,
    letterSpacing: 0.2,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
