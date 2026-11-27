import { EditorState, Compartment, Transaction } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  dropCursor,
  highlightSpecialChars,
  rectangularSelection,
  crosshairCursor,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  undo,
  redo,
} from '@codemirror/commands';
import {
  syntaxHighlighting,
  HighlightStyle,
  bracketMatching,
  indentOnInput,
  foldGutter,
  foldKeymap,
  foldAll,
  unfoldAll,
  StreamLanguage,
} from '@codemirror/language';
import { search, searchKeymap, openSearchPanel, highlightSelectionMatches } from '@codemirror/search';
import {
  autocompletion,
  completionKeymap,
  closeBrackets,
  closeBracketsKeymap,
  snippet,
  snippetCompletion,
  startCompletion,
} from '@codemirror/autocomplete';
import { linter, lintGutter } from '@codemirror/lint';
import { tags } from '@lezer/highlight';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { sql } from '@codemirror/lang-sql';
import { xml } from '@codemirror/lang-xml';
import { yaml } from '@codemirror/lang-yaml';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { rust } from '@codemirror/lang-rust';
import { php } from '@codemirror/lang-php';
import { go } from '@codemirror/lang-go';
import { c, csharp, kotlin, dart, scala } from '@codemirror/legacy-modes/mode/clike';
import { swift } from '@codemirror/legacy-modes/mode/swift';
import { ruby } from '@codemirror/legacy-modes/mode/ruby';
import { shell } from '@codemirror/legacy-modes/mode/shell';

const post = (type, payload) => {
  const message = JSON.stringify({ type, payload });
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(message);
};

const SNIPPETS = {
  javascript: [
    ['log', "console.log('$1');"],
    ['fn', 'function ${1:name}(${2:args}) {\n  $0\n}'],
    ['async', 'async function ${1:name}(${2:args}) {\n  const result = await ${3:promise};\n  return result;\n}'],
    ['try', 'try {\n  $1\n} catch (error) {\n  console.error(error);\n}'],
    ['fetch', "const response = await fetch('${1:url}');\nif (!response.ok) throw new Error(`HTTP ${response.status}`);\nconst data = await response.json();"],
    ['useState', 'const [${1:value}, set${2:Value}] = useState<${3:string}>(${4:""});'],
    ['useEffect', 'useEffect(() => {\n  $1\n  return () => {\n    $2\n  };\n}, [${3:deps}]);'],
  ],
  typescript: [
    ['interface', 'export interface ${1:Name} {\n  ${2:field}: ${3:string};\n}'],
    ['type', 'export type ${1:Name} = {\n  ${2:field}: ${3:string};\n};'],
    ['fn', 'export function ${1:name}(${2:args}): ${3:void} {\n  $0\n}'],
    ['async', 'export async function ${1:name}(${2:args}): Promise<${3:void}> {\n  $0\n}'],
    ['useState', 'const [${1:value}, set${2:Value}] = useState<${3:string}>(${4:""});'],
  ],
  python: [
    ['main', 'def main() -> None:\n    ${1:pass}\n\n\nif __name__ == "__main__":\n    main()'],
    ['class', 'class ${1:Name}:\n    def __init__(self, ${2:value}: ${3:str}) -> None:\n        self.${2:value} = ${2:value}'],
    ['try', 'try:\n    ${1:pass}\nexcept ${2:Exception} as error:\n    print(error)'],
  ],
  html: [
    ['html5', '<!DOCTYPE html>\n<html lang="ru">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${1:Document}</title>\n</head>\n<body>\n  <main>\n    <h1>${2:Hello}</h1>\n  </main>\n</body>\n</html>'],
  ],
  css: [
    ['flex', '.${1:container} {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 100vh;\n}'],
    ['grid', '.${1:grid} {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(${2:220px}, 1fr));\n  gap: ${3:16px};\n}'],
  ],
  markdown: [
    ['heading', '## ${1:Заголовок}\n\n${2:Текст}'],
    ['task', '- [ ] ${1:Задача}\n- [ ] ${2:Задача}'],
    ['code', '```${1:ts}\n${2:code}\n```'],
    ['table', '| ${1:Ключ} | ${2:Значение} |\n| --- | --- |\n| ${3:a} | ${4:b} |'],
  ],
  json: [['object', '{\n  "${1:key}": ${2:"value"}\n}']],
  sql: [
    ['select', 'SELECT ${1:*}\nFROM ${2:table}\nWHERE ${3:condition}\nORDER BY ${4:created_at} DESC\nLIMIT ${5:50};'],
    ['create', 'CREATE TABLE IF NOT EXISTS ${1:name} (\n  id TEXT PRIMARY KEY,\n  ${2:title} TEXT NOT NULL\n);'],
  ],
};

const KEYWORDS = {
  javascript: 'const let var function return if else for while do switch case break continue class extends new this super import export from default async await try catch finally throw typeof instanceof null undefined true false interface type enum implements public private readonly',
  typescript: 'const let var function return if else for while class extends new this super import export from default async await try catch finally throw typeof instanceof null undefined true false interface type enum implements public private protected readonly as satisfies keyof',
  python: 'def class return if elif else for while in not and or import from as try except finally with lambda yield async await pass raise True False None self print',
  html: 'div span main section article header footer nav button input form label h1 h2 h3 p a img ul li',
  css: 'display flex grid position absolute relative fixed color background border margin padding width height gap align-items justify-content font-size line-height transition transform',
  sql: 'SELECT FROM WHERE INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE PRIMARY KEY NOT NULL JOIN LEFT RIGHT ORDER BY GROUP LIMIT OFFSET',
  swift: 'struct class enum protocol extension func var let if else guard for while switch case return import async await throws try public private init self',
  kotlin: 'fun val var class object interface data enum if else when for while return import package private public suspend override companion',
  dart: 'class extends with implements final const var void Future async await if else for while return import static Widget build',
  java: 'class public private protected static void int String final if else for while return new import package extends implements',
  go: 'package import func type struct interface var const if else for range return go defer chan map string int error',
  rust: 'fn let mut struct enum impl trait pub use mod match if else for while loop return Some None Ok Err self',
  yaml: 'true false null',
  json: 'true false null',
};

const LEGACY = {
  c: () => StreamLanguage.define(c),
  cpp: () => StreamLanguage.define(cpp),
  csharp: () => StreamLanguage.define(csharp),
  kotlin: () => StreamLanguage.define(kotlin),
  dart: () => StreamLanguage.define(dart),
  scala: () => StreamLanguage.define(scala),
  swift: () => StreamLanguage.define(swift),
  ruby: () => StreamLanguage.define(ruby),
  shell: () => StreamLanguage.define(shell),
};

function languageExtension(language) {
  switch (language) {
    case 'javascript':
    case 'jsx':
      return javascript({ jsx: language === 'jsx' });
    case 'typescript':
      return javascript({ typescript: true });
    case 'tsx':
      return javascript({ typescript: true, jsx: true });
    case 'python':
      return python();
    case 'html':
      return html();
    case 'css':
    case 'scss':
      return css();
    case 'json':
      return json();
    case 'markdown':
      return markdown();
    case 'sql':
      return sql();
    case 'xml':
      return xml();
    case 'yaml':
      return yaml();
    case 'cpp':
      return cpp();
    case 'java':
      return java();
    case 'rust':
      return rust();
    case 'php':
      return php();
    case 'go':
      return go();
    default:
      return LEGACY[language] ? LEGACY[language]() : [];
  }
}

const theme = EditorView.theme(
  {
    '&': {
      color: '#f5f5f5',
      backgroundColor: '#000000',
      height: '100%',
      fontSize: 'var(--editor-font-size, 13px)',
    },
    '.cm-scroller': {
      fontFamily: "'JetBrains Mono', 'SFMono-Regular', Consolas, monospace",
      lineHeight: '1.62',
      paddingBottom: '38vh',
      overscrollBehavior: 'contain',
    },
    '.cm-content': {
      caretColor: '#ffffff',
      padding: '12px 0 24px',
    },
    '.cm-line': { padding: '0 12px 0 8px' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#ffffff', borderLeftWidth: '2px' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: 'rgba(234,246,255,0.18)',
    },
    '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.035)' },
    '.cm-gutters': {
      backgroundColor: '#000000',
      color: 'rgba(245,245,245,0.28)',
      border: 'none',
      paddingLeft: '4px',
      minWidth: '38px',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(255,255,255,0.04)',
      color: 'rgba(245,245,245,0.8)',
    },
    '.cm-foldGutter .cm-gutterElement': { color: 'rgba(245,245,245,0.4)', padding: '0 4px' },
    '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
      backgroundColor: 'rgba(234,246,255,0.18)',
      outline: '1px solid rgba(234,246,255,0.55)',
      color: '#ffffff',
    },
    '.cm-searchMatch': { backgroundColor: 'rgba(234,246,255,0.14)', outline: '1px solid rgba(234,246,255,0.4)' },
    '.cm-searchMatch.cm-searchMatch-selected': { backgroundColor: 'rgba(234,246,255,0.32)' },
    '.cm-panels': {
      backgroundColor: '#050505',
      color: '#f5f5f5',
      borderTop: '1px solid rgba(255,255,255,0.12)',
    },
    '.cm-panel.cm-search': {
      position: 'fixed',
      left: '8px',
      right: '8px',
      bottom: 'calc(10px + env(safe-area-inset-bottom))',
      padding: '10px',
      borderRadius: '16px',
      border: '1px solid rgba(255,255,255,0.16)',
      backgroundColor: 'rgba(8,8,8,0.98)',
      boxShadow: '0 0 40px rgba(234,246,255,0.12)',
      zIndex: '20',
      display: 'flex',
      flexWrap: 'wrap',
      gap: '6px',
      alignItems: 'center',
    },
    '.cm-panel.cm-search input, .cm-panel.cm-search button, .cm-panel.cm-search label': {
      fontSize: '12px',
      fontFamily: "'Inter', system-ui, sans-serif",
    },
    '.cm-panel.cm-search input': {
      flex: '1 1 120px',
      backgroundColor: 'rgba(255,255,255,0.05)',
      border: '1px solid rgba(255,255,255,0.14)',
      borderRadius: '10px',
      color: '#f5f5f5',
      padding: '8px 10px',
      outline: 'none',
    },
    '.cm-panel.cm-search button': {
      backgroundColor: 'rgba(255,255,255,0.06)',
      border: '1px solid rgba(255,255,255,0.14)',
      borderRadius: '10px',
      color: '#f5f5f5',
      padding: '8px 10px',
    },
    '.cm-panel.cm-search button[name=close]': {
      border: 'none',
      backgroundColor: 'transparent',
      fontSize: '18px',
    },
    '.cm-tooltip': {
      backgroundColor: '#080808',
      border: '1px solid rgba(255,255,255,0.16)',
      borderRadius: '12px',
      color: '#f5f5f5',
      boxShadow: '0 0 30px rgba(0,0,0,0.8)',
    },
    '.cm-tooltip-autocomplete ul li[aria-selected]': {
      backgroundColor: 'rgba(234,246,255,0.16)',
      color: '#ffffff',
    },
    '.cm-completionLabel': { fontFamily: "'JetBrains Mono', monospace" },
    '.cm-completionDetail': { color: 'rgba(245,245,245,0.45)', fontStyle: 'normal' },
    '.cm-lintRange-error': {
      backgroundImage: 'none',
      borderBottom: '2px solid #eaf6ff',
      paddingBottom: '1px',
    },
    '.cm-lintRange-warning': {
      backgroundImage: 'none',
      borderBottom: '1px dashed rgba(234,246,255,0.7)',
    },
    '.cm-lintRange-info': {
      backgroundImage: 'none',
      borderBottom: '1px dotted rgba(234,246,255,0.4)',
    },
    '.cm-diagnostic': {
      borderLeft: '2px solid rgba(234,246,255,0.7)',
      paddingLeft: '10px',
      fontFamily: "'Inter', system-ui, sans-serif",
    },
    '.cm-diagnostic-error': { borderLeftColor: '#ffffff' },
    '.cm-diagnostic-warning': { borderLeftColor: 'rgba(234,246,255,0.6)' },
    '.cm-diagnostic-info': { borderLeftColor: 'rgba(234,246,255,0.35)' },
    '.cm-gutter-lint': { width: '10px' },
    '.cm-gutter-lint .cm-gutterElement': { padding: '0' },
    '.cm-lint-marker-error': { content: '""', background: '#ffffff', width: '5px', height: '5px', borderRadius: '3px' },
    '.cm-lint-marker-warning': { content: '""', background: 'rgba(234,246,255,0.55)', width: '5px', height: '5px', borderRadius: '3px' },
    '.cm-tooltip-lint': { maxWidth: '92vw' },
    '.cm-selectionMatch': { backgroundColor: 'rgba(234,246,255,0.1)' },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier, tags.controlKeyword, tags.operatorKeyword], color: '#ffffff', fontWeight: '600' },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: '#d9e8ff' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: '#eaf6ff' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: 'rgba(245,245,245,0.38)', fontStyle: 'italic' },
  { tag: [tags.variableName, tags.definition(tags.variableName)], color: '#f5f5f5' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: '#eaf6ff' },
  { tag: [tags.typeName, tags.className, tags.namespace], color: '#d9e8ff' },
  { tag: [tags.propertyName, tags.attributeName], color: '#e8f2ff' },
  { tag: [tags.operator, tags.punctuation, tags.separator, tags.bracket], color: 'rgba(245,245,245,0.72)' },
  { tag: [tags.tagName, tags.angleBracket], color: '#eaf6ff' },
  { tag: [tags.heading, tags.heading1, tags.heading2, tags.heading3], color: '#ffffff', fontWeight: '700' },
  { tag: [tags.emphasis], fontStyle: 'italic', color: '#eaf6ff' },
  { tag: [tags.strong], fontWeight: '700', color: '#ffffff' },
  { tag: [tags.link, tags.url], color: '#b8d9ff', textDecoration: 'underline' },
  { tag: [tags.quote], color: 'rgba(245,245,245,0.6)', fontStyle: 'italic' },
  { tag: [tags.meta, tags.processingInstruction], color: 'rgba(234,246,255,0.55)' },
  { tag: [tags.invalid], color: '#ffffff', textDecoration: 'underline wavy rgba(234,246,255,0.8)' },
]);

function keywordOptions(language) {
  const words = (KEYWORDS[language] || '').split(/\s+/).filter(Boolean);
  const options = words.map((word) => ({ label: word, type: 'keyword' }));
  const snippets = SNIPPETS[language] || SNIPPETS.javascript;
  for (const [label, template] of snippets) {
    options.push(snippetCompletion(template, { label, type: 'keyword', detail: 'сниппет' }));
  }
  return options;
}

function completionSource(context) {
  const word = context.matchBefore(/[\w$]*/);
  if (!word || (word.from === word.to && !context.explicit)) return null;
  return { from: word.from, options: keywordOptions(currentLanguage), validFor: /^[\w$]*$/ };
}

const languageConf = new Compartment();
const readOnlyConf = new Compartment();
let view = null;
let currentLanguage = 'text';
let suppressChange = false;
let changeTimer = null;
let lintTimer = null;
let lastDiagnostics = [];
let fontSize = 13;

function buildExtensions() {
  return [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    foldGutter({ openText: '−', closedText: '+' }),
    drawSelection(),
    dropCursor(),
    EditorState.allowMultipleSelections.of(true),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    rectangularSelection(),
    crosshairCursor(),
    highlightActiveLine(),
    highlightSelectionMatches(),
    search({ top: false }),
    autocompletion({ override: [completionSource], activateOnTyping: true, maxRenderedOptions: 12 }),
    lintGutter(),
    linter(validateDocument, { delay: 650 }),
    languageConf.of(languageExtension(currentLanguage)),
    readOnlyConf.of(EditorState.readOnly.of(false)),
    keymap.of([
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...searchKeymap,
      ...historyKeymap,
      ...foldKeymap,
      ...completionKeymap,
      indentWithTab,
    ]),
    theme,
    syntaxHighlighting(highlight),
    EditorView.lineWrapping,
    EditorView.updateListener.of((update) => {
      if (update.docChanged && !suppressChange) {
        if (changeTimer) clearTimeout(changeTimer);
        changeTimer = setTimeout(() => {
          post('change', { content: update.state.doc.toString(), lines: update.state.doc.lines });
        }, 320);
      }
      if (update.selectionSet || update.docChanged) {
        const head = update.state.selection.main.head;
        const line = update.state.doc.lineAt(head);
        post('cursor', {
          line: line.number,
          col: head - line.from + 1,
          lines: update.state.doc.lines,
          selected: update.state.sliceDoc(
            update.state.selection.main.from,
            update.state.selection.main.to,
          ).length,
        });
      }
      if (update.docChanged) {
        if (lintTimer) clearTimeout(lintTimer);
        lintTimer = setTimeout(() => {
          postOutline();
          if (view) {
            const diagnostics = validateDocument(view);
            post('diagnostics', {
              diagnostics,
              count: diagnostics.length,
              status: 'Базовая проверка',
            });
          }
        }, 850);
      }
    }),
    EditorView.contentAttributes.of({ 'aria-label': 'Редактор кода', spellcheck: 'false' }),
  ];
}

function makeState(doc) {
  return EditorState.create({ doc, extensions: buildExtensions() });
}

function lineNumberAt(doc, position) {
  try {
    return doc.lineAt(Math.max(0, Math.min(position, doc.length))).number;
  } catch {
    return 1;
  }
}

function bracketDiagnostics(docText, offset) {
  const diagnostics = [];
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  let inString = null;
  let inLineComment = false;
  let inBlockComment = false;
  for (let i = 0; i < docText.length; i += 1) {
    const char = docText[i];
    const next = docText[i + 1];
    if (inLineComment) {
      if (char === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (char === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }
    if (inString) {
      if (char === '\\') {
        i += 1;
      } else if (char === inString) {
        inString = null;
      }
      continue;
    }
    if (char === '/' && next === '/') {
      inLineComment = true;
      i += 1;
      continue;
    }
    if (char === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      inString = char;
      continue;
    }
    if ('([{'.includes(char)) {
      stack.push({ char, pos: i });
    } else if (')]}'.includes(char)) {
      const expected = pairs[char];
      const top = stack.pop();
      if (!top || top.char !== expected) {
        diagnostics.push({
          from: offset + i,
          to: offset + i + 1,
          severity: 'error',
          message: `Лишняя или несогласованная скобка «${char}»`,
        });
      }
    }
  }
  for (const item of stack.slice(-4)) {
    diagnostics.push({
      from: offset + item.pos,
      to: offset + item.pos + 1,
      severity: 'error',
      message: `Не закрыта скобка «${item.char}»`,
    });
  }
  return diagnostics;
}

function validateDocument(editorView) {
  const doc = editorView.state.doc;
  const text = doc.toString();
  const diagnostics = [];

  if (currentLanguage === 'json') {
    if (text.trim()) {
      try {
        JSON.parse(text);
      } catch (error) {
        const message = String(error && error.message ? error.message : error);
        const posMatch = message.match(/position\s+(\d+)/i);
        let position = posMatch ? Number(posMatch[1]) : 0;
        if (!posMatch) {
          const lineMatch = message.match(/line\s+(\d+)/i);
          if (lineMatch) {
            const line = Math.min(doc.lines, Number(lineMatch[1]));
            position = doc.line(line).from;
          }
        }
        position = Math.max(0, Math.min(position, text.length));
        diagnostics.push({
          from: position,
          to: Math.min(text.length, position + 1),
          severity: 'error',
          message: `JSON: ${message.replace(/^JSON\.parse:\s*/i, '')}`,
        });
      }
    }
    return diagnostics;
  }

  if (['javascript', 'jsx', 'typescript', 'tsx', 'python', 'css', 'scss', 'sql', 'java', 'kotlin', 'swift', 'dart', 'go', 'rust', 'php', 'c', 'cpp', 'csharp'].includes(currentLanguage)) {
    diagnostics.push(...bracketDiagnostics(text, 0));
  }

  if (['javascript', 'jsx', 'typescript', 'tsx'].includes(currentLanguage)) {
    const lines = text.split('\n');
    let offset = 0;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (/=\s*;\s*$/.test(line)) {
        const pos = offset + line.indexOf(';');
        diagnostics.push({
          from: pos,
          to: pos + 1,
          severity: 'error',
          message: 'Пропущено значение после «=».',
        });
      }
      if (/\bfunction\s+[A-Za-z_$][\w$]*\s*\([^)]*$/.test(line)) {
        diagnostics.push({
          from: offset,
          to: offset + line.length,
          severity: 'warning',
          message: 'Похоже, не закрыты параметры функции.',
        });
      }
      if (/\b(const|let|var)\s+[A-Za-z_$][\w$]*\s*$/.test(line) && !/[=;:,]$/.test(line.trim())) {
        diagnostics.push({
          from: offset,
          to: offset + line.length,
          severity: 'warning',
          message: 'Объявление переменной без значения и точки с запятой.',
        });
      }
      offset += line.length + 1;
    }
  }

  if (currentLanguage === 'python') {
    const lines = text.split('\n');
    let offset = 0;
    let sawTabs = false;
    let sawSpaces = false;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (/^\t+/.test(line)) sawTabs = true;
      if (/^ +\S/.test(line)) sawSpaces = true;
      if (/^\s*(def|class|if|elif|else|for|while|try|except|finally|with)\b[^#]*[^:]\s*$/.test(line)) {
        diagnostics.push({
          from: offset,
          to: offset + line.length,
          severity: 'warning',
          message: 'Возможно, пропущено двоеточие в конце строки.',
        });
      }
      offset += line.length + 1;
    }
    if (sawTabs && sawSpaces) {
      diagnostics.push({
        from: 0,
        to: Math.min(1, text.length),
        severity: 'warning',
        message: 'Смешаны табы и пробелы в отступах.',
      });
    }
  }

  if (currentLanguage === 'html') {
    const tagRegex = /<\/?([a-zA-Z][\w:-]*)([^>]*)>/g;
    const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr', '!doctype']);
    const stack = [];
    let match;
    while ((match = tagRegex.exec(text))) {
      const full = match[0];
      const name = match[1].toLowerCase();
      if (voidTags.has(name) || full.endsWith('/>') || full.startsWith('<!')) continue;
      if (full.startsWith('</')) {
        const top = stack.pop();
        if (!top || top.name !== name) {
          diagnostics.push({
            from: match.index,
            to: match.index + full.length,
            severity: 'error',
            message: `Закрывающий тег </${name}> не совпадает с ${top ? `<${top.name}>` : 'отсутствующим тегом'}.`,
          });
          if (top) stack.push(top);
        }
      } else {
        stack.push({ name, index: match.index, full });
      }
    }
    for (const item of stack.slice(-4)) {
      diagnostics.push({
        from: item.index,
        to: item.index + item.full.length,
        severity: 'warning',
        message: `Тег <${item.name}> не закрыт.`,
      });
    }
  }

  if (currentLanguage === 'yaml') {
    const lines = text.split('\n');
    let offset = 0;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (/^\t+/.test(line)) {
        diagnostics.push({
          from: offset,
          to: offset + line.length,
          severity: 'warning',
          message: 'YAML не поддерживает табы в отступах.',
        });
      }
      offset += line.length + 1;
    }
  }

  if (currentLanguage === 'markdown') {
    const fences = (text.match(/^```/gm) || []).length;
    if (fences % 2 === 1) {
      const index = text.lastIndexOf('```');
      diagnostics.push({
        from: Math.max(0, index),
        to: Math.min(text.length, index + 3),
        severity: 'warning',
        message: 'Блок кода не закрыт.',
      });
    }
  }

  lastDiagnostics = diagnostics;
  return diagnostics;
}

function postOutline() {
  const text = view ? view.state.doc.toString() : '';
  const items = [];
  if (currentLanguage === 'markdown') {
    const lines = text.split('\n');
    lines.forEach((line, index) => {
      const match = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
      if (match) {
        items.push({ level: match[1].length, text: match[2], line: index + 1 });
      }
    });
  } else if (['javascript', 'typescript', 'jsx', 'tsx', 'python', 'swift', 'kotlin', 'java', 'dart', 'go', 'rust'].includes(currentLanguage)) {
    const lines = text.split('\n');
    lines.forEach((line, index) => {
      const trimmed = line.trim();
      let match = trimmed.match(/^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/);
      if (!match) match = trimmed.match(/^(?:export\s+)?(?:default\s+)?class\s+([A-Za-z_$][\w$]*)/);
      if (!match) match = trimmed.match(/^(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/);
      if (!match) match = trimmed.match(/^(?:export\s+)?interface\s+([A-Za-z_$][\w$]*)/);
      if (!match) match = trimmed.match(/^def\s+([A-Za-z_]\w*)/);
      if (!match) match = trimmed.match(/^class\s+([A-Za-z_]\w*)/);
      if (!match) match = trimmed.match(/^(?:fun|struct|enum|protocol|extension|object)\s+([A-Za-z_]\w*)/);
      if (!match) match = trimmed.match(/^(?:public\s+|private\s+|internal\s+)?(?:static\s+)?(?:final\s+)?(?:class|interface|fun|func)\s+([A-Za-z_]\w*)/);
      if (match) {
        items.push({ level: 1, text: match[1], line: index + 1 });
      }
    });
  }
  post('outline', { items: items.slice(0, 200) });
}

function updateDiagnosticStatus() {
  post('diagnostics', {
    diagnostics: lastDiagnostics,
    count: lastDiagnostics.length,
    status: 'Базовая проверка',
  });
}

function init(config) {
  const container = document.getElementById('app');
  if (view) {
    view.destroy();
    view = null;
  }
  currentLanguage = config.language || 'text';
  fontSize = config.fontSize || 13;
  document.documentElement.style.setProperty('--editor-font-size', `${fontSize}px`);
  suppressChange = true;
  view = new EditorView({
    state: makeState(config.content || ''),
    parent: container,
  });
  suppressChange = false;
  view.dispatch({
    selection: { anchor: Math.min(config.cursor || 0, view.state.doc.length) },
  });
  view.focus();
  setTimeout(() => {
    post('ready', { lines: view.state.doc.lines, language: currentLanguage });
    postOutline();
    const diagnostics = validateDocument(view);
    post('diagnostics', { diagnostics, count: diagnostics.length, status: 'Базовая проверка' });
  }, 60);
}

function setContent(content, resetHistory) {
  if (!view) return;
  suppressChange = true;
  if (resetHistory) {
    const language = currentLanguage;
    view.setState(makeState(content));
    currentLanguage = language;
  } else {
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: content },
      annotations: Transaction.addToHistory.of(false),
    });
  }
  suppressChange = false;
  post('change', { content, lines: view.state.doc.lines });
  postOutline();
  updateDiagnosticStatus();
}

function setLanguage(language) {
  if (!view) return;
  currentLanguage = language;
  view.dispatch({ effects: languageConf.reconfigure(languageExtension(language)) });
  postOutline();
  updateDiagnosticStatus();
}

function setReadOnly(value) {
  if (!view) return;
  view.dispatch({
    effects: readOnlyConf.reconfigure([
      EditorState.readOnly.of(Boolean(value)),
      EditorView.editable.of(!value),
    ]),
  });
}

function insertSnippet(template) {
  if (!view) return;
  try {
    const command = snippet(template);
    if (!command(view)) {
      throw new Error('snippet failed');
    }
  } catch {
    const plain = template
      .replace(/\$\{\d+:([^}]*)\}/g, '$1')
      .replace(/\$\d/g, '');
    view.dispatch(view.state.replaceSelection(plain));
  }
  view.focus();
}

function runCommand(name) {
  if (!view) return false;
  let ok = false;
  switch (name) {
    case 'undo':
      ok = undo(view);
      break;
    case 'redo':
      ok = redo(view);
      break;
    case 'search':
      openSearchPanel(view);
      ok = true;
      break;
    case 'fold-all':
      ok = foldAll(view);
      break;
    case 'unfold-all':
      ok = unfoldAll(view);
      break;
    case 'autocomplete':
      startCompletion(view);
      ok = true;
      break;
    case 'focus':
      view.focus();
      ok = true;
      break;
    case 'blur':
      view.contentDOM.blur();
      ok = true;
      break;
    case 'clear-diagnostics':
      lastDiagnostics = [];
      updateDiagnosticStatus();
      ok = true;
      break;
    default:
      ok = false;
  }
  return ok;
}

function getContent() {
  return view ? view.state.doc.toString() : '';
}

function getOutline() {
  const text = getContent();
  const items = [];
  if (currentLanguage === 'markdown') {
    text.split('\n').forEach((line, index) => {
      const match = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
      if (match) items.push({ level: match[1].length, text: match[2], line: index + 1 });
    });
  }
  return items;
}

function scrollToLine(lineNumber) {
  if (!view) return;
  const line = Math.max(1, Math.min(lineNumber, view.state.doc.lines));
  const pos = view.state.doc.line(line).from;
  view.dispatch({
    selection: { anchor: pos },
    effects: EditorView.scrollIntoView(pos, { y: 'center' }),
  });
  view.focus();
}

window.NebulaEditor = {
  init,
  setContent,
  setLanguage,
  setReadOnly,
  insertSnippet,
  runCommand,
  getContent,
  getOutline,
  scrollToLine,
  validate: () => {
    if (!view) return [];
    const diagnostics = validateDocument(view);
    updateDiagnosticStatus();
    return diagnostics;
  },
};

post('bridge-ready', {});
