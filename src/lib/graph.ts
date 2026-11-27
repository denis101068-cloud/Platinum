import { BrainFile, Project, ProjectFormat, ProjectTemplate } from '@/types';
import { clamp, hashString, mulberry32 } from './utils';

export function childrenOf(projects: Project[], parentId: string | null): Project[] {
  return projects.filter((project) => project.parentId === parentId);
}

export function descendantsOf(projects: Project[], projectId: string): Project[] {
  const result: Project[] = [];
  const queue = [projectId];
  while (queue.length) {
    const current = queue.shift()!;
    const children = childrenOf(projects, current);
    result.push(...children);
    queue.push(...children.map((child) => child.id));
  }
  return result;
}

export function projectPath(projects: Project[], projectId: string): Project[] {
  const path: Project[] = [];
  let current = projects.find((project) => project.id === projectId);
  const seen = new Set<string>();
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parentId
      ? projects.find((project) => project.id === current!.parentId)
      : undefined;
  }
  return path;
}

export function rootProject(projects: Project[]): Project | undefined {
  return projects.find((project) => project.type === 'root') ?? projects.find((project) => !project.parentId);
}

export function projectAngle(project: Project): number {
  return Math.atan2(project.position.y, project.position.x);
}

export function siblingCount(projects: Project[], parentId: string | null): number {
  return projects.filter((project) => project.parentId === parentId).length;
}

export function computeOrbitForNewProject(
  projects: Project[],
  parentId: string | null,
): { angle: number; radius: number; x: number; y: number; speed: number } {
  const parent = parentId ? projects.find((project) => project.id === parentId) : null;
  const siblings = siblingCount(projects, parentId);
  const golden = 137.508;
  const baseAngle = -90 + siblings * golden;
  const angle = (baseAngle * Math.PI) / 180;
  const isSatellite = Boolean(parent && parent.type !== 'root');
  const radius = isSatellite
    ? 58 + (siblings % 4) * 9
    : 172 + (siblings % 3) * 16;
  return {
    angle,
    radius,
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
    speed: isSatellite ? 0.045 + (siblings % 4) * 0.008 : 0.012 + (siblings % 3) * 0.003,
  };
}

export function projectWorldPosition(
  project: Project,
  projects: Project[],
  memo = new Map<string, { x: number; y: number }>(),
): { x: number; y: number } {
  if (memo.has(project.id)) return memo.get(project.id)!;
  if (!project.parentId) {
    const result = { x: 0, y: 0 };
    memo.set(project.id, result);
    return result;
  }
  const parent = projects.find((item) => item.id === project.parentId);
  if (!parent) {
    const result = { x: project.position.x, y: project.position.y };
    memo.set(project.id, result);
    return result;
  }
  const parentPos = projectWorldPosition(parent, projects, memo);
  const angle = projectAngle(project);
  const radius = project.orbitRadius || Math.hypot(project.position.x, project.position.y);
  const result = {
    x: parentPos.x + Math.cos(angle) * radius,
    y: parentPos.y + Math.sin(angle) * radius,
  };
  memo.set(project.id, result);
  return result;
}

export function projectDepth(project: Project, projects: Project[]): number {
  let depth = 0;
  let current: Project | undefined = project;
  const seen = new Set<string>();
  while (current?.parentId && !seen.has(current.id)) {
    seen.add(current.id);
    current = projects.find((item) => item.id === current!.parentId);
    depth += 1;
  }
  return depth;
}

export function fileCountForProject(files: BrainFile[], projectId: string): number {
  return files.filter((file) => file.projectId === projectId).length;
}

export function totalSizeForProject(files: BrainFile[], projectId: string): number {
  return files
    .filter((file) => file.projectId === projectId)
    .reduce((sum, file) => sum + file.content.length, 0);
}

export function activityScore(updatedAt: string, fileCount: number, childCount: number): number {
  const hours = Math.max(0, (Date.now() - new Date(updatedAt).getTime()) / 3600000);
  const recency = hours < 2 ? 1 : hours < 24 ? 0.85 : hours < 72 ? 0.62 : hours < 168 ? 0.42 : 0.26;
  return clamp(recency + Math.min(0.2, fileCount * 0.015 + childCount * 0.03), 0.2, 1);
}

export function planetSize(
  project: Project,
  fileCount: number,
  childCount: number,
): number {
  if (project.type === 'root') return 78;
  if (project.type === 'project') {
    return clamp(32 + fileCount * 2.2 + childCount * 4, 32, 58);
  }
  return clamp(15 + fileCount * 1.8 + childCount * 2, 15, 30);
}

export function planetGlow(project: Project, files: BrainFile[], children: Project[]): number {
  const count = files.filter((file) => file.projectId === project.id).length;
  const activity = activityScore(project.updatedAt, count, children.length);
  return clamp(0.25 + activity * 0.55 + count * 0.012, 0.25, 0.95);
}

export interface ContinentShape {
  fileId: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotation: number;
  brightness: number;
  path: string;
}

function blobPath(cx: number, cy: number, rx: number, ry: number, seed: number): string {
  const random = mulberry32(seed);
  const points: { x: number; y: number }[] = [];
  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const wobble = 0.72 + random() * 0.46;
    points.push({
      x: cx + Math.cos(angle) * rx * wobble,
      y: cy + Math.sin(angle) * ry * wobble,
    });
  }
  const first = points[0];
  let path = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const current = points[i];
    const midX = (prev.x + current.x) / 2;
    const midY = (prev.y + current.y) / 2;
    path += ` Q ${prev.x.toFixed(2)} ${prev.y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }
  path += ' Z';
  return path;
}

export function continentLayout(file: BrainFile, index: number, radius: number): ContinentShape {
  const seed = hashString(file.id + file.name);
  const random = mulberry32(seed);
  const angle = random() * Math.PI * 2;
  const distance = radius * (0.2 + random() * 0.48);
  const cx = radius + Math.cos(angle) * distance;
  const cy = radius + Math.sin(angle) * distance * 0.86;
  const sizeFactor = clamp(Math.log10(Math.max(10, file.content.length)) / 2.6, 0.32, 1);
  const rx = clamp(radius * (0.12 + sizeFactor * 0.2), 2.4, radius * 0.32);
  const ry = rx * (0.55 + random() * 0.5);
  const hours = Math.max(0, (Date.now() - new Date(file.updatedAt).getTime()) / 3600000);
  const brightness = hours < 6 ? 1 : hours < 24 ? 0.82 : hours < 72 ? 0.58 : hours < 168 ? 0.4 : 0.26;
  return {
    fileId: file.id,
    cx,
    cy,
    rx,
    ry,
    rotation: (random() * 60 - 30) | 0,
    brightness,
    path: blobPath(cx, cy, rx, ry, seed + index),
  };
}

export interface ProjectTreeNode {
  project: Project;
  children: ProjectTreeNode[];
  files: BrainFile[];
  depth: number;
}

export function buildTree(projects: Project[], files: BrainFile[]): ProjectTreeNode[] {
  const byParent = new Map<string | null, Project[]>();
  for (const project of projects) {
    const key = project.parentId;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key)!.push(project);
  }
  const build = (project: Project, depth: number): ProjectTreeNode => ({
    project,
    depth,
    files: files.filter((file) => file.projectId === project.id),
    children: (byParent.get(project.id) ?? []).map((child) => build(child, depth + 1)),
  });
  return (byParent.get(null) ?? []).map((project) => build(project, 0));
}

export function projectTreeString(projects: Project[], files: BrainFile[], rootId: string): string {
  const root = projects.find((project) => project.id === rootId);
  if (!root) return '';
  const lines: string[] = [`${root.name}/`];
  const walk = (parentId: string, indent: string) => {
    const children = childrenOf(projects, parentId);
    children.forEach((child, index) => {
      const last = index === children.length - 1;
      lines.push(`${indent}${last ? '└──' : '├──'} ${child.name}/`);
      const childFiles = files.filter((file) => file.projectId === child.id);
      childFiles.forEach((file, fileIndex) => {
        const fileLast = fileIndex === childFiles.length - 1 && children.length === 0;
        lines.push(`${indent}${last ? '    ' : '│   '}${fileLast ? '└──' : '├──'} ${file.name}`);
      });
      walk(child.id, `${indent}${last ? '    ' : '│   '}`);
    });
  };
  const rootFiles = files.filter((file) => file.projectId === rootId);
  rootFiles.forEach((file) => lines.push(`├── ${file.name}`));
  walk(rootId, '');
  return lines.join('\n');
}

export function formatLabel(format: ProjectFormat): string {
  switch (format) {
    case 'ios':
      return 'iOS';
    case 'android':
      return 'Android';
    case 'universal':
      return 'Универсальный';
    default:
      return 'Пустой';
  }
}

export function templateLabel(template: ProjectTemplate): string {
  switch (template) {
    case 'expo':
      return 'Expo';
    case 'flutter':
      return 'Flutter';
    case 'swiftui':
      return 'SwiftUI';
    case 'compose':
      return 'Compose';
    case 'web':
      return 'Web';
    case 'python':
      return 'Python';
    case 'docs':
      return 'Документация';
    case 'notes':
      return 'Заметки';
    default:
      return 'Пустой';
  }
}
