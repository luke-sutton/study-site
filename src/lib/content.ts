// Loads all study content at build time.
// - Topics:    content/topics.json
// - Notes:     content/notes/<topic-id>/<NN-slug>.md   (NN controls ordering)
// - Questions: content/questions/<topic-id>.json
// Add/edit files in /content and they are picked up automatically.

import topicsJson from '@content/topics.json'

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
  const title = h1?.[1]?.trim() ?? slug.replace(/-/g, ' ')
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

/** Topics that have quiz questions (some topics, like Interview Prep, are notes-only). */
export const quizTopics: Topic[] = topics.filter((t) => questionCount(t.id) > 0)
