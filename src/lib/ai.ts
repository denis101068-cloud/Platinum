import { AiAction, AiProvider, BrainFile, Project } from '@/types';
import { readApiKey } from './storage';
import { truncate } from './utils';

export interface AiProviderDef {
  id: AiProvider;
  label: string;
  description: string;
  models: string[];
  defaultModel: string;
  keyPlaceholder: string;
}

export const AI_PROVIDERS: AiProviderDef[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    description: 'GPT-4.1 и o-серия',
    models: ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o-mini', 'o4-mini'],
    defaultModel: 'gpt-4.1-mini',
    keyPlaceholder: 'sk-...',
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    description: 'Claude Sonnet и Haiku',
    models: ['claude-sonnet-4-5', 'claude-haiku-4-5', 'claude-opus-4-1'],
    defaultModel: 'claude-sonnet-4-5',
    keyPlaceholder: 'sk-ant-...',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    description: 'Gemini 2.5 Flash и Pro',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    defaultModel: 'gemini-2.5-flash',
    keyPlaceholder: 'AIza...',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    description: 'Единый доступ к разным моделям',
    models: ['openai/gpt-4.1-mini', 'anthropic/claude-sonnet-4.5', 'google/gemini-2.5-flash'],
    defaultModel: 'openai/gpt-4.1-mini',
    keyPlaceholder: 'sk-or-...',
  },
  {
    id: 'custom',
    label: 'Свой endpoint',
    description: 'OpenAI-совместимый API',
    models: [],
    defaultModel: '',
    keyPlaceholder: 'Ключ вашего API',
  },
];

export function providerDef(provider: AiProvider): AiProviderDef {
  return AI_PROVIDERS.find((item) => item.id === provider) ?? AI_PROVIDERS[0];
}

export interface AiRequestConfig {
  provider: AiProvider;
  model: string;
  customEndpoint: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiResult {
  text: string;
  model: string;
}

const SYSTEM_PROMPT = `Ты — ассистент NEBULA BRAIN, локального визуального второго мозга.
Отвечай по-русски, кратко и по делу. Используй Markdown.
Код оформляй в блоках с указанием языка. Не выдумывай API, которых нет.
Если задача требует сборки или внешнего сервера — честно скажи об этом.
Не добавляй вступление вроде «Конечно, вот». Сразу переходи к результату.`;

function withTimeout(ms: number): { signal: AbortSignal; cancel: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, cancel: () => clearTimeout(timer) };
}

function readableError(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'AbortError') return 'Превышено время ожидания ответа.';
    const message = error.message || 'Неизвестная ошибка сети.';
    if (/Network request failed/i.test(message)) {
      return 'Нет соединения с провайдером. Проверьте интернет и endpoint.';
    }
    return message;
  }
  return 'Не удалось получить ответ.';
}

function endpointFor(config: AiRequestConfig): string {
  const raw = config.customEndpoint.trim();
  if (!raw) throw new Error('Укажите endpoint в настройках ИИ.');
  if (/\/chat\/completions\/?$/.test(raw)) return raw;
  if (/\/v1\/?$/.test(raw)) return `${raw.replace(/\/$/, '')}/chat/completions`;
  return `${raw.replace(/\/$/, '')}/v1/chat/completions`;
}

function openAiCompatible(
  config: AiRequestConfig,
  messages: { role: string; content: string }[],
  key: string,
  maxTokens = 2048,
): { url: string; headers: Record<string, string>; body: unknown } {
  const base =
    config.provider === 'openai'
      ? 'https://api.openai.com/v1/chat/completions'
      : config.provider === 'openrouter'
        ? 'https://openrouter.ai/api/v1/chat/completions'
        : endpointFor(config);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${key}`,
  };
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://nebulabrain.app';
    headers['X-Title'] = 'Nebula Brain';
  }
  return {
    url: base,
    headers,
    body: {
      model: config.model,
      messages,
      temperature: 0.35,
      max_tokens: maxTokens,
    },
  };
}

export async function sendChat(
  config: AiRequestConfig,
  messages: ChatMessage[],
  system = SYSTEM_PROMPT,
): Promise<AiResult> {
  const key = await readApiKey(config.provider);
  if (!key) throw new Error('Ключ не найден. Добавьте его в настройках ИИ.');
  if (!config.model.trim()) throw new Error('Выберите модель.');

  const timeout = withTimeout(60000);
  try {
    if (config.provider === 'anthropic') {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: config.model,
          max_tokens: 4096,
          system,
          messages: messages.map((message) => ({ role: message.role, content: message.content })),
        }),
        signal: timeout.signal,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error?.message ?? `HTTP ${response.status}`);
      }
      const text = Array.isArray(data.content)
        ? data.content.map((part: { text?: string }) => part.text ?? '').join('\n').trim()
        : '';
      return { text: text || 'Пустой ответ модели.', model: config.model };
    }

    if (config.provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        config.model,
      )}:generateContent?key=${encodeURIComponent(key)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map((message) => ({
            role: message.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: message.content }],
          })),
          generationConfig: { temperature: 0.35, maxOutputTokens: 4096 },
        }),
        signal: timeout.signal,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error?.message ?? `HTTP ${response.status}`);
      }
      const parts = data?.candidates?.[0]?.content?.parts;
      const text = Array.isArray(parts)
        ? parts.map((part: { text?: string }) => part.text ?? '').join('\n').trim()
        : '';
      return { text: text || 'Пустой ответ модели.', model: config.model };
    }

    const request = openAiCompatible(config, [{ role: 'system', content: system }, ...messages], key);
    const response = await fetch(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify(request.body),
      signal: timeout.signal,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error?.message ?? `HTTP ${response.status}`);
    }
    const text = data?.choices?.[0]?.message?.content;
    return {
      text: typeof text === 'string' && text.trim() ? text.trim() : 'Пустой ответ модели.',
      model: config.model,
    };
  } catch (error) {
    throw new Error(readableError(error));
  } finally {
    timeout.cancel();
  }
}

export async function testApiKey(config: AiRequestConfig): Promise<{ ok: boolean; message: string; latency: number }> {
  const started = Date.now();
  try {
    await sendChat(
      config,
      [{ role: 'user', content: 'Ответь одним словом: OK' }],
      'Ты — проверка соединения. Ответь ровно одним словом OK.',
    );
    return { ok: true, message: 'Ключ работает. Ассистент активирован.', latency: Date.now() - started };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'Проверка не удалась.',
      latency: Date.now() - started,
    };
  }
}

export interface AiContext {
  file?: BrainFile | null;
  project?: Project | null;
  projectTree?: string;
}

export function buildActionPrompt(action: AiAction, context: AiContext, userText = ''): string {
  const file = context.file;
  const code = file ? truncate(file.content, 16000) : '';
  const fileMeta = file
    ? `Файл: ${file.name} (${file.language}), проект: ${context.project?.name ?? 'без проекта'}.`
    : '';

  switch (action) {
    case 'explain':
      return `${fileMeta}\n\nОбъясни этот код. Сначала — что он делает в одном абзаце, затем ключевые части по пунктам. Отметь потенциальные проблемы.\n\n\`\`\`${file?.extension ?? ''}\n${code}\n\`\`\``;
    case 'find-errors':
      return `${fileMeta}\n\nПроверь код на ошибки: синтаксис, логика, границы, обработка ошибок. Верни список найденных проблем с номерами строк, если можешь. Если ошибок нет — так и скажи.\n\n\`\`\`${file?.extension ?? ''}\n${code}\n\`\`\``;
    case 'fix':
      return `${fileMeta}\n\nИсправь ошибки и слабые места. Верни полный исправленный файл в одном блоке кода без пояснений до или после.\n\n\`\`\`${file?.extension ?? ''}\n${code}\n\`\`\``;
    case 'complete':
      return `${fileMeta}\n\nДопиши код логично и минимально. Верни только продолжение, без повторения уже написанного.\n\n\`\`\`${file?.extension ?? ''}\n${code}\n\`\`\``;
    case 'generate-file':
      return `Создай файл по описанию.\n\nОписание: ${userText}\n\nВерни только содержимое файла в одном блоке кода.`;
    case 'project-structure':
      return `Предложи структуру проекта.\n\nНазвание: ${context.project?.name ?? userText}\nТекущее дерево:\n${context.projectTree ?? 'пусто'}\n\nВерни дерево файлов и краткое назначение каждого.`;
    case 'summarize':
      return `${fileMeta}\n\nСделай краткое описание заметки: 3–5 пунктов, только суть.\n\n${code}`;
    case 'to-plan':
      return `${fileMeta}\n\nПреобразуй заметку в план действий с этапами и сроками.\n\n${code}`;
    case 'to-tasks':
      return `${fileMeta}\n\nПреобразуй заметку в чек-лист конкретных задач в Markdown.\n\n${code}`;
    case 'to-code':
      return `${fileMeta}\n\nПреобразуй описание в рабочий код. Верни один блок кода.\n\n${code}`;
    default:
      return userText || 'Помоги разобраться с этим проектом.';
  }
}

export const AI_ACTIONS: { id: AiAction; label: string; hint: string }[] = [
  { id: 'explain', label: 'Объяснить код', hint: 'Что делает и как устроен' },
  { id: 'find-errors', label: 'Найти ошибку', hint: 'Синтаксис и логика' },
  { id: 'fix', label: 'Исправить код', hint: 'Полная исправленная версия' },
  { id: 'complete', label: 'Дописать код', hint: 'Продолжение с места' },
  { id: 'summarize', label: 'Краткое описание', hint: 'Суть заметки' },
  { id: 'to-plan', label: 'В план', hint: 'Этапы и сроки' },
  { id: 'to-tasks', label: 'В задачи', hint: 'Чек-лист' },
  { id: 'to-code', label: 'В код', hint: 'Из описания' },
];
