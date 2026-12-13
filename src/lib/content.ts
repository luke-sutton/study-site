// Loads all study content at build time.
// - Topics:    content/topics.json (each topic has a `group` from content/topic-groups.json)
// - Notes:     content/notes/<topic-id>/<NN-slug>.md   (NN controls ordering)
// - Questions: content/questions/<topic-id>.json
// - Build guide: content/build-a-web-app.md (the "Build an App" page)
// - Challenges: content/challenges/<NN-slug>.md and content/challenges/<NN-section>/<NN-slug>.md
// Add/edit files in /content and they are picked up automatically.

import topicsJson from '@content/topics.json'
import groupsJson from '@content/topic-groups.json'
import buildGuideRaw from '@content/build-a-web-app.md?raw'
import { slugify } from './markdown'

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

// ---------- Build an App guide ----------
// content/build-a-web-app.md: one page shown at /build. After the # title comes an intro, then the stages
// ("## N. Title"), each with a "**Why now:** …" line, prose, one "- [ ]" checklist and a **Read:** line.
// The page is tailored to the visitor's app with tags. An item or block is shown only if ALL its tags match;
// "{!x}" means "not x".
//   {frontend}  the app has a front end (Frontend or Full-stack)
//   {backend}   the app has its own server or API (Backend or Full-stack); {frontend} {backend} = Full-stack only
//   {auth}      users sign in
//   {database}  the app has its own database (needs a back end)
//   {api}       the front end calls an API: its own (Full-stack) or an existing one (Frontend + "Calls an API")
//   {personal}  the app stores personal data or tracks people (analytics, cookies)
//   {files}     the app accepts file uploads or sends email (needs a back end)
//   {later}     checklist items only: a personal project can skip it ("Personal project" hides it)
// Tags can go on: checklist items ("- [ ] {later} {backend} …"), other list items and table rows
// ("- {auth} …", "| {database} **Data** | …"), links on the **Read:** line ("{backend} [Logging](/notes/dotnet/logging)"),
// and blocks of prose ("::: {!backend}" … ":::" on their own lines).

/** The "Type of app" choice on the Build an App page */
export type AppType = 'frontend' | 'backend' | 'fullstack'
export const APP_TYPES: { id: AppType; label: string; hint: string }[] = [
  { id: 'frontend', label: 'Frontend', hint: 'Runs in the browser with no server of its own, e.g. a single-page app on a static host.' },
  { id: 'backend', label: 'Backend', hint: 'An API (and usually a database), with no user interface of its own.' },
  { id: 'fullstack', label: 'Full-stack', hint: 'A front end and a back end: SPA + API, or server-rendered pages.' },
]

/** The follow-up questions asked for each type of app (a Frontend app is asked about sign-in only once it calls an API) */
export type AppFeature = 'auth' | 'database' | 'api' | 'personal' | 'files'
export const APP_FEATURES: { id: AppFeature; label: string; hint: string; types: AppType[] }[] = [
  { id: 'api', label: 'Calls an API', hint: 'An existing API or a third-party service (your own, a company one, weather, payments…).', types: ['frontend'] },
  { id: 'database', label: 'Has its own database', hint: 'Turn off for a proxy, webhook handler or service that only wraps other APIs.', types: ['backend', 'fullstack'] },
  { id: 'auth', label: 'Users sign in', hint: 'Accounts, roles or private data.', types: ['frontend', 'backend', 'fullstack'] },
  { id: 'personal', label: 'Stores personal data', hint: 'Names, emails or addresses, or tracks visitors with analytics or cookies.', types: ['frontend', 'backend', 'fullstack'] },
  { id: 'files', label: 'Uploads files or sends email', hint: 'Users attach files, or the app emails them (sign-up, receipts, reminders).', types: ['backend', 'fullstack'] },
]
/** Starting answers for each type of app: a plain front end needs nothing extra */
export const DEFAULT_FEATURES: Record<AppType, Record<AppFeature, boolean>> = {
  frontend: { api: false, auth: false, database: false, personal: false, files: false },
  backend: { api: false, auth: true, database: true, personal: true, files: false },
  fullstack: { api: true, auth: true, database: true, personal: true, files: false },
}

export const GUIDE_TAGS = ['frontend', 'backend', 'auth', 'database', 'api', 'personal', 'files'] as const
export type GuideTag = (typeof GUIDE_TAGS)[number]
/** What the visitor's app has, used to match tags */
export type AppProfile = Record<GuideTag, boolean>

export function appProfile(type: AppType, features: Record<AppFeature, boolean>): AppProfile {
  const frontend = type !== 'backend'
  const backend = type !== 'frontend'
  return {
    frontend,
    backend,
    // A front end with no API has nothing for sign-in to protect, so it only counts when the app calls one
    auth: features.auth && (type !== 'frontend' || features.api),
    database: backend && features.database,
    api: type === 'fullstack' || (type === 'frontend' && features.api),
    personal: features.personal,
    files: backend && features.files,
  }
}

const TAG = /\{(!?)([a-z]+)\}/g
/** Do all of these tags ("{backend} {!auth} ") match the app? */
export function tagsMatch(tags: string, p: AppProfile): boolean {
  return [...tags.matchAll(TAG)].every(([, not, name]) => name === 'later' || p[name as GuideTag] === !not)
}

const TAGS = '((?:\\{!?[a-z]+\\} )+)'
const BLOCK_OPEN = /^::: ((?:\{!?[a-z]+\} ?)+)$/
const TAGGED_LINE = new RegExp(`^(\\s*(?:[-*] |\\| ))${TAGS}(.*)$`)
const READ_LINK = new RegExp(`^${TAGS}?(.*)$`)

/** Removes the parts of a piece of guide Markdown that don't apply to the app, and strips the tags. */
export function tailorMarkdown(md: string, p: AppProfile): string {
  const out: string[] = []
  const blocks: boolean[] = []
  for (const line of md.split('\n')) {
    const open = line.match(BLOCK_OPEN)
    if (open) {
      blocks.push(tagsMatch(open[1]!, p))
      continue
    }
    if (line.trim() === ':::' && blocks.length) {
      blocks.pop()
      continue
    }
    if (blocks.includes(false)) continue
    const tagged = line.match(TAGGED_LINE)
    if (tagged) {
      if (tagsMatch(tagged[2]!, p)) out.push(tagged[1]! + tagged[3]!)
      continue
    }
    if (line.startsWith('**Read:** ')) {
      const links = line
        .slice('**Read:** '.length)
        .split(' · ')
        .map((part) => part.match(READ_LINK)!)
        .filter((m) => !m[1] || tagsMatch(m[1], p))
        .map((m) => m[2]!)
      if (links.length) out.push(`**Read:** ${links.join(' · ')}`)
      continue
    }
    out.push(line)
  }
  return out.join('\n')
}

export interface GuideItem {
  /** Stable key for saved progress (slug of the item's text) */
  id: string
  /** Markdown, without the tags */
  text: string
  later: boolean
  /** The item's tags, e.g. "{backend} {!auth} " (matched with tagsMatch) */
  tags: string
}

export interface GuideStage {
  num: number
  title: string
  /** Heading id, e.g. "1-plan-the-app" */
  id: string
  why: string
  /** Markdown before and after the checklist (still tagged: pass it through tailorMarkdown) */
  before: string
  after: string
  items: GuideItem[]
}

export interface Guide {
  title: string
  intro: string
  stages: GuideStage[]
}

const CHECK_ITEM = /^- \[ \] ((?:\{!?[a-z]+\} )*)(.+)$/

function parseStage(num: number, title: string, body: string): GuideStage {
  const why = body.match(/^\*\*Why now:\*\*\s*(.+)$/m)
  const lines = (why ? body.replace(why[0], '') : body).split('\n')
  const first = lines.findIndex((l) => CHECK_ITEM.test(l))
  let last = first
  while (last + 1 < lines.length && CHECK_ITEM.test(lines[last + 1]!)) last++
  const items = first < 0 ? [] : lines.slice(first, last + 1).map((l) => {
    const m = l.match(CHECK_ITEM)!
    const tags = m[1] ?? ''
    return { id: slugify(m[2]!), text: m[2]!, later: tags.includes('{later}'), tags }
  })
  return {
    num,
    title,
    id: slugify(`${num}. ${title}`),
    why: why?.[1]?.trim() ?? '',
    before: (first < 0 ? lines : lines.slice(0, first)).join('\n').trim(),
    after: first < 0 ? '' : lines.slice(last + 1).join('\n').trim(),
    items,
  }
}

function parseGuide(raw: string): Guide {
  const h1 = raw.match(/^#\s+(.+)$/m)
  const body = h1 ? raw.replace(h1[0], '') : raw
  // Split at each "## " heading; the first part is the intro
  const [intro = '', ...sections] = body.split(/^(?=## )/m)
  const stages: GuideStage[] = []
  for (const section of sections) {
    const m = section.match(/^## (\d+)\.\s+(.+)\n/)
    if (m) stages.push(parseStage(Number(m[1]), m[2]!.trim(), section.slice(m[0].length)))
  }
  return { title: h1?.[1]?.trim() ?? 'Build an App', intro: intro.trim(), stages }
}

export const buildGuide: Guide = parseGuide(buildGuideRaw)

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
  'dotnet-api': 'csharp',
  'dotnet-mvc': 'csharp',
  umbraco: 'csharp',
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
