import { BrainFile } from '@/types';

const BASE_STYLE = `
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  html, body { margin: 0; min-height: 100%; background: #000; color: #f5f5f5; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", system-ui, sans-serif;
    line-height: 1.6;
    -webkit-text-size-adjust: 100%;
  }
  a { color: #d9e8ff; }
  img { max-width: 100%; height: auto; }
  .nebula-console {
    position: fixed; left: 8px; right: 8px; bottom: 8px;
    max-height: 32vh; overflow: auto; z-index: 99999;
    background: rgba(5,5,5,0.96); border: 1px solid rgba(255,255,255,0.18);
    border-radius: 12px; padding: 8px 10px;
    font: 11px/1.5 "JetBrains Mono", ui-monospace, monospace;
    color: #f5f5f5; white-space: pre-wrap;
    box-shadow: 0 0 30px rgba(0,0,0,0.8);
  }
  .nebula-console:empty { display: none; }
  .nebula-console .err { color: #eaf6ff; border-left: 2px solid #fff; padding-left: 6px; }
  .nebula-console .log { color: rgba(245,245,245,0.72); }
`;

const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; media-src data: blob:;">`;

function consoleScript(): string {
  return `<script>
  (function () {
    var box = document.createElement('div');
    box.className = 'nebula-console';
    document.body.appendChild(box);
    function add(text, cls) {
      var line = document.createElement('div');
      line.className = cls;
      line.textContent = text;
      box.appendChild(line);
      box.scrollTop = box.scrollHeight;
    }
    var originalLog = console.log;
    console.log = function () {
      var parts = Array.prototype.slice.call(arguments).map(function (value) {
        try { return typeof value === 'object' ? JSON.stringify(value) : String(value); }
        catch (error) { return String(value); }
      });
      originalLog.apply(console, arguments);
      add(parts.join(' '), 'log');
    };
    console.error = function () {
      var parts = Array.prototype.slice.call(arguments).map(function (value) {
        try { return typeof value === 'object' ? JSON.stringify(value) : String(value); }
        catch (error) { return String(value); }
      });
      add(parts.join(' '), 'err');
    };
    window.addEventListener('error', function (event) {
      add((event.message || 'Ошибка') + (event.lineno ? ' · строка ' + event.lineno : ''), 'err');
    });
    window.addEventListener('unhandledrejection', function (event) {
      add('Promise: ' + String(event.reason), 'err');
    });
  })();
  </script>`;
}

function inlineProjectAssets(html: string, projectFiles: BrainFile[]): string {
  let result = html;
  const cssFiles = projectFiles.filter((file) => ['css', 'scss'].includes(file.extension));
  const jsFiles = projectFiles.filter((file) => ['js', 'mjs', 'cjs'].includes(file.extension));

  result = result.replace(
    /<link[^>]+href=["']([^"']+\.css)["'][^>]*>/gi,
    (match, href: string) => {
      const name = href.split('/').pop()?.toLowerCase();
      const found = cssFiles.find((file) => file.name.toLowerCase() === name);
      return found ? `<style data-source="${found.name}">\n${found.content}\n</style>` : match;
    },
  );

  result = result.replace(
    /<script[^>]+src=["']([^"']+\.m?js)["'][^>]*>\s*<\/script>/gi,
    (match, src: string) => {
      const name = src.split('/').pop()?.toLowerCase();
      const found = jsFiles.find((file) => file.name.toLowerCase() === name);
      return found ? `<script data-source="${found.name}">\n${found.content}\n</script>` : match;
    },
  );

  return result;
}

export function buildPreviewHtml(file: BrainFile, projectFiles: BrainFile[]): string {
  const extension = file.extension.toLowerCase();

  if (extension === 'html' || extension === 'htm') {
    const html = inlineProjectAssets(file.content, projectFiles);
    if (/<html[\s>]/i.test(html)) {
      return html.replace(/<head[^>]*>/i, (match) => `${match}${CSP}<style>${BASE_STYLE}</style>`)
        .replace(/<\/body>/i, `${consoleScript()}</body>`);
    }
    return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${BASE_STYLE}</style>${CSP}</head><body>${html}${consoleScript()}</body></html>`;
  }

  if (extension === 'css' || extension === 'scss') {
    return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${BASE_STYLE}</style><style>${file.content}</style></head>
    <body style="padding:20px">
      <div class="demo-card">
        <p class="eyebrow">NEBULA PREVIEW</p>
        <h1>Заголовок</h1>
        <p>Пример абзаца для проверки типографики и отступов. <a href="#">Ссылка</a> и <code>код</code>.</p>
        <button>Кнопка</button>
        <div class="row"><span>Метка</span><span>Значение</span></div>
      </div>
    </body></html>`;
  }

  if (extension === 'svg') {
    return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${BASE_STYLE} body{display:grid;place-items:center;min-height:100vh} svg{max-width:92vw;max-height:80vh}</style>${CSP}</head><body>${file.content}</body></html>`;
  }

  if (extension === 'jsx' || extension === 'tsx' || extension === 'ts') {
    return buildMessageHtml(
      'Нужна сборка',
      `Для React/JSX/TypeScript-файлов требуется транспиляция и сборщик. NEBULA BRAIN не запускает dev-сервер внутри телефона.`,
      'Используйте предпросмотр HTML/CSS/JS или откройте проект в Expo на компьютере.',
    );
  }

  if (extension === 'js' || extension === 'mjs' || extension === 'cjs') {
    if (/<[A-Z][A-Za-z0-9]*[\s/>]/.test(file.content) || /\bimport\s+React\b/.test(file.content)) {
      return buildMessageHtml(
        'Похоже на JSX',
        'В файле найдены JSX-конструкции. Для запуска нужна сборка React.',
        'Чистый JavaScript можно запустить в предпросмотре без сборки.',
      );
    }
    return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${BASE_STYLE} body{padding:20px} .stage{min-height:60vh;display:grid;place-items:center;text-align:center} h1{font-size:20px;font-weight:600;letter-spacing:-0.4px} p{color:rgba(245,245,245,0.5);font-size:13px}</style>${CSP}</head>
    <body>
      <div class="stage"><div><h1>JavaScript · ${file.name}</h1><p>Результат и консоль ниже</p></div></div>
      ${consoleScript()}
      <script>
        try {
          (function(){ ${file.content} })();
        } catch (error) {
          console.error(error && error.message ? error.message : String(error));
        }
      </script>
    </body></html>`;
  }

  if (extension === 'md' || extension === 'mdx') {
    return buildMarkdownHtml(file.content, file.name);
  }

  return buildMessageHtml(
    'Предпросмотр недоступен',
    `Формат .${extension} не исполняется в браузере.`,
    'Откройте файл в редакторе или используйте экспорт.',
  );
}

export function buildMessageHtml(title: string, description: string, hint: string): string {
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${BASE_STYLE}
    body{display:grid;place-items:center;min-height:100vh;padding:28px;text-align:center}
    .orb{width:74px;height:74px;border-radius:50%;border:1px solid rgba(234,246,255,0.35);display:grid;place-items:center;margin:0 auto 20px;box-shadow:0 0 40px rgba(234,246,255,0.12);font-size:24px;color:#eaf6ff}
    h1{font-size:21px;letter-spacing:-0.4px;margin:0 0 10px;font-weight:600}
    p{color:rgba(245,245,245,0.6);font-size:13px;max-width:340px;margin:0 auto 8px;line-height:1.6}
    small{color:rgba(245,245,245,0.35);font-size:11px;display:block;margin-top:14px;max-width:320px}
  </style></head><body><div><div class="orb">◌</div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p><small>${escapeHtml(hint)}</small></div></body></html>`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inlineMarkdown(text: string): string {
  let result = escapeHtml(text);
  result = result.replace(/`([^`]+)`/g, '<code>$1</code>');
  result = result.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  result = result.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  result = result.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  result = result.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  result = result.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
    '<a href="$2" target="_blank" rel="noreferrer">$1</a>',
  );
  result = result.replace(/(^|\s)#([\wа-яА-Я-]+)/g, '$1<span class="tag">#$2</span>');
  return result;
}

export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const output: string[] = [];
  let inCode = false;
  let codeLang = '';
  let codeBuffer: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let inTable = false;
  let tableHeader = false;

  const closeList = () => {
    if (listType) {
      output.push(`</${listType}>`);
      listType = null;
    }
  };

  const closeTable = () => {
    if (inTable) {
      output.push('</tbody></table>');
      inTable = false;
      tableHeader = false;
    }
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (line.trim().startsWith('```')) {
      if (inCode) {
        output.push(
          `<pre><code data-lang="${escapeHtml(codeLang)}">${escapeHtml(codeBuffer.join('\n'))}</code></pre>`,
        );
        inCode = false;
        codeBuffer = [];
        codeLang = '';
      } else {
        closeList();
        closeTable();
        inCode = true;
        codeLang = line.trim().slice(3).trim();
      }
      continue;
    }

    if (inCode) {
      codeBuffer.push(line);
      continue;
    }

    if (!line.trim()) {
      closeList();
      closeTable();
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      closeList();
      closeTable();
      const level = heading[1].length;
      output.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }

    if (/^\s*([-*_])\s*\1\s*\1[\s\S]*$/.test(line)) {
      closeList();
      closeTable();
      output.push('<hr />');
      continue;
    }

    if (/^>\s?/.test(line)) {
      closeList();
      closeTable();
      output.push(`<blockquote>${inlineMarkdown(line.replace(/^>\s?/, ''))}</blockquote>`);
      continue;
    }

    const task = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/);
    if (task) {
      if (listType !== 'ul') {
        closeList();
        listType = 'ul';
        output.push('<ul class="tasks">');
      }
      output.push(
        `<li><span class="checkbox">${task[1].toLowerCase() === 'x' ? '✓' : ''}</span>${inlineMarkdown(task[2])}</li>`,
      );
      continue;
    }

    const bullet = line.match(/^\s*[-*+]\s+(.*)$/);
    if (bullet) {
      if (listType !== 'ul') {
        closeList();
        listType = 'ul';
        output.push('<ul>');
      }
      output.push(`<li>${inlineMarkdown(bullet[1])}</li>`);
      continue;
    }

    const ordered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ordered) {
      if (listType !== 'ol') {
        closeList();
        listType = 'ol';
        output.push('<ol>');
      }
      output.push(`<li>${inlineMarkdown(ordered[1])}</li>`);
      continue;
    }

    if (line.includes('|') && index + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[index + 1])) {
      closeList();
      closeTable();
      const cells = line.split('|').map((cell) => cell.trim()).filter(Boolean);
      output.push('<table><thead><tr>');
      cells.forEach((cell) => output.push(`<th>${inlineMarkdown(cell)}</th>`));
      output.push('</tr></thead><tbody>');
      inTable = true;
      tableHeader = true;
      index += 1;
      continue;
    }

    if (inTable && tableHeader && line.includes('|')) {
      const cells = line.split('|').map((cell) => cell.trim()).filter(Boolean);
      output.push('<tr>');
      cells.forEach((cell) => output.push(`<td>${inlineMarkdown(cell)}</td>`));
      output.push('</tr>');
      continue;
    }

    closeList();
    closeTable();
    output.push(`<p>${inlineMarkdown(line)}</p>`);
  }

  if (inCode) {
    output.push(`<pre><code>${escapeHtml(codeBuffer.join('\n'))}</code></pre>`);
  }
  closeList();
  closeTable();
  return output.join('\n');
}

export function buildMarkdownHtml(markdown: string, title = 'Markdown'): string {
  const body = markdownToHtml(markdown);
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${BASE_STYLE}
    body { padding: 24px 20px 80px; font-size: 14px; }
    .doc { max-width: 720px; margin: 0 auto; }
    .doc-title { font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: rgba(234,246,255,0.45); margin-bottom: 18px; }
    h1,h2,h3,h4,h5,h6 { color: #fff; letter-spacing: -0.5px; line-height: 1.25; margin: 1.4em 0 0.5em; }
    h1 { font-size: 30px; margin-top: 0; }
    h2 { font-size: 22px; border-bottom: 1px solid rgba(255,255,255,0.09); padding-bottom: 6px; }
    h3 { font-size: 17px; }
    p { color: rgba(245,245,245,0.78); margin: 0.6em 0; }
    strong { color: #fff; }
    em { color: #eaf6ff; }
    a { color: #b8d9ff; text-decoration: none; border-bottom: 1px solid rgba(184,217,255,0.35); }
    code { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 0.86em; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.08); border-radius: 5px; padding: 1px 5px; color: #eaf6ff; }
    pre { background: #070707; border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 14px; overflow-x: auto; margin: 1em 0; }
    pre code { background: none; border: none; padding: 0; font-size: 12px; line-height: 1.65; color: #e8f2ff; }
    blockquote { margin: 1em 0; padding: 4px 0 4px 14px; border-left: 1px solid rgba(234,246,255,0.5); color: rgba(245,245,245,0.6); font-style: italic; }
    ul, ol { padding-left: 20px; color: rgba(245,245,245,0.78); }
    li { margin: 4px 0; }
    ul.tasks { list-style: none; padding-left: 2px; }
    ul.tasks li { display: flex; gap: 8px; align-items: flex-start; }
    .checkbox { width: 14px; height: 14px; border: 1px solid rgba(255,255,255,0.4); border-radius: 4px; display: inline-grid; place-items: center; font-size: 10px; color: #fff; margin-top: 4px; flex: 0 0 auto; }
    hr { border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 1.6em 0; }
    table { width: 100%; border-collapse: collapse; margin: 1em 0; font-size: 12.5px; }
    th, td { border: 1px solid rgba(255,255,255,0.1); padding: 7px 9px; text-align: left; }
    th { background: rgba(255,255,255,0.05); color: #fff; font-weight: 600; }
    td { color: rgba(245,245,245,0.72); }
    .tag { color: #d9e8ff; }
    del { color: rgba(245,245,245,0.4); }
  </style></head><body><div class="doc"><div class="doc-title">NEBULA · ${escapeHtml(title)}</div>${body}</div></body></html>`;
}
