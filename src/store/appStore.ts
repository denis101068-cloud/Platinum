import { create } from 'zustand';
import {
  AppSettings,
  BrainFile,
  ImportedProject,
  Project,
  ProjectFormat,
  ProjectLink,
  ProjectTemplate,
  ProjectType,
} from '@/types';
import {
  deleteLink as deleteLinkRow,
  getAllSettings,
  initDatabase,
  insertFile,
  insertLink as insertLinkRow,
  insertProject,
  loadFiles,
  loadLinks,
  loadProjects,
  purgeFile as purgeFileRow,
  purgeProject as purgeProjectRow,
  restoreFile as restoreFileRow,
  restoreProject as restoreProjectRow,
  setSetting,
  softDeleteFile,
  softDeleteProject,
  updateFileRow,
  updateProjectRow,
} from '@/db/database';
import { buildTemplateFiles, initialContentForExtension } from '@/lib/templates';
import { extensionFromName, languageForExtension } from '@/lib/languages';
import {
  activityScore,
  childrenOf,
  computeOrbitForNewProject,
  descendantsOf,
  fileCountForProject,
  rootProject,
  totalSizeForProject,
} from '@/lib/graph';
import { cache, hasApiKey, keyHint } from '@/lib/storage';
import { nowIso, safeJsonParse, uid } from '@/lib/utils';

const SNAPSHOT_KEY = 'nebula.snapshot.v1';
const SETTINGS_KEY = 'app_settings';
const RECENT_KEY = 'recent_files';

export const DEFAULT_SETTINGS: AppSettings = {
  onboardingDone: false,
  performanceMode: 'auto',
  haptics: true,
  reducedMotion: false,
  ai: {
    provider: 'openai',
    model: 'gpt-4.1-mini',
    customEndpoint: '',
    keyStored: false,
    keyHint: '',
  },
  lastProjectId: null,
};

interface Toast {
  id: string;
  message: string;
  kind: 'info' | 'success' | 'warning';
}

interface Snapshot {
  projects: Project[];
  files: BrainFile[];
  links: ProjectLink[];
  settings: AppSettings;
  recentFileIds: string[];
  trashedProjects: Project[];
  trashedFiles: BrainFile[];
}

interface AppState {
  hydrated: boolean;
  dbError: string | null;
  projects: Project[];
  files: BrainFile[];
  links: ProjectLink[];
  trashedProjects: Project[];
  trashedFiles: BrainFile[];
  settings: AppSettings;
  recentFileIds: string[];
  toast: Toast | null;
  fromCache: boolean;
  lastBirthId: string | null;

  bootstrap: () => Promise<void>;
  refresh: () => void;
  createProject: (input: {
    name: string;
    type: Exclude<ProjectType, 'root'>;
    parentId: string | null;
    format: ProjectFormat;
    template: ProjectTemplate;
    withTemplateFiles?: boolean;
  }) => Project;
  createFile: (input: {
    projectId: string;
    name: string;
    extension: string;
    content?: string;
  }) => BrainFile;
  updateProject: (projectId: string, patch: Partial<Project>) => void;
  importBundle: (bundle: ImportedProject) => Project;
  updateFile: (fileId: string, patch: Partial<BrainFile>) => void;
  saveFileContent: (fileId: string, content: string) => void;
  deleteProject: (projectId: string) => void;
  restoreProject: (projectId: string) => void;
  purgeProject: (projectId: string) => void;
  deleteFile: (fileId: string) => void;
  restoreFile: (fileId: string) => void;
  purgeFile: (fileId: string) => void;
  toggleFavorite: (fileId: string) => void;
  addLink: (fromProjectId: string, toProjectId: string) => void;
  removeLink: (linkId: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateAiSettings: (patch: Partial<AppSettings['ai']>) => void;
  completeOnboarding: () => void;
  recordRecent: (fileId: string) => void;
  showToast: (message: string, kind?: Toast['kind']) => void;
  clearToast: () => void;
  clearBirth: () => void;
  resetAllData: () => Promise<void>;
}

function parseSettings(raw: Record<string, string>): AppSettings {
  const stored = safeJsonParse<Partial<AppSettings>>(raw[SETTINGS_KEY] ?? '{}', {});
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    ai: { ...DEFAULT_SETTINGS.ai, ...(stored.ai ?? {}) },
  };
}

function readRecent(raw: Record<string, string>): string[] {
  const list = safeJsonParse<string[]>(raw[RECENT_KEY] ?? '[]', []);
  return Array.isArray(list) ? list.slice(0, 16) : [];
}

function readSnapshot(): Snapshot | null {
  const raw = cache.get(SNAPSHOT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Snapshot;
    if (!Array.isArray(parsed.projects)) return null;
    return parsed;
  } catch {
    return null;
  }
}

let snapshotTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSnapshot(state: AppState): void {
  if (snapshotTimer) clearTimeout(snapshotTimer);
  snapshotTimer = setTimeout(() => {
    const snapshot: Snapshot = {
      projects: state.projects,
      files: state.files,
      links: state.links,
      settings: state.settings,
      recentFileIds: state.recentFileIds,
      trashedProjects: state.trashedProjects,
      trashedFiles: state.trashedFiles,
    };
    try {
      cache.set(SNAPSHOT_KEY, JSON.stringify(snapshot));
    } catch {
      // Snapshot is a cache only.
    }
  }, 1200);
}

function attachFiles(projects: Project[], files: BrainFile[]): Project[] {
  return projects.map((project) => ({
    ...project,
    files: files.filter((file) => file.projectId === project.id).map((file) => file.id),
  }));
}

export const useAppStore = create<AppState>((set, get) => {
  const persist = () => scheduleSnapshot(get());

  return {
    hydrated: false,
    dbError: null,
    projects: [],
    files: [],
    links: [],
    trashedProjects: [],
    trashedFiles: [],
    settings: DEFAULT_SETTINGS,
    recentFileIds: [],
    toast: null,
    fromCache: false,
    lastBirthId: null,

    bootstrap: async () => {
      const cached = readSnapshot();
      if (cached) {
        set({
          projects: cached.projects,
          files: cached.files,
          links: cached.links,
          settings: { ...DEFAULT_SETTINGS, ...cached.settings },
          recentFileIds: cached.recentFileIds ?? [],
          trashedProjects: cached.trashedProjects ?? [],
          trashedFiles: cached.trashedFiles ?? [],
          fromCache: true,
        });
      }

      try {
        initDatabase();
        const raw = getAllSettings();
        const settings = parseSettings(raw);
        const projects = attachFiles(loadProjects(false), loadFiles(false));
        const files = loadFiles(false);
        const links = loadLinks();
        const trashedProjects = loadProjects(true).filter((project) => project.deletedAt);
        const trashedFiles = loadFiles(true).filter((file) => file.deletedAt);
        const recentFileIds = readRecent(raw).filter((id) => files.some((file) => file.id === id));

        set({
          projects,
          files,
          links,
          trashedProjects,
          trashedFiles,
          settings,
          recentFileIds,
          hydrated: true,
          dbError: null,
          fromCache: false,
        });
        scheduleSnapshot(get());

        const stored = await hasApiKey(settings.ai.provider);
        if (stored !== settings.ai.keyStored) {
          set((state) => ({
            settings: { ...state.settings, ai: { ...state.settings.ai, keyStored: stored } },
          }));
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Не удалось открыть базу данных.';
        set({ hydrated: true, dbError: message });
        if (!cached) {
          get().showToast('Локальная база недоступна. Данные не сохранятся.', 'warning');
        }
      }
    },

    refresh: () => {
      try {
        const files = loadFiles(false);
        set({
          projects: attachFiles(loadProjects(false), files),
          files,
          links: loadLinks(),
          trashedProjects: loadProjects(true).filter((project) => project.deletedAt),
          trashedFiles: loadFiles(true).filter((file) => file.deletedAt),
        });
        persist();
      } catch {
        // Keep current state if refresh fails.
      }
    },

    createProject: ({ name, type, parentId, format, template, withTemplateFiles = true }) => {
      const state = get();
      const root = rootProject(state.projects);
      const actualParent = type === 'project' ? root?.id ?? null : parentId;
      const orbit = computeOrbitForNewProject(state.projects, actualParent);
      const timestamp = nowIso();
      const project: Project = {
        id: uid('prj'),
        name: name.trim() || 'Без названия',
        type,
        parentId: actualParent,
        colorMode: 'white-neon',
        createdAt: timestamp,
        updatedAt: timestamp,
        files: [],
        position: { x: orbit.x, y: orbit.y, z: 0 },
        orbitRadius: orbit.radius,
        orbitSpeed: orbit.speed,
        format,
        template,
        deletedAt: null,
      };

      insertProject(project);

      const templateFiles = withTemplateFiles ? buildTemplateFiles(template, project.name, format) : [];
      const createdFiles: BrainFile[] = templateFiles.map((item) => ({
        id: uid('file'),
        projectId: project.id,
        name: item.name,
        extension: item.extension,
        content: item.content,
        language: item.language,
        createdAt: timestamp,
        updatedAt: timestamp,
        isFavorite: false,
        aiPrompt: null,
        deletedAt: null,
      }));
      createdFiles.forEach((file) => insertFile(file));

      set((current) => ({
        projects: attachFiles([...current.projects, project], [...current.files, ...createdFiles]),
        files: [...current.files, ...createdFiles],
        settings: { ...current.settings, lastProjectId: project.id },
        lastBirthId: project.id,
      }));
      setSetting(SETTINGS_KEY, JSON.stringify({ ...get().settings, lastProjectId: project.id }));
      persist();
      return project;
    },

    createFile: ({ projectId, name, extension, content }) => {
      const state = get();
      const cleanExt = extension.replace(/^\./, '').toLowerCase() || 'txt';
      let finalName = name.trim() || `file.${cleanExt}`;
      if (!finalName.includes('.')) finalName = `${finalName}.${cleanExt}`;
      const ext = extensionFromName(finalName, cleanExt);
      const timestamp = nowIso();
      const file: BrainFile = {
        id: uid('file'),
        projectId,
        name: finalName,
        extension: ext,
        content: content ?? initialContentForExtension(ext, finalName),
        language: languageForExtension(ext),
        createdAt: timestamp,
        updatedAt: timestamp,
        isFavorite: false,
        aiPrompt: null,
        deletedAt: null,
      };
      insertFile(file);

      const projects = state.projects.map((project) =>
        project.id === projectId ? { ...project, updatedAt: timestamp } : project,
      );
      const updatedProject = projects.find((project) => project.id === projectId);
      if (updatedProject) updateProjectRow(updatedProject);

      set((current) => ({
        files: [file, ...current.files],
        projects: attachFiles(projects, [file, ...current.files]),
      }));
      persist();
      return file;
    },

    updateProject: (projectId, patch) => {
      const state = get();
      const existing = state.projects.find((project) => project.id === projectId);
      if (!existing) return;
      const updated: Project = {
        ...existing,
        ...patch,
        updatedAt: patch.updatedAt ?? nowIso(),
      };
      updateProjectRow(updated);
      set((current) => ({
        projects: current.projects.map((project) =>
          project.id === projectId ? updated : project,
        ),
      }));
      persist();
    },

    importBundle: (bundle) => {
      const project = get().createProject({
        name: bundle.name,
        type: 'project',
        parentId: null,
        format: bundle.format,
        template: bundle.template,
        withTemplateFiles: false,
      });
      for (const subproject of bundle.subprojects ?? []) {
        const child = get().createProject({
          name: subproject.name,
          type: 'subproject',
          parentId: project.id,
          format: subproject.format,
          template: subproject.template,
          withTemplateFiles: false,
        });
        for (const file of subproject.files ?? []) {
          get().createFile({
            projectId: child.id,
            name: file.name,
            extension: extensionFromName(file.name),
            content: file.content,
          });
        }
      }
      for (const file of bundle.files ?? []) {
        get().createFile({
          projectId: project.id,
          name: file.name,
          extension: extensionFromName(file.name),
          content: file.content,
        });
      }
      return project;
    },

    updateFile: (fileId, patch) => {
      const state = get();
      const existing = state.files.find((file) => file.id === fileId);
      if (!existing) return;
      const updated: BrainFile = {
        ...existing,
        ...patch,
        updatedAt: patch.updatedAt ?? nowIso(),
      };
      if (patch.extension && patch.extension !== existing.extension) {
        updated.language = languageForExtension(patch.extension);
      }
      updateFileRow(updated);
      set((current) => ({
        files: current.files.map((file) => (file.id === fileId ? updated : file)),
        projects: attachFiles(current.projects, current.files.map((file) => (file.id === fileId ? updated : file))),
      }));
      persist();
    },

    saveFileContent: (fileId, content) => {
      const state = get();
      const existing = state.files.find((file) => file.id === fileId);
      if (!existing || existing.content === content) return;
      const timestamp = nowIso();
      const updated: BrainFile = { ...existing, content, updatedAt: timestamp };
      updateFileRow(updated);
      const projects = state.projects.map((project) =>
        project.id === existing.projectId ? { ...project, updatedAt: timestamp } : project,
      );
      const project = projects.find((item) => item.id === existing.projectId);
      if (project) updateProjectRow(project);
      set((current) => {
        const files = current.files.map((file) => (file.id === fileId ? updated : file));
        return { files, projects: attachFiles(projects, files) };
      });
      persist();
    },

    deleteProject: (projectId) => {
      const state = get();
      const affected = [projectId, ...descendantsOf(state.projects, projectId).map((item) => item.id)];
      const stamp = softDeleteProject(projectId);
      const removedProjects = state.projects.filter((project) => affected.includes(project.id));
      const removedFiles = state.files.filter((file) => affected.includes(file.projectId));
      set((current) => ({
        projects: current.projects.filter((project) => !affected.includes(project.id)),
        files: current.files.filter((file) => !affected.includes(file.projectId)),
        links: current.links.filter(
          (link) =>
            !affected.includes(link.fromProjectId) && !affected.includes(link.toProjectId),
        ),
        trashedProjects: [
          ...current.trashedProjects,
          ...removedProjects.map((project) => ({ ...project, deletedAt: stamp })),
        ],
        trashedFiles: [
          ...current.trashedFiles,
          ...removedFiles.map((file) => ({ ...file, deletedAt: stamp })),
        ],
        recentFileIds: current.recentFileIds.filter(
          (id) => !removedFiles.some((file) => file.id === id),
        ),
      }));
      persist();
    },

    restoreProject: (projectId) => {
      restoreProjectRow(projectId);
      get().refresh();
      get().showToast('Проект восстановлен', 'success');
    },

    purgeProject: (projectId) => {
      purgeProjectRow(projectId);
      set((current) => ({
        trashedProjects: current.trashedProjects.filter((project) => project.id !== projectId),
        trashedFiles: current.trashedFiles.filter((file) => file.projectId !== projectId),
      }));
      persist();
      get().showToast('Проект удалён навсегда', 'info');
    },

    deleteFile: (fileId) => {
      softDeleteFile(fileId);
      const state = get();
      const file = state.files.find((item) => item.id === fileId);
      set((current) => ({
        files: current.files.filter((item) => item.id !== fileId),
        projects: attachFiles(
          current.projects,
          current.files.filter((item) => item.id !== fileId),
        ),
        trashedFiles: file
          ? [...current.trashedFiles, { ...file, deletedAt: nowIso() }]
          : current.trashedFiles,
        recentFileIds: current.recentFileIds.filter((id) => id !== fileId),
      }));
      persist();
    },

    restoreFile: (fileId) => {
      restoreFileRow(fileId);
      get().refresh();
      get().showToast('Файл восстановлен', 'success');
    },

    purgeFile: (fileId) => {
      purgeFileRow(fileId);
      set((current) => ({
        trashedFiles: current.trashedFiles.filter((file) => file.id !== fileId),
      }));
      persist();
    },

    toggleFavorite: (fileId) => {
      const state = get();
      const file = state.files.find((item) => item.id === fileId);
      if (!file) return;
      const updated = { ...file, isFavorite: !file.isFavorite, updatedAt: nowIso() };
      updateFileRow(updated);
      set((current) => ({
        files: current.files.map((item) => (item.id === fileId ? updated : item)),
      }));
      persist();
    },

    addLink: (fromProjectId, toProjectId) => {
      if (fromProjectId === toProjectId) return;
      const state = get();
      const exists = state.links.some(
        (link) =>
          (link.fromProjectId === fromProjectId && link.toProjectId === toProjectId) ||
          (link.fromProjectId === toProjectId && link.toProjectId === fromProjectId),
      );
      if (exists) {
        get().showToast('Связь уже существует', 'info');
        return;
      }
      const link: ProjectLink = {
        id: uid('link'),
        fromProjectId,
        toProjectId,
        createdAt: nowIso(),
      };
      insertLinkRow(link);
      set((current) => ({ links: [...current.links, link] }));
      persist();
      get().showToast('Орбита связи создана', 'success');
    },

    removeLink: (linkId) => {
      deleteLinkRow(linkId);
      set((current) => ({ links: current.links.filter((link) => link.id !== linkId) }));
      persist();
    },

    updateSettings: (patch) => {
      const settings = { ...get().settings, ...patch };
      set({ settings });
      setSetting(SETTINGS_KEY, JSON.stringify(settings));
      persist();
    },

    updateAiSettings: (patch) => {
      const state = get();
      const settings = { ...state.settings, ai: { ...state.settings.ai, ...patch } };
      set({ settings });
      setSetting(SETTINGS_KEY, JSON.stringify(settings));
      persist();
    },

    completeOnboarding: () => {
      get().updateSettings({ onboardingDone: true });
    },

    recordRecent: (fileId) => {
      const state = get();
      if (!state.files.some((file) => file.id === fileId)) return;
      const recentFileIds = [fileId, ...state.recentFileIds.filter((id) => id !== fileId)].slice(0, 12);
      set({ recentFileIds });
      setSetting(RECENT_KEY, JSON.stringify(recentFileIds));
      persist();
    },

    showToast: (message, kind = 'info') => {
      const toast = { id: uid('toast'), message, kind };
      set({ toast });
      setTimeout(() => {
        if (get().toast?.id === toast.id) set({ toast: null });
      }, 2600);
    },

    clearToast: () => set({ toast: null }),

    clearBirth: () => set({ lastBirthId: null }),

    resetAllData: async () => {
      resetDatabase();
      cache.clear();
      set({
        settings: DEFAULT_SETTINGS,
        recentFileIds: [],
        trashedProjects: [],
        trashedFiles: [],
      });
      get().refresh();
    },
  };
});

export function projectStats(project: Project, files: BrainFile[], projects: Project[]) {
  const count = fileCountForProject(files, project.id);
  const children = childrenOf(projects, project.id);
  return {
    fileCount: count,
    childCount: children.length,
    totalSize: totalSizeForProject(files, project.id),
    activity: activityScore(project.updatedAt, count, children.length),
  };
}

export function useRootProject(): Project | undefined {
  return useAppStore((state) => rootProject(state.projects));
}

export function useProjectFiles(projectId: string | null): BrainFile[] {
  return useAppStore((state) =>
    projectId ? state.files.filter((file) => file.projectId === projectId) : [],
  );
}

export function useFile(fileId: string | null): BrainFile | undefined {
  return useAppStore((state) => (fileId ? state.files.find((file) => file.id === fileId) : undefined));
}

export function useProject(projectId: string | null): Project | undefined {
  return useAppStore((state) =>
    projectId ? state.projects.find((project) => project.id === projectId) : undefined,
  );
}

export { keyHint };
