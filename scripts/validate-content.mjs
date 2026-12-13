// Checks every question file and note folder before a build so mistakes are caught early.
// Run on its own with: npm run validate
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { marked } from 'marked'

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
// Heading ids exactly as the site makes them (src/lib/markdown.ts: inline Markdown rendered, tags stripped,
// entities decoded, slugified, repeats numbered -1, -2…). The page's first # title isn't rendered.
const decode = (t) => t.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const slugify = (t) => decode(t.replace(/<[^>]+>/g, '')).toLowerCase().replace(/[^a-z0-9#\s-]/g, '').trim().replace(/\s+/g, '-')
function headingIds(raw) {
  const body = raw.replace(/^#\s+.+$/m, '')
  const used = new Map()
  const ids = new Set()
  let inCode = false
  for (const line of body.split('\n')) {
    if (/^\s*```/.test(line)) inCode = !inCode
    const m = !inCode && line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
    if (!m) continue
    let id = slugify(marked.parseInline(m[2].replace(/[<>]/g, ''))) || 'section'
    const n = used.get(id) ?? 0
    used.set(id, n + 1)
    if (n) id = `${id}-${n}`
    ids.add(id)
  }
  return ids
}
/** For each topic: notes page slug → its heading ids */
const noteHeadings = new Map()
function pageHeadings(topic) {
  if (!noteHeadings.has(topic)) {
    const dir = join(root, 'notes', topic)
    const pages = new Map()
    if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith('.md'))) pages.set(f.replace(/\.md$/, '').replace(/^\d+[-_ ]?/, ''), headingIds(readFileSync(join(dir, f), 'utf8')))
    noteHeadings.set(topic, pages)
  }
  return noteHeadings.get(topic)
}

let total = 0
const MIN_PER_LEVEL = 50
const LEVEL_NAMES = { 1: 'easy', 2: 'medium', 3: 'hard' }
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
    // Optional "note": the notes page (and section) that teaches this, e.g. "loops" or "loops#which-loop-should-i-use"
    if (q.note !== undefined) {
      // Only the first "#" splits page from section: heading ids can contain "#" (e.g. "switch-expression-c#-8")
      const note = String(q.note)
      const page = note.split('#')[0]
      const section = note.includes('#') ? note.slice(note.indexOf('#') + 1) : undefined
      const pages = pageHeadings(topic)
      if (!pages.has(page)) errors.push(`${where}: "note" must start with a notes page slug in notes/${topic}/ (got "${q.note}")`)
      else if (section !== undefined && !pages.get(page).has(section)) errors.push(`${where}: "note" section "#${section}" isn't a heading on notes/${topic}/${page}`)
    }
    d[q.difficulty]++
    d[q.type]++
  })
  // Every quiz needs at least MIN_PER_LEVEL questions at each difficulty (see CLAUDE.md)
  const short = [1, 2, 3].filter((level) => d[level] < MIN_PER_LEVEL)
  if (short.length) {
    errors.push(
      `questions/${file}: needs at least ${MIN_PER_LEVEL} questions at each difficulty; has ` +
        short.map((level) => `${d[level]} ${LEVEL_NAMES[level]}`).join(', '),
    )
  }
  let fileChoice = 0
  let fileLongest = 0
  for (const q of list) {
    if (q.type !== 'choice' || !Array.isArray(q.wrong)) continue
    choiceTotal++
    fileChoice++
    if (q.answer.length > Math.max(...q.wrong.map((w) => w.length))) {
      answerLongest++
      fileLongest++
    }
  }
  // The correct answer shouldn't usually be the longest option, in each file as well as overall
  const filePct = fileChoice ? Math.round((fileLongest / fileChoice) * 100) : 0
  if (filePct >= 25) errors.push(`questions/${file}: the correct answer is the longest option in ${filePct}% of its choice questions (keep it under 25%, ideally ~17%)`)
  total += list.length
  stats.push(`${topic.padEnd(18)} ${String(list.length).padStart(4)}  (easy ${d[1]}, medium ${d[2]}, hard ${d[3]} | choice ${d.choice}, text ${d.text})`)
}

// Framework topics already rewritten as task-based notes (add dotnet-api, dotnet-mvc, umbraco as they're converted)
const TASK_BASED_TOPICS = ['vue', 'dotnet-api', 'dotnet-mvc', 'umbraco']
const slugOfNote = (f) => f.replace(/\.md$/, '').replace(/^\d+[-_ ]?/, '')
for (const t of topics) {
  // /notes/<topic>/summary is the topic summary page, so no notes page may use that slug
  if (existsSync(join(root, 'notes', t.id)) && readdirSync(join(root, 'notes', t.id)).some((f) => /^\d+[-_ ]?summary\.md$/.test(f)))
    errors.push(`notes/${t.id}/: "summary" is reserved for the topic summary page; rename that notes page`)
  if (!existsSync(join(root, 'questions', `${t.id}.json`))) errors.push(`questions/${t.id}.json is missing (every topic needs a quiz)`)
  const dir = join(root, 'notes', t.id)
  if (!existsSync(dir) || !readdirSync(dir).some((f) => f.endsWith('.md'))) errors.push(`notes/${t.id}/ has no .md files`)
  // Task-based framework topics (see CLAUDE.md): every page but Interview Questions opens with "## Cheat sheet"
  // and ends with "## Quick recap"
  else if (TASK_BASED_TOPICS.includes(t.id)) {
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.md') && slugOfNote(f) !== 'interview-questions')) {
      const h2 = [...readFileSync(join(dir, f), 'utf8').matchAll(/^## (.+)$/gm)].map((m) => m[1].trim())
      if (h2[0] !== 'Cheat sheet') errors.push(`notes/${t.id}/${f}: the first section must be "## Cheat sheet" (task-based framework topic)`)
      if (h2.at(-1) !== 'Quick recap') errors.push(`notes/${t.id}/${f}: the last section must be "## Quick recap"`)
    }
  }
}

// Flashcards: content/flashcards/<topic-id>.json, one file per notes topic
const flashDir = join(root, 'flashcards')
let flashTotal = 0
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
// Tags tailor the page to the visitor's app (see src/lib/content.ts): {frontend} {backend} {auth} {database} {api} {personal} {files},
// each optionally negated ("{!backend}"), plus {later} on checklist items. They go on checklist items, other list
// items and table rows, links on the **Read:** line, and "::: {tags}" … ":::" blocks of prose.
const guideFile = join(root, 'build-a-web-app.md')
const GUIDE_TAGS = ['frontend', 'backend', 'auth', 'database', 'api', 'personal', 'files']
/** Problems with a run of tags such as "{backend} {!auth} " */
function tagProblems(tags, allowLater) {
  const found = [...tags.matchAll(/\{(!?)([a-z]+)\}/g)].map((m) => ({ not: m[1], name: m[2] }))
  const problems = []
  for (const t of found) {
    if (t.name === 'later' ? !allowLater || t.not : !GUIDE_TAGS.includes(t.name))
      problems.push(`unknown tag "{${t.not}${t.name}}" (use ${allowLater ? '{later}, ' : ''}${GUIDE_TAGS.map((x) => `{${x}}`).join(', ')}, or {!name} for "not")`)
  }
  if (new Set(found.map((t) => t.name)).size !== found.length) problems.push('a tag is repeated')
  return problems
}
if (!existsSync(guideFile)) errors.push('build-a-web-app.md is missing (the Build an App page)')
else {
  const guide = readFileSync(guideFile, 'utf8')
  if (!/^#\s+\S/m.test(guide)) errors.push('build-a-web-app.md: missing a "# Title" line')
  if (!/^> \*\*Remember:\*\*/m.test(guide)) errors.push('build-a-web-app.md: missing a "> **Remember:**" line')
  // Tags in prose: "::: {tags}" blocks (balanced), tagged list items / table rows, tagged Read links
  let depth = 0
  guide.split('\n').forEach((line, n) => {
    const at = `build-a-web-app.md line ${n + 1}`
    const open = line.match(/^:::(.*)$/)
    if (open && open[1].trim()) {
      if (!/^ (\{!?[a-z]+\} ?)+$/.test(open[1])) errors.push(`${at}: a block must open with "::: {tag}" (tags only): ${line}`)
      for (const p of tagProblems(open[1], false)) errors.push(`${at}: ${p}`)
      depth++
    } else if (open) {
      if (depth === 0) errors.push(`${at}: ":::" closes a block that was never opened`)
      else depth--
    }
    const row = line.match(/^\s*(?:[-*] |\| )((?:\{!?[a-z]+\} )+)/)
    if (row) for (const p of tagProblems(row[1], false)) errors.push(`${at}: ${p}`)
    if (line.startsWith('**Read:** '))
      for (const part of line.slice(10).split(' · ')) {
        const m = part.match(/^((?:\{!?[a-z]+\} )*)\[[^\]]+\]\([^)]+\)$/)
        if (!m) errors.push(`${at}: each Read link must be "[Title](/path)", optionally after tags, separated by " · ": ${part}`)
        else for (const p of tagProblems(m[1], false)) errors.push(`${at}: ${p}`)
      }
  })
  if (depth) errors.push('build-a-web-app.md: a "::: {tag}" block is never closed with ":::"')
  // Stages: "## N. Title", numbered 1, 2, 3…; each has a "**Why now:**" line, one "- [ ]" checklist and a
  // **Read:** line. A stage left with no items for the chosen checklist and app is hidden.
  const sections = guide.split(/^(?=## )/m).slice(1)
  const itemIds = new Set()
  let expected = 1
  for (const section of sections) {
    const m = section.match(/^## (\d+)\.\s+(.+)/)
    if (!m) continue
    const where = `build-a-web-app.md: stage "${m[1]}. ${m[2]}"`
    if (Number(m[1]) !== expected) errors.push(`${where}: expected stage number ${expected}`)
    expected = Number(m[1]) + 1
    if (!/^\*\*Why now:\*\* \S/m.test(section)) errors.push(`${where}: missing a "**Why now:** …" line`)
    if (!/^\*\*Read:\*\* /m.test(section)) errors.push(`${where}: missing a "**Read:**" line`)
    if (/\bstage \d/i.test(section)) errors.push(`${where}: don't refer to other stages by number (the page renumbers the stages it shows)`)
    const lines = section.split('\n')
    const itemLines = lines.map((l, i) => (/^- \[[ x]\] /.test(l) ? i : -1)).filter((i) => i >= 0)
    if (!itemLines.length) errors.push(`${where}: no "- [ ]" checklist`)
    else if (itemLines.at(-1) - itemLines[0] !== itemLines.length - 1) errors.push(`${where}: checklist items must be one unbroken list`)
    for (const i of itemLines) {
      // Optional tags straight after "- [ ] " (any order, each once)
      const item = lines[i].match(/^- \[ \] ((?:\{!?[a-z]+\} )*)(.+)$/)
      if (!item) { errors.push(`${where}: checklist items must start "- [ ] " (unticked): ${lines[i]}`); continue }
      for (const p of tagProblems(item[1], true)) errors.push(`${where}: ${p}: ${item[2]}`)
      if (/\{!?[a-z]+\}/.test(item[2])) errors.push(`${where}: tags must come straight after "- [ ] ": ${item[2]}`)
      const id = item[2].toLowerCase().replace(/[^a-z0-9#\s-]/g, '').trim().replace(/\s+/g, '-')
      if (itemIds.has(id)) errors.push(`${where}: duplicate checklist item (progress is saved by item text): ${item[2]}`)
      itemIds.add(id)
    }
  }
  if (expected === 1) errors.push('build-a-web-app.md: no stages ("## 1. Title")')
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
console.log(`✔ ${total} questions OK, ${flashTotal} flashcards OK, build guide OK, ${challengeCount} coding challenges OK (answer is the longest option in ${longestPct}% of multiple-choice questions)`)
