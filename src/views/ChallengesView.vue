<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { challenges, challengeCount } from '@/lib/content'
import { renderNote } from '@/lib/markdown'
import MarkdownBody from '@/components/MarkdownBody.vue'

const route = useRoute()
const slug = computed(() => (route.params.slug as string) || '')
const page = computed(() => challenges.find((c) => c.slug === slug.value))
const rendered = computed(() => (page.value ? renderNote(page.value.body) : null))

const index = computed(() => (page.value ? challenges.indexOf(page.value) : -1))
const prev = computed(() => (index.value > 0 ? challenges[index.value - 1] : undefined))
const next = computed(() => (index.value >= 0 ? challenges[index.value + 1] : undefined))

// Pages without problems (e.g. "How to approach a coding interview") are guides shown first
const guides = computed(() => challenges.filter((c) => !c.problems.length))
const patterns = computed(() => challenges.filter((c) => c.problems.length))
const pad = (n: number) => String(n).padStart(2, '0')
</script>

<template>
  <!-- A single challenge page -->
  <div v-if="page && rendered" class="page project-page challenge-page">
    <div class="crumbs"><RouterLink to="/challenges">Coding Challenges</RouterLink> /</div>
    <h1 class="note-title">{{ page.title }}</h1>
    <div v-if="page.problems.length" class="project-meta">
      <span class="muted small">{{ page.problems.length }} {{ page.problems.length === 1 ? 'challenge' : 'challenges' }}:</span>
      <a v-for="p in page.problems" :key="p.id" :href="`#${p.id}`" class="tag">{{ p.title }}</a>
    </div>
    <div class="note-body-wrap">
      <MarkdownBody :html="rendered.html" />
      <nav v-if="rendered.toc.length > 2" class="toc" aria-label="On this page">
        <div class="toc-title">On this page</div>
        <a v-for="h in rendered.toc" :key="h.id" :href="`#${h.id}`" :class="`toc-${h.depth}`">{{ h.text }}</a>
      </nav>
    </div>
    <div class="pager">
      <RouterLink v-if="prev" :to="`/challenges/${prev.slug}`" class="pager-link">
        <span class="muted small">← Previous</span>{{ prev.title }}
      </RouterLink>
      <span v-else></span>
      <RouterLink v-if="next" :to="`/challenges/${next.slug}`" class="pager-link next">
        <span class="muted small">Next →</span>{{ next.title }}
      </RouterLink>
    </div>
  </div>

  <!-- All challenges -->
  <main v-else class="page challenges">
    <section class="hero">
      <h1>Coding Challenges</h1>
      <p class="lead">
        Interview-style problems grouped by pattern. Every challenge is solved with the same 8 steps, from understanding
        the problem to stating the complexity, with solutions in JavaScript, Python, Swift and C#.
      </p>
      <p class="muted small">{{ challengeCount }} challenges across {{ patterns.length }} patterns</p>
    </section>

    <section v-for="g in guides" :key="g.slug" class="challenge-start">
      <RouterLink :to="`/challenges/${g.slug}`" class="topic-card link challenge-guide">
        <span class="topic-badge">Start here</span>
        <h2>{{ g.title }}</h2>
        <p>{{ g.summary }}</p>
      </RouterLink>
    </section>

    <section class="topic-grid challenge-grid">
      <article v-for="c in patterns" :key="c.slug" class="topic-card challenge-card">
        <div class="project-card-top">
          <span class="topic-badge">{{ pad(c.order) }}</span>
          <span class="muted small">{{ c.problems.length }} {{ c.problems.length === 1 ? 'challenge' : 'challenges' }}</span>
        </div>
        <h2><RouterLink :to="`/challenges/${c.slug}`">{{ c.title }}</RouterLink></h2>
        <ul class="challenge-problems">
          <li v-for="p in c.problems" :key="p.id">
            <RouterLink :to="{ path: `/challenges/${c.slug}`, hash: `#${p.id}` }">{{ p.title }}</RouterLink>
          </li>
        </ul>
      </article>
    </section>
  </main>
</template>
