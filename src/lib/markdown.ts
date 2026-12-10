import { Marked, type Tokens } from 'marked'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import csharp from 'highlight.js/lib/languages/csharp'
import sql from 'highlight.js/lib/languages/sql'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import json from 'highlight.js/lib/languages/json'
import bash from 'highlight.js/lib/languages/bash'
import plaintext from 'highlight.js/lib/languages/plaintext'
import http from 'highlight.js/lib/languages/http'
import python from 'highlight.js/lib/languages/python'
import swift from 'highlight.js/lib/languages/swift'
import yaml from 'highlight.js/lib/languages/yaml'
import dockerfile from 'highlight.js/lib/languages/dockerfile'
import powershell from 'highlight.js/lib/languages/powershell'

hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('csharp', csharp)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('css', css)
hljs.registerLanguage('json', json)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('plaintext', plaintext)
hljs.registerLanguage('http', http)
hljs.registerLanguage('python', python)
hljs.registerLanguage('swift', swift)
hljs.registerLanguage('yaml', yaml)
hljs.registerLanguage('dockerfile', dockerfile)
hljs.registerLanguage('powershell', powershell)
hljs.registerAliases(['py'], { languageName: 'python' })
hljs.registerAliases(['js', 'vue-js'], { languageName: 'javascript' })
hljs.registerAliases(['ts'], { languageName: 'typescript' })
hljs.registerAliases(['cs', 'c#'], { languageName: 'csharp' })
hljs.registerAliases(['html', 'vue', 'razor', 'cshtml'], { languageName: 'xml' })
hljs.registerAliases(['tsql', 'pgsql', 'postgres', 'postgresql', 'mssql'], { languageName: 'sql' })
hljs.registerAliases(['sh', 'shell', 'zsh'], { languageName: 'bash' })
hljs.registerAliases(['text', 'txt'], { languageName: 'plaintext' })

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function highlight(code: string, lang?: string): string {
  const language = lang && hljs.getLanguage(lang) ? lang : undefined
  return language ? hljs.highlight(code, { language }).value : escapeHtml(code)
}

/** Turn HTML-escaped text (e.g. `view&#39;s`) back into plain text (`view's`). */
export function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

export function slugify(s: string): string {
  return decodeEntities(s.replace(/<[^>]+>/g, ''))
    .toLowerCase()
    .replace(/[^a-z0-9#\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

export interface TocEntry {
  id: string
  text: string
  depth: number
}

// Code blocks in these languages that appear one after another (e.g. the same
// solution in JavaScript, Python, Swift and C#) are shown as tabs.
const TAB_LANGS: Record<string, string> = {
  js: 'javascript', javascript: 'javascript',
  ts: 'typescript', typescript: 'typescript',
  py: 'python', python: 'python',
  swift: 'swift',
  cs: 'csharp', csharp: 'csharp', 'c#': 'csharp',
}
export const TAB_LABELS: Record<string, string> = {
  javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python', swift: 'Swift', csharp: 'C#',
}

function groupCodeTabs(run: string): string {
  const blocks = run.match(/<pre class="code" data-lang="[^"]*">(?:(?!<\/pre>)[\s\S])*<\/pre>/g) ?? []
  const langs = blocks.map((b) => b.match(/data-lang="([^"]*)"/)?.[1] ?? '')
  // Only group runs where every block is a different, known language.
  if (langs.some((l) => !l) || new Set(langs).size !== langs.length) return run
  const buttons = langs
    .map((l, i) => `<button type="button" class="code-tab${i === 0 ? ' active' : ''}" data-lang="${l}">${TAB_LABELS[l]}</button>`)
    .join('')
  const panes = blocks.map((b, i) => (i === 0 ? b.replace('<pre class="code"', '<pre class="code active"') : b)).join('')
  return `<div class="code-tabs"><div class="code-tab-bar" role="tablist">${buttons}</div>${panes}</div>\n`
}

/** Render a full markdown note. Returns HTML plus a table of contents (h2/h3). */
export function renderNote(md: string): { html: string; toc: TocEntry[] } {
  const toc: TocEntry[] = []
  const used = new Map<string, number>()
  const marked = new Marked({
    gfm: true,
    renderer: {
      // Show raw HTML as text so "<div>" in prose is visible rather than swallowed.
      html({ text }) {
        return escapeHtml(text)
      },
      heading(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, { tokens, depth }) {
        const inner = this.parser.parseInline(tokens)
        let id = slugify(inner) || 'section'
        const n = used.get(id) ?? 0
        used.set(id, n + 1)
        if (n) id = `${id}-${n}`
        if (depth === 2 || depth === 3) toc.push({ id, text: decodeEntities(inner.replace(/<[^>]+>/g, '')), depth })
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}">#</a>${inner}</h${depth}>\n`
      },
      code({ text, lang }) {
        const l = (lang ?? '').trim().split(/\s+/)[0] ?? ''
        const key = TAB_LANGS[l.toLowerCase()] ?? ''
        return `<pre class="code" data-lang="${key}"><span class="code-lang">${escapeHtml(l)}</span><code class="hljs">${highlight(text, l)}</code></pre>\n`
      },
      blockquote(this: { parser: { parse: (t: Tokens.Generic[]) => string } }, { tokens }) {
        // Callouts: start a blockquote with **Tip:**, **Note:**, **Warning:** or **Gotcha:**
        const inner = this.parser.parse(tokens)
        const kind = inner.match(/^<p><strong>(Tip|Note|Warning|Gotcha|Remember|Interview)/i)?.[1]?.toLowerCase()
        return `<blockquote class="callout ${kind ? `callout-${kind}` : ''}">${inner}</blockquote>\n`
      },
    },
  })
  const html = (marked.parse(md, { async: false }) as string)
    // Wrap tables so they scroll horizontally on small screens.
    .replace(/<table>/g, '<div class="table-wrap"><table>')
    .replace(/<\/table>/g, '</table></div>')
    // Runs of 2+ adjacent code blocks. (?!<\/pre>) stops a block from swallowing the next one.
    .replace(/(?:<pre class="code" data-lang="[^"]*">(?:(?!<\/pre>)[\s\S])*<\/pre>\s*){2,}/g, groupCodeTabs)
  return { html, toc }
}

const inlineMarked = new Marked({
  gfm: true,
  renderer: {
    html({ text }) {
      return escapeHtml(text)
    },
  },
})

/** Render a short inline string (quiz questions/answers) supporting `code`, **bold**, etc. */
export function renderInline(s: string): string {
  return inlineMarked.parseInline(s, { async: false }) as string
}
