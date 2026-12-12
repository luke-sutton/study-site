<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { codeLangByTopic, groupTopics, questions, quizTopics as topics, topicById, type Difficulty, type Question, type Topic } from '@/lib/content'
import { checkText, difficultyLabels, filterQuestions, pickQuestions, shuffle, type QuizSettings } from '@/lib/quiz'
import { highlight, renderInline } from '@/lib/markdown'

const route = useRoute()

// ---------- Settings ----------
// Difficulty, types and count are remembered between visits.
// Topics always start unselected so the user chooses them each time
// (unless arriving from a "Quiz me on X" link, which pre-selects that topic).
const STORAGE_KEY = 'quiz-settings'
const defaults: QuizSettings = {
  topics: [],
  difficulty: 2,
  includeEasier: true,
  count: 20,
  choice: true,
  text: true,
}
function loadSettings(): QuizSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    return { ...defaults, ...saved, topics: [] }
  } catch {
    return { ...defaults }
  }
}
const settings = reactive<QuizSettings>(loadSettings())
const fromQuery = route.query.topics
if (typeof fromQuery === 'string' && fromQuery) {
  settings.topics = fromQuery.split(',').filter((id) => topicById(id))
}
watch(
  settings,
  ({ topics: _topics, ...rest }) => localStorage.setItem(STORAGE_KEY, JSON.stringify(rest)),
  { deep: true },
)

function toggleTopic(id: string) {
  const i = settings.topics.indexOf(id)
  if (i >= 0) settings.topics.splice(i, 1)
  else settings.topics.push(id)
}
const allSelected = computed(() => settings.topics.length === topics.length)
const groupedTopics = groupTopics(topics)
const groupSelected = (list: Topic[]) => list.every((t) => settings.topics.includes(t.id))
function toggleGroup(list: Topic[]) {
  const ids = list.map((t) => t.id)
  settings.topics = groupSelected(list)
    ? settings.topics.filter((id) => !ids.includes(id))
    : [...settings.topics, ...ids.filter((id) => !settings.topics.includes(id))]
}
function selectAll() {
  settings.topics = allSelected.value ? [] : topics.map((t) => t.id)
}

const pool = computed(() => filterQuestions(questions, settings))
function poolFor(topicId: string) {
  return filterQuestions(questions, { ...settings, topics: [topicId] }).length
}
const countOptions = [10, 20, 30, 50, 0]
const plannedCount = computed(() => (settings.count === 0 ? pool.value.length : Math.min(settings.count, pool.value.length)))

const difficultyHelp = computed(() => {
  const d = settings.difficulty
  if (d === 1) return 'Definitions and core ideas.'
  if (d === 2) return 'Applying ideas and reading code.'
  return 'Edge cases, internals and trade-offs.'
})

// ---------- Quiz state ----------
type Phase = 'setup' | 'play' | 'done'
const phase = ref<Phase>('setup')

interface Answered {
  question: Question
  correct: boolean
  given: string
}
const run = ref<Question[]>([])
const current = ref(0)
const history = ref<Answered[]>([])

const q = computed(() => run.value[current.value])
const options = ref<string[]>([])
const selected = ref<number | null>(null)
const typed = ref('')
const submitted = ref(false)
const wasCorrect = ref(false)
const textInput = ref<HTMLInputElement | null>(null)

const codeHtml = computed(() => {
  if (!q.value?.code) return ''
  const lang = q.value.lang ?? codeLangByTopic[q.value.topic] ?? 'plaintext'
  return highlight(q.value.code, lang)
})

function prepareQuestion() {
  selected.value = null
  typed.value = ''
  submitted.value = false
  wasCorrect.value = false
  const cur = q.value
  if (cur?.type === 'choice') options.value = shuffle([cur.answer, ...cur.wrong])
  else {
    options.value = []
    nextTick(() => textInput.value?.focus())
  }
}

function start(list?: Question[]) {
  run.value = list ?? pickQuestions(pool.value, settings.count)
  if (!run.value.length) return
  current.value = 0
  history.value = []
  phase.value = 'play'
  prepareQuestion()
  window.scrollTo({ top: 0 })
}

function submit() {
  const cur = q.value
  if (!cur || submitted.value) return
  let given = ''
  if (cur.type === 'choice') {
    if (selected.value === null) return
    given = options.value[selected.value] ?? ''
    wasCorrect.value = given === cur.answer
  } else {
    if (!typed.value.trim()) return
    given = typed.value
    wasCorrect.value = checkText(typed.value, cur.answers)
  }
  submitted.value = true
  history.value.push({ question: cur, correct: wasCorrect.value, given })
}

function overrideCorrect() {
  const last = history.value[history.value.length - 1]
  if (last) last.correct = true
  wasCorrect.value = true
}

function nextQuestion() {
  if (current.value < run.value.length - 1) {
    current.value++
    prepareQuestion()
  } else {
    phase.value = 'done'
  }
}

function quit() {
  phase.value = history.value.length ? 'done' : 'setup'
}

// ---------- Results ----------
const score = computed(() => history.value.filter((h) => h.correct).length)
const percent = computed(() => (history.value.length ? Math.round((score.value / history.value.length) * 100) : 0))
const missed = computed(() => history.value.filter((h) => !h.correct))
const byTopic = computed(() => {
  const map = new Map<string, { right: number; total: number }>()
  for (const h of history.value) {
    const r = map.get(h.question.topic) ?? { right: 0, total: 0 }
    r.total++
    if (h.correct) r.right++
    map.set(h.question.topic, r)
  }
  return [...map.entries()].map(([id, r]) => ({ topic: topicById(id), ...r }))
})
const verdict = computed(() => {
  const p = percent.value
  if (p >= 90) return 'Outstanding — try a harder difficulty.'
  if (p >= 70) return 'Solid work. Review the misses below.'
  if (p >= 50) return 'Getting there. Re-read the notes for the topics you missed.'
  return 'Good start — the notes for these topics will help a lot.'
})

// ---------- Keyboard shortcuts ----------
function onKey(e: KeyboardEvent) {
  if (phase.value !== 'play' || !q.value) return
  const target = e.target as HTMLElement
  // Let Enter/Space activate other focused buttons (e.g. "End quiz") normally.
  if (target.tagName === 'BUTTON' && !target.classList.contains('choice')) return
  if (e.key === 'Enter') {
    e.preventDefault()
    if (submitted.value) nextQuestion()
    else submit()
    return
  }
  if (target.tagName === 'INPUT') return
  if (q.value.type === 'choice' && !submitted.value) {
    const k = e.key.toLowerCase()
    const idx = '123456'.includes(k) ? Number(k) - 1 : 'abcdef'.indexOf(k)
    if (idx >= 0 && idx < options.value.length) selected.value = idx
  }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

const letters = ['A', 'B', 'C', 'D', 'E', 'F']
function choiceClass(i: number) {
  if (!submitted.value) return { selected: selected.value === i }
  const cur = q.value
  const isAnswer = cur?.type === 'choice' && options.value[i] === cur.answer
  return { correct: isAnswer, wrong: selected.value === i && !isAnswer, dim: !isAnswer && selected.value !== i }
}
function setDifficulty(e: Event) {
  settings.difficulty = Number((e.target as HTMLInputElement).value) as Difficulty
}
</script>

<template>
  <main class="page quiz">
    <!-- ================= SETUP ================= -->
    <section v-if="phase === 'setup'" class="quiz-setup">
      <h1>Quiz</h1>
      <p class="lead">Choose your topics and difficulty. Questions are picked at random and spread across the topics you select.</p>

      <div class="panel">
        <div class="panel-head">
          <h2>Topics</h2>
          <button type="button" class="link-btn" @click="selectAll">{{ allSelected ? 'Clear all' : 'Select all' }}</button>
        </div>
        <p class="muted small chips-help">
          Select one or more topics. The number on each topic is how many of its questions match your difficulty and
          question-type settings below.
        </p>
        <div v-for="g in groupedTopics" :key="g.group.id" class="chip-group">
          <div class="chip-group-head">
            <h3 :id="`quiz-${g.group.id}`">{{ g.group.name }}</h3>
            <button type="button" class="link-btn small" @click="toggleGroup(g.topics)">
              {{ groupSelected(g.topics) ? 'Clear' : 'Select' }}<span class="sr-only"> {{ g.group.name }}</span>
            </button>
          </div>
          <div class="chips" role="group" :aria-labelledby="`quiz-${g.group.id}`">
            <button
              v-for="t in g.topics"
              :key="t.id"
              type="button"
              class="chip"
              :class="{ on: settings.topics.includes(t.id) }"
              :style="{ '--accent': t.color }"
              :aria-pressed="settings.topics.includes(t.id)"
              @click="toggleTopic(t.id)"
            >
              <span class="check" aria-hidden="true">{{ settings.topics.includes(t.id) ? '✓' : '' }}</span>
              {{ t.name }}
              <span class="chip-count" :title="`${poolFor(t.id)} questions match your settings`">{{ poolFor(t.id) }}</span>
            </button>
          </div>
        </div>
      </div>

      <div class="panel two-col">
        <div>
          <h2>Difficulty</h2>
          <div class="slider-wrap">
            <input
              type="range"
              min="1"
              max="3"
              step="1"
              :value="settings.difficulty"
              class="slider"
              :data-level="settings.difficulty"
              aria-label="Difficulty"
              :aria-valuetext="difficultyLabels[settings.difficulty]"
              @input="setDifficulty"
            />
            <div class="slider-labels">
              <span v-for="d in [1, 2, 3] as Difficulty[]" :key="d" :class="{ on: settings.difficulty === d }" @click="settings.difficulty = d">
                {{ difficultyLabels[d] }}
              </span>
            </div>
          </div>
          <p class="muted small">{{ difficultyHelp }}</p>
          <label class="toggle">
            <input v-model="settings.includeEasier" type="checkbox" :disabled="settings.difficulty === 1" />
            Include easier questions too
          </label>
        </div>
        <div>
          <h2>Question types</h2>
          <label class="toggle"><input v-model="settings.choice" type="checkbox" /> Multiple choice (6 options)</label>
          <label class="toggle"><input v-model="settings.text" type="checkbox" /> Type the answer</label>

          <h2 class="mt">How many?</h2>
          <div class="seg" role="radiogroup" aria-label="Number of questions">
            <button
              v-for="c in countOptions"
              :key="c"
              type="button"
              role="radio"
              :aria-checked="settings.count === c"
              :class="{ on: settings.count === c }"
              @click="settings.count = c"
            >
              {{ c === 0 ? 'All' : c }}
            </button>
          </div>
        </div>
      </div>

      <div class="start-row">
        <button type="button" class="btn btn-primary btn-lg" :disabled="!pool.length" @click="start()">
          <template v-if="!settings.topics.length">Pick at least one topic</template>
          <template v-else>Start {{ plannedCount }} question{{ plannedCount === 1 ? '' : 's' }}</template>
        </button>
        <span v-if="settings.topics.length" class="muted small">{{ pool.length }} questions match your settings</span>
      </div>
    </section>

    <!-- ================= PLAY ================= -->
    <section v-else-if="phase === 'play' && q" class="quiz-play">
      <div class="quiz-top">
        <span class="muted">Question {{ current + 1 }} of {{ run.length }}</span>
        <span class="muted">Score {{ score }}/{{ history.length }}</span>
        <button type="button" class="link-btn" @click="quit">End quiz</button>
      </div>
      <div class="progress"><div :style="{ width: `${(current / run.length) * 100}%` }"></div></div>

      <div class="question-card">
        <div class="q-meta">
          <span class="pill" :style="{ '--accent': topicById(q.topic)?.color }">{{ topicById(q.topic)?.name }}</span>
          <span class="tag" :class="`d${q.difficulty}`">{{ difficultyLabels[q.difficulty] }}</span>
          <span class="tag">{{ q.type === 'choice' ? 'Multiple choice' : 'Type your answer' }}</span>
        </div>
        <h2 class="q-text" v-html="renderInline(q.question)"></h2>
        <pre v-if="q.code" class="code"><code class="hljs" v-html="codeHtml"></code></pre>

        <!-- Multiple choice -->
        <div v-if="q.type === 'choice'" class="choices">
          <button
            v-for="(opt, i) in options"
            :key="i"
            type="button"
            class="choice"
            :class="choiceClass(i)"
            :disabled="submitted"
            @click="selected = i"
          >
            <span class="letter">{{ letters[i] }}</span>
            <span v-html="renderInline(opt)"></span>
          </button>
        </div>

        <!-- Typed answer -->
        <form v-else class="text-answer" @submit.prevent="submit">
          <input
            ref="textInput"
            v-model="typed"
            type="text"
            :disabled="submitted"
            placeholder="Type your answer and press Enter"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            :class="{ correct: submitted && wasCorrect, wrong: submitted && !wasCorrect }"
          />
        </form>

        <!-- Feedback -->
        <div v-if="submitted" class="feedback" :class="wasCorrect ? 'good' : 'bad'">
          <strong>{{ wasCorrect ? 'Correct!' : 'Not quite.' }}</strong>
          <span v-if="q.type === 'text' && !wasCorrect">
            Accepted answer{{ q.answers.length > 1 ? 's' : '' }}:
            <span v-for="(a, i) in q.answers" :key="i"><code>{{ a }}</code><span v-if="i < q.answers.length - 1">, </span></span>
          </span>
          <p v-if="q.explain" class="explain" v-html="renderInline(q.explain)"></p>
          <button v-if="q.type === 'text' && !wasCorrect" type="button" class="link-btn" @click="overrideCorrect">
            I meant that — mark me correct
          </button>
        </div>

        <div class="q-actions">
          <span class="muted small kbd-hint">
            <template v-if="q.type === 'choice'">Keys: <kbd>1</kbd>–<kbd>6</kbd> to pick, </template><kbd>Enter</kbd> to
            {{ submitted ? 'continue' : 'submit' }}
          </span>
          <button
            v-if="!submitted"
            type="button"
            class="btn btn-primary"
            :disabled="q.type === 'choice' ? selected === null : !typed.trim()"
            @click="submit"
          >
            Submit
          </button>
          <button v-else type="button" class="btn btn-primary" @click="nextQuestion">
            {{ current < run.length - 1 ? 'Next question' : 'See results' }}
          </button>
        </div>
      </div>
    </section>

    <!-- ================= RESULTS ================= -->
    <section v-else class="quiz-done">
      <h1>Results</h1>
      <div class="score-card">
        <div class="score-ring" :style="{ '--p': percent }">
          <span>{{ percent }}%</span>
        </div>
        <div>
          <p class="score-line">{{ score }} out of {{ history.length }} correct</p>
          <p class="muted">{{ verdict }}</p>
        </div>
      </div>

      <div class="panel">
        <h2>By topic</h2>
        <div v-for="r in byTopic" :key="r.topic?.id" class="bar-row">
          <RouterLink :to="`/notes/${r.topic?.id}`" class="bar-label">{{ r.topic?.name }}</RouterLink>
          <div class="bar"><div :style="{ width: `${(r.right / r.total) * 100}%`, background: r.topic?.color }"></div></div>
          <span class="muted small">{{ r.right }}/{{ r.total }}</span>
        </div>
      </div>

      <div class="start-row">
        <button v-if="missed.length" type="button" class="btn btn-primary" @click="start(shuffle(missed.map((m) => m.question)))">
          Retry the {{ missed.length }} I missed
        </button>
        <button type="button" class="btn" @click="start()">New quiz, same settings</button>
        <button type="button" class="btn" @click="phase = 'setup'">Change settings</button>
      </div>

      <div v-if="missed.length" class="panel">
        <h2>Review what you missed</h2>
        <div v-for="(m, i) in missed" :key="i" class="review-item">
          <div class="q-meta">
            <span class="pill" :style="{ '--accent': topicById(m.question.topic)?.color }">{{ topicById(m.question.topic)?.short }}</span>
            <span class="tag" :class="`d${m.question.difficulty}`">{{ difficultyLabels[m.question.difficulty] }}</span>
          </div>
          <p class="review-q" v-html="renderInline(m.question.question)"></p>
          <pre v-if="m.question.code" class="code small-code"><code>{{ m.question.code }}</code></pre>
          <p class="small">
            <span class="bad-text">You said:</span> <span v-html="renderInline(m.given)"></span><br />
            <span class="good-text">Answer:</span>
            <span v-html="renderInline(m.question.type === 'choice' ? m.question.answer : (m.question.answers[0] ?? ''))"></span>
          </p>
          <p v-if="m.question.explain" class="muted small" v-html="renderInline(m.question.explain)"></p>
        </div>
      </div>
    </section>
  </main>
</template>
