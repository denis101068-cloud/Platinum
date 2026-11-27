import * as SQLite from 'expo-sqlite';
import { BrainFile, Project, ProjectLink, ProjectPosition } from '@/types';
import { nowIso } from '@/lib/utils';
import { seedFiles, seedLinks, seedProjects } from './seed';

const DB_NAME = 'nebula-brain.db';
const SEED_VERSION = '3';

function utf8Length(value: string): number {
  let bytes = 0;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      index += 1;
    } else bytes += 3;
  }
  return bytes;
}

let database: SQLite.SQLiteDatabase | null = null;

export function getDb(): SQLite.SQLiteDatabase {
  if (!database) {
    database = SQLite.openDatabaseSync(DB_NAME);
    database.execSync('PRAGMA journal_mode = WAL;');
    database.execSync('PRAGMA foreign_keys = ON;');
  }
  return database;
}

export function initDatabase(): void {
  const db = getDb();
  db.execSync(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      parent_id TEXT,
      color_mode TEXT NOT NULL DEFAULT 'white-neon',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      position_x REAL NOT NULL DEFAULT 0,
      position_y REAL NOT NULL DEFAULT 0,
      position_z REAL NOT NULL DEFAULT 0,
      orbit_radius REAL NOT NULL DEFAULT 0,
      orbit_speed REAL NOT NULL DEFAULT 0,
      format TEXT NOT NULL DEFAULT 'empty',
      template TEXT NOT NULL DEFAULT 'blank',
      deleted_at TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_projects_parent ON projects(parent_id);
    CREATE INDEX IF NOT EXISTS idx_projects_deleted ON projects(deleted_at);

    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL,
      name TEXT NOT NULL,
      extension TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'text',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      ai_prompt TEXT,
      deleted_at TEXT,
      size INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_files_project ON files(project_id);
    CREATE INDEX IF NOT EXISTS idx_files_deleted ON files(deleted_at);
    CREATE INDEX IF NOT EXISTS idx_files_updated ON files(updated_at);

    CREATE TABLE IF NOT EXISTS project_links (
      id TEXT PRIMARY KEY NOT NULL,
      from_project_id TEXT NOT NULL,
      to_project_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  const version = db.getFirstSync<{ value: string }>(
    "SELECT value FROM meta WHERE key = 'seed_version'",
  );
  if (version?.value !== SEED_VERSION) {
    seedDatabase();
  }
}

function seedDatabase(): void {
  const db = getDb();
  db.withTransactionSync(() => {
    const projects = seedProjects();
    const files = seedFiles();
    const links = seedLinks();

    for (const project of projects) {
      insertProjectRow(project);
    }
    for (const file of files) {
      insertFileRow(file);
    }
    for (const link of links) {
      db.runSync(
        'INSERT OR REPLACE INTO project_links (id, from_project_id, to_project_id, created_at) VALUES (?, ?, ?, ?)',
        link.id,
        link.fromProjectId,
        link.toProjectId,
        link.createdAt,
      );
    }

    db.runSync(
      "INSERT OR REPLACE INTO meta (key, value) VALUES ('seed_version', ?)",
      SEED_VERSION,
    );
    db.runSync(
      "INSERT OR REPLACE INTO meta (key, value) VALUES ('seeded_at', ?)",
      nowIso(),
    );
  });
}

interface ProjectRow {
  id: string;
  name: string;
  type: Project['type'];
  parent_id: string | null;
  color_mode: Project['colorMode'];
  created_at: string;
  updated_at: string;
  position_x: number;
  position_y: number;
  position_z: number;
  orbit_radius: number;
  orbit_speed: number;
  format: Project['format'];
  template: Project['template'];
  deleted_at: string | null;
}

interface FileRow {
  id: string;
  project_id: string;
  name: string;
  extension: string;
  content: string;
  language: string;
  created_at: string;
  updated_at: string;
  is_favorite: number;
  ai_prompt: string | null;
  deleted_at: string | null;
  size: number;
}

function rowToProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    parentId: row.parent_id,
    colorMode: row.color_mode,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    files: [],
    position: { x: row.position_x, y: row.position_y, z: row.position_z },
    orbitRadius: row.orbit_radius,
    orbitSpeed: row.orbit_speed,
    format: row.format,
    template: row.template,
    deletedAt: row.deleted_at,
  };
}

function rowToFile(row: FileRow): BrainFile {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    extension: row.extension,
    content: row.content,
    language: row.language,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isFavorite: row.is_favorite === 1,
    aiPrompt: row.ai_prompt,
    deletedAt: row.deleted_at,
  };
}

export function loadProjects(includeDeleted = false): Project[] {
  const db = getDb();
  const rows = includeDeleted
    ? db.getAllSync<ProjectRow>('SELECT * FROM projects ORDER BY sort_order ASC, created_at ASC')
    : db.getAllSync<ProjectRow>(
        'SELECT * FROM projects WHERE deleted_at IS NULL ORDER BY sort_order ASC, created_at ASC',
      );
  return rows.map(rowToProject);
}

export function loadFiles(includeDeleted = false): BrainFile[] {
  const db = getDb();
  const rows = includeDeleted
    ? db.getAllSync<FileRow>('SELECT * FROM files ORDER BY updated_at DESC')
    : db.getAllSync<FileRow>(
        'SELECT * FROM files WHERE deleted_at IS NULL ORDER BY updated_at DESC',
      );
  return rows.map(rowToFile);
}

export function loadLinks(): ProjectLink[] {
  const db = getDb();
  const rows = db.getAllSync<{
    id: string;
    from_project_id: string;
    to_project_id: string;
    created_at: string;
  }>('SELECT * FROM project_links');
  return rows.map((row) => ({
    id: row.id,
    fromProjectId: row.from_project_id,
    toProjectId: row.to_project_id,
    createdAt: row.created_at,
  }));
}

function insertProjectRow(project: Project): void {
  getDb().runSync(
    `INSERT OR REPLACE INTO projects
      (id, name, type, parent_id, color_mode, created_at, updated_at,
       position_x, position_y, position_z, orbit_radius, orbit_speed, format, template, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    project.id,
    project.name,
    project.type,
    project.parentId,
    project.colorMode,
    project.createdAt,
    project.updatedAt,
    project.position.x,
    project.position.y,
    project.position.z,
    project.orbitRadius,
    project.orbitSpeed,
    project.format,
    project.template,
    project.deletedAt,
  );
}

export function insertProject(project: Project): void {
  insertProjectRow(project);
}

export function updateProjectRow(project: Project): void {
  getDb().runSync(
    `UPDATE projects SET
      name = ?, parent_id = ?, updated_at = ?, position_x = ?, position_y = ?, position_z = ?,
      orbit_radius = ?, orbit_speed = ?, format = ?, template = ?, deleted_at = ?
     WHERE id = ?`,
    project.name,
    project.parentId,
    project.updatedAt,
    project.position.x,
    project.position.y,
    project.position.z,
    project.orbitRadius,
    project.orbitSpeed,
    project.format,
    project.template,
    project.deletedAt,
    project.id,
  );
}

function insertFileRow(file: BrainFile): void {
  getDb().runSync(
    `INSERT OR REPLACE INTO files
      (id, project_id, name, extension, content, language, created_at, updated_at,
       is_favorite, ai_prompt, deleted_at, size)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    file.id,
    file.projectId,
    file.name,
    file.extension,
    file.content,
    file.language,
    file.createdAt,
    file.updatedAt,
    file.isFavorite ? 1 : 0,
    file.aiPrompt,
    file.deletedAt,
    utf8Length(file.content),
  );
}

export function insertFile(file: BrainFile): void {
  insertFileRow(file);
}

export function updateFileRow(file: BrainFile): void {
  getDb().runSync(
    `UPDATE files SET name = ?, content = ?, language = ?, updated_at = ?, is_favorite = ?,
       ai_prompt = ?, deleted_at = ?, size = ?, project_id = ?
     WHERE id = ?`,
    file.name,
    file.content,
    file.language,
    file.updatedAt,
    file.isFavorite ? 1 : 0,
    file.aiPrompt,
    file.deletedAt,
    utf8Length(file.content),
    file.projectId,
    file.id,
  );
}

export function softDeleteProject(projectId: string): string {
  const db = getDb();
  const stamp = nowIso();
  db.runSync(
    `WITH RECURSIVE tree(id) AS (
       SELECT id FROM projects WHERE id = ?
       UNION ALL
       SELECT p.id FROM projects p JOIN tree t ON p.parent_id = t.id
     )
     UPDATE projects SET deleted_at = ? WHERE id IN (SELECT id FROM tree)`,
    projectId,
    stamp,
  );
  db.runSync(
    `UPDATE files SET deleted_at = ? WHERE project_id IN (
       SELECT id FROM projects WHERE deleted_at = ?
     )`,
    stamp,
    stamp,
  );
  return stamp;
}

export function restoreProject(projectId: string): void {
  const db = getDb();
  const row = db.getFirstSync<{ deleted_at: string | null }>(
    'SELECT deleted_at FROM projects WHERE id = ?',
    projectId,
  );
  if (!row?.deleted_at) return;
  const stamp = row.deleted_at;
  db.runSync('UPDATE projects SET deleted_at = NULL WHERE deleted_at = ?', stamp);
  db.runSync('UPDATE files SET deleted_at = NULL WHERE deleted_at = ?', stamp);
}

export function purgeProject(projectId: string): void {
  const db = getDb();
  db.withTransactionSync(() => {
    const ids = db.getAllSync<{ id: string }>(
      `WITH RECURSIVE tree(id) AS (
         SELECT id FROM projects WHERE id = ?
         UNION ALL
         SELECT p.id FROM projects p JOIN tree t ON p.parent_id = t.id
       )
       SELECT id FROM tree`,
      projectId,
    );
    const list = ids.map((row) => row.id);
    if (!list.length) return;
    const placeholders = list.map(() => '?').join(',');
    db.runSync(`DELETE FROM files WHERE project_id IN (${placeholders})`, ...list);
    db.runSync(
      `DELETE FROM project_links WHERE from_project_id IN (${placeholders}) OR to_project_id IN (${placeholders})`,
      ...list,
      ...list,
    );
    db.runSync(`DELETE FROM projects WHERE id IN (${placeholders})`, ...list);
  });
}

export function softDeleteFile(fileId: string): void {
  getDb().runSync('UPDATE files SET deleted_at = ? WHERE id = ?', nowIso(), fileId);
}

export function restoreFile(fileId: string): void {
  getDb().runSync('UPDATE files SET deleted_at = NULL WHERE id = ?', fileId);
}

export function purgeFile(fileId: string): void {
  getDb().runSync('DELETE FROM files WHERE id = ?', fileId);
}

export function insertLink(link: ProjectLink): void {
  getDb().runSync(
    'INSERT OR REPLACE INTO project_links (id, from_project_id, to_project_id, created_at) VALUES (?, ?, ?, ?)',
    link.id,
    link.fromProjectId,
    link.toProjectId,
    link.createdAt,
  );
}

export function deleteLink(linkId: string): void {
  getDb().runSync('DELETE FROM project_links WHERE id = ?', linkId);
}

export function getSetting(key: string): string | null {
  const row = getDb().getFirstSync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  getDb().runSync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    key,
    value,
  );
}

export function getAllSettings(): Record<string, string> {
  const rows = getDb().getAllSync<{ key: string; value: string }>(
    'SELECT key, value FROM settings',
  );
  const result: Record<string, string> = {};
  for (const row of rows) result[row.key] = row.value;
  return result;
}

export function updateProjectPosition(projectId: string, position: ProjectPosition, radius: number): void {
  getDb().runSync(
    'UPDATE projects SET position_x = ?, position_y = ?, position_z = ?, orbit_radius = ? WHERE id = ?',
    position.x,
    position.y,
    position.z,
    radius,
    projectId,
  );
}

export function getDatabaseSize(): number {
  const db = getDb();
  const pageCount = db.getFirstSync<{ page_count: number }>('PRAGMA page_count');
  const pageSize = db.getFirstSync<{ page_size: number }>('PRAGMA page_size');
  return (pageCount?.page_count ?? 0) * (pageSize?.page_size ?? 0);
}

export function resetDatabase(): void {
  const db = getDb();
  db.execSync(
    'DELETE FROM files; DELETE FROM project_links; DELETE FROM projects; DELETE FROM settings; DELETE FROM meta;',
  );
  seedDatabase();
}
