import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/Text';
import { IconButton } from '@/components/ui/IconButton';
import { Chip, ChipRow } from '@/components/ui/Chip';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/PressableScale';
import { PlanetBadge } from '@/components/projects/PlanetBadge';
import { useAppStore } from '@/store/appStore';
import { childrenOf, formatLabel, rootProject, templateLabel } from '@/lib/graph';
import { exportProject } from '@/lib/exportImport';
import { formatBytes, pluralRu, relativeTime } from '@/lib/utils';
import { Project } from '@/types';

type Filter = 'all' | 'planets' | 'satellites';

export default function ProjectsScreen() {
  const router = useRouter();
  const projects = useAppStore((state) => state.projects);
  const files = useAppStore((state) => state.files);
  const deleteProject = useAppStore((state) => state.deleteProject);
  const showToast = useAppStore((state) => state.showToast);
  const [filter, setFilter] = useState<Filter>('all');

  const root = rootProject(projects);
  const planets = useMemo(() => childrenOf(projects, root?.id ?? null), [projects, root?.id]);
  const satellites = useMemo(
    () => projects.filter((project) => project.type === 'subproject'),
    [projects],
  );

  const filesOf = (projectId: string) => files.filter((file) => file.projectId === projectId);

  const confirmDelete = (project: Project) => {
    Alert.alert(
      'Переместить в корзину?',
      `«${project.name}» и все вложенные файлы будут скрыты. Восстановить можно из корзины.`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'В корзину',
          onPress: () => {
            deleteProject(project.id);
            showToast('Проект перемещён в корзину', 'info');
          },
        },
      ],
    );
  };

  const actions = (project: Project) => {
    const buttons: { text: string; onPress?: () => void }[] = [
      { text: 'Открыть', onPress: () => router.push(`/project/${project.id}`) },
      {
        text: 'Новый файл',
        onPress: () =>
          router.push({ pathname: '/new-file', params: { projectId: project.id } }),
      },
    ];
    if (project.type !== 'subproject') {
      buttons.push({
        text: 'Новый подпроект',
        onPress: () =>
          router.push({
            pathname: '/new-project',
            params: { parentId: project.id, type: 'subproject' },
          }),
      });
    }
    buttons.push({
      text: 'Экспорт проекта',
      onPress: async () => {
        try {
          const message = await exportProject(project.id);
          showToast(message, 'success');
        } catch (error) {
          showToast(error instanceof Error ? error.message : 'Не удалось экспортировать', 'warning');
        }
      },
    });
    buttons.push({ text: 'Удалить', onPress: () => confirmDelete(project) });
    buttons.push({ text: 'Отмена' });
    Alert.alert(project.name, `${formatLabel(project.format)} · ${templateLabel(project.template)}`, buttons);
  };

  const renderSubproject = (project: Project) => {
    const count = filesOf(project.id).length;
    return (
      <PressableScale
        key={project.id}
        onPress={() => router.push(`/project/${project.id}`)}
        onLongPress={() => actions(project)}
        style={styles.subRow}
      >
        <View style={styles.subDot} />
        <View style={styles.subBody}>
          <AppText style={styles.subName} numberOfLines={1}>
            {project.name}
          </AppText>
          <AppText style={styles.subMeta} numberOfLines={1}>
            {count} {pluralRu(count, 'файл', 'файла', 'файлов')} · {relativeTime(project.updatedAt)}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={12} color="rgba(245,245,245,0.2)" />
      </PressableScale>
    );
  };

  const renderPlanet = (project: Project) => {
    const projectFiles = filesOf(project.id);
    const children = childrenOf(projects, project.id);
    const size = projectFiles.reduce((sum, file) => sum + file.content.length, 0);
    return (
      <View key={project.id} style={styles.card}>
        <PressableScale
          onPress={() => router.push(`/project/${project.id}`)}
          onLongPress={() => actions(project)}
          style={styles.cardHeader}
        >
          <PlanetBadge id={project.id} size={52} files={projectFiles.length} />
          <View style={styles.cardBody}>
            <AppText style={styles.cardTitle} numberOfLines={1}>
              {project.name}
            </AppText>
            <AppText style={styles.cardMeta} numberOfLines={1}>
              {formatLabel(project.format)} · {templateLabel(project.template)}
            </AppText>
            <AppText style={styles.cardStats} numberOfLines={1}>
              {projectFiles.length} {pluralRu(projectFiles.length, 'файл', 'файла', 'файлов')} ·{' '}
              {children.length} {pluralRu(children.length, 'спутник', 'спутника', 'спутников')} ·{' '}
              {formatBytes(size)}
            </AppText>
          </View>
          <IconButton
            icon="ellipsis-horizontal"
            size={32}
            variant="plain"
            onPress={() => actions(project)}
            accessibilityLabel="Действия проекта"
          />
        </PressableScale>
        {children.length ? <View style={styles.children}>{children.map(renderSubproject)}</View> : null}
      </View>
    );
  };

  return (
    <Screen density="sparse">
      <ScreenHeader
        title="Проекты"
        subtitle={`${planets.length} ${pluralRu(planets.length, 'планета', 'планеты', 'планет')} · ${satellites.length} ${pluralRu(satellites.length, 'спутник', 'спутника', 'спутников')}`}
        large
        right={
          <>
            <IconButton
              icon="search"
              size={38}
              onPress={() => router.push('/search')}
              accessibilityLabel="Поиск"
            />
            <IconButton
              icon="add"
              size={38}
              variant="solid"
              onPress={() => router.push('/new-project')}
              accessibilityLabel="Создать проект"
            />
          </>
        }
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ChipRow>
          <Chip label="Все" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Планеты" selected={filter === 'planets'} onPress={() => setFilter('planets')} />
          <Chip
            label="Спутники"
            selected={filter === 'satellites'}
            onPress={() => setFilter('satellites')}
          />
        </ChipRow>

        {filter === 'all' && root ? (
          <View style={styles.rootSection}>
            <SectionHeader label="Ядро системы" />
            <PressableScale
              onPress={() => router.push(`/project/${root.id}`)}
              onLongPress={() => actions(root)}
              style={styles.rootCard}
            >
              <PlanetBadge id={root.id} size={64} root files={filesOf(root.id).length} />
              <View style={styles.cardBody}>
                <AppText variant="micro" style={styles.rootKicker}>
                  Сверхмассивное ядро
                </AppText>
                <AppText style={styles.rootTitle}>{root.name}</AppText>
                <AppText style={styles.cardStats}>
                  {filesOf(root.id).length} файлов · {relativeTime(root.updatedAt)}
                </AppText>
              </View>
              <Ionicons name="arrow-forward" size={16} color="rgba(245,245,245,0.4)" />
            </PressableScale>
          </View>
        ) : null}

        {filter !== 'satellites' ? (
          <View style={styles.section}>
            <SectionHeader label="Планеты" action={<AppText variant="small">{planets.length}</AppText>} />
            {planets.length ? (
              planets.map(renderPlanet)
            ) : (
              <EmptyState
                title="Пока пусто"
                description="Создайте первую планету — проект, вокруг которого появятся спутники и файлы."
                actionLabel="Создать проект"
                onAction={() => router.push('/new-project')}
              />
            )}
          </View>
        ) : null}

        {filter !== 'planets' ? (
          <View style={styles.section}>
            <SectionHeader
              label="Спутники"
              action={<AppText variant="small">{satellites.length}</AppText>}
            />
            {satellites.length ? (
              satellites.map((project) => {
                const parent = projects.find((item) => item.id === project.parentId);
                const count = filesOf(project.id).length;
                return (
                  <PressableScale
                    key={project.id}
                    onPress={() => router.push(`/project/${project.id}`)}
                    onLongPress={() => actions(project)}
                    style={styles.satelliteCard}
                  >
                    <PlanetBadge id={project.id} size={38} files={count} />
                    <View style={styles.cardBody}>
                      <AppText style={styles.cardTitle} numberOfLines={1}>
                        {project.name}
                      </AppText>
                      <AppText style={styles.cardMeta} numberOfLines={1}>
                        Орбита · {parent?.name ?? 'без родителя'} · {count}{' '}
                        {pluralRu(count, 'файл', 'файла', 'файлов')}
                      </AppText>
                    </View>
                    <Ionicons name="chevron-forward" size={14} color="rgba(245,245,245,0.22)" />
                  </PressableScale>
                );
              })
            ) : (
              <EmptyState
                title="Спутников нет"
                description="Подпроект — это спутник планеты. Создайте его внутри любого проекта."
              />
            )}
          </View>
        ) : null}

        <View style={{ height: 120 }} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.lg, paddingTop: space.xs, gap: space.lg },
  rootSection: { gap: 8 },
  section: { gap: 8 },
  rootCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(234,246,255,0.22)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    shadowColor: colors.neon,
    shadowOpacity: 0.1,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 0 },
  },
  rootKicker: { color: 'rgba(234,246,255,0.45)', fontSize: 8.5 },
  rootTitle: { fontFamily: fonts.bold, fontSize: 21, letterSpacing: -0.6, color: colors.white },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    backgroundColor: colors.glass,
    marginBottom: 9,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
  },
  cardBody: { flex: 1, gap: 2 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.2, color: colors.text },
  cardMeta: { fontFamily: fonts.regular, fontSize: 10.5, color: colors.textFaint },
  cardStats: { fontFamily: fonts.regular, fontSize: 10.5, color: 'rgba(245,245,245,0.42)' },
  children: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineSoft,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
    paddingLeft: 6,
  },
  subDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(234,246,255,0.55)',
  },
  subBody: { flex: 1, gap: 1 },
  subName: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(245,245,245,0.78)' },
  subMeta: { fontFamily: fonts.regular, fontSize: 9.5, color: 'rgba(245,245,245,0.3)' },
  satelliteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    backgroundColor: colors.glass,
    marginBottom: 7,
  },
});
