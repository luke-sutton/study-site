<script setup lang="ts">
// "Build an App": one guide page listing everything a complete web app needs, in the order to add it,
// with links into the notes. Content lives in content/build-a-web-app.md.
// - Each stage is a collapsible card, one open at a time; Previous/Next buttons move between stages.
// - Ticks and choices are saved in localStorage (keys below), so they survive reloads and following a Read link.
// - "Personal project" ('first') hides checklist items tagged {later}; "Production app" ('full') shows everything.
// - "Type of app" (frontend / backend / full stack) and a few follow-up questions for that type
//   (calls an API? has its own database? users sign in? personal data? files or email?) tailor the page: checklist items, prose,
//   tables and Read links whose tags don't match are hidden (see tailorMarkdown in lib/content.ts),
//   and so is any stage left with no items.
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  APP_FEATURES,
  APP_TYPES,
  DEFAULT_FEATURES,
  appProfile,
  buildGuide,
  tagsMatch,
  tailorMarkdown,
  type AppFeature,
  type AppType,
  type GuideItem,
  type GuideStage,
} from '@/lib/content'
import { renderInline, renderNote } from '@/lib/markdown'
import MarkdownBody from '@/components/MarkdownBody.vue'

const PROGRESS_KEY = 'build-progress'
const MODE_KEY = 'build-mode'
const APP_TYPE_KEY = 'build-app-type'
const FEATURES_KEY = 'build-features'
type Mode = 'full' | 'first'

/** Reads saved JSON, or undefined if there's none or it's broken */
function readSaved(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
}

// ---- Type of app: frontend only, backend only or full stack (the default) ----
const savedType = readSaved(APP_TYPE_KEY)
const appType = ref<AppType>(APP_TYPES.some((t) => t.id === savedType) ? (savedType as AppType) : 'fullstack')
watch(appType, (t) => localStorage.setItem(APP_TYPE_KEY, JSON.stringify(t)))
const appTypeInfo = computed(() => APP_TYPES.find((t) => t.id === appType.value)!)

// ---- Follow-up questions, answered separately for each type of app ----
function loadFeatures(): Record<AppType, Record<AppFeature, boolean>> {
  const answers = structuredClone(DEFAULT_FEATURES)
  const saved = readSaved(FEATURES_KEY) as Record<string, Record<string, unknown>> | undefined
  for (const t of APP_TYPES) {
    for (const f of APP_FEATURES) {
      const v = saved?.[t.id]?.[f.id]
      if (typeof v === 'boolean') answers[t.id][f.id] = v
    }
  }
  return answers
}
const features = ref(loadFeatures())
watch(features, (f) => localStorage.setItem(FEATURES_KEY, JSON.stringify(f)), { deep: true })
/** Are this type's answers already its defaults? (disables the "Default options" button) */
const atDefaults = computed(() =>
  APP_FEATURES.every((f) => features.value[appType.value][f.id] === DEFAULT_FEATURES[appType.value][f.id]),
)
function resetFeatures() {
  features.value[appType.value] = { ...DEFAULT_FEATURES[appType.value] }
}
const questions = computed(() =>
  APP_FEATURES.filter(
    (f) =>
      f.types.includes(appType.value) &&
      // Sign-in needs an API to protect: a Frontend app is asked once "Calls an API" is on
      !(f.id === 'auth' && appType.value === 'frontend' && !features.value.frontend.api),
  ),
)

/** What the chosen app has: used to match the guide's tags */
const profile = computed(() => appProfile(appType.value, features.value[appType.value]))

// ---- The guide, tailored to the app ----
const intro = computed(() => renderNote(tailorMarkdown(buildGuide.intro, profile.value)).html)
const stages = computed(() =>
  buildGuide.stages.map((s) => ({
    ...s,
    beforeHtml: renderNote(tailorMarkdown(s.before, profile.value)).html,
    afterHtml: renderNote(tailorMarkdown(s.after, profile.value)).html,
    items: s.items.filter((i) => tagsMatch(i.tags, profile.value)).map((i) => ({ ...i, html: renderInline(i.text) })),
  })),
)
type Stage = (typeof stages.value)[number]

// ---- Mode: personal project ('first') or production app ('full') ----
const mode = ref<Mode>(readSaved(MODE_KEY) === 'full' ? 'full' : 'first')
watch(mode, (m) => localStorage.setItem(MODE_KEY, JSON.stringify(m)))

function itemsFor(s: Stage) {
  return s.items.filter((i) => mode.value === 'full' || !i.later)
}
/** The stages shown, numbered in order (pos) so hidden stages leave no gaps */
const visibleStages = computed(() => stages.value.filter((s) => itemsFor(s).length > 0).map((s, i) => ({ ...s, pos: i + 1 })))
type VisibleStage = (typeof visibleStages.value)[number]

// ---- Progress ----
const savedDone = readSaved(PROGRESS_KEY)
const done = ref(new Set<string>(Array.isArray(savedDone) ? savedDone.filter((x) => typeof x === 'string') : []))
watch(done, (d) => localStorage.setItem(PROGRESS_KEY, JSON.stringify([...d])))

function toggleItem(item: GuideItem) {
  const next = new Set(done.value)
  if (next.has(item.id)) next.delete(item.id)
  else next.add(item.id)
  done.value = next
}

function doneIn(s: Stage) {
  return itemsFor(s).filter((i) => done.value.has(i.id)).length
}
function isComplete(s: Stage) {
  return doneIn(s) === itemsFor(s).length
}
const totalItems = computed(() => visibleStages.value.reduce((n, s) => n + itemsFor(s).length, 0))
const totalDone = computed(() => visibleStages.value.reduce((n, s) => n + doneIn(s), 0))
const percent = computed(() => (totalItems.value ? Math.round((totalDone.value / totalItems.value) * 100) : 0))

function resetProgress() {
  if (!confirm('Untick every item on this page?')) return
  done.value = new Set()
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
function goTo(to: VisibleStage) {
  openStage(to, true)
}
function neighbour(s: VisibleStage, step: -1 | 1): VisibleStage | undefined {
  const list = visibleStages.value
  return list[list.findIndex((x) => x.num === s.num) + step]
}

// Opening /build#5-design-the-database (or clicking a contents link) opens that stage
const route = useRoute()
function openFromHash(hash: string) {
  const s = buildGuide.stages.find((x) => `#${x.id}` === hash)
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
              <template v-if="mode === 'full'">
                Adds the items marked <span class="later-tag">Later</span>: what an app needs once real people rely on it, such as
                separate staging and production environments, monitoring and alerts, end-to-end tests, rate limiting,
                backups and restore tests, safe releases with rollbacks, and privacy processes like data deletion requests.
              </template>
              <template v-else>
                The essentials for a learning or portfolio project. Choose <strong>Production app</strong> to add what real
                users and real data need: monitoring, backups, safe releases, stronger security and privacy processes.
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
            <p class="build-hint muted small">{{ appTypeInfo.hint }}</p>
            <button type="button" class="link-btn small build-defaults" :disabled="atDefaults" @click="resetFeatures">
              Default options
            </button>
          </div>

          <div class="build-control">
            <div id="needs-label" class="build-control-label">What does it need?</div>
            <div class="build-needs" role="group" aria-labelledby="needs-label">
              <label v-for="q in questions" :key="q.id" class="build-switch">
                <input v-model="features[appType][q.id]" type="checkbox" role="switch" />
                <span class="build-switch-track" aria-hidden="true"></span>
                <span class="build-switch-text">
                  {{ q.label }}
                  <span class="muted small">{{ q.hint }}</span>
                </span>
              </label>
            </div>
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

        <section
          v-for="s in visibleStages"
          :key="s.num"
          class="stage-card"
          :class="{ open: open.has(s.num), complete: isComplete(s) }"
        >
          <h2 :id="s.id" class="stage-heading">
            <button
              type="button"
              class="stage-toggle"
              :aria-expanded="open.has(s.num)"
              :aria-controls="`${s.id}-body`"
              @click="toggleStage(s)"
            >
              <span class="stage-num" aria-hidden="true">{{ isComplete(s) ? '✓' : s.pos }}</span>
              <span class="stage-text">
                <span class="stage-title"><span class="sr-only">{{ s.pos }}. </span>{{ s.title }}</span>
                <span class="stage-why">{{ s.why }}</span>
              </span>
              <span class="stage-count" :aria-label="`${doneIn(s)} of ${itemsFor(s).length} done`">
                {{ doneIn(s) }}/{{ itemsFor(s).length }}
              </span>
              <span class="stage-chevron" aria-hidden="true"></span>
            </button>
          </h2>

          <div v-show="open.has(s.num)" :id="`${s.id}-body`" class="stage-body">
            <MarkdownBody v-if="s.before" :html="s.beforeHtml" />
            <ul class="stage-checklist">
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

            <MarkdownBody v-if="s.after" :html="s.afterHtml" />

            <div class="pager stage-pager">
              <button v-if="neighbour(s, -1)" type="button" class="pager-link" @click="goTo(neighbour(s, -1)!)">
                <span class="muted small">← Previous</span>{{ neighbour(s, -1)!.pos }}. {{ neighbour(s, -1)!.title }}
              </button>
              <span v-else></span>
              <button v-if="neighbour(s, 1)" type="button" class="pager-link next" @click="goTo(neighbour(s, 1)!)">
                <span class="muted small">Next →</span>{{ neighbour(s, 1)!.pos }}. {{ neighbour(s, 1)!.title }}
              </button>
            </div>
          </div>
        </section>

      </div>

      <nav class="toc" aria-label="On this page">
        <div class="toc-title">On this page</div>
        <a
          v-for="s in visibleStages"
          :key="s.id"
          :href="`#${s.id}`"
          class="toc-stage"
          :class="{ complete: isComplete(s) }"
          @click.prevent="goTo(s)"
        >
          <span>{{ s.pos }}. {{ s.title }}</span>
          <span class="toc-count">{{ doneIn(s) }}/{{ itemsFor(s).length }}</span>
        </a>
      </nav>
    </div>
  </main>
</template>
