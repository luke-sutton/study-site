import type { Difficulty, Question } from './content'

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

export interface QuizSettings {
  topics: string[]
  difficulty: Difficulty
  includeEasier: boolean
  count: number // 0 = all
  choice: boolean
  text: boolean
}

export function filterQuestions(all: Question[], s: QuizSettings): Question[] {
  return all.filter(
    (q) =>
      s.topics.includes(q.topic) &&
      (s.includeEasier ? q.difficulty <= s.difficulty : q.difficulty === s.difficulty) &&
      ((q.type === 'choice' && s.choice) || (q.type === 'text' && s.text)),
  )
}

/** Pick questions spread fairly across the chosen topics, then shuffle. */
export function pickQuestions(pool: Question[], count: number): Question[] {
  if (!count || count >= pool.length) return shuffle(pool)
  const byTopic = new Map<string, Question[]>()
  for (const q of shuffle(pool)) {
    const list = byTopic.get(q.topic) ?? []
    list.push(q)
    byTopic.set(q.topic, list)
  }
  const picked: Question[] = []
  const lists = shuffle([...byTopic.values()])
  while (picked.length < count) {
    for (const list of lists) {
      const q = list.pop()
      if (q) picked.push(q)
      if (picked.length >= count) break
    }
  }
  return shuffle(picked)
}

/** Normalise typed answers so small differences in case/spacing/punctuation don't matter. */
export function normalise(s: string): string {
  const base = s
    .toLowerCase()
    .replace(/[`'"“”‘’]/g, '')
    .replace(/\s*([(){}[\],;:<>=.+*/-])\s*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
  // Drop trailing sentence punctuation — unless the answer IS punctuation (e.g. the `??` operator).
  const stripped = base.replace(/[.!?;]+$/, '') || base
  return stripped.replace(/(.)\(\)$/, '$1') // "Array.isArray()" matches "Array.isArray"
}

export function checkText(input: string, answers: string[]): boolean {
  const n = normalise(input)
  if (!n) return false
  return answers.some((a) => normalise(a) === n)
}

export const difficultyLabels: Record<Difficulty, string> = {
  1: 'Easy',
  2: 'Medium',
  3: 'Hard',
}
