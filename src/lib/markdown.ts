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

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;/g, '')
    .replace(/[^a-z0-9#\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

export interface TocEntry {
  id: string
  text: string
  depth: number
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
        if (depth === 2 || depth === 3) toc.push({ id, text: inner.replace(/<[^>]+>/g, ''), depth })
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}">#</a>${inner}</h${depth}>\n`
      },
      code({ text, lang }) {
        const l = (lang ?? '').trim().split(/\s+/)[0]
        return `<pre class="code"><span class="code-lang">${escapeHtml(l || '')}</span><code class="hljs">${highlight(text, l)}</code></pre>\n`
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
