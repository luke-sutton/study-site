<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { topics, groupTopics, notes, notesForTopic, topicById, questionCount, loadNoteBody, loadAllNotes, loadTopicSummary, type NotePage } from '@/lib/content'
import { renderNote } from '@/lib/markdown'
import MarkdownBody from '@/components/MarkdownBody.vue'

const route = useRoute()
const topicId = computed(() => (route.params.topic as string) || '')
const pageSlug = computed(() => (route.params.page as string) || '')
const topic = computed(() => topicById(topicId.value))
const topicNotes = computed(() => notesForTopic(topicId.value))
const note = computed(() => topicNotes.value.find((n) => n.slug === pageSlug.value))
// The page's text is downloaded when it's opened; until then the title shows with "Loading…"
const body = ref<string | null>(null)
watch(
  note,
  async (n) => {
    body.value = null
    if (!n) return
    const text = await loadNoteBody(n)
    if (note.value !== n) return // the reader has moved on
    body.value = text
    // A link to a heading (#section) can only scroll once the text is on the page
    if (route.hash) nextTick(() => document.getElementById(decodeURIComponent(route.hash.slice(1)))?.scrollIntoView())
  },
  { immediate: true },
)
const rendered = computed(() => (body.value === null ? null : renderNote(body.value)))

// /notes/<topic>/summary: every page's "Remember" line and Quick recap on one page
const isSummary = computed(() => !!topic.value && pageSlug.value === 'summary' && !note.value)
const summary = ref<ReturnType<typeof renderNote> | null>(null)
watch(
  [isSummary, topicId],
  async ([on, id]) => {
    summary.value = null
    if (!on) return
    const md = await loadTopicSummary(id)
    if (isSummary.value && topicId.value === id) summary.value = renderNote(md)
  },
  { immediate: true },
)

// Topics in a compare group share the same page names (Loops, Joins…), so a page
// links to the page with the same slug in the other topics of its group.
const LANGUAGES = ['javascript', 'typescript', 'python', 'csharp']
const DATABASES = ['mssql', 'postgres']
const DOTNET = ['dotnet-api', 'dotnet-mvc']
const COMPARE_GROUPS = [LANGUAGES, DATABASES, DOTNET]
const related = computed(() => {
  const group = COMPARE_GROUPS.find((g) => g.includes(topicId.value))
  return note.value && group
    ? notes.filter((n) => n.slug === note.value!.slug && n.topic !== topicId.value && group.includes(n.topic))
    : []
})
const pad = (n: number) => String(n).padStart(2, '0')

const index = computed(() => (note.value ? topicNotes.value.indexOf(note.value) : -1))
const prev = computed(() => (index.value > 0 ? topicNotes.value[index.value - 1] : undefined))
const next = computed(() => (index.value >= 0 ? topicNotes.value[index.value + 1] : undefined))

// Sidebar: only one topic is expanded at a time: opening one closes the others.
const open = ref<string | null>(topicId.value || null)
watch(topicId, (id) => {
  if (id) open.value = id
})
function toggle(id: string) {
  open.value = open.value === id ? null : id
}

// Search across every note (their text is downloaded the first time someone searches)
const query = ref('')
const allNotes = ref<{ note: NotePage; body: string }[] | null>(null)
const searchLoading = ref(false)
watch(query, async (q) => {
  if (q.trim().length < 2 || allNotes.value || searchLoading.value) return
  searchLoading.value = true
  allNotes.value = await loadAllNotes()
  searchLoading.value = false
})
interface Hit {
  note: NotePage
  snippet: string
}
const results = computed<Hit[]>(() => {
  const q = query.value.trim().toLowerCase()
  if (q.length < 2 || !allNotes.value) return []
  const hits: Hit[] = []
  for (const { note: n, body } of allNotes.value) {
    const inTitle = n.title.toLowerCase().includes(q)
    const pos = body.toLowerCase().indexOf(q)
    if (!inTitle && pos < 0) continue
    let snippet = ''
    if (pos >= 0) {
      const start = Math.max(0, pos - 60)
      snippet = (start ? '…' : '') + body.slice(start, pos + q.length + 80).replace(/[#*`>|]/g, '').replace(/\s+/g, ' ') + '…'
    }
    hits.push({ note: n, snippet })
    if (hits.length >= 40) break
  }
  return hits
})
</script>

<template>
  <div class="notes-layout">
<aside class="notes-sidebar" aria-label="Topics">
      <input
        v-model="query"
        class="search"
        type="search"
        placeholder="Search notes…"
        aria-label="Search notes"
        enterkeyhint="search"
      />
      <nav>
        <template v-for="g in groupTopics(topics)" :key="g.group.id">
          <p class="side-heading">{{ g.group.name }}</p>
          <div v-for="t in g.topics" :key="t.id" class="side-group">
            <button
              type="button"
              class="side-topic"
              :class="{ active: t.id === topicId }"
              :style="{ '--accent': t.color }"
              :aria-expanded="open === t.id"
              @click="toggle(t.id)"
            >
              <span class="dot"></span>
              {{ t.name }}
              <span class="chev">{{ open === t.id ? '−' : '+' }}</span>
            </button>
            <ul v-if="open === t.id">
              <li>
                <RouterLink :to="`/notes/${t.id}`" class="side-link" exact-active-class="active">Overview</RouterLink>
              </li>
              <li>
                <RouterLink :to="`/notes/${t.id}/summary`" class="side-link" active-class="active">Topic summary</RouterLink>
              </li>
              <li v-for="n in notesForTopic(t.id)" :key="n.slug">
                <RouterLink :to="`/notes/${t.id}/${n.slug}`" class="side-link" active-class="active">
                  <span class="side-num">{{ pad(n.order) }}</span>{{ n.title }}
                </RouterLink>
              </li>
            </ul>
          </div>
        </template>
      </nav>
    </aside>

    <main class="notes-main">
      <!-- Search results -->
      <section v-if="query.trim().length >= 2" class="search-results">
        <h1>Search: “{{ query }}”</h1>
        <p v-if="searchLoading" class="muted">Searching…</p>
        <p v-else-if="!results.length" class="muted">No notes match.</p>
        <ul class="result-list">
          <li v-for="r in results" :key="r.note.topic + r.note.slug">
            <RouterLink :to="`/notes/${r.note.topic}/${r.note.slug}`" @click="query = ''">
              <span class="pill" :style="{ '--accent': topicById(r.note.topic)?.color }">{{ topicById(r.note.topic)?.short }}</span>
              <strong>{{ r.note.title }}</strong>
            </RouterLink>
            <p v-if="r.snippet" class="muted small">{{ r.snippet }}</p>
          </li>
        </ul>
      </section>

      <!-- A single note page -->
      <article v-else-if="note" class="note">
        <div class="crumbs">
          <RouterLink to="/notes">Notes</RouterLink> /
          <RouterLink :to="`/notes/${topicId}`">{{ topic?.name }}</RouterLink>
        </div>
        <h1 class="note-title" :style="{ '--accent': topic?.color }">{{ note.title }}</h1>
        <div v-if="related.length" class="compare">
          <span class="muted small">Compare with:</span>
          <RouterLink
            v-for="r in related"
            :key="r.topic"
            :to="`/notes/${r.topic}/${r.slug}`"
            class="pill"
            :style="{ '--accent': topicById(r.topic)?.color }"
          >
            {{ topicById(r.topic)?.name }}
          </RouterLink>
        </div>
        <p v-if="!rendered" class="muted">Loading…</p>
        <div v-else class="note-body-wrap">
          <MarkdownBody :html="rendered.html" />
          <nav v-if="rendered.toc.length > 2" class="toc" aria-label="On this page">
            <div class="toc-title">On this page</div>
            <a v-for="h in rendered.toc" :key="h.id" :href="`#${h.id}`" :class="`toc-${h.depth}`">{{ h.text }}</a>
          </nav>
        </div>
        <div class="pager">
          <RouterLink v-if="prev" :to="`/notes/${topicId}/${prev.slug}`" class="pager-link">
            <span class="muted small">← Previous</span>{{ prev.title }}
          </RouterLink>
          <span v-else></span>
          <RouterLink v-if="next" :to="`/notes/${topicId}/${next.slug}`" class="pager-link next">
            <span class="muted small">Next →</span>{{ next.title }}
          </RouterLink>
          <RouterLink v-else-if="questionCount(topicId)" :to="{ path: '/quiz', query: { topics: topicId } }" class="pager-link next">
            <span class="muted small">Finished? →</span>Quiz yourself on {{ topic?.name }}
          </RouterLink>
        </div>
      </article>

      <!-- Topic summary -->
      <article v-else-if="isSummary && topic" class="note">
        <div class="crumbs">
          <RouterLink to="/notes">Notes</RouterLink> /
          <RouterLink :to="`/notes/${topicId}`">{{ topic.name }}</RouterLink>
        </div>
        <h1 class="note-title" :style="{ '--accent': topic.color }">{{ topic.name }}: summary</h1>
        <p class="lead">The key points of every page in one place: each page's summary line and its quick recap. Open a page for the full explanation.</p>
        <p v-if="!summary" class="muted">Loading…</p>
        <div v-else class="note-body-wrap summary-body">
          <MarkdownBody :html="summary.html" />
          <nav v-if="summary.toc.length > 2" class="toc" aria-label="On this page">
            <div class="toc-title">On this page</div>
            <a v-for="h in summary.toc" :key="h.id" :href="`#${h.id}`" :class="`toc-${h.depth}`">{{ h.text }}</a>
          </nav>
        </div>
        <div class="summary-actions">
          <RouterLink :to="`/flashcards/${topic.id}`" class="btn">Flip the flashcards</RouterLink>
          <RouterLink v-if="questionCount(topic.id)" :to="{ path: '/quiz', query: { topics: topic.id } }" class="btn btn-primary">Quiz me on {{ topic.name }}</RouterLink>
        </div>
      </article>

      <!-- Topic overview -->
      <section v-else-if="topic" class="topic-overview">
        <div class="crumbs"><RouterLink to="/notes">Notes</RouterLink> /</div>
        <h1 class="note-title" :style="{ '--accent': topic.color }">{{ topic.name }}</h1>
        <p class="lead">{{ topic.description }}</p>
        <ol class="page-list">
          <li v-for="n in topicNotes" :key="n.slug">
            <RouterLink :to="`/notes/${topic.id}/${n.slug}`">{{ n.title }}</RouterLink>
          </li>
        </ol>
        <div class="summary-actions">
          <RouterLink :to="`/notes/${topic.id}/summary`" class="btn">Read the topic summary</RouterLink>
          <RouterLink v-if="questionCount(topic.id)" :to="{ path: '/quiz', query: { topics: topic.id } }" class="btn btn-primary">Quiz me on {{ topic.name }}</RouterLink>
        </div>
      </section>

      <!-- All topics -->
      <section v-else class="topic-overview">
        <h1>Notes</h1>
        <p class="lead">Pick a topic. Each one is split into short pages you can read in order.</p>
        <section v-for="g in groupTopics(topics)" :key="g.group.id" class="topic-section" :aria-labelledby="`notes-${g.group.id}`">
          <div class="topic-section-head">
            <h2 :id="`notes-${g.group.id}`">{{ g.group.name }}</h2>
            <p>{{ g.group.description }}</p>
          </div>
          <div class="topic-grid compact">
            <RouterLink v-for="t in g.topics" :key="t.id" :to="`/notes/${t.id}`" class="topic-card link" :style="{ '--accent': t.color }">
              <div class="topic-badge">{{ t.short }}</div>
              <h3>{{ t.name }}</h3>
              <p>{{ notesForTopic(t.id).length }} pages</p>
            </RouterLink>
          </div>
        </section>
      </section>
    </main>
  </div>
</template>
