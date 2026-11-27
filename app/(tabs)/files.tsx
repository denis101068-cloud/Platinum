import { useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/Text';
import { IconButton } from '@/components/ui/IconButton';
import { Chip, ChipRow } from '@/components/ui/Chip';
import { FileRow } from '@/components/files/FileRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAppStore } from '@/store/appStore';
import { exportFile } from '@/lib/exportImport';
import { formatBytes, pluralRu } from '@/lib/utils';
import { BrainFile } from '@/types';

type Filter = 'all' | 'recent' | 'favorites';

export default function FilesScreen() {
  const router = useRouter();
  const files = useAppStore((state) => state.files);
  const projects = useAppStore((state) => state.projects);
  const recentFileIds = useAppStore((state) => state.recentFileIds);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const deleteFile = useAppStore((state) => state.deleteFile);
  const createFile = useAppStore((state) => state.createFile);
  const showToast = useAppStore((state) => state.showToast);
  const [filter, setFilter] = useState<Filter>('all');

  const projectName = (projectId: string) =>
    projects.find((project) => project.id === projectId)?.name ?? 'Без проекта';

  const totalSize = files.reduce((sum, file) => sum + file.content.length, 0);
  const favorites = files.filter((file) => file.isFavorite).length;

  const visible = useMemo(() => {
    const sorted = [...files].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
    if (filter === 'favorites') return sorted.filter((file) => file.isFavorite);
    if (filter === 'recent') {
      const map = new Map(files.map((file) => [file.id, file]));
      const fromRecent = recentFileIds
        .map((id) => map.get(id))
        .filter((file): file is BrainFile => Boolean(file));
      if (fromRecent.length) return fromRecent;
      return sorted.slice(0, 12);
    }
    return sorted;
  }, [files, filter, recentFileIds]);

  const actions = (file: BrainFile) => {
    Alert.alert(file.name, `${projectName(file.projectId)} · ${formatBytes(file.content.length)}`, [
      { text: 'Открыть', onPress: () => router.push(`/file/${file.id}`) },
      {
        text: file.isFavorite ? 'Убрать из избранного' : 'В избранное',
        onPress: () => toggleFavorite(file.id),
      },
      {
        text: 'Дублировать',
        onPress: () => {
          const dot = file.name.lastIndexOf('.');
          const name = dot > 0 ? `${file.name.slice(0, dot)} copy${file.name.slice(dot)}` : `${file.name} copy`;
          const created = createFile({
            projectId: file.projectId,
            name,
            extension: file.extension,
            content: file.content,
          });
          showToast('Создана копия файла', 'success');
          router.push(`/file/${created.id}`);
        },
      },
      {
        text: 'Экспорт',
        onPress: async () => {
          try {
            const message = await exportFile(file.id);
            showToast(message, 'success');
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

  return (
    <Screen density="sparse">
      <ScreenHeader
        title="Файлы"
        subtitle={`${files.length} ${pluralRu(files.length, 'файл', 'файла', 'файлов')} · ${formatBytes(totalSize)} · ${favorites} в избранном`}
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
              icon="trash-outline"
              size={38}
              onPress={() => router.push('/trash')}
              accessibilityLabel="Корзина"
            />
          </>
        }
      />

      <View style={styles.filters}>
        <ChipRow>
          <Chip label="Все" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Недавние" selected={filter === 'recent'} onPress={() => setFilter('recent')} />
          <Chip
            label={`Избранное${favorites ? ` · ${favorites}` : ''}`}
            selected={filter === 'favorites'}
            onPress={() => setFilter('favorites')}
          />
        </ChipRow>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <FileRow
            file={item}
            projectName={projectName(item.projectId)}
            onPress={() => router.push(`/file/${item.id}`)}
            onLongPress={() => actions(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            title={filter === 'favorites' ? 'Избранного пока нет' : 'Файлов пока нет'}
            description={
              filter === 'favorites'
                ? 'Отмечайте важные файлы звездой — они всегда будут под рукой.'
                : 'Создайте первый файл или заметку. Материк появится на поверхности планеты.'
            }
            actionLabel="Создать файл"
            onAction={() => router.push('/new-file')}
          />
        }
        ListFooterComponent={
          visible.length ? (
            <View style={styles.footer}>
              <Ionicons name="planet-outline" size={13} color="rgba(245,245,245,0.22)" />
              <AppText style={styles.footerText}>
                {visible.length} {pluralRu(visible.length, 'объект', 'объекта', 'объектов')} в этой выборке
              </AppText>
            </View>
          ) : null
        }
      />

      <View style={styles.fab}>
        <IconButton
          icon="add"
          variant="solid"
          size={52}
          onPress={() => router.push('/new-file')}
          accessibilityLabel="Создать файл"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { paddingHorizontal: space.lg, paddingBottom: space.sm },
  list: { paddingHorizontal: space.lg, paddingBottom: 130 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 18,
    paddingBottom: 8,
  },
  footerText: { fontFamily: fonts.regular, fontSize: 10, color: colors.textFaint },
  fab: { position: 'absolute', right: space.lg, bottom: 92 },
});
