import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/Text';
import { IconButton } from '@/components/ui/IconButton';
import { NeonButton } from '@/components/ui/NeonButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StatPill } from '@/components/ui/StatPill';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { FileRow } from '@/components/files/FileRow';
import { PlanetBadge } from '@/components/projects/PlanetBadge';
import { BlackHole } from '@/components/cosmos/BlackHole';
import { useAppStore } from '@/store/appStore';
import { activityScore, childrenOf, formatLabel, projectPath, templateLabel } from '@/lib/graph';
import { exportFile, exportProject } from '@/lib/exportImport';
import { formatBytes, pluralRu, relativeTime } from '@/lib/utils';
import { BrainFile, Project } from '@/types';

export default function ProjectDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const project = useAppStore((state) => state.projects.find((item) => item.id === id));
  const projects = useAppStore((state) => state.projects);
  const files = useAppStore((state) => state.files);
  const links = useAppStore((state) => state.links);
  const updateProject = useAppStore((state) => state.updateProject);
  const deleteProject = useAppStore((state) => state.deleteProject);
  const addLink = useAppStore((state) => state.addLink);
  const removeLink = useAppStore((state) => state.removeLink);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const deleteFile = useAppStore((state) => state.deleteFile);
  const showToast = useAppStore((state) => state.showToast);

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [linkOpen, setLinkOpen] = useState(false);

  const projectFiles = useMemo(
    () => (project ? files.filter((file) => file.projectId === project.id) : []),
    [files, project],
  );
  const children = useMemo(
    () => (project ? childrenOf(projects, project.id) : []),
    [project, projects],
  );
  const path = useMemo(() => (project ? projectPath(projects, project.id) : []), [project, projects]);
  const projectLinks = useMemo(
    () =>
      project
        ? links
            .filter((link) => link.fromProjectId === project.id || link.toProjectId === project.id)
            .map((link) => ({
              link,
              other: projects.find(
                (item) =>
                  item.id ===
                  (link.fromProjectId === project.id ? link.toProjectId : link.fromProjectId),
              ),
            }))
            .filter((item) => item.other)
        : [],
    [links, project, projects],
  );

  if (!project) {
    return (
      <Screen>
        <ScreenHeader title="Проект" showBack />
        <EmptyState
          title="Проект не найден"
          description="Возможно, он был перемещён в корзину или удалён."
          actionLabel="К корзине"
          onAction={() => router.push('/trash')}
        />
      </Screen>
    );
  }

  const totalSize = projectFiles.reduce((sum, file) => sum + file.content.length, 0);
  const activity = activityScore(project.updatedAt, projectFiles.length, children.length);
  const isRoot = project.type === 'root';

  const confirmDelete = () => {
    Alert.alert(
      'Переместить в корзину?',
      `«${project.name}» и ${projectFiles.length} файлов будут скрыты. Восстановление доступно в корзине.`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'В корзину',
          onPress: () => {
            deleteProject(project.id);
            showToast('Проект перемещён в корзину', 'info');
            router.back();
          },
        },
      ],
    );
  };

  const openRename = () => {
    setRenameValue(project.name);
    setRenameOpen(true);
  };

  const saveRename = () => {
    const name = renameValue.trim();
    if (!name) return;
    updateProject(project.id, { name });
    setRenameOpen(false);
    showToast('Проект переименован', 'success');
  };

  const fileActions = (file: BrainFile) => {
    Alert.alert(file.name, `${formatBytes(file.content.length)} · ${relativeTime(file.updatedAt)}`, [
      { text: 'Открыть', onPress: () => router.push(`/file/${file.id}`) },
      {
        text: file.isFavorite ? 'Убрать из избранного' : 'В избранное',
        onPress: () => toggleFavorite(file.id),
      },
      {
        text: 'Экспорт',
        onPress: async () => {
          try {
            showToast(await exportFile(file.id), 'success');
          } catch (error) {
            showToast(error instanceof Error ? error.message : 'Ошибка экспорта', 'warning');
          }
        },
      },
      {
        text: 'В корзину',
        onPress: () =>
          Alert.alert('Переместить в корзину?', `«${file.name}» можно восстановить.`, [
            { text: 'Отмена', style: 'cancel' },
            {
              text: 'В корзину',
              onPress: () => {
                deleteFile(file.id);
                showToast('Файл перемещён в корзину', 'info');
              },
            },
          ]),
      },
      { text: 'Отмена', style: 'cancel' },
    ]);
  };

  const menu = () => {
    const buttons: { text: string; onPress?: () => void }[] = [
      { text: 'Переименовать', onPress: openRename },
      {
        text: 'Новый файл',
        onPress: () => router.push({ pathname: '/new-file', params: { projectId: project.id } }),
      },
    ];
    if (!isRoot) {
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
          showToast(await exportProject(project.id), 'success');
        } catch (error) {
          showToast(error instanceof Error ? error.message : 'Ошибка экспорта', 'warning');
        }
      },
    });
    buttons.push({ text: 'В корзину', onPress: confirmDelete });
    buttons.push({ text: 'Отмена', style: 'cancel' });
    Alert.alert(project.name, `${formatLabel(project.format)} · ${templateLabel(project.template)}`, buttons);
  };

  const linkCandidates = projects.filter(
    (item) =>
      item.id !== project.id &&
      !projectLinks.some((entry) => entry.other?.id === item.id),
  );

  return (
    <Screen density="sparse">
      <ScreenHeader
        title={project.name}
        subtitle={`${isRoot ? 'Ядро' : project.type === 'project' ? 'Планета' : 'Спутник'} · ${formatLabel(project.format)}`}
        showBack
        right={
          <IconButton
            icon="ellipsis-horizontal"
            size={38}
            onPress={menu}
            accessibilityLabel="Действия"
          />
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.breadcrumb}>
          {path.map((item, index) => (
            <View key={item.id} style={styles.crumbItem}>
              {index > 0 ? (
                <AppText style={styles.crumbSep}>/</AppText>
              ) : null}
              <Pressable
                onPress={() => item.id !== project.id && router.push(`/project/${item.id}`)}
                disabled={item.id === project.id}
              >
                <AppText
                  style={[styles.crumb, item.id === project.id && styles.crumbActive]}
                  numberOfLines={1}
                >
                  {item.name}
                </AppText>
              </Pressable>
            </View>
          ))}
        </View>

        <View style={styles.hero}>
          <View style={styles.heroGlow} />
          {isRoot ? (
            <BlackHole size={158} animated intensity={0.95} />
          ) : (
            <PlanetBadge id={project.id} size={104} files={projectFiles.length} />
          )}
          <AppText variant="micro" style={styles.heroKicker}>
            {isRoot ? 'Сверхмассивное ядро' : project.type === 'project' ? 'Планета проекта' : 'Спутник проекта'}
          </AppText>
          <AppText style={styles.heroTitle}>{project.name}</AppText>
          <AppText style={styles.heroMeta}>
            {templateLabel(project.template)} · создан {new Date(project.createdAt).toLocaleDateString('ru-RU')}
          </AppText>
          <View style={styles.activity}>
            {[0, 1, 2, 3, 4].map((bar) => (
              <View
                key={bar}
                style={[
                  styles.activityBar,
                  { opacity: activity * 5 > bar ? 0.25 + activity * 0.75 : 0.1 },
                ]}
              />
            ))}
            <AppText style={styles.activityText}>
              {activity > 0.8 ? 'Высокая активность' : activity > 0.5 ? 'Активный' : 'Спокойный'}
            </AppText>
          </View>
        </View>

        <View style={styles.stats}>
          <StatPill value={projectFiles.length} label="Файлы" />
          <StatPill value={children.length} label="Спутники" />
          <StatPill value={formatBytes(totalSize)} label="Объём" />
        </View>

        <View style={styles.actions}>
          <NeonButton
            label="Новый файл"
            icon="add"
            variant="primary"
            size="md"
            onPress={() => router.push({ pathname: '/new-file', params: { projectId: project.id } })}
          />
          {!isRoot ? (
            <NeonButton
              label="Подпроект"
              icon="git-branch-outline"
              variant="ghost"
              size="md"
              onPress={() =>
                router.push({
                  pathname: '/new-project',
                  params: { parentId: project.id, type: 'subproject' },
                })
              }
            />
          ) : (
            <NeonButton
              label="Новая планета"
              icon="planet-outline"
              variant="ghost"
              size="md"
              onPress={() => router.push('/new-project')}
            />
          )}
          <NeonButton
            label="Экспорт"
            icon="share-outline"
            variant="ghost"
            size="md"
            onPress={async () => {
              try {
                showToast(await exportProject(project.id), 'success');
              } catch (error) {
                showToast(error instanceof Error ? error.message : 'Ошибка экспорта', 'warning');
              }
            }}
          />
        </View>

        {children.length ? (
          <View style={styles.section}>
            <SectionHeader
              label="Спутники"
              action={<AppText variant="small">{children.length}</AppText>}
            />
            <GlassCard padding={8}>
              {children.map((child) => {
                const childFiles = files.filter((file) => file.projectId === child.id);
                return (
                  <Pressable
                    key={child.id}
                    onPress={() => router.push(`/project/${child.id}`)}
                    style={styles.childRow}
                  >
                    <PlanetBadge id={child.id} size={34} files={childFiles.length} />
                    <View style={styles.childBody}>
                      <AppText style={styles.childName} numberOfLines={1}>
                        {child.name}
                      </AppText>
                      <AppText style={styles.childMeta} numberOfLines={1}>
                        {childFiles.length} {pluralRu(childFiles.length, 'файл', 'файла', 'файлов')} ·{' '}
                        {formatLabel(child.format)} · {relativeTime(child.updatedAt)}
                      </AppText>
                    </View>
                    <Ionicons name="chevron-forward" size={13} color="rgba(245,245,245,0.22)" />
                  </Pressable>
                );
              })}
            </GlassCard>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader
            label="Файлы"
            action={<AppText variant="small">{projectFiles.length}</AppText>}
          />
          {projectFiles.length ? (
            projectFiles.map((file) => (
              <FileRow
                key={file.id}
                file={file}
                projectName={project.name}
                showProject={false}
                onPress={() => router.push(`/file/${file.id}`)}
                onLongPress={() => fileActions(file)}
              />
            ))
          ) : (
            <EmptyState
              title="Нет файлов"
              description="Создайте заметку, документ или код. Материк появится на планете."
              actionLabel="Создать файл"
              onAction={() =>
                router.push({ pathname: '/new-file', params: { projectId: project.id } })
              }
            />
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader
            label="Связи"
            action={
              <Pressable onPress={() => setLinkOpen(true)}>
                <AppText variant="small" style={styles.linkAction}>
                  + Связать
                </AppText>
              </Pressable>
            }
          />
          {projectLinks.length ? (
            <View style={styles.links}>
              {projectLinks.map(({ link, other }) => (
                <View key={link.id} style={styles.linkChip}>
                  <PlanetBadge id={other!.id} size={26} files={0} />
                  <AppText style={styles.linkName} numberOfLines={1}>
                    {other!.name}
                  </AppText>
                  <Pressable
                    onPress={() => {
                      removeLink(link.id);
                      showToast('Связь удалена', 'info');
                    }}
                    hitSlop={8}
                  >
                    <Ionicons name="close" size={13} color="rgba(245,245,245,0.4)" />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <AppText variant="small" style={styles.noLinks}>
              Связи рисуют тонкие орбиты между проектами. Добавьте первую.
            </AppText>
          )}
        </View>

        <View style={styles.danger}>
          <Pressable onPress={confirmDelete} style={styles.dangerButton}>
            <Ionicons name="trash-outline" size={15} color="rgba(245,245,245,0.5)" />
            <AppText style={styles.dangerText}>Переместить в корзину</AppText>
          </Pressable>
          <AppText variant="small" style={styles.dangerHint}>
            Удаление обратимо. Данные остаются на устройстве.
          </AppText>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <Modal visible={renameOpen} transparent animationType="fade" onRequestClose={() => setRenameOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalRoot}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setRenameOpen(false)} />
          <View style={[styles.modalCard, { marginBottom: insets.bottom + 20 }]}>
            <AppText variant="subtitle">Переименовать</AppText>
            <Field
              label="Название"
              value={renameValue}
              onChangeText={setRenameValue}
              autoFocus
              maxLength={80}
              onSubmitEditing={saveRename}
              returnKeyType="done"
            />
            <View style={styles.modalButtons}>
              <NeonButton label="Отмена" variant="quiet" size="md" onPress={() => setRenameOpen(false)} />
              <NeonButton
                label="Сохранить"
                variant="primary"
                size="md"
                onPress={saveRename}
                disabled={!renameValue.trim()}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={linkOpen} transparent animationType="fade" onRequestClose={() => setLinkOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setLinkOpen(false)} />
          <View style={[styles.modalCard, styles.linkModal, { marginBottom: insets.bottom + 20 }]}>
            <AppText variant="subtitle">Создать орбиту</AppText>
            <AppText variant="small">Выберите проект, с которым нужно связать «{project.name}».</AppText>
            <ScrollView style={styles.candidateList} showsVerticalScrollIndicator={false}>
              {linkCandidates.length ? (
                linkCandidates.map((candidate) => (
                  <Pressable
                    key={candidate.id}
                    style={styles.candidate}
                    onPress={() => {
                      addLink(project.id, candidate.id);
                      setLinkOpen(false);
                    }}
                  >
                    <PlanetBadge id={candidate.id} size={30} />
                    <View style={styles.childBody}>
                      <AppText style={styles.childName}>{candidate.name}</AppText>
                      <AppText style={styles.childMeta}>{formatLabel(candidate.format)}</AppText>
                    </View>
                    <Ionicons name="add" size={16} color={colors.textDim} />
                  </Pressable>
                ))
              ) : (
                <AppText variant="small" style={styles.noLinks}>
                  Все доступные проекты уже связаны.
                </AppText>
              )}
            </ScrollView>
            <NeonButton label="Закрыть" variant="quiet" size="md" onPress={() => setLinkOpen(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.lg, paddingBottom: 40, gap: space.lg },
  breadcrumb: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  crumbItem: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '48%' },
  crumb: { fontFamily: fonts.regular, fontSize: 10.5, color: colors.textFaint },
  crumbActive: { color: colors.textDim },
  crumbSep: { fontFamily: fonts.regular, fontSize: 10.5, color: 'rgba(245,245,245,0.2)' },
  hero: {
    alignItems: 'center',
    paddingVertical: 24,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.025)',
    overflow: 'hidden',
    gap: 4,
  },
  heroGlow: {
    position: 'absolute',
    top: -40,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(234,246,255,0.05)',
  },
  heroKicker: { marginTop: 8, color: 'rgba(234,246,255,0.45)', fontSize: 8.5 },
  heroTitle: {
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 31,
    letterSpacing: -0.8,
    color: colors.white,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  heroMeta: { fontFamily: fonts.regular, fontSize: 10.5, color: colors.textFaint },
  activity: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, marginTop: 8 },
  activityBar: { width: 4, height: 12, borderRadius: 2, backgroundColor: colors.neon },
  activityText: {
    fontFamily: fonts.regular,
    fontSize: 9,
    color: colors.textFaint,
    marginLeft: 6,
    marginBottom: 1,
  },
  stats: { flexDirection: 'row', gap: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  section: { gap: 8 },
  childRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  childBody: { flex: 1, gap: 1 },
  childName: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.text },
  childMeta: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.textFaint },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  linkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.glass,
    maxWidth: '100%',
  },
  linkName: { fontFamily: fonts.medium, fontSize: 11, color: colors.textDim, maxWidth: 130 },
  linkAction: { color: 'rgba(234,246,255,0.7)' },
  noLinks: { color: colors.textFaint, lineHeight: 18 },
  danger: { marginTop: space.sm, gap: 6 },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  dangerText: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(245,245,245,0.55)' },
  dangerHint: { textAlign: 'center', color: 'rgba(245,245,245,0.28)' },
  modalRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  modalCard: {
    marginHorizontal: 12,
    padding: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: '#080808',
    gap: 14,
  },
  linkModal: { maxHeight: '72%' },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  candidateList: { maxHeight: 330 },
  candidate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.lineSoft,
  },
});
