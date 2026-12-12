// Checks every question file and note folder before a build so mistakes are caught early.
// Run on its own with: npm run validate
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('../content/', import.meta.url).pathname
const topics = JSON.parse(readFileSync(join(root, 'topics.json'), 'utf8'))
const ids = new Set(topics.map((t) => t.id))
const errors = []

// Topic groups: content/topic-groups.json; every topic needs a valid "group", every group needs a topic
const groups = JSON.parse(readFileSync(join(root, 'topic-groups.json'), 'utf8'))
const groupIds = new Set(groups.map((g) => g.id))
for (const g of groups) {
  for (const key of ['id', 'name', 'description']) if (!g[key]) errors.push(`topic-groups.json: a group is missing "${key}"`)
  if (!topics.some((t) => t.group === g.id)) errors.push(`topic-groups.json: group "${g.id}" has no topics`)
}
for (const t of topics) {
  if (!groupIds.has(t.group)) errors.push(`topics.json: "${t.id}" needs a "group" that is one of: ${[...groupIds].join(', ')}`)
}
let total = 0
let choiceTotal = 0
let answerLongest = 0 // correct answer is the longest option (should be ~1 in 6)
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
  for (const q of list) {
    if (q.type !== 'choice' || !Array.isArray(q.wrong)) continue
    choiceTotal++
    if (q.answer.length > Math.max(...q.wrong.map((w) => w.length))) answerLongest++
  }
  total += list.length
  stats.push(`${topic.padEnd(18)} ${String(list.length).padStart(4)}  (easy ${d[1]}, medium ${d[2]}, hard ${d[3]} | choice ${d.choice}, text ${d.text})`)
}

for (const t of topics) {
  const dir = join(root, 'notes', t.id)
  if (!existsSync(dir) || !readdirSync(dir).some((f) => f.endsWith('.md'))) errors.push(`notes/${t.id}/ has no .md files`)
}

// Flashcards: content/flashcards/<topic-id>.json, one file per notes topic
const flashDir = join(root, 'flashcards')
let flashTotal = 0
const slugOfNote = (f) => f.replace(/\.md$/, '').replace(/^\d+[-_ ]?/, '')
for (const t of topics) {
  const file = join(flashDir, `${t.id}.json`)
  if (!existsSync(file)) { errors.push(`flashcards/${t.id}.json is missing (every topic needs flashcards)`); continue }
  let list
  try {
    list = JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    errors.push(`flashcards/${t.id}.json: invalid JSON – ${e.message}`)
    continue
  }
  if (!Array.isArray(list) || !list.length) { errors.push(`flashcards/${t.id}.json: must be a non-empty array`); continue }
  const noteDir = join(root, 'notes', t.id)
  const slugs = new Set(existsSync(noteDir) ? readdirSync(noteDir).filter((f) => f.endsWith('.md')).map(slugOfNote) : [])
  const seen = new Set()
  list.forEach((c, i) => {
    const where = `flashcards/${t.id}.json #${i + 1} ("${String(c.front).slice(0, 50)}")`
    for (const key of ['front', 'back']) if (typeof c[key] !== 'string' || !c[key].trim()) errors.push(`${where}: "${key}" must be a non-empty string`)
    for (const key of Object.keys(c)) if (!['front', 'back', 'code', 'lang', 'note'].includes(key)) errors.push(`${where}: unknown field "${key}"`)
    if (c.note !== undefined && !slugs.has(c.note)) errors.push(`${where}: "note" must be a notes page slug in notes/${t.id}/ (got "${c.note}")`)
    const key = `${c.front}|${c.code ?? ''}`
    if (seen.has(key)) errors.push(`${where}: duplicate card`)
    seen.add(key)
  })
  flashTotal += list.length
}
if (existsSync(flashDir)) {
  for (const f of readdirSync(flashDir)) if (f.endsWith('.json') && !ids.has(f.replace(/\.json$/, ''))) errors.push(`flashcards/${f}: not a topic id in topics.json`)
}

// Build an App guide: content/build-a-web-app.md, one page with a # title and ## stages
const guideFile = join(root, 'build-a-web-app.md')
const guideStages = [] // "N. Title" for each stage, used to check the worked examples
if (!existsSync(guideFile)) errors.push('build-a-web-app.md is missing (the Build an App page)')
else {
  const guide = readFileSync(guideFile, 'utf8')
  if (!/^#\s+\S/m.test(guide)) errors.push('build-a-web-app.md: missing a "# Title" line')
  if (!/^> \*\*Remember:\*\*/m.test(guide)) errors.push('build-a-web-app.md: missing a "> **Remember:**" line')
  if (!/^## Quick recap/m.test(guide)) errors.push('build-a-web-app.md: missing a "## Quick recap" section')
  // Stages: "## N. Title", numbered 1, 2, 3…; each has a "**Why now:**" line, one "- [ ]" checklist
  // (items may start with {later}, {frontend} and/or {backend}; a stage left with no items for the chosen
  // checklist and type of app is hidden) and a **Read:** line.
  const sections = guide.split(/^(?=## )/m).slice(1)
  const itemIds = new Set()
  let expected = 1
  guideStages.length = 0
  for (const section of sections) {
    const m = section.match(/^## (\d+)\.\s+(.+)/)
    if (!m) continue
    const where = `build-a-web-app.md: stage "${m[1]}. ${m[2]}"`
    guideStages.push(`${m[1]}. ${m[2].trim()}`)
    if (Number(m[1]) !== expected) errors.push(`${where}: expected stage number ${expected}`)
    expected = Number(m[1]) + 1
    if (!/^\*\*Why now:\*\* \S/m.test(section)) errors.push(`${where}: missing a "**Why now:** …" line`)
    if (!/^\*\*Read:\*\* /m.test(section)) errors.push(`${where}: missing a "**Read:**" line`)
    const lines = section.split('\n')
    const itemLines = lines.map((l, i) => (/^- \[[ x]\] /.test(l) ? i : -1)).filter((i) => i >= 0)
    if (!itemLines.length) errors.push(`${where}: no "- [ ]" checklist`)
    else if (itemLines.at(-1) - itemLines[0] !== itemLines.length - 1) errors.push(`${where}: checklist items must be one unbroken list`)
    for (const i of itemLines) {
      // Optional tags straight after "- [ ] ": {later}, {frontend}, {backend} (any order, each once)
      const item = lines[i].match(/^- \[ \] ((?:\{[a-z]+\} )*)(.+)$/)
      if (!item) { errors.push(`${where}: checklist items must start "- [ ] " (unticked): ${lines[i]}`); continue }
      const tags = [...item[1].matchAll(/\{([a-z]+)\}/g)].map((m) => m[1])
      for (const t of tags) if (!['later', 'frontend', 'backend'].includes(t)) errors.push(`${where}: unknown tag "{${t}}" (use {later}, {frontend} or {backend})`)
      if (new Set(tags).size !== tags.length) errors.push(`${where}: a tag is repeated: ${item[2]}`)
      if (tags.includes('frontend') && tags.includes('backend')) errors.push(`${where}: an item can't be both {frontend} and {backend} (leave it untagged for every app): ${item[2]}`)
      if (/\{(later|frontend|backend)\}/.test(item[2])) errors.push(`${where}: tags must come straight after "- [ ] ": ${item[2]}`)
      const id = item[2].toLowerCase().replace(/[^a-z0-9#\s-]/g, '').trim().replace(/\s+/g, '-')
      if (itemIds.has(id)) errors.push(`${where}: duplicate checklist item (progress is saved by item text): ${item[2]}`)
      itemIds.add(id)
    }
  }
  if (expected === 1) errors.push('build-a-web-app.md: no stages ("## 1. Title")')
}

// Build an App worked examples: content/build-examples/NN-<id>.md, the example app built as one kind of app.
// Front matter (id, label, type: frontend|backend|fullstack, summary), a # title, an intro, then exactly one "## N. Title" section per guide
// stage, in order and with the same titles. A section may start "**Skip this stage:** reason".
const exampleDir = join(root, 'build-examples')
const exampleFiles = existsSync(exampleDir) ? readdirSync(exampleDir).filter((f) => f.endsWith('.md')).sort() : []
const exampleIds = new Set()
for (const f of exampleFiles) {
  const where = `build-examples/${f}`
  const raw = readFileSync(join(exampleDir, f), 'utf8')
  const front = raw.match(/^---\n([\s\S]*?)\n---\n/)
  const meta = Object.fromEntries((front?.[1] ?? '').split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
  for (const key of ['id', 'label', 'type', 'summary']) if (!meta[key]) errors.push(`${where}: missing "${key}:" in the --- block`)
  if (meta.type && !['frontend', 'backend', 'fullstack'].includes(meta.type)) errors.push(`${where}: "type:" must be frontend, backend or fullstack (got "${meta.type}")`)
  if (meta.id && exampleIds.has(meta.id)) errors.push(`${where}: duplicate id "${meta.id}"`)
  exampleIds.add(meta.id)
  const body = front ? raw.slice(front[0].length) : raw
  if (!/^#\s+\S/m.test(body)) errors.push(`${where}: missing a "# Title" line`)
  const sections = [...body.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim())
  if (sections.join('|') !== guideStages.join('|')) {
    const missing = guideStages.filter((t) => !sections.includes(t))
    const extra = sections.filter((t) => !guideStages.includes(t))
    errors.push(
      `${where}: needs one "## N. Title" section per guide stage, in order, with the guide's titles` +
        (missing.length ? `; missing: ${missing.join(', ')}` : '') +
        (extra.length ? `; not in the guide: ${extra.join(', ')}` : ''),
    )
  }
  for (const section of body.split(/^(?=## )/m).slice(1)) {
    const heading = section.match(/^## (.+)/)[1]
    const text = section.replace(/^## .+\n/, '').trim()
    if (!text) errors.push(`${where}: "${heading}" is empty`)
    if (/\*\*Skip this stage:\*\*/.test(text) && !/^\*\*Skip this stage:\*\* \S/.test(text))
      errors.push(`${where}: "${heading}": "**Skip this stage:** reason" must be the section's first line`)
  }
}

// Coding challenges:
//   content/challenges/NN-slug.md              guide pages
//   content/challenges/NN-section/index.md     section intro (# Title + Remember line)
//   content/challenges/NN-section/NN-slug.md   one challenge: metadata block, # Title, then fixed sections and the 8 steps
const challengeDir = join(root, 'challenges')
let challengeCount = 0
const STEPS = ['Understand', 'Clarify', 'Brute force', 'Spot the pattern', 'Pseudocode', 'Code', 'Walk through', 'Complexity & pitfalls']
const CHALLENGE_SECTIONS = ['The task', 'Examples', 'Solving it step by step', 'Quick recap']
const challengeSectionDirs = existsSync(challengeDir)
  ? readdirSync(challengeDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  : []
if (!existsSync(challengeDir)) errors.push('challenges/ folder is missing')
else {
  for (const file of readdirSync(challengeDir).filter((f) => f.endsWith('.md'))) {
    if (!/^#\s+\S/m.test(readFileSync(join(challengeDir, file), 'utf8'))) errors.push(`challenges/${file}: missing a "# Title" line`)
  }
  for (const dir of challengeSectionDirs) {
    const files = readdirSync(join(challengeDir, dir)).filter((f) => f.endsWith('.md'))
    if (!files.includes('index.md')) errors.push(`challenges/${dir}/: missing index.md (the section intro)`)
    else {
      const intro = readFileSync(join(challengeDir, dir, 'index.md'), 'utf8')
      if (!/^#\s+\S/m.test(intro)) errors.push(`challenges/${dir}/index.md: missing a "# Title" line`)
      if (!/^> \*\*Remember:\*\*/m.test(intro)) errors.push(`challenges/${dir}/index.md: missing a "> **Remember:**" line`)
    }
    for (const file of files.filter((f) => f !== 'index.md')) {
      const where = `challenges/${dir}/${file}`
      const raw = readFileSync(join(challengeDir, dir, file), 'utf8')
      const front = raw.match(/^---\n([\s\S]*?)\n---\n/)
      if (!front) { errors.push(`${where}: missing --- metadata block at the top`); continue }
      const meta = Object.fromEntries(front[1].split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
      if (!['Easy', 'Medium', 'Hard'].includes(meta.difficulty)) errors.push(`${where}: difficulty must be Easy, Medium or Hard`)
      for (const key of ['pattern', 'summary']) if (!meta[key]) errors.push(`${where}: missing "${key}"`)
      const body = raw.slice(front[0].length)
      if (!/^#\s+\S/m.test(body)) errors.push(`${where}: missing a "# Title" line`)
      const h2 = [...body.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim())
      if (h2.join('|') !== CHALLENGE_SECTIONS.join('|')) {
        errors.push(`${where}: sections should be ${CHALLENGE_SECTIONS.map((x) => `"## ${x}"`).join(', ')} (found ${h2.map((x) => `"${x}"`).join(', ')})`)
      }
      if (!/\*\*Example 1\*\*/.test(body)) errors.push(`${where}: "## Examples" needs at least one **Example 1**`)
      const steps = [...body.matchAll(/^### (.+)$/gm)].map((m) => m[1].trim())
      const expected = STEPS.map((x, i) => `Step ${i + 1}: ${x}`)
      if (steps.join('|') !== expected.join('|')) errors.push(`${where}: steps should be "### Step 1: Understand" … "### Step 8: Complexity & pitfalls", in order`)
      const code = body.slice(body.indexOf('### Step 6: Code'), body.indexOf('### Step 7:'))
      for (const lang of ['js', 'python', 'csharp']) {
        if (!code.includes('```' + lang + '\n')) errors.push(`${where}: "Step 6: Code" is missing a ${lang} solution`)
      }
      challengeCount++
    }
  }
}

// Internal links: [text](/notes/<topic>/<page>), (/build), (/challenges/<section>/<slug>) must point at real pages
const slugOf = (f) => f.replace(/\.md$/, '').replace(/^\d+[-_ ]?/, '')
const pages = new Set(['/notes', '/quiz', '/flashcards', '/build', '/challenges'])
for (const t of topics) {
  pages.add(`/notes/${t.id}`)
  const dir = join(root, 'notes', t.id)
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith('.md'))) pages.add(`/notes/${t.id}/${slugOf(f)}`)
}
for (const f of readdirSync(challengeDir).filter((f) => f.endsWith('.md'))) pages.add(`/challenges/${slugOf(f)}`)
for (const dir of challengeSectionDirs) {
  pages.add(`/challenges/${slugOf(dir)}`)
  for (const f of readdirSync(join(challengeDir, dir)).filter((f) => f.endsWith('.md') && f !== 'index.md')) pages.add(`/challenges/${slugOf(dir)}/${slugOf(f)}`)
}
const mdFiles = [
  ...topics.flatMap((t) => (existsSync(join(root, 'notes', t.id)) ? readdirSync(join(root, 'notes', t.id)).filter((f) => f.endsWith('.md')).map((f) => join('notes', t.id, f)) : [])),
  ...(existsSync(guideFile) ? ['build-a-web-app.md'] : []),
  ...exampleFiles.map((f) => join('build-examples', f)),
  ...readdirSync(challengeDir).filter((f) => f.endsWith('.md')).map((f) => join('challenges', f)),
  ...challengeSectionDirs.flatMap((dir) => readdirSync(join(challengeDir, dir)).filter((f) => f.endsWith('.md')).map((f) => join('challenges', dir, f))),
]
for (const rel of mdFiles) {
  const raw = readFileSync(join(root, rel), 'utf8').replace(/```[\s\S]*?```/g, '')
  for (const m of raw.matchAll(/\]\((\/[^)\s#?]*)[^)]*\)/g)) {
    const target = m[1].replace(/\/$/, '') || '/'
    if (target !== '/' && !pages.has(target)) errors.push(`${rel}: broken link ${m[1]}`)
  }
}

// Multiple choice: the correct answer shouldn't give itself away by usually being the longest option.
const longestPct = choiceTotal ? Math.round((answerLongest / choiceTotal) * 100) : 0
if (longestPct > 25) {
  errors.push(
    `the correct answer is the longest option in ${longestPct}% of multiple-choice questions (keep it under 25%, ideally ~17%). ` +
      'Make some wrong options as long and detailed as the answer.',
  )
}

if (errors.length) {
  console.error(`\n✖ ${errors.length} content problem(s):\n  ` + errors.join('\n  ') + '\n')
  process.exit(1)
}
console.log(stats.join('\n'))
console.log(`✔ ${total} questions OK, ${flashTotal} flashcards OK, build guide OK (${exampleFiles.length} worked examples), ${challengeCount} coding challenges OK (answer is the longest option in ${longestPct}% of multiple-choice questions)`)
