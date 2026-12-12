<script setup lang="ts">
// "Build an App": one guide page listing everything a complete web app needs, in the order to add it,
// with links into the notes. Content lives in content/build-a-web-app.md and content/build-examples/.
// - Each stage is a collapsible card, one open at a time; Previous/Next buttons move between stages.
// - Checklist ticks are saved in localStorage.
// - "Personal project" hides checklist items tagged {later} (and stages left with no items);
//   "Production app" shows everything. Saved as mode 'first' / 'full'.
// - "Type of app" (frontend / backend / full stack) hides items tagged {backend} or {frontend} that the
//   app doesn't need, and stages left with no items.
// - An optional worked example (RoomBook, off by default) adds a box to every stage. Only examples of the
//   chosen type of app are offered; stages that example doesn't need are marked "Not needed" and left out
//   of the progress counts.
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { APP_TYPES, buildExamples, buildGuide, type AppType, type GuideItem, type GuideStage } from '@/lib/content'
import { renderInline, renderNote } from '@/lib/markdown'
import MarkdownBody from '@/components/MarkdownBody.vue'

const PROGRESS_KEY = 'build-progress'
const MODE_KEY = 'build-mode'
const EXAMPLE_KEY = 'build-example'
const APP_TYPE_KEY = 'build-app-type'
const SHOW_EXAMPLE_KEY = 'build-show-example'
type Mode = 'full' | 'first'

const intro = renderNote(buildGuide.intro).html
const outro = renderNote(buildGuide.outro)
const stages = buildGuide.stages.map((s) => ({
  ...s,
  beforeHtml: renderNote(s.before).html,
  afterHtml: renderNote(s.after).html,
  items: s.items.map((i) => ({ ...i, html: renderInline(i.text) })),
}))
type Stage = (typeof stages)[number]

// ---- Type of app: frontend only, backend only or full stack (the default) ----
const savedType = localStorage.getItem(APP_TYPE_KEY)
const appType = ref<AppType>(APP_TYPES.some((t) => t.id === savedType) ? (savedType as AppType) : 'fullstack')
watch(appType, (t) => localStorage.setItem(APP_TYPE_KEY, t))
const appTypeInfo = computed(() => APP_TYPES.find((t) => t.id === appType.value)!)

/** Does this type of app need the item? (ignores the Personal / Production choice) */
function fitsType(i: GuideItem) {
  return !(i.backend && appType.value === 'frontend') && !(i.frontend && appType.value === 'backend')
}

// ---- Worked example: optional (off by default), offered only for the chosen type of app ----
const examples = buildExamples.map((e) => ({
  ...e,
  introHtml: renderNote(e.intro).html,
  stageHtml: Object.fromEntries(Object.entries(e.stages).map(([n, s]) => [n, renderNote(s.body).html])) as Record<number, string>,
}))
const showExample = ref(localStorage.getItem(SHOW_EXAMPLE_KEY) === 'true')
watch(showExample, (on) => localStorage.setItem(SHOW_EXAMPLE_KEY, String(on)))
const examplesForType = computed(() => examples.filter((e) => e.type === appType.value))
const exampleId = ref(localStorage.getItem(EXAMPLE_KEY) ?? '')
// Keep the choice valid for the current type of app
watch(
  examplesForType,
  (list) => {
    if (!list.some((e) => e.id === exampleId.value)) exampleId.value = list[0]?.id ?? ''
  },
  { immediate: true },
)
watch(exampleId, (id) => localStorage.setItem(EXAMPLE_KEY, id))
/** The example shown in the stages, or undefined when worked examples are off */
const example = computed(() => (showExample.value ? examplesForType.value.find((e) => e.id === exampleId.value) : undefined))

function skipReason(s: Stage): string {
  return example.value?.stages[s.num]?.skip ?? ''
}

// ---- Mode: personal project ('first') or production app ('full') ----
// Personal project is the default; Production app only if the visitor chose it before
const mode = ref<Mode>(localStorage.getItem(MODE_KEY) === 'full' ? 'full' : 'first')
watch(mode, (m) => localStorage.setItem(MODE_KEY, m))

function itemsFor(s: Stage) {
  return s.items.filter((i) => fitsType(i) && (mode.value === 'full' || !i.later))
}
const visibleStages = computed(() => stages.filter((s) => itemsFor(s).length > 0))
/** Stages the chosen type of app doesn't need at all */
const typeHiddenCount = computed(() => stages.filter((s) => !s.items.some(fitsType)).length)
/** Further stages hidden only because of "Personal project" */
const laterHiddenCount = computed(() => stages.filter((s) => s.items.some(fitsType) && itemsFor(s).length === 0).length)
const skippedCount = computed(() => visibleStages.value.filter((s) => skipReason(s)).length)

// ---- Progress (stages the chosen kind of app skips don't count) ----
function loadProgress(): Set<string> {
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '[]')
    return new Set(Array.isArray(saved) ? saved.filter((x) => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}
const done = ref(loadProgress())

function toggleItem(item: GuideItem) {
  const next = new Set(done.value)
  if (next.has(item.id)) next.delete(item.id)
  else next.add(item.id)
  done.value = next
  localStorage.setItem(PROGRESS_KEY, JSON.stringify([...next]))
}

function countable(s: Stage) {
  return skipReason(s) ? [] : itemsFor(s)
}
function doneIn(s: Stage) {
  return countable(s).filter((i) => done.value.has(i.id)).length
}
function isComplete(s: Stage) {
  return !skipReason(s) && doneIn(s) === countable(s).length
}
const totalItems = computed(() => visibleStages.value.reduce((n, s) => n + countable(s).length, 0))
const totalDone = computed(() => visibleStages.value.reduce((n, s) => n + doneIn(s), 0))
const percent = computed(() => (totalItems.value ? Math.round((totalDone.value / totalItems.value) * 100) : 0))

function resetProgress() {
  if (!confirm('Untick every item on this page?')) return
  done.value = new Set()
  localStorage.removeItem(PROGRESS_KEY)
}

// ---- Open / closed stages: one card open at a time ----
const open = ref(new Set<number>())

/** Scroll a stage's heading into view, e.g. after a long card above it has closed. */
function scrollToStage(s: GuideStage, always = false) {
  nextTick(() => {
    const el = document.getElementById(s.id)
    if (!el) return
    const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 60
    const top = el.getBoundingClientRect().top
    if (always || top < headerH || top > window.innerHeight - 80) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

/** Open one stage (closing any other) and show it. */
function openStage(s: GuideStage, always = false) {
  open.value = new Set([s.num])
  history.replaceState(history.state, '', `#${s.id}`)
  scrollToStage(s, always)
}

function toggleStage(s: GuideStage) {
  if (open.value.has(s.num)) open.value = new Set()
  else openStage(s)
}

/** Previous/Next and the contents links: open that stage and scroll its heading to the top. */
function goTo(to: Stage) {
  openStage(to, true)
}
function neighbour(s: Stage, step: -1 | 1): Stage | undefined {
  const list = visibleStages.value
  return list[list.indexOf(s) + step]
}

// Opening /build#6-design-the-database (or clicking a contents link) opens that stage
const route = useRoute()
function openFromHash(hash: string) {
  const s = stages.find((x) => `#${x.id}` === hash)
  if (s && !open.value.has(s.num)) open.value = new Set([s.num])
}
watch(() => route.hash, openFromHash, { immediate: true })
</script>

<template>
  <main class="page project-page build-page">
    <h1 class="note-title">{{ buildGuide.title }}</h1>
    <div class="note-body-wrap">
      <div class="build-main">
        <MarkdownBody :html="intro" />

        <div class="build-controls">
          <div class="build-control">
            <div id="mode-label" class="build-control-label">Checklist</div>
            <div class="build-choices" role="radiogroup" aria-labelledby="mode-label">
              <button
                type="button"
                role="radio"
                :aria-checked="mode === 'first'"
                :class="{ active: mode === 'first' }"
                @click="mode = 'first'"
              >
                Personal project
              </button>
              <button
                type="button"
                role="radio"
                :aria-checked="mode === 'full'"
                :class="{ active: mode === 'full' }"
                @click="mode = 'full'"
              >
                Production app
              </button>
            </div>
            <p class="build-hint muted small">
              <template v-if="mode === 'full'">Everything an app with real users and real data needs. Items marked <span class="later-tag">Later</span> can wait for a personal project.</template>
              <template v-else>
                Only what a learning or portfolio project needs: items marked <em>Later</em> are hidden.
                <template v-if="laterHiddenCount">{{ laterHiddenCount }} more {{ laterHiddenCount === 1 ? 'stage is' : 'stages are' }} hidden.</template>
              </template>
            </p>
          </div>

          <div class="build-control">
            <div id="type-label" class="build-control-label">Type of app</div>
            <div class="build-choices" role="radiogroup" aria-labelledby="type-label">
              <button
                v-for="t in APP_TYPES"
                :key="t.id"
                type="button"
                role="radio"
                :aria-checked="appType === t.id"
                :class="{ active: appType === t.id }"
                @click="appType = t.id"
              >
                {{ t.label }}
              </button>
            </div>
            <p class="build-hint muted small">
              {{ appTypeInfo.hint }}
              <template v-if="typeHiddenCount">{{ typeHiddenCount }} {{ typeHiddenCount === 1 ? 'stage doesn’t' : 'stages don’t' }} apply and {{ typeHiddenCount === 1 ? 'is' : 'are' }} hidden.</template>
            </p>
          </div>

          <div class="build-control">
            <div class="build-control-head">
              <div id="example-label" class="build-control-label">Worked example: what kind of app?</div>
              <label class="build-switch">
                <input v-model="showExample" type="checkbox" role="switch" />
                <span class="build-switch-track" aria-hidden="true"></span>
                <span>Show a worked example</span>
              </label>
            </div>
            <template v-if="showExample">
              <div class="build-choices" role="radiogroup" aria-labelledby="example-label">
                <button
                  v-for="e in examplesForType"
                  :key="e.id"
                  type="button"
                  role="radio"
                  :aria-checked="exampleId === e.id"
                  :class="{ active: exampleId === e.id }"
                  @click="exampleId = e.id"
                >
                  {{ e.label }}
                </button>
              </div>
              <p v-if="example" class="build-hint muted small">
                {{ example.summary }}
                <template v-if="skippedCount">{{ skippedCount }} {{ skippedCount === 1 ? 'stage isn’t' : 'stages aren’t' }} needed for this example.</template>
              </p>
            </template>
            <p v-else class="build-hint muted small">Off: the guide stays generic. Turn it on to see how one example app, RoomBook, handles each stage.</p>
          </div>

          <div class="build-progress">
            <div
              class="build-progress-bar"
              role="progressbar"
              :aria-valuenow="percent"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-label="Checklist progress"
            >
              <span :style="{ width: `${percent}%` }"></span>
            </div>
            <span class="small"><strong>{{ totalDone }}</strong> of {{ totalItems }} done</span>
          </div>

          <div class="build-actions">
            <button type="button" class="link-btn small" :disabled="!done.size" @click="resetProgress">Reset progress</button>
          </div>
        </div>

        <details v-if="example" class="example-about">
          <summary>
            <span class="example-label">The example app</span>
            <span class="example-about-title">{{ example.title }}</span>
          </summary>
          <MarkdownBody :html="example.introHtml" />
        </details>

        <section
          v-for="s in visibleStages"
          :key="s.num"
          class="stage-card"
          :class="{ open: open.has(s.num), complete: isComplete(s), skipped: !!skipReason(s) }"
        >
          <h2 :id="s.id" class="stage-heading">
            <button
              type="button"
              class="stage-toggle"
              :aria-expanded="open.has(s.num)"
              :aria-controls="`${s.id}-body`"
              @click="toggleStage(s)"
            >
              <span class="stage-num" aria-hidden="true">{{ isComplete(s) ? '✓' : s.num }}</span>
              <span class="stage-text">
                <span class="stage-title"><span class="sr-only">{{ s.num }}. </span>{{ s.title }}</span>
                <span class="stage-why">{{ s.why }}</span>
              </span>
              <span v-if="skipReason(s)" class="stage-count skip-tag">Not needed</span>
              <span v-else class="stage-count" :aria-label="`${doneIn(s)} of ${countable(s).length} done`">
                {{ doneIn(s) }}/{{ countable(s).length }}
              </span>
              <span class="stage-chevron" aria-hidden="true"></span>
            </button>
          </h2>

          <div v-show="open.has(s.num)" :id="`${s.id}-body`" class="stage-body">
            <aside v-if="skipReason(s) && example" class="example-box skip-box">
              <div class="example-label">Not needed for this kind of app · {{ example.label }}</div>
              <p class="skip-reason">{{ skipReason(s).charAt(0).toUpperCase() + skipReason(s).slice(1) }}</p>
              <MarkdownBody v-if="example.stages[s.num]?.body" :html="example.stageHtml[s.num] ?? ''" />
            </aside>

            <MarkdownBody v-if="s.before" :html="s.beforeHtml" />
            <ul v-if="!skipReason(s)" class="stage-checklist">
              <li v-for="item in itemsFor(s)" :key="item.id" :class="{ checked: done.has(item.id) }">
                <label>
                  <input type="checkbox" :checked="done.has(item.id)" @change="toggleItem(item)" />
                  <span class="item-text"
                    ><span v-html="item.html"></span>
                    <span v-if="item.later" class="later-tag">Later</span></span
                  >
                </label>
              </li>
            </ul>

            <aside v-if="!skipReason(s) && example?.stages[s.num]" class="example-box">
              <div class="example-label">In our example · {{ example.label }}</div>
              <MarkdownBody :html="example.stageHtml[s.num] ?? ''" />
            </aside>

            <MarkdownBody v-if="s.after" :html="s.afterHtml" />

            <div class="pager stage-pager">
              <button v-if="neighbour(s, -1)" type="button" class="pager-link" @click="goTo(neighbour(s, -1)!)">
                <span class="muted small">← Previous</span>{{ neighbour(s, -1)!.num }}. {{ neighbour(s, -1)!.title }}
              </button>
              <span v-else></span>
              <button v-if="neighbour(s, 1)" type="button" class="pager-link next" @click="goTo(neighbour(s, 1)!)">
                <span class="muted small">Next →</span>{{ neighbour(s, 1)!.num }}. {{ neighbour(s, 1)!.title }}
              </button>
            </div>
          </div>
        </section>

        <MarkdownBody :html="outro.html" />
      </div>

      <nav class="toc" aria-label="On this page">
        <div class="toc-title">On this page</div>
        <a
          v-for="s in visibleStages"
          :key="s.id"
          :href="`#${s.id}`"
          class="toc-stage"
          :class="{ complete: isComplete(s), skipped: !!skipReason(s) }"
          @click.prevent="goTo(s)"
        >
          <span>{{ s.num }}. {{ s.title }}</span>
          <span class="toc-count">{{ skipReason(s) ? '–' : `${doneIn(s)}/${countable(s).length}` }}</span>
        </a>
        <a v-for="h in outro.toc.filter((h) => h.depth === 2)" :key="h.id" :href="`#${h.id}`">{{ h.text }}</a>
      </nav>
    </div>
  </main>
</template>
