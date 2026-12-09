<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { topics, notes, notesForTopic, topicById, questionCount, type NotePage } from '@/lib/content'
import { renderNote } from '@/lib/markdown'

const route = useRoute()
const router = useRouter()
const topicId = computed(() => (route.params.topic as string) || '')
const pageSlug = computed(() => (route.params.page as string) || '')
const topic = computed(() => topicById(topicId.value))
const topicNotes = computed(() => notesForTopic(topicId.value))
const note = computed(() => topicNotes.value.find((n) => n.slug === pageSlug.value))
const rendered = computed(() => (note.value ? renderNote(note.value.body) : null))

// ---- Code tabs (same code in several languages) ----
// Choosing a language switches every tab group on the page and is remembered.
const prose = ref<HTMLElement | null>(null)
const preferredLang = ref(localStorage.getItem('code-lang') ?? '')

function applyCodeLang(lang: string) {
  prose.value?.querySelectorAll<HTMLElement>('.code-tabs').forEach((group) => {
    if (!group.querySelector(`.code-tab[data-lang="${lang}"]`)) return
    group.querySelectorAll('.code-tab').forEach((t) => t.classList.toggle('active', (t as HTMLElement).dataset.lang === lang))
    group.querySelectorAll('pre.code').forEach((p) => p.classList.toggle('active', (p as HTMLElement).dataset.lang === lang))
  })
}

function onProseClick(e: MouseEvent) {
  // Internal links inside notes (e.g. "/notes/javascript/loops") navigate without a full reload.
  const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="/"]')
  if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    e.preventDefault()
    router.push(link.getAttribute('href')!)
    return
  }
  const tab = (e.target as HTMLElement).closest<HTMLElement>('.code-tab')
  if (!tab?.dataset.lang) return
  preferredLang.value = tab.dataset.lang
  localStorage.setItem('code-lang', tab.dataset.lang)
  applyCodeLang(tab.dataset.lang)
}

watch(rendered, () => nextTick(() => preferredLang.value && applyCodeLang(preferredLang.value)), { immediate: true })

// The programming languages share the same page names (Loops, Functions…),
// so a language page links to the same page in the other languages.
const LANGUAGES = ['javascript', 'typescript', 'python', 'csharp', 'swift']
const related = computed(() =>
  note.value && LANGUAGES.includes(topicId.value)
    ? notes.filter((n) => n.slug === note.value!.slug && n.topic !== topicId.value && LANGUAGES.includes(n.topic))
    : [],
)
const pad = (n: number) => String(n).padStart(2, '0')

const index = computed(() => (note.value ? topicNotes.value.indexOf(note.value) : -1))
const prev = computed(() => (index.value > 0 ? topicNotes.value[index.value - 1] : undefined))
const next = computed(() => (index.value >= 0 ? topicNotes.value[index.value + 1] : undefined))

// Sidebar: which topic groups are expanded
const open = ref(new Set<string>([topicId.value]))
watch(topicId, (id) => id && open.value.add(id))
function toggle(id: string) {
  if (open.value.has(id)) open.value.delete(id)
  else open.value.add(id)
}
const sidebarOpen = ref(false)
watch(() => route.fullPath, () => (sidebarOpen.value = false))

// Search across every note
const query = ref('')
interface Hit {
  note: NotePage
  snippet: string
}
const results = computed<Hit[]>(() => {
  const q = query.value.trim().toLowerCase()
  if (q.length < 2) return []
  const hits: Hit[] = []
  for (const n of notes) {
    const inTitle = n.title.toLowerCase().includes(q)
    const pos = n.body.toLowerCase().indexOf(q)
    if (!inTitle && pos < 0) continue
    let snippet = ''
    if (pos >= 0) {
      const start = Math.max(0, pos - 60)
      snippet = (start ? '…' : '') + n.body.slice(start, pos + q.length + 80).replace(/[#*`>|]/g, '').replace(/\s+/g, ' ') + '…'
    }
    hits.push({ note: n, snippet })
    if (hits.length >= 40) break
  }
  return hits
})
</script>

<template>
  <div class="notes-layout">
    <button class="sidebar-toggle btn" type="button" @click="sidebarOpen = !sidebarOpen">
      {{ sidebarOpen ? 'Close menu' : 'Topics menu' }}
    </button>

    <aside class="notes-sidebar" :class="{ open: sidebarOpen }">
      <input v-model="query" class="search" type="search" placeholder="Search notes…" aria-label="Search notes" />
      <nav>
        <div v-for="t in topics" :key="t.id" class="side-group">
          <button
            type="button"
            class="side-topic"
            :class="{ active: t.id === topicId }"
            :style="{ '--accent': t.color }"
            :aria-expanded="open.has(t.id)"
            @click="toggle(t.id)"
          >
            <span class="dot"></span>
            {{ t.name }}
            <span class="chev">{{ open.has(t.id) ? '−' : '+' }}</span>
          </button>
          <ul v-if="open.has(t.id)">
            <li>
              <RouterLink :to="`/notes/${t.id}`" class="side-link" exact-active-class="active">Overview</RouterLink>
            </li>
            <li v-for="n in notesForTopic(t.id)" :key="n.slug">
              <RouterLink :to="`/notes/${t.id}/${n.slug}`" class="side-link" active-class="active">
                <span class="side-num">{{ pad(n.order) }}</span>{{ n.title }}
              </RouterLink>
            </li>
          </ul>
        </div>
      </nav>
    </aside>

    <main class="notes-main">
      <!-- Search results -->
      <section v-if="query.trim().length >= 2" class="search-results">
        <h1>Search: “{{ query }}”</h1>
        <p v-if="!results.length" class="muted">No notes match.</p>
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
      <article v-else-if="note && rendered" class="note">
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
        <div class="note-body-wrap">
          <div ref="prose" class="prose" v-html="rendered.html" @click="onProseClick"></div>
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
        <RouterLink v-if="questionCount(topic.id)" :to="{ path: '/quiz', query: { topics: topic.id } }" class="btn btn-primary">Quiz me on {{ topic.name }}</RouterLink>
      </section>

      <!-- All topics -->
      <section v-else class="topic-overview">
        <h1>Notes</h1>
        <p class="lead">Pick a topic. Each one is split into short pages you can read in order.</p>
        <div class="topic-grid compact">
          <RouterLink v-for="t in topics" :key="t.id" :to="`/notes/${t.id}`" class="topic-card link" :style="{ '--accent': t.color }">
            <div class="topic-badge">{{ t.short }}</div>
            <h2>{{ t.name }}</h2>
            <p>{{ notesForTopic(t.id).length }} pages</p>
          </RouterLink>
        </div>
      </section>
    </main>
  </div>
</template>
