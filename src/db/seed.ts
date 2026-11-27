import { BrainFile, Project, ProjectLink } from '@/types';
import { languageForExtension } from '@/lib/languages';

function daysAgo(days: number, hours = 0): string {
  return new Date(Date.now() - days * 86400000 - hours * 3600000).toISOString();
}

function orbit(angleDeg: number, radius: number) {
  const angle = (angleDeg * Math.PI) / 180;
  return {
    x: Math.round(Math.cos(angle) * radius * 1000) / 1000,
    y: Math.round(Math.sin(angle) * radius * 1000) / 1000,
    z: 0,
  };
}

function makeProject(input: {
  id: string;
  name: string;
  type: Project['type'];
  parentId: string | null;
  angle: number;
  radius: number;
  speed: number;
  format?: Project['format'];
  template?: Project['template'];
  updatedDays: number;
}): Project {
  const created = daysAgo(34, 6);
  const updated = daysAgo(input.updatedDays);
  return {
    id: input.id,
    name: input.name,
    type: input.type,
    parentId: input.parentId,
    colorMode: 'white-neon',
    createdAt: created,
    updatedAt: updated,
    files: [],
    position: input.radius === 0 ? { x: 0, y: 0, z: 0 } : orbit(input.angle, input.radius),
    orbitRadius: input.radius,
    orbitSpeed: input.speed,
    format: input.format ?? 'universal',
    template: input.template ?? 'blank',
    deletedAt: null,
  };
}

function makeFile(input: {
  id: string;
  projectId: string;
  name: string;
  content: string;
  updatedDays: number;
  favorite?: boolean;
}): BrainFile {
  const ext = input.name.split('.').pop()!.toLowerCase();
  const created = daysAgo(30);
  return {
    id: input.id,
    projectId: input.projectId,
    name: input.name,
    extension: ext,
    content: input.content,
    language: languageForExtension(ext),
    createdAt: created,
    updatedAt: daysAgo(input.updatedDays),
    isFavorite: input.favorite ?? false,
    aiPrompt: null,
    deletedAt: null,
  };
}

const mobileReadme = `# Мобильное приложение

Универсальное приложение для iOS и Android: личный второй мозг с космической навигацией.

## Принципы

1. **Локально прежде всего.** Все данные живут на устройстве.
2. **Один жест — один смысл.** Тап открывает, pinch масштабирует, свайп вниз — командная строка.
3. **Тишина интерфейса.** Чёрный фон, белые линии, свечение только у активного.

## Состояние

- [x] Каркас навигации
- [x] Локальная база SQLite
- [x] Космический граф
- [ ] Синхронизация между устройствами
- [ ] Виджеты на домашний экран

## Стек

| Слой | Технология |
| --- | --- |
| UI | React Native + Reanimated |
| Навигация | Expo Router |
| Данные | SQLite + MMKV |
| Редактор | CodeMirror 6 в WebView |
`;

const appTsx = `import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

type Props = {
  title: string;
  subtitle?: string;
};

export function NebulaHeader({ title, subtitle }: Props) {
  const glow = useSharedValue(0.4);

  const halo = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: 1 + glow.value * 0.08 }],
  }));

  useMemo(() => {
    glow.value = withRepeat(withTiming(0.85, { duration: 2400 }), -1, true);
  }, [glow]);

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.halo, halo]} />
      <Animated.View entering={FadeIn.duration(500)}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingVertical: 28, alignItems: 'center', backgroundColor: '#000' },
  halo: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(234,246,255,0.12)',
  },
  title: { color: '#f5f5f5', fontSize: 28, fontWeight: '700', letterSpacing: -1 },
  subtitle: { color: 'rgba(245,245,245,0.5)', fontSize: 12, textAlign: 'center', marginTop: 4 },
});
`;

const themeTs = `export const theme = {
  colors: {
    background: '#000000',
    surface: '#0a0a0a',
    glass: 'rgba(255,255,255,0.045)',
    line: 'rgba(255,255,255,0.10)',
    text: '#f5f5f5',
    muted: 'rgba(245,245,245,0.55)',
    neon: '#eaf6ff',
    ice: '#d9e8ff',
  },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { sm: 8, md: 14, lg: 20, xl: 28, pill: 999 },
} as const;

export type Theme = typeof theme;
`;

const apiTs = `type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function request<T>(
  url: string,
  options: { method?: Method; body?: unknown; token?: string; signal?: AbortSignal } = {},
): Promise<T> {
  const response = await fetch(url, {
    method: options.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: \`Bearer \${options.token}\` } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new ApiError(\`HTTP \${response.status}\`, response.status, text);
  }

  return (await response.json()) as T;
}
`;

const cosmosTs = `export interface OrbitalBody {
  id: string;
  parentId: string | null;
  radius: number;
  speed: number;
  phase: number;
}

export function orbitalPosition(body: OrbitalBody, time: number) {
  const angle = body.phase + time * body.speed;
  return {
    x: Math.cos(angle) * body.radius,
    y: Math.sin(angle) * body.radius * 0.42,
    depth: Math.sin(angle),
  };
}

export function sortedByDepth<T extends { depth: number }>(bodies: T[]): T[] {
  return [...bodies].sort((a, b) => a.depth - b.depth);
}
`;

const planetComponent = `import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

type PlanetProps = {
  name: string;
  size: number;
  files: number;
};

export const Planet = memo(function Planet({ name, size, files }: PlanetProps) {
  const glow = Math.min(1, 0.25 + files * 0.05);
  return (
    <View style={styles.root}>
      <Svg width={size * 2} height={size * 2} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="halo">
            <Stop offset="0" stopColor="#eaf6ff" stopOpacity={glow * 0.5} />
            <Stop offset="0.55" stopColor="#b8d9ff" stopOpacity={glow * 0.12} />
            <Stop offset="1" stopColor="#000" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size} cy={size} r={size * 0.94} fill="url(#halo)" />
        <Circle cx={size} cy={size} r={size * 0.36} fill="#f5f5f5" />
        <Circle cx={size} cy={size} r={size * 0.47} stroke="rgba(234,246,255,0.5)" fill="none" />
      </Svg>
      <Text style={styles.label}>{name}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' },
  label: { color: '#f5f5f5', fontSize: 11, letterSpacing: 0.4, marginTop: 4 },
});
`;

const designTokens = `# Дизайн-система · Монохром

## Цвет

| Токен | Значение | Роль |
| --- | --- | --- |
| void | #000000 | Фон |
| panel | #0a0a0a | Панель |
| text | #f5f5f5 | Основной текст |
| neon | #eaf6ff | Активное свечение |
| line | rgba(255,255,255,0.10) | Границы |

## Правила

- Никаких цветных акцентов.
- Свечение — только у выбранного объекта.
- Ошибка — белая неоновая пульсация, не красная.
- Минимум blur: не более одного слоя на экран.

## Типографика

- Inter — интерфейс.
- JetBrains Mono — код.
- Заголовки: отрицательный трекинг.
`;

const componentsCss = `:root {
  --void: #000;
  --panel: rgba(255, 255, 255, 0.045);
  --line: rgba(255, 255, 255, 0.1);
  --text: #f5f5f5;
  --neon: #eaf6ff;
}

.glass {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 20px;
  backdrop-filter: blur(8px);
}

.planet {
  border-radius: 999px;
  background: radial-gradient(circle at 35% 30%, #ffffff, #8a8a8a 55%, #101010 100%);
  box-shadow: 0 0 30px rgba(234, 246, 255, 0.35);
}

.orbit {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 50%;
  animation: spin 90s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
`;

const researchNotes = `# Исследования

Коллекция долгих тем, которые не помещаются в один проект.

## Активные направления

1. **Квантовые вычисления** — декогеренция и коррекция ошибок.
2. **Нейроинтерфейсы** — неинвазивные сигналы, этика.
3. **Память и обучение** — интервальные повторения.

## Метод

Каждую тему держу в отдельном подпроекте. Файл — один вопрос, одна гипотеза, один вывод.

> Если заметка не помещается на один экран — это уже проект.
`;

const quantumNotes = `# Квантовые вычисления · карта

## Базовые понятия

- Кубит — суперпозиция |0⟩ и |1⟩.
- Запутанность — корреляция без сигнала.
- Декогеренция — потеря когерентности из-за среды.

## Вопросы

- [ ] Почему поверхностный код исправляет ошибки?
- [ ] Что ограничивает масштабирование?
- [ ] Как измерять fidelity на практике?

## Ссылки

- Nielsen & Chuang, *Quantum Computation and Quantum Information*.
`;

const qubitsPy = `"""Мини-симулятор одного кубита."""

from __future__ import annotations

import cmath
import random
from dataclasses import dataclass


@dataclass
class Qubit:
    alpha: complex = 1 + 0j
    beta: complex = 0 + 0j

    def normalize(self) -> "Qubit":
        norm = (abs(self.alpha) ** 2 + abs(self.beta) ** 2) ** 0.5
        if norm == 0:
            raise ValueError("Нулевое состояние нельзя нормализовать")
        self.alpha /= norm
        self.beta /= norm
        return self

    def measure(self) -> int:
        p_one = abs(self.beta) ** 2
        return 1 if random.random() < p_one else 0

    def hadamard(self) -> "Qubit":
        root = 1 / 2 ** 0.5
        alpha, beta = self.alpha, self.beta
        self.alpha = root * (alpha + beta)
        self.beta = root * (alpha - beta)
        return self


if __name__ == "__main__":
    qubit = Qubit().hadamard().normalize()
    print([qubit.measure() for _ in range(20)])
`;

const quantumRoadmap = `# Roadmap · квантовые вычисления

## 30 дней

- [x] Прочитать главы 1–2
- [ ] Собрать симулятор кубита
- [ ] Разобрать код Шора на пальцах
- [ ] Написать конспект по коррекции ошибок

## 90 дней

- [ ] Мини-проект: симулятор 3 кубитов
- [ ] Статья: почему квантовые ошибки особенные
- [ ] Созвон с исследователем
`;

const bciNotes = `# Нейроинтерфейсы

## Неинвазивные методы

| Метод | Разрешение | Риск |
| --- | --- | --- |
| EEG | Высокое время, низкое пространство | Нет |
| fNIRS | Среднее | Нет |
| MEG | Высокое | Нет |

## Этика

- Согласие должно быть отзываемым.
- Данные мозга — самые чувствительные данные.
- Никакой скрытой интерпретации эмоций.

## Гипотеза

Калибровка под конкретного человека важнее универсальной модели.
`;

const signalsPy = `"""Обработка сигналов EEG: простой band-pass фильтр."""

from statistics import fmean


def moving_average(samples: list[float], window: int = 5) -> list[float]:
    if window <= 0:
        raise ValueError("window должен быть положительным")
    result: list[float] = []
    for index in range(len(samples)):
        start = max(0, index - window + 1)
        result.append(fmean(samples[start : index + 1]))
    return result


def remove_baseline(samples: list[float]) -> list[float]:
    if not samples:
        return []
    baseline = fmean(samples)
    return [value - baseline for value in samples]


if __name__ == "__main__":
    raw = [0.2, 0.5, 0.4, 0.9, 0.1, -0.2, -0.5, -0.1]
    print(moving_average(remove_baseline(raw)))
`;

const personalIdeas = `# Идеи

## Продукты

- Космический второй мозг с планетами и материками.
- Локальный ИИ-редактор без облака.
- Ежедневник, который сам собирает итоги недели.

## Творчество

- Серия постеров «Чёрная дыра как архив».
- Эссе о памяти и орбитах.

## Правило

Одна идея — одна строка. Разворачиваю только то, что пережило неделю.
`;

const habitsJson = `{
  "version": 1,
  "habits": [
    {
      "id": "deep-work",
      "title": "Глубокая работа",
      "target": "90 минут",
      "streak": 12
    },
    {
      "id": "walk",
      "title": "Прогулка",
      "target": "6000 шагов",
      "streak": 31
    },
    {
      "id": "review",
      "title": "Вечерний обзор",
      "target": "10 минут",
      "streak": 8
    }
  ],
  "updatedAt": "2026-11-24T19:40:00.000Z"
}
`;

const weekMd = `# Неделя

## Фокус

Собрать Nebula Brain до состояния, в котором можно жить.

## Понедельник

- [x] Архитектура данных
- [x] Черновая сцена космоса

## Вторник

- [x] Редактор
- [ ] Предпросмотр HTML

## Среда

- [ ] ИИ-панель
- [ ] Поиск и корзина

## Пятница

- [ ] Ретроспектива
- [ ] Планы на следующую неделю
`;

const backlogMd = `# Бэклог · идеи и планы

## Сейчас

- [ ] Быстрый переход «космос → файл» за два тапа
- [ ] Связи между проектами
- [ ] Экспорт всего графа

## Позже

- [ ] Синхронизация через iCloud
- [ ] Виджет «сегодня»
- [ ] Голосовые заметки

## Отказано

- Бесконечные частицы на главном экране.
- Цветные акценты.
`;

const sprintMd = `# Спринт · ноябрь

**Цель:** рабочий второй мозг на телефоне.

## Задачи

- [x] SQLite и миграции
- [x] Онбординг
- [x] Космический граф
- [x] Редактор кода
- [ ] Полировка анимаций
- [ ] Тест на слабом устройстве

## Метрики

- Холодный старт < 2.5 с
- 60 FPS на графе из 20 объектов
- 0 сетевых запросов без ключа
`;

const rootManifest = `# TON-618

Ядро твоего второго мозга. Самая массивная чёрная дыра в известной Вселенной — метафора памяти, которая притягивает всё остальное.

## Что здесь

- **Планеты** — проекты.
- **Спутники** — подпроекты.
- **Материки** — файлы и заметки.
- **Орбиты** — связи между идеями.

## Начало

1. Открой «Космос».
2. Создай планету кнопкой **+**.
3. Внутри планеты создай файл.
4. Нажми на материк — откроется редактор.

## Горячие жесты

- Свайп вниз — командная строка.
- Pinch — масштаб.
- Двойной тап — сброс камеры.
- Долгое нажатие на планету — фокус.

> Всё локально. Всё твоё.
`;

export function seedProjects(): Project[] {
  return [
    makeProject({
      id: 'prj_root',
      name: 'TON-618',
      type: 'root',
      parentId: null,
      angle: 0,
      radius: 0,
      speed: 0,
      format: 'universal',
      template: 'notes',
      updatedDays: 0,
    }),
    makeProject({
      id: 'prj_mobile',
      name: 'Мобильное приложение',
      type: 'project',
      parentId: 'prj_root',
      angle: -90,
      radius: 178,
      speed: 0.018,
      format: 'universal',
      template: 'expo',
      updatedDays: 0,
    }),
    makeProject({
      id: 'prj_research',
      name: 'Исследования',
      type: 'project',
      parentId: 'prj_root',
      angle: 30,
      radius: 196,
      speed: 0.014,
      format: 'empty',
      template: 'docs',
      updatedDays: 1,
    }),
    makeProject({
      id: 'prj_personal',
      name: 'Личный мозг',
      type: 'project',
      parentId: 'prj_root',
      angle: 150,
      radius: 188,
      speed: 0.016,
      format: 'universal',
      template: 'notes',
      updatedDays: 2,
    }),
    makeProject({
      id: 'prj_nebula',
      name: 'Nebula Brain',
      type: 'subproject',
      parentId: 'prj_mobile',
      angle: -35,
      radius: 68,
      speed: 0.06,
      format: 'universal',
      template: 'expo',
      updatedDays: 0,
    }),
    makeProject({
      id: 'prj_design',
      name: 'Дизайн-система',
      type: 'subproject',
      parentId: 'prj_mobile',
      angle: 125,
      radius: 62,
      speed: 0.075,
      format: 'universal',
      template: 'docs',
      updatedDays: 3,
    }),
    makeProject({
      id: 'prj_quantum',
      name: 'Квантовые вычисления',
      type: 'subproject',
      parentId: 'prj_research',
      angle: -50,
      radius: 72,
      speed: 0.052,
      format: 'empty',
      template: 'python',
      updatedDays: 2,
    }),
    makeProject({
      id: 'prj_bci',
      name: 'Нейроинтерфейсы',
      type: 'subproject',
      parentId: 'prj_research',
      angle: 120,
      radius: 66,
      speed: 0.065,
      format: 'empty',
      template: 'notes',
      updatedDays: 5,
    }),
    makeProject({
      id: 'prj_ideas',
      name: 'Идеи и планы',
      type: 'subproject',
      parentId: 'prj_personal',
      angle: 70,
      radius: 70,
      speed: 0.058,
      format: 'empty',
      template: 'notes',
      updatedDays: 1,
    }),
  ];
}

export function seedFiles(): BrainFile[] {
  return [
    makeFile({ id: 'file_root_manifest', projectId: 'prj_root', name: 'manifest.md', content: rootManifest, updatedDays: 0, favorite: true }),
    makeFile({ id: 'file_mobile_readme', projectId: 'prj_mobile', name: 'README.md', content: mobileReadme, updatedDays: 0, favorite: true }),
    makeFile({ id: 'file_mobile_app', projectId: 'prj_mobile', name: 'App.tsx', content: appTsx, updatedDays: 0 }),
    makeFile({ id: 'file_mobile_theme', projectId: 'prj_mobile', name: 'theme.ts', content: themeTs, updatedDays: 1 }),
    makeFile({ id: 'file_mobile_api', projectId: 'prj_mobile', name: 'api.ts', content: apiTs, updatedDays: 2 }),
    makeFile({ id: 'file_nebula_cosmos', projectId: 'prj_nebula', name: 'cosmos.ts', content: cosmosTs, updatedDays: 0 }),
    makeFile({ id: 'file_nebula_planet', projectId: 'prj_nebula', name: 'Planet.tsx', content: planetComponent, updatedDays: 0 }),
    makeFile({ id: 'file_design_tokens', projectId: 'prj_design', name: 'tokens.md', content: designTokens, updatedDays: 3, favorite: true }),
    makeFile({ id: 'file_design_css', projectId: 'prj_design', name: 'components.css', content: componentsCss, updatedDays: 3 }),
    makeFile({ id: 'file_research_notes', projectId: 'prj_research', name: 'notes.md', content: researchNotes, updatedDays: 1 }),
    makeFile({ id: 'file_quantum_notes', projectId: 'prj_quantum', name: 'quantum.md', content: quantumNotes, updatedDays: 2 }),
    makeFile({ id: 'file_quantum_py', projectId: 'prj_quantum', name: 'qubits.py', content: qubitsPy, updatedDays: 2 }),
    makeFile({ id: 'file_quantum_roadmap', projectId: 'prj_quantum', name: 'roadmap.md', content: quantumRoadmap, updatedDays: 4 }),
    makeFile({ id: 'file_bci_notes', projectId: 'prj_bci', name: 'bci.md', content: bciNotes, updatedDays: 5 }),
    makeFile({ id: 'file_bci_py', projectId: 'prj_bci', name: 'signals.py', content: signalsPy, updatedDays: 6 }),
    makeFile({ id: 'file_personal_ideas', projectId: 'prj_personal', name: 'ideas.md', content: personalIdeas, updatedDays: 1, favorite: true }),
    makeFile({ id: 'file_personal_habits', projectId: 'prj_personal', name: 'habits.json', content: habitsJson, updatedDays: 2 }),
    makeFile({ id: 'file_personal_week', projectId: 'prj_personal', name: 'week.md', content: weekMd, updatedDays: 0 }),
    makeFile({ id: 'file_ideas_backlog', projectId: 'prj_ideas', name: 'backlog.md', content: backlogMd, updatedDays: 1 }),
    makeFile({ id: 'file_ideas_sprint', projectId: 'prj_ideas', name: 'sprint.md', content: sprintMd, updatedDays: 0 }),
  ];
}

export function seedLinks(): ProjectLink[] {
  return [
    { id: 'link_mobile_research', fromProjectId: 'prj_mobile', toProjectId: 'prj_research', createdAt: daysAgo(20) },
    { id: 'link_research_personal', fromProjectId: 'prj_research', toProjectId: 'prj_personal', createdAt: daysAgo(18) },
    { id: 'link_nebula_design', fromProjectId: 'prj_nebula', toProjectId: 'prj_design', createdAt: daysAgo(12) },
  ];
}
