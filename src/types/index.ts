export type ProjectType = 'root' | 'project' | 'subproject';

export type ProjectFormat = 'ios' | 'android' | 'universal' | 'empty';

export type ProjectTemplate =
  | 'blank'
  | 'expo'
  | 'flutter'
  | 'swiftui'
  | 'compose'
  | 'web'
  | 'python'
  | 'docs'
  | 'notes';

export type ColorMode = 'white-neon';

export interface ProjectPosition {
  x: number;
  y: number;
  z: number;
}

export interface Project {
  id: string;
  name: string;
  type: ProjectType;
  parentId: string | null;
  colorMode: ColorMode;
  createdAt: string;
  updatedAt: string;
  files: string[];
  position: ProjectPosition;
  orbitRadius: number;
  orbitSpeed: number;
  format: ProjectFormat;
  template: ProjectTemplate;
  deletedAt: string | null;
}

export interface BrainFile {
  id: string;
  projectId: string;
  name: string;
  extension: string;
  content: string;
  language: string;
  createdAt: string;
  updatedAt: string;
  isFavorite: boolean;
  aiPrompt: string | null;
  deletedAt: string | null;
}

export interface ProjectLink {
  id: string;
  fromProjectId: string;
  toProjectId: string;
  createdAt: string;
}

export type AiProvider = 'openai' | 'anthropic' | 'gemini' | 'openrouter' | 'custom';

export type PerformanceMode = 'auto' | 'high' | 'low';

export interface AiSettings {
  provider: AiProvider;
  model: string;
  customEndpoint: string;
  keyStored: boolean;
  keyHint: string;
}

export interface AppSettings {
  onboardingDone: boolean;
  performanceMode: PerformanceMode;
  haptics: boolean;
  ai: AiSettings;
  lastProjectId: string | null;
  reducedMotion: boolean;
}

export interface DbMeta {
  key: string;
  value: string;
}

export interface ProjectWithMeta extends Project {
  children: Project[];
  fileCount: number;
  totalSize: number;
  links: number;
  activity: number;
}

export interface SearchResult {
  kind: 'project' | 'file';
  id: string;
  title: string;
  subtitle: string;
  projectId?: string;
  extension?: string;
  score: number;
}

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  pending?: boolean;
  error?: boolean;
}

export type AiAction =
  | 'explain'
  | 'find-errors'
  | 'fix'
  | 'complete'
  | 'generate-file'
  | 'project-structure'
  | 'summarize'
  | 'to-plan'
  | 'to-tasks'
  | 'to-code'
  | 'chat';

export interface EditorDiagnostic {
  from: number;
  to: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface EditorOutlineItem {
  level: number;
  text: string;
  line: number;
}

export interface PreviewSettings {
  device: 'phone' | 'tablet' | 'desktop';
}

export interface ImportedFile {
  name: string;
  content: string;
}

export interface ImportedSubproject {
  name: string;
  format: ProjectFormat;
  template: ProjectTemplate;
  files: ImportedFile[];
}

export interface ImportedProject {
  name: string;
  format: ProjectFormat;
  template: ProjectTemplate;
  files: ImportedFile[];
  subprojects: ImportedSubproject[];
}

export interface ProjectExportBundle {
  format: 'nebula-brain-project';
  version: 1;
  exportedAt: string;
  project: Project;
  subprojects: Project[];
  files: BrainFile[];
  links: ProjectLink[];
}
