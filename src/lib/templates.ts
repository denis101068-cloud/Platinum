import { ProjectFormat, ProjectTemplate } from '@/types';
import { languageForExtension } from './languages';

export interface TemplateFile {
  name: string;
  extension: string;
  content: string;
  language: string;
}

export const PROJECT_TEMPLATES: { id: ProjectTemplate; label: string; description: string }[] = [
  { id: 'blank', label: 'Пустой', description: 'Только манифест проекта' },
  { id: 'expo', label: 'React Native / Expo', description: 'TypeScript, компоненты, конфигурация' },
  { id: 'flutter', label: 'Flutter-заметки', description: 'Dart, виджеты, структура' },
  { id: 'swiftui', label: 'Swift / SwiftUI', description: 'Нативные экраны Apple' },
  { id: 'compose', label: 'Kotlin / Compose', description: 'Нативный Android-экран' },
  { id: 'web', label: 'HTML / CSS / JS', description: 'Статический сайт с предпросмотром' },
  { id: 'python', label: 'Python', description: 'Скрипт и окружение' },
  { id: 'docs', label: 'Документация', description: 'Структура знаний и changelog' },
  { id: 'notes', label: 'Заметки / второй мозг', description: 'Входящие, идеи, дневник' },
];

export const PROJECT_FORMATS: { id: ProjectFormat; label: string; description: string }[] = [
  { id: 'ios', label: 'iOS', description: 'Apple · iPhone и iPad' },
  { id: 'android', label: 'Android', description: 'Материал и адаптивность' },
  { id: 'universal', label: 'Универсальный', description: 'iOS + Android' },
  { id: 'empty', label: 'Пустой', description: 'Без привязки к платформе' },
];

function formatLine(format: ProjectFormat): string {
  switch (format) {
    case 'ios':
      return 'iOS · Swift / SwiftUI';
    case 'android':
      return 'Android · Kotlin / Compose';
    case 'universal':
      return 'iOS + Android · универсальный';
    default:
      return 'Платформа не задана';
  }
}

function file(name: string, content: string): TemplateFile {
  const extension = name.includes('.') ? name.split('.').pop()!.toLowerCase() : 'txt';
  return { name, extension, content, language: languageForExtension(extension) };
}

export function buildTemplateFiles(
  template: ProjectTemplate,
  projectName: string,
  format: ProjectFormat,
): TemplateFile[] {
  const title = projectName.trim() || 'Новый проект';
  const manifest = file(
    'README.md',
    `# ${title}\n\n> ${formatLine(format)}\n\nСоздано в **NEBULA BRAIN** — визуальном втором мозге.\n\n## Навигация\n\n- [ ] Определить цель проекта\n- [ ] Собрать первые файлы\n- [ ] Связать с другими проектами\n\n## Структура\n\n\`\`\`\n${title}\n├── README.md\n└── ...\n\`\`\`\n`,
  );

  switch (template) {
    case 'expo':
      return [
        manifest,
        file(
          'App.tsx',
          `import { StatusBar } from 'expo-status-bar';\nimport { StyleSheet, Text, View } from 'react-native';\n\nexport default function App() {\n  return (\n    <View style={styles.root}>\n      <Text style={styles.title}>${title}</Text>\n      <Text style={styles.subtitle}>Nebula Brain · Expo</Text>\n      <StatusBar style="light" />\n    </View>\n  );\n}\n\nconst styles = StyleSheet.create({\n  root: {\n    flex: 1,\n    backgroundColor: '#000',\n    alignItems: 'center',\n    justifyContent: 'center',\n    gap: 8,\n  },\n  title: {\n    color: '#f5f5f5',\n    fontSize: 28,\n    fontWeight: '700',\n    letterSpacing: -1,\n  },\n  subtitle: {\n    color: 'rgba(245,245,245,0.5)',\n    fontSize: 13,\n  },\n});\n`,
        ),
        file(
          'app.json',
          JSON.stringify(
            {
              expo: {
                name: title,
                slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                version: '1.0.0',
                orientation: 'portrait',
                userInterfaceStyle: 'dark',
                backgroundColor: '#000000',
                ios: { supportsTablet: true },
                android: { edgeToEdgeEnabled: true },
              },
            },
            null,
            2,
          ),
        ),
        file(
          'src/theme.ts',
          `export const theme = {\n  colors: {\n    background: '#000000',\n    surface: '#0a0a0a',\n    text: '#f5f5f5',\n    muted: 'rgba(245,245,245,0.55)',\n    line: 'rgba(255,255,255,0.12)',\n    neon: '#eaf6ff',\n  },\n  radius: { sm: 8, md: 16, lg: 24 },\n} as const;\n`,
        ),
      ];

    case 'flutter':
      return [
        manifest,
        file(
          'lib/main.dart',
          `import 'package:flutter/material.dart';\n\nvoid main() => runApp(const NebulaApp());\n\nclass NebulaApp extends StatelessWidget {\n  const NebulaApp({super.key});\n\n  @override\n  Widget build(BuildContext context) {\n    return MaterialApp(\n      debugShowCheckedModeBanner: false,\n      theme: ThemeData.dark(useMaterial3: true),\n      home: const HomeScreen(),\n    );\n  }\n}\n\nclass HomeScreen extends StatelessWidget {\n  const HomeScreen({super.key});\n\n  @override\n  Widget build(BuildContext context) {\n    return Scaffold(\n      backgroundColor: Colors.black,\n      body: Center(\n        child: Text(\n          '${title}',\n          style: const TextStyle(color: Color(0xFFF5F5F5), fontSize: 28),\n        ),\n      ),\n    );\n  }\n}\n`,
        ),
        file(
          'pubspec.yaml',
          `name: ${title.toLowerCase().replace(/[^a-z0-9_]+/g, '_')}\ndescription: ${title}\npublish_to: none\nversion: 1.0.0+1\n\nenvironment:\n  sdk: ">=3.4.0 <4.0.0"\n\ndependencies:\n  flutter:\n    sdk: flutter\n\nflutter:\n  uses-material-design: true\n`,
        ),
        file(
          'notes/architecture.md',
          `# Архитектура · ${title}\n\n## Слои\n\n1. UI — виджеты Flutter.\n2. Состояние — ChangeNotifier / Riverpod.\n3. Данные — локальное хранилище.\n\n## Экраны\n\n- Главный\n- Детали\n- Настройки\n`,
        ),
      ];

    case 'swiftui':
      return [
        manifest,
        file(
          'Sources/App/NebulaApp.swift',
          `import SwiftUI\n\n@main\nstruct NebulaApp: App {\n    var body: some Scene {\n        WindowGroup {\n            ContentView()\n                .preferredColorScheme(.dark)\n        }\n    }\n}\n`,
        ),
        file(
          'Sources/Views/ContentView.swift',
          `import SwiftUI\n\nstruct ContentView: View {\n    var body: some View {\n        ZStack {\n            Color.black.ignoresSafeArea()\n            VStack(spacing: 8) {\n                Text("${title}")\n                    .font(.system(size: 30, weight: .bold, design: .rounded))\n                    .foregroundStyle(.white)\n                Text("Nebula Brain")\n                    .font(.footnote)\n                    .foregroundStyle(.white.opacity(0.5))\n            }\n        }\n    }\n}\n\n#Preview {\n    ContentView()\n}\n`,
        ),
        file(
          'notes/design.md',
          `# ${title} · SwiftUI\n\n- Минимализм, чёрный фон, белое свечение.\n- Один акцент на экран.\n- Анимации: \`.spring(response: 0.5, dampingFraction: 0.85)\`.\n`,
        ),
      ];

    case 'compose':
      return [
        manifest,
        file(
          'app/src/main/java/com/nebula/MainActivity.kt',
          `package com.nebula\n\nimport android.os.Bundle\nimport androidx.activity.ComponentActivity\nimport androidx.activity.compose.setContent\nimport androidx.compose.foundation.background\nimport androidx.compose.foundation.layout.*\nimport androidx.compose.material3.Text\nimport androidx.compose.runtime.Composable\nimport androidx.compose.ui.Alignment\nimport androidx.compose.ui.Modifier\nimport androidx.compose.ui.graphics.Color\nimport androidx.compose.ui.text.font.FontWeight\nimport androidx.compose.ui.unit.dp\nimport androidx.compose.ui.unit.sp\n\nclass MainActivity : ComponentActivity() {\n    override fun onCreate(savedInstanceState: Bundle?) {\n        super.onCreate(savedInstanceState)\n        setContent { HomeScreen() }\n    }\n}\n\n@Composable\nfun HomeScreen() {\n    Box(\n        modifier = Modifier.fillMaxSize().background(Color.Black),\n        contentAlignment = Alignment.Center,\n    ) {\n        Column(horizontalAlignment = Alignment.CenterHorizontally) {\n            Text("${title}", color = Color(0xFFF5F5F5), fontSize = 30.sp, fontWeight = FontWeight.Bold)\n            Spacer(Modifier.height(8.dp))\n            Text("Nebula Brain", color = Color(0x88FFFFFF), fontSize = 13.sp)\n        }\n    }\n}\n`,
        ),
        file(
          'app/src/main/AndroidManifest.xml',
          `<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n    <application\n        android:label="${title}"\n        android:theme="@style/Theme.Nebula">\n        <activity android:name=".MainActivity" android:exported="true">\n            <intent-filter>\n                <action android:name="android.intent.action.MAIN" />\n                <category android:name="android.intent.category.LAUNCHER" />\n            </intent-filter>\n        </activity>\n    </application>\n</manifest>\n`,
        ),
        file(
          'notes/tasks.md',
          `# Задачи · ${title}\n\n- [ ] Настроить тему\n- [ ] Добавить навигацию\n- [ ] Подключить локальную базу\n`,
        ),
      ];

    case 'web':
      return [
        manifest,
        file(
          'index.html',
          `<!DOCTYPE html>\n<html lang="ru">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${title}</title>\n  <link rel="stylesheet" href="styles.css" />\n</head>\n<body>\n  <main class="stage">\n    <div class="halo"></div>\n    <h1>${title}</h1>\n    <p>Живой предпросмотр NEBULA BRAIN</p>\n    <button id="pulse">Импульс</button>\n  </main>\n  <script src="script.js"></script>\n</body>\n</html>\n`,
        ),
        file(
          'styles.css',
          `:root {\n  color-scheme: dark;\n  --ink: #f5f5f5;\n  --muted: rgba(245, 245, 245, 0.55);\n  --neon: #eaf6ff;\n}\n\n* { box-sizing: border-box; }\n\nbody {\n  margin: 0;\n  min-height: 100vh;\n  display: grid;\n  place-items: center;\n  background: #000;\n  color: var(--ink);\n  font-family: Inter, system-ui, sans-serif;\n  overflow: hidden;\n}\n\n.stage {\n  position: relative;\n  text-align: center;\n  padding: 40px;\n}\n\n.halo {\n  position: absolute;\n  inset: -80px;\n  background: radial-gradient(circle, rgba(234,246,255,0.18), transparent 62%);\n  filter: blur(20px);\n  animation: breathe 6s ease-in-out infinite;\n}\n\nh1 {\n  position: relative;\n  font-size: clamp(32px, 7vw, 64px);\n  letter-spacing: -0.04em;\n  margin: 0 0 8px;\n}\n\np { color: var(--muted); margin: 0 0 28px; }\n\nbutton {\n  position: relative;\n  padding: 12px 26px;\n  border-radius: 999px;\n  border: 1px solid rgba(255,255,255,0.3);\n  background: rgba(255,255,255,0.04);\n  color: var(--ink);\n  font: inherit;\n  letter-spacing: 0.08em;\n  cursor: pointer;\n  transition: box-shadow 300ms ease, transform 300ms ease;\n}\n\nbutton:active { transform: scale(0.96); }\nbutton.pulse { box-shadow: 0 0 40px rgba(234,246,255,0.65); }\n\n@keyframes breathe {\n  0%, 100% { opacity: 0.6; transform: scale(1); }\n  50% { opacity: 1; transform: scale(1.08); }\n}\n`,
        ),
        file(
          'script.js',
          `const button = document.getElementById('pulse');\nlet pulses = 0;\n\nbutton.addEventListener('click', () => {\n  pulses += 1;\n  button.classList.toggle('pulse');\n  button.textContent = \`Импульс · \${pulses}\`;\n  if (navigator.vibrate) navigator.vibrate(12);\n});\n\nconsole.log('Nebula preview ready');\n`,
        ),
      ];

    case 'python':
      return [
        manifest,
        file(
          'main.py',
          `"""${title} — точка входа."""\n\nfrom dataclasses import dataclass\n\n\n@dataclass\nclass Task:\n    title: str\n    done: bool = False\n\n\ndef summarize(tasks: list[Task]) -> str:\n    completed = sum(task.done for task in tasks)\n    return f"{completed}/{len(tasks)} задач завершено"\n\n\ndef main() -> None:\n    tasks = [Task("Исследовать"), Task("Собрать прототип", True)]\n    print(summarize(tasks))\n\n\nif __name__ == "__main__":\n    main()\n`,
        ),
        file('requirements.txt', '# Зависимости проекта\n'),
        file(
          'notes/research.md',
          `# ${title} · исследование\n\n## Гипотеза\n\n## Метод\n\n## Результат\n`,
        ),
      ];

    case 'docs':
      return [
        manifest,
        file(
          'docs/architecture.md',
          `# Архитектура\n\n## Контекст\n\n## Компоненты\n\n| Компонент | Ответственность |\n| --- | --- |\n| Ядро | Доменные правила |\n| Интерфейс | Представление |\n| Хранилище | Локальные данные |\n\n## Решения\n\n- Локальный первый подход.\n- Минимум сетевых зависимостей.\n`,
        ),
        file(
          'docs/changelog.md',
          `# Changelog\n\n## 1.0.0\n\n- Создан проект «${title}».\n- Добавлена базовая структура документации.\n`,
        ),
        file(
          'docs/glossary.md',
          `# Глоссарий\n\n**Проект** — планета.\n**Подпроект** — спутник.\n**Файл** — материк.\n**Связь** — орбита.\n`,
        ),
      ];

    case 'notes':
      return [
        manifest,
        file(
          'inbox.md',
          `# Входящие\n\nБыстрые мысли без структуры.\n\n- [ ] Разобрать входящие\n- [ ] Выделить одну главную идею\n\n> Всё, что не требует действия — в архив.\n`,
        ),
        file(
          'ideas.md',
          `# Идеи · ${title}\n\n## Сейчас\n\n- \n\n## Позже\n\n- \n\n## Когда-нибудь\n\n- \n`,
        ),
        file(
          'daily.md',
          `# Дневник\n\n## Сегодня\n\n**Фокус:**\n\n**Сделано:**\n\n**Завтра:**\n`,
        ),
      ];

    default:
      return [
        manifest,
        file(
          'notes.md',
          `# ${title}\n\n## Цель\n\n## Заметки\n\n## Следующий шаг\n`,
        ),
      ];
  }
}

export function initialContentForExtension(extension: string, name: string): string {
  const base = name.replace(/\.[^.]+$/, '');
  switch (extension) {
    case 'md':
      return `# ${base}\n\n`;
    case 'json':
      return `{\n  "name": "${base}"\n}\n`;
    case 'js':
    case 'jsx':
      return `// ${base}\n\n`;
    case 'ts':
    case 'tsx':
      return `// ${base}\n\nexport {};\n`;
    case 'py':
      return `"""${base}"""\n\n\ndef main() -> None:\n    pass\n\n\nif __name__ == "__main__":\n    main()\n`;
    case 'html':
      return `<!DOCTYPE html>\n<html lang="ru">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${base}</title>\n</head>\n<body>\n  <h1>${base}</h1>\n</body>\n</html>\n`;
    case 'css':
    case 'scss':
      return `/* ${base} */\n\n`;
    case 'yaml':
    case 'yml':
      return `name: ${base}\n`;
    case 'sql':
      return `-- ${base}\n\n`;
    case 'sh':
      return `#!/usr/bin/env bash\nset -euo pipefail\n\n`;
    case 'csv':
      return 'id,title,status\n';
    default:
      return '';
  }
}
