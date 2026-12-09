// Checks every question file and note folder before a build so mistakes are caught early.
// Run on its own with: npm run validate
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('../content/', import.meta.url).pathname
const topics = JSON.parse(readFileSync(join(root, 'topics.json'), 'utf8'))
const ids = new Set(topics.map((t) => t.id))
const errors = []
let total = 0
const stats = []

for (const file of readdirSync(join(root, 'questions'))) {
  if (!file.endsWith('.json')) continue
  const topic = file.replace(/\.json$/, '')
  if (!ids.has(topic)) errors.push(`questions/${file}: "${topic}" is not a topic id in topics.json`)
  let list
  try {
    list = JSON.parse(readFileSync(join(root, 'questions', file), 'utf8'))
  } catch (e) {
    errors.push(`questions/${file}: invalid JSON – ${e.message}`)
    continue
  }
  const seen = new Set()
  const d = { 1: 0, 2: 0, 3: 0, choice: 0, text: 0 }
  list.forEach((q, i) => {
    const where = `questions/${file} #${i + 1} ("${String(q.question).slice(0, 50)}")`
    if (!q.question) errors.push(`${where}: missing "question"`)
    if (![1, 2, 3].includes(q.difficulty)) errors.push(`${where}: difficulty must be 1, 2 or 3`)
    const key = `${q.question}|${q.code ?? ''}`
    if (seen.has(key)) errors.push(`${where}: duplicate question`)
    seen.add(key)
    if (q.type === 'choice') {
      if (typeof q.answer !== 'string' || !q.answer) errors.push(`${where}: "answer" must be a non-empty string`)
      if (!Array.isArray(q.wrong) || q.wrong.length !== 5) errors.push(`${where}: "wrong" must have exactly 5 options`)
      else {
        const all = [q.answer, ...q.wrong]
        if (new Set(all).size !== 6) errors.push(`${where}: options must all be different`)
      }
    } else if (q.type === 'text') {
      if (!Array.isArray(q.answers) || !q.answers.length) errors.push(`${where}: "answers" must be a non-empty array`)
    } else errors.push(`${where}: type must be "choice" or "text"`)
    d[q.difficulty]++
    d[q.type]++
  })
  total += list.length
  stats.push(`${topic.padEnd(18)} ${String(list.length).padStart(4)}  (easy ${d[1]}, medium ${d[2]}, hard ${d[3]} | choice ${d.choice}, text ${d.text})`)
}

for (const t of topics) {
  const dir = join(root, 'notes', t.id)
  if (!existsSync(dir) || !readdirSync(dir).some((f) => f.endsWith('.md'))) errors.push(`notes/${t.id}/ has no .md files`)
}

// Projects: content/projects/NN-slug.md with a metadata block and a # title
const projectDir = join(root, 'projects')
let projectCount = 0
if (existsSync(projectDir)) {
  for (const file of readdirSync(projectDir).filter((f) => f.endsWith('.md'))) {
    const raw = readFileSync(join(projectDir, file), 'utf8')
    const front = raw.match(/^---\n([\s\S]*?)\n---\n/)
    if (!front) { errors.push(`projects/${file}: missing --- metadata block at the top`); continue }
    const meta = Object.fromEntries(front[1].split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
    if (![1, 2, 3, 4].includes(Number(meta.level))) errors.push(`projects/${file}: level must be 1, 2, 3 or 4`)
    for (const key of ['time', 'stack', 'summary']) if (!meta[key]) errors.push(`projects/${file}: missing "${key}"`)
    if (!/^#\s+\S/m.test(raw.slice(front[0].length))) errors.push(`projects/${file}: missing a "# Title" line`)
    projectCount++
  }
}

if (errors.length) {
  console.error(`\n✖ ${errors.length} content problem(s):\n  ` + errors.join('\n  ') + '\n')
  process.exit(1)
}
console.log(stats.join('\n'))
console.log(`✔ ${total} questions OK, ${projectCount} projects OK`)
