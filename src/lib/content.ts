// Loads all study content at build time.
// - Topics:    content/topics.json
// - Notes:     content/notes/<topic-id>/<NN-slug>.md   (NN controls ordering)
// - Questions: content/questions/<topic-id>.json
// - Projects:   content/projects/<NN-slug>.md
// - Challenges: content/challenges/<NN-slug>.md
// Add/edit files in /content and they are picked up automatically.

import topicsJson from '@content/topics.json'
import { slugify } from './markdown'

export interface Topic {
  id: string
  name: string
  short: string
  color: string
  description: string
}

export interface NotePage {
  topic: string
  slug: string
  order: number
  title: string
  body: string
}

export type Difficulty = 1 | 2 | 3

interface QuestionBase {
  id: string
  topic: string
  difficulty: Difficulty
  question: string
  code?: string
  lang?: string
  explain?: string
}

export interface ChoiceQuestion extends QuestionBase {
  type: 'choice'
  answer: string
  wrong: string[]
}

export interface TextQuestion extends QuestionBase {
  type: 'text'
  answers: string[]
}

export type Question = ChoiceQuestion | TextQuestion

export const topics: Topic[] = topicsJson as Topic[]

export function topicById(id: string): Topic | undefined {
  return topics.find((t) => t.id === id)
}

// ---------- Notes ----------

const noteFiles = import.meta.glob('/content/notes/*/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function parseNote(path: string, raw: string): NotePage {
  const parts = path.split('/')
  const file = parts[parts.length - 1] ?? ''
  const topic = parts[parts.length - 2] ?? ''
  const m = file.replace(/\.md$/, '').match(/^(\d+)[-_ ]?(.*)$/)
  const order = m ? Number(m[1]) : 999
  const slug = (m ? m[2] : file.replace(/\.md$/, '')) || file
  const h1 = raw.match(/^#\s+(.+)$/m)
  // Titles are shown as plain text, so drop Markdown code backticks (e.g. "Scope, Closures & `this`")
  const title = (h1?.[1]?.trim() ?? slug.replace(/-/g, ' ')).replace(/`/g, '')
  // Strip the first H1 from the body; the page renders the title itself.
  const body = h1 ? raw.replace(h1[0], '') : raw
  return { topic, slug, order, title, body }
}

export const notes: NotePage[] = Object.entries(noteFiles)
  .map(([path, raw]) => parseNote(path, raw))
  .sort((a, b) => a.topic.localeCompare(b.topic) || a.order - b.order)

export function notesForTopic(topicId: string): NotePage[] {
  return notes.filter((n) => n.topic === topicId)
}

// ---------- Questions ----------

type RawQuestion = Omit<ChoiceQuestion, 'id' | 'topic'> | Omit<TextQuestion, 'id' | 'topic'>

const questionFiles = import.meta.glob('/content/questions/*.json', {
  import: 'default',
  eager: true,
}) as Record<string, RawQuestion[]>

export const questions: Question[] = Object.entries(questionFiles).flatMap(([path, list]) => {
  const topic = path.split('/').pop()!.replace(/\.json$/, '')
  return list.map((q, i) => ({ ...q, topic, id: `${topic}-${i}` }) as Question)
})

export function questionCount(topicId: string): number {
  return questions.filter((q) => q.topic === topicId).length
}

/** Topics that have quiz questions (topics without a questions file are notes-only). */
export const quizTopics: Topic[] = topics.filter((t) => questionCount(t.id) > 0)

// ---------- Projects ----------
// content/projects/NN-slug.md, starting with a small metadata block:
// ---
// level: 1            (1 Beginner, 2 Intermediate, 3 Advanced, 4 Expert)
// time: 1–2 weekends
// stack: HTML, CSS, JavaScript
// summary: One sentence shown on the card.
// ---

export interface Project {
  slug: string
  order: number
  title: string
  level: 1 | 2 | 3 | 4
  time: string
  stack: string[]
  summary: string
  body: string
}

export const levelNames: Record<Project['level'], string> = {
  1: 'Beginner',
  2: 'Intermediate',
  3: 'Advanced',
  4: 'Expert',
}

const projectFiles = import.meta.glob('/content/projects/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function parseProject(path: string, raw: string): Project {
  const file = path.split('/').pop()!.replace(/\.md$/, '')
  const m = file.match(/^(\d+)[-_ ]?(.*)$/)
  const meta: Record<string, string> = {}
  let rest = raw
  const front = raw.match(/^---\n([\s\S]*?)\n---\n/)
  if (front) {
    rest = raw.slice(front[0].length)
    for (const line of front[1]!.split('\n')) {
      const i = line.indexOf(':')
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim()
    }
  }
  const h1 = rest.match(/^#\s+(.+)$/m)
  return {
    slug: (m ? m[2] : file) || file,
    order: m ? Number(m[1]) : 999,
    title: h1?.[1]?.trim() ?? file,
    level: (Math.min(4, Math.max(1, Number(meta.level) || 1)) as Project['level']),
    time: meta.time ?? '',
    stack: (meta.stack ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    summary: meta.summary ?? '',
    body: h1 ? rest.replace(h1[0], '') : rest,
  }
}

export const projects: Project[] = Object.entries(projectFiles)
  .map(([path, raw]) => parseProject(path, raw))
  .sort((a, b) => a.order - b.order)

// ---------- Coding challenges ----------
// content/challenges/NN-slug.md: one page per pattern (Two Pointers, Trees…).
// Each "## Problem" section that walks through the 8 steps ("#### 1. Understand"…) counts as a challenge.

export interface ChallengePage extends Omit<NotePage, 'topic'> {
  summary: string
  problems: { title: string; id: string }[]
}

const challengeFiles = import.meta.glob('/content/challenges/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function parseChallenge(path: string, raw: string): ChallengePage {
  const { slug, order, title, body } = parseNote(path, raw)
  const remember = body.match(/^>\s*\*\*Remember:\*\*\s*(.+)$/m)
  const summary = (remember?.[1] ?? '').replace(/\*\*|`/g, '')
  const problems = body
    .split(/^## /m)
    .slice(1)
    .filter((section) => /^####\s+1\.\s+Understand/m.test(section))
    .map((section) => {
      const heading = section.slice(0, section.indexOf('\n')).trim()
      return { title: heading.replace(/`/g, ''), id: slugify(heading) }
    })
  return { slug, order, title, body, summary, problems }
}

export const challenges: ChallengePage[] = Object.entries(challengeFiles)
  .map(([path, raw]) => parseChallenge(path, raw))
  .sort((a, b) => a.order - b.order)

export const challengeCount = challenges.reduce((sum, c) => sum + c.problems.length, 0)

// ---------- Flashcards ----------
// content/flashcards/<topic-id>.json: [{ "front": "…", "back": "…", "code"?: "…", "lang"?: "…", "note"?: "<notes slug>" }]

export interface Flashcard {
  id: string
  topic: string
  front: string
  back: string
  code?: string
  lang?: string
  note?: string
}

const flashcardFiles = import.meta.glob('/content/flashcards/*.json', {
  import: 'default',
  eager: true,
}) as Record<string, Omit<Flashcard, 'id' | 'topic'>[]>

export const flashcards: Flashcard[] = Object.entries(flashcardFiles).flatMap(([path, list]) => {
  const topic = path.split('/').pop()!.replace(/\.json$/, '')
  return list.map((c, i) => ({ ...c, topic, id: `${topic}-${i}` }))
})

export function flashcardsForTopic(topicId: string): Flashcard[] {
  return flashcards.filter((c) => c.topic === topicId)
}

/** Topics that have flashcards, in topics.json order. */
export const flashcardTopics: Topic[] = topics.filter((t) => flashcardsForTopic(t.id).length > 0)

/** Default highlight.js language for code snippets in each topic's quiz questions and flashcards. */
export const codeLangByTopic: Record<string, string> = {
  javascript: 'javascript',
  typescript: 'typescript',
  csharp: 'csharp',
  dotnet: 'csharp',
  vue: 'xml',
  'web-fundamentals': 'http',
  python: 'python',
  html: 'xml',
  css: 'css',
  git: 'bash',
  swift: 'swift',
  architecture: 'plaintext',
  algorithms: 'javascript',
  mssql: 'sql',
  postgres: 'sql',
}
