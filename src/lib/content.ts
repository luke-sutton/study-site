// Loads all study content at build time.
// - Topics:    content/topics.json (each topic has a `group` from content/topic-groups.json)
// - Notes:     content/notes/<topic-id>/<NN-slug>.md   (NN controls ordering)
// - Questions: content/questions/<topic-id>.json
// - Projects:   content/projects/<NN-slug>.md
// - Challenges: content/challenges/<NN-slug>.md and content/challenges/<NN-section>/<NN-slug>.md
// Add/edit files in /content and they are picked up automatically.

import topicsJson from '@content/topics.json'
import groupsJson from '@content/topic-groups.json'

export interface Topic {
  id: string
  group: string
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

export interface TopicGroup {
  id: string
  name: string
  description: string
}

/** Sections that topics are listed under (Languages, Databases…), in display order. */
export const topicGroups: TopicGroup[] = groupsJson as TopicGroup[]

const groupIndex = (t: Topic) => topicGroups.findIndex((g) => g.id === t.group)

/** Every topic, ordered by its group, then by its position in topics.json. */
export const topics: Topic[] = (topicsJson as Topic[])
  .map((t, i) => ({ t, i }))
  .sort((a, b) => groupIndex(a.t) - groupIndex(b.t) || a.i - b.i)
  .map(({ t }) => t)

export interface GroupedTopics {
  group: TopicGroup
  topics: Topic[]
}

/** Split a list of topics into their groups, leaving out groups with no topics in the list. */
export function groupTopics(list: Topic[]): GroupedTopics[] {
  return topicGroups
    .map((group) => ({ group, topics: list.filter((t) => t.group === group.id) }))
    .filter((g) => g.topics.length > 0)
}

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

/** Splits an optional "---\nkey: value\n---" block off the top of a Markdown file. */
function parseFrontMatter(raw: string): { meta: Record<string, string>; rest: string } {
  const meta: Record<string, string> = {}
  const front = raw.match(/^---\n([\s\S]*?)\n---\n/)
  if (!front) return { meta, rest: raw }
  for (const line of front[1]!.split('\n')) {
    const i = line.indexOf(':')
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim()
  }
  return { meta, rest: raw.slice(front[0].length) }
}

function parseProject(path: string, raw: string): Project {
  const file = path.split('/').pop()!.replace(/\.md$/, '')
  const m = file.match(/^(\d+)[-_ ]?(.*)$/)
  const { meta, rest } = parseFrontMatter(raw)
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
// content/challenges/NN-slug.md               guides, e.g. "How to approach a coding interview" (/challenges/<slug>)
// content/challenges/NN-section/index.md      a section (pattern) intro: # Title + Remember line (/challenges/<section>)
// content/challenges/NN-section/NN-slug.md    one challenge per page (/challenges/<section>/<slug>), starting with:
// ---
// difficulty: Easy        (Easy, Medium or Hard)
// pattern: Hash map
// leetcode: 1             (optional)
// summary: One sentence describing the task, shown on cards.
// ---

export type ChallengeDifficulty = 'Easy' | 'Medium' | 'Hard'

export interface Challenge {
  section: string
  slug: string
  order: number
  title: string
  difficulty: ChallengeDifficulty
  pattern: string
  leetcode: string
  summary: string
  body: string
}

export interface ChallengeSection {
  slug: string
  order: number
  title: string
  summary: string
  body: string
  challenges: Challenge[]
}

export interface ChallengeGuide {
  slug: string
  order: number
  title: string
  summary: string
  body: string
}

const challengeGuideFiles = import.meta.glob('/content/challenges/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const challengeSectionFiles = import.meta.glob('/content/challenges/*/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** "NN-some-slug" → { order: NN, slug: "some-slug" } */
function orderAndSlug(name: string): { order: number; slug: string } {
  const m = name.replace(/\.md$/, '').match(/^(\d+)[-_ ]?(.*)$/)
  return m ? { order: Number(m[1]), slug: m[2] || name } : { order: 999, slug: name.replace(/\.md$/, '') }
}

/** The first "> **Remember:** …" line as plain text. */
function rememberLine(body: string): string {
  return (body.match(/^>\s*\*\*Remember:\*\*\s*(.+)$/m)?.[1] ?? '').replace(/\*\*|`/g, '')
}

function titleAndBody(raw: string, fallback: string): { title: string; body: string } {
  const h1 = raw.match(/^#\s+(.+)$/m)
  return { title: (h1?.[1]?.trim() ?? fallback).replace(/`/g, ''), body: h1 ? raw.replace(h1[0], '') : raw }
}

export const challengeGuides: ChallengeGuide[] = Object.entries(challengeGuideFiles)
  .map(([path, raw]) => {
    const { order, slug } = orderAndSlug(path.split('/').pop()!)
    const { title, body } = titleAndBody(raw, slug)
    return { slug, order, title, summary: rememberLine(body), body }
  })
  .sort((a, b) => a.order - b.order)

const sectionMap = new Map<string, ChallengeSection>()
for (const [path, raw] of Object.entries(challengeSectionFiles)) {
  const parts = path.split('/')
  const dir = orderAndSlug(parts[parts.length - 2]!)
  const file = parts[parts.length - 1]!
  const section = sectionMap.get(dir.slug) ?? { slug: dir.slug, order: dir.order, title: dir.slug, summary: '', body: '', challenges: [] }
  sectionMap.set(dir.slug, section)
  if (file === 'index.md') {
    const { title, body } = titleAndBody(raw, dir.slug)
    Object.assign(section, { title, body, summary: rememberLine(body) })
    continue
  }
  const { order, slug } = orderAndSlug(file)
  const { meta, rest } = parseFrontMatter(raw)
  const { title, body } = titleAndBody(rest, slug)
  const difficulty = (['Easy', 'Medium', 'Hard'].includes(meta.difficulty ?? '') ? meta.difficulty : 'Easy') as ChallengeDifficulty
  section.challenges.push({
    section: dir.slug,
    slug,
    order,
    title,
    difficulty,
    pattern: meta.pattern ?? '',
    leetcode: meta.leetcode ?? '',
    summary: meta.summary ?? '',
    body,
  })
}

export const challengeSections: ChallengeSection[] = [...sectionMap.values()].sort((a, b) => a.order - b.order)
for (const s of challengeSections) s.challenges.sort((a, b) => a.order - b.order)

/** Every challenge in reading order (section by section). */
export const challenges: Challenge[] = challengeSections.flatMap((s) => s.challenges)
export const challengeCount = challenges.length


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
  'reading-code': 'javascript',
  debugging: 'javascript',
  testing: 'javascript',
  'clean-code': 'javascript',
  'code-reviews': 'javascript',
  security: 'javascript',
  'command-line': 'bash',
  devops: 'yaml',
  architecture: 'plaintext',
  algorithms: 'javascript',
  mssql: 'sql',
  postgres: 'sql',
}
