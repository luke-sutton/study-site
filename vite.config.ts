import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

const contentDir = fileURLToPath(new URL('./content', import.meta.url))

/**
 * `virtual:content-index`: a small summary of the content, worked out at build time, so the app can list
 * topics, page titles and question/card counts without downloading every notes page, question and card.
 * The full text is loaded on demand (see src/lib/content.ts).
 */
function contentIndex(): Plugin {
  const id = 'virtual:content-index'
  const resolved = '\0' + id
  return {
    name: 'content-index',
    resolveId: (source) => (source === id ? resolved : undefined),
    load(loadId) {
      if (loadId !== resolved) return
      const notes: { topic: string; slug: string; order: number; title: string; path: string }[] = []
      for (const topic of readdirSync(join(contentDir, 'notes'))) {
        for (const file of readdirSync(join(contentDir, 'notes', topic)).filter((f) => f.endsWith('.md'))) {
          const full = join(contentDir, 'notes', topic, file)
          this.addWatchFile(full)
          const raw = readFileSync(full, 'utf8')
          const m = file.replace(/\.md$/, '').match(/^(\d+)[-_ ]?(.*)$/)
          const slug = (m ? m[2] : file.replace(/\.md$/, '')) || file
          const h1 = raw.match(/^#\s+(.+)$/m)
          // Titles are shown as plain text, so drop Markdown code backticks (e.g. "Scope, Closures & `this`")
          const title = (h1?.[1]?.trim() ?? slug.replace(/-/g, ' ')).replace(/`/g, '')
          notes.push({ topic, slug, order: m ? Number(m[1]) : 999, title, path: `/content/notes/${topic}/${file}` })
        }
      }
      notes.sort((a, b) => a.topic.localeCompare(b.topic) || a.order - b.order)

      // Questions: per topic, how many of each type at each difficulty ([easy, medium, hard])
      const questions: Record<string, { choice: number[]; text: number[] }> = {}
      for (const file of readdirSync(join(contentDir, 'questions')).filter((f) => f.endsWith('.json'))) {
        const full = join(contentDir, 'questions', file)
        this.addWatchFile(full)
        const counts = { choice: [0, 0, 0], text: [0, 0, 0] }
        for (const q of JSON.parse(readFileSync(full, 'utf8')) as { type: 'choice' | 'text'; difficulty: 1 | 2 | 3 }[]) {
          counts[q.type][q.difficulty - 1]!++
        }
        questions[file.replace(/\.json$/, '')] = counts
      }

      const flashcards: Record<string, number> = {}
      for (const file of readdirSync(join(contentDir, 'flashcards')).filter((f) => f.endsWith('.json'))) {
        const full = join(contentDir, 'flashcards', file)
        this.addWatchFile(full)
        flashcards[file.replace(/\.json$/, '')] = (JSON.parse(readFileSync(full, 'utf8')) as unknown[]).length
      }
      return `export default ${JSON.stringify({ notes, questions, flashcards })}`
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools(), contentIndex()],
  // The main chunk holds the app, Markdown/syntax highlighting and the coding challenges (~600 kB);
  // notes, questions and flashcards are separate chunks. Warn if it grows well past that.
  build: { chunkSizeWarningLimit: 700 },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@content': fileURLToPath(new URL('./content', import.meta.url)),
    },
  },
})
