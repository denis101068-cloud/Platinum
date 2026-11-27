import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { useAppStore } from '@/store/appStore';
import { ImportedProject, ProjectExportBundle } from '@/types';
import { descendantsOf } from './graph';
import { extensionFromName } from './languages';

function safeName(name: string): string {
  return name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .slice(0, 64) || 'nebula';
}

async function writeAndShare(filename: string, content: string, mimeType: string): Promise<string> {
  const file = new File(Paths.cache, filename);
  try {
    file.create({ overwrite: true, intermediates: true });
  } catch {
    // File may already exist; write overwrites below.
  }
  await file.write(content);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType,
      dialogTitle: 'NEBULA BRAIN',
      UTI: mimeType === 'application/json' ? 'public.json' : 'public.plain-text',
    });
    return 'Файл готов к отправке';
  }
  return `Файл сохранён: ${file.uri}`;
}

export async function exportProject(projectId: string): Promise<string> {
  const state = useAppStore.getState();
  const project = state.projects.find((item) => item.id === projectId);
  if (!project) throw new Error('Проект не найден');
  const descendants = descendantsOf(state.projects, projectId);
  const ids = new Set([projectId, ...descendants.map((item) => item.id)]);
  const bundle: ProjectExportBundle = {
    format: 'nebula-brain-project',
    version: 1,
    exportedAt: new Date().toISOString(),
    project,
    subprojects: descendants,
    files: state.files.filter((file) => ids.has(file.projectId)),
    links: state.links.filter(
      (link) => ids.has(link.fromProjectId) && ids.has(link.toProjectId),
    ),
  };
  return writeAndShare(
    `${safeName(project.name)}.nebula.json`,
    JSON.stringify(bundle, null, 2),
    'application/json',
  );
}

export async function exportFile(fileId: string): Promise<string> {
  const state = useAppStore.getState();
  const file = state.files.find((item) => item.id === fileId);
  if (!file) throw new Error('Файл не найден');
  return writeAndShare(file.name, file.content, 'text/plain');
}

export async function exportAllData(): Promise<string> {
  const state = useAppStore.getState();
  const payload = {
    format: 'nebula-brain-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    projects: state.projects,
    files: state.files,
    links: state.links,
  };
  return writeAndShare(
    `nebula-brain-backup-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(payload, null, 2),
    'application/json',
  );
}

interface BackupPayload {
  format: string;
  projects?: unknown;
  files?: unknown;
  links?: unknown;
}

function toImportedProject(
  projectId: string,
  allProjects: ReturnType<typeof useAppStore.getState>['projects'],
  allFiles: ReturnType<typeof useAppStore.getState>['files'],
): ImportedProject | null {
  const project = allProjects.find((item) => item.id === projectId);
  if (!project) return null;
  const children = allProjects.filter((item) => item.parentId === projectId);
  const files = allFiles
    .filter((file) => file.projectId === projectId)
    .map((file) => ({ name: file.name, content: file.content }));
  return {
    name: project.name,
    format: project.format,
    template: project.template,
    files,
    subprojects: children.map((child) => ({
      name: child.name,
      format: child.format,
      template: child.template,
      files: allFiles
        .filter((file) => file.projectId === child.id)
        .map((file) => ({ name: file.name, content: file.content })),
    })),
  };
}

function normalizeProjectBundle(raw: unknown): ImportedProject | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as {
    format?: string;
    project?: { id?: string; name?: string; format?: string; template?: string; type?: string };
    subprojects?: { id?: string; name?: string; format?: string; template?: string }[];
    files?: { name?: string; content?: string; projectId?: string }[];
  };
  if (data.format !== 'nebula-brain-project' || !data.project?.name) return null;
  const format = (data.project.format ?? 'empty') as ImportedProject['format'];
  const template = (data.project.template ?? 'blank') as ImportedProject['template'];
  const allFiles = (data.files ?? []).filter(
    (file) => file.name && typeof file.content === 'string',
  );
  const rootId = data.project.id;
  const files = allFiles
    .filter((file) => !file.projectId || !rootId || file.projectId === rootId)
    .map((file) => ({ name: file.name!, content: file.content! }));
  const subprojects = (data.subprojects ?? []).map((subproject) => ({
    name: subproject.name ?? 'Подпроект',
    format: (subproject.format ?? 'empty') as ImportedProject['format'],
    template: (subproject.template ?? 'blank') as ImportedProject['template'],
    files: allFiles
      .filter((file) => subproject.id && file.projectId === subproject.id)
      .map((file) => ({ name: file.name!, content: file.content! })),
  }));
  return { name: data.project.name, format, template, files, subprojects };
}

export async function importFromDevice(
  targetProjectId?: string,
): Promise<{ importedProjects: number; importedFiles: number; cancelled: boolean }> {
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.length) {
    return { importedProjects: 0, importedFiles: 0, cancelled: true };
  }

  const store = useAppStore.getState();
  let importedProjects = 0;
  let importedFiles = 0;

  for (const asset of result.assets) {
    const text = await new File(asset.uri).text();
    const name = asset.name || 'imported.txt';

    if (name.endsWith('.json') || asset.mimeType === 'application/json') {
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }

      const projectBundle = normalizeProjectBundle(parsed);
      if (projectBundle) {
        store.importBundle(projectBundle);
        importedProjects += 1;
        continue;
      }

      const backup = parsed as BackupPayload | null;
      if (backup?.format === 'nebula-brain-backup' && Array.isArray(backup.projects)) {
        const backupProjects = backup.projects as typeof store.projects;
        const backupFiles = (backup.files ?? []) as typeof store.files;
        const roots = backupProjects.filter((project) => !project.parentId);
        for (const root of roots) {
          const bundle = toImportedProject(root.id, backupProjects, backupFiles);
          if (bundle) {
            store.importBundle(bundle);
            importedProjects += 1;
          }
        }
        continue;
      }
    }

    const projectId = targetProjectId ?? store.projects.find((project) => project.type === 'root')?.id;
    if (!projectId) throw new Error('Нет проекта для импорта');
    const extension = extensionFromName(name);
    store.createFile({
      projectId,
      name,
      extension,
      content: text,
    });
    importedFiles += 1;
  }

  return { importedProjects, importedFiles, cancelled: false };
}
