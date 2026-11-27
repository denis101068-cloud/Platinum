export interface SnippetDef {
  label: string;
  description: string;
  code: string;
}

export interface LanguageInfo {
  id: string;
  label: string;
  extensions: string[];
  color: string;
  snippets: SnippetDef[];
}

const jsSnippets: SnippetDef[] = [
  {
    label: 'console.log',
    description: 'Вывод в консоль',
    code: "console.log('$1');",
  },
  {
    label: 'function',
    description: 'Объявление функции',
    code: 'function ${1:name}(${2:args}) {\n  $0\n}',
  },
  {
    label: 'async / await',
    description: 'Асинхронная функция',
    code: 'async function ${1:name}(${2:args}) {\n  const result = await ${3:promise};\n  return result;\n}',
  },
  {
    label: 'try / catch',
    description: 'Обработка ошибок',
    code: 'try {\n  $1\n} catch (error) {\n  console.error(error);\n}',
  },
  {
    label: 'fetch JSON',
    description: 'HTTP-запрос',
    code: "const response = await fetch('${1:url}');\nif (!response.ok) throw new Error(`HTTP ${response.status}`);\nconst data = await response.json();",
  },
];

const tsSnippets: SnippetDef[] = [
  ...jsSnippets,
  {
    label: 'interface',
    description: 'Описание типа',
    code: 'export interface ${1:Name} {\n  ${2:field}: ${3:string};\n}',
  },
  {
    label: 'type',
    description: 'Псевдоним типа',
    code: 'export type ${1:Name} = {\n  ${2:field}: ${3:string};\n};',
  },
];

const reactSnippets: SnippetDef[] = [
  {
    label: 'Компонент',
    description: 'Функциональный компонент',
    code: "import React from 'react';\nimport { View, Text, StyleSheet } from 'react-native';\n\nexport function ${1:Name}() {\n  return (\n    <View style={styles.root}>\n      <Text>${2:Hello}</Text>\n    </View>\n  );\n}\n\nconst styles = StyleSheet.create({\n  root: { flex: 1 },\n});",
  },
  {
    label: 'useState',
    description: 'Локальное состояние',
    code: 'const [${1:value}, set${2:Value}] = useState<${3:string}>(${4:""});',
  },
  {
    label: 'useEffect',
    description: 'Побочный эффект',
    code: 'useEffect(() => {\n  $1\n  return () => {\n    $2\n  };\n}, [${3:deps}]);',
  },
];

const pySnippets: SnippetDef[] = [
  {
    label: 'main',
    description: 'Точка входа',
    code: 'def main() -> None:\n    ${1:pass}\n\n\nif __name__ == "__main__":\n    main()',
  },
  {
    label: 'class',
    description: 'Класс',
    code: 'class ${1:Name}:\n    def __init__(self, ${2:value}: ${3:str}) -> None:\n        self.${2:value} = ${2:value}\n\n    def ${4:method}(self) -> ${5:None}:\n        ${6:pass}',
  },
  {
    label: 'try / except',
    description: 'Обработка ошибок',
    code: 'try:\n    ${1:pass}\nexcept ${2:Exception} as error:\n    print(error)',
  },
];

const htmlSnippets: SnippetDef[] = [
  {
    label: 'HTML5',
    description: 'Каркас страницы',
    code: '<!DOCTYPE html>\n<html lang="ru">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${1:Document}</title>\n  <link rel="stylesheet" href="styles.css" />\n</head>\n<body>\n  <main>\n    <h1>${2:Hello}</h1>\n  </main>\n  <script src="script.js"></script>\n</body>\n</html>',
  },
  {
    label: 'section',
    description: 'Секция',
    code: '<section class="${1:section}">\n  <h2>${2:Заголовок}</h2>\n  <p>${3:Текст}</p>\n</section>',
  },
];

const cssSnippets: SnippetDef[] = [
  {
    label: 'flex center',
    description: 'Центрирование',
    code: '.${1:container} {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 100vh;\n}',
  },
  {
    label: 'grid',
    description: 'Сетка',
    code: '.${1:grid} {\n  display: grid;\n  grid-template-columns: repeat(${2:auto-fit}, minmax(${3:220px}, 1fr));\n  gap: ${4:16px};\n}',
  },
];

const mdSnippets: SnippetDef[] = [
  {
    label: 'Заголовок',
    description: 'Секция заметки',
    code: '## ${1:Заголовок}\n\n${2:Текст}',
  },
  {
    label: 'Задача',
    description: 'Чек-лист',
    code: '- [ ] ${1:Задача}\n- [ ] ${2:Задача}',
  },
  {
    label: 'Код',
    description: 'Блок кода',
    code: '```${1:ts}\n${2:code}\n```',
  },
  {
    label: 'Таблица',
    description: 'Таблица',
    code: '| ${1:Ключ} | ${2:Значение} |\n| --- | --- |\n| ${3:a} | ${4:b} |',
  },
];

const jsonSnippets: SnippetDef[] = [
  {
    label: 'object',
    description: 'Объект',
    code: '{\n  "${1:key}": ${2:"value"}\n}',
  },
  {
    label: 'array',
    description: 'Массив',
    code: '[\n  ${1:"item"}\n]',
  },
];

const sqlSnippets: SnippetDef[] = [
  {
    label: 'SELECT',
    description: 'Выборка',
    code: 'SELECT ${1:*}\nFROM ${2:table}\nWHERE ${3:condition}\nORDER BY ${4:created_at} DESC\nLIMIT ${5:50};',
  },
  {
    label: 'CREATE TABLE',
    description: 'Таблица',
    code: 'CREATE TABLE IF NOT EXISTS ${1:name} (\n  id TEXT PRIMARY KEY,\n  ${2:title} TEXT NOT NULL,\n  created_at TEXT NOT NULL\n);',
  },
];

const swiftSnippets: SnippetDef[] = [
  {
    label: 'SwiftUI View',
    description: 'Экран SwiftUI',
    code: 'import SwiftUI\n\nstruct ${1:ContentView}: View {\n    var body: some View {\n        Text("${2:Hello}")\n    }\n}\n\n#Preview {\n    ${1:ContentView}()\n}',
  },
];

const kotlinSnippets: SnippetDef[] = [
  {
    label: 'Composable',
    description: 'Экран Compose',
    code: 'import androidx.compose.runtime.Composable\nimport androidx.compose.material3.Text\n\n@Composable\nfun ${1:Screen}() {\n    Text("${2:Hello}")\n}',
  },
];

const dartSnippets: SnippetDef[] = [
  {
    label: 'StatelessWidget',
    description: 'Виджет Flutter',
    code: "import 'package:flutter/material.dart';\n\nclass ${1:Widget} extends StatelessWidget {\n  const ${1:Widget}({super.key});\n\n  @override\n  Widget build(BuildContext context) {\n    return const Scaffold(\n      body: Center(child: Text('${2:Hello}')),\n    );\n  }\n}",
  },
];

export const LANGUAGES: Record<string, LanguageInfo> = {
  markdown: { id: 'markdown', label: 'Markdown', extensions: ['md', 'mdx'], color: '#eaf6ff', snippets: mdSnippets },
  text: { id: 'text', label: 'Текст', extensions: ['txt', 'log', 'csv', 'toml', 'ini', 'env'], color: '#d9e8ff', snippets: mdSnippets.slice(0, 1) },
  json: { id: 'json', label: 'JSON', extensions: ['json', 'jsonc'], color: '#eaf6ff', snippets: jsonSnippets },
  javascript: { id: 'javascript', label: 'JavaScript', extensions: ['js', 'mjs', 'cjs'], color: '#eaf6ff', snippets: [...jsSnippets, ...reactSnippets] },
  jsx: { id: 'jsx', label: 'JSX', extensions: ['jsx'], color: '#eaf6ff', snippets: reactSnippets },
  typescript: { id: 'typescript', label: 'TypeScript', extensions: ['ts', 'mts', 'cts'], color: '#d9e8ff', snippets: tsSnippets },
  tsx: { id: 'tsx', label: 'TSX', extensions: ['tsx'], color: '#d9e8ff', snippets: [...tsSnippets, ...reactSnippets] },
  python: { id: 'python', label: 'Python', extensions: ['py', 'pyw'], color: '#eaf6ff', snippets: pySnippets },
  html: { id: 'html', label: 'HTML', extensions: ['html', 'htm'], color: '#eaf6ff', snippets: htmlSnippets },
  css: { id: 'css', label: 'CSS', extensions: ['css'], color: '#d9e8ff', snippets: cssSnippets },
  scss: { id: 'scss', label: 'SCSS', extensions: ['scss', 'sass', 'less'], color: '#d9e8ff', snippets: cssSnippets },
  swift: { id: 'swift', label: 'Swift', extensions: ['swift'], color: '#eaf6ff', snippets: swiftSnippets },
  kotlin: { id: 'kotlin', label: 'Kotlin', extensions: ['kt', 'kts'], color: '#d9e8ff', snippets: kotlinSnippets },
  java: { id: 'java', label: 'Java', extensions: ['java'], color: '#eaf6ff', snippets: [] },
  dart: { id: 'dart', label: 'Dart', extensions: ['dart'], color: '#eaf6ff', snippets: dartSnippets },
  xml: { id: 'xml', label: 'XML', extensions: ['xml', 'svg', 'plist'], color: '#d9e8ff', snippets: [] },
  yaml: { id: 'yaml', label: 'YAML', extensions: ['yaml', 'yml'], color: '#eaf6ff', snippets: [] },
  sql: { id: 'sql', label: 'SQL', extensions: ['sql'], color: '#d9e8ff', snippets: sqlSnippets },
  shell: { id: 'shell', label: 'Shell', extensions: ['sh', 'bash', 'zsh'], color: '#eaf6ff', snippets: [] },
  c: { id: 'c', label: 'C', extensions: ['c', 'h'], color: '#d9e8ff', snippets: [] },
  cpp: { id: 'cpp', label: 'C++', extensions: ['cpp', 'cc', 'hpp'], color: '#d9e8ff', snippets: [] },
  csharp: { id: 'csharp', label: 'C#', extensions: ['cs'], color: '#d9e8ff', snippets: [] },
  go: { id: 'go', label: 'Go', extensions: ['go'], color: '#eaf6ff', snippets: [] },
  rust: { id: 'rust', label: 'Rust', extensions: ['rs'], color: '#eaf6ff', snippets: [] },
  php: { id: 'php', label: 'PHP', extensions: ['php'], color: '#d9e8ff', snippets: [] },
  ruby: { id: 'ruby', label: 'Ruby', extensions: ['rb'], color: '#eaf6ff', snippets: [] },
};

export const EXTENSION_TO_LANGUAGE: Record<string, string> = Object.values(LANGUAGES).reduce(
  (acc, lang) => {
    lang.extensions.forEach((ext) => {
      acc[ext] = lang.id;
    });
    return acc;
  },
  {} as Record<string, string>,
);

export const ALL_EXTENSIONS = [
  'md', 'txt', 'json', 'js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'scss',
  'swift', 'kt', 'java', 'dart', 'xml', 'yaml', 'yml', 'sql', 'sh', 'c',
  'cpp', 'cs', 'go', 'rs', 'php', 'rb', 'svg', 'csv',
];

export function languageForExtension(extension: string): string {
  return EXTENSION_TO_LANGUAGE[extension.toLowerCase()] ?? 'text';
}

export function languageInfo(language: string): LanguageInfo {
  return LANGUAGES[language] ?? LANGUAGES.text;
}

export function extensionFromName(name: string, fallback = 'txt'): string {
  const clean = name.trim();
  const dot = clean.lastIndexOf('.');
  if (dot <= 0 || dot === clean.length - 1) return fallback;
  return clean.slice(dot + 1).toLowerCase();
}

export function baseName(name: string): string {
  const clean = name.trim();
  const dot = clean.lastIndexOf('.');
  if (dot <= 0) return clean;
  return clean.slice(0, dot);
}

export const PREVIEWABLE_EXTENSIONS = ['html', 'htm', 'css', 'js', 'jsx', 'tsx', 'ts', 'svg'];
export const MARKDOWN_EXTENSIONS = ['md', 'mdx'];
