<script setup lang="ts">
import { computed, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  challengeGuides,
  challengeSections,
  challenges,
  challengeCount,
  type ChallengeDifficulty,
} from '@/lib/content'
import { renderNote } from '@/lib/markdown'
import MarkdownBody from '@/components/MarkdownBody.vue'

// URLs:
//   /challenges                      overview
//   /challenges/<guide>              a guide page (e.g. how to approach an interview)
//   /challenges/<section>            a section intro + its challenges
//   /challenges/<section>/<slug>     one challenge
const route = useRoute()
const router = useRouter()
const sectionSlug = computed(() => (route.params.section as string) || '')
const slug = computed(() => (route.params.slug as string) || '')

const guide = computed(() => (slug.value ? undefined : challengeGuides.find((g) => g.slug === sectionSlug.value)))
const section = computed(() => challengeSections.find((s) => s.slug === sectionSlug.value))
const challenge = computed(() => (slug.value ? section.value?.challenges.find((c) => c.slug === slug.value) : undefined))

const rendered = computed(() => {
  const body = challenge.value?.body ?? (slug.value ? undefined : (guide.value?.body ?? section.value?.body))
  return body ? renderNote(body) : null
})

// Old links pointed at a problem inside its section page: /challenges/trees#invert-binary-tree
watch(
  () => route.fullPath,
  () => {
    const id = route.hash.slice(1)
    if (section.value && !slug.value && section.value.challenges.some((c) => c.slug === id)) {
      router.replace(`/challenges/${section.value.slug}/${id}`)
    }
  },
  { immediate: true },
)

// Challenge pages page through every challenge in order; section pages through the sections
const challengeIndex = computed(() => (challenge.value ? challenges.indexOf(challenge.value) : -1))
const prevChallenge = computed(() => (challengeIndex.value > 0 ? challenges[challengeIndex.value - 1] : undefined))
const nextChallenge = computed(() => (challengeIndex.value >= 0 ? challenges[challengeIndex.value + 1] : undefined))
const sectionIndex = computed(() => (section.value ? challengeSections.indexOf(section.value) : -1))
const prevSection = computed(() => (sectionIndex.value > 0 ? challengeSections[sectionIndex.value - 1] : undefined))
const nextSection = computed(() => (sectionIndex.value >= 0 ? challengeSections[sectionIndex.value + 1] : undefined))
const sectionTitle = (s: string) => challengeSections.find((x) => x.slug === s)?.title ?? ''

const difficultyClass: Record<ChallengeDifficulty, string> = { Easy: 'd1', Medium: 'd2', Hard: 'd3' }
const pad = (n: number) => String(n).padStart(2, '0')
</script>

<template>
  <!-- One challenge -->
  <div v-if="challenge && section && rendered" class="page project-page challenge-page">
    <div class="crumbs">
      <RouterLink to="/challenges">Coding Challenges</RouterLink> /
      <RouterLink :to="`/challenges/${section.slug}`">{{ section.title }}</RouterLink> /
    </div>
    <h1 class="note-title">{{ challenge.title }}</h1>
    <div class="project-meta">
      <span class="tag" :class="difficultyClass[challenge.difficulty]">{{ challenge.difficulty }}</span>
      <span v-if="challenge.pattern" class="tag">{{ challenge.pattern }}</span>
      <span v-if="challenge.leetcode" class="muted small">LeetCode {{ challenge.leetcode }}</span>
    </div>
    <nav v-if="section.challenges.length > 1" class="challenge-siblings" :aria-label="`${section.title} challenges`">
      <span class="muted small">In {{ section.title }}:</span>
      <RouterLink
        v-for="c in section.challenges"
        :key="c.slug"
        :to="`/challenges/${section.slug}/${c.slug}`"
        class="challenge-sibling"
        :class="{ active: c.slug === challenge.slug }"
        :aria-current="c.slug === challenge.slug ? 'page' : undefined"
      >
        {{ c.title }}
      </RouterLink>
    </nav>
    <div class="note-body-wrap">
      <MarkdownBody :html="rendered.html" />
      <nav v-if="rendered.toc.length > 2" class="toc" aria-label="On this page">
        <div class="toc-title">On this page</div>
        <a v-for="h in rendered.toc" :key="h.id" :href="`#${h.id}`" :class="`toc-${h.depth}`">{{ h.text }}</a>
      </nav>
    </div>
    <div class="pager">
      <RouterLink v-if="prevChallenge" :to="`/challenges/${prevChallenge.section}/${prevChallenge.slug}`" class="pager-link">
        <span class="muted small">← Previous challenge</span>{{ prevChallenge.title }}
      </RouterLink>
      <span v-else></span>
      <RouterLink v-if="nextChallenge" :to="`/challenges/${nextChallenge.section}/${nextChallenge.slug}`" class="pager-link next">
        <span class="muted small">
          Next challenge{{ nextChallenge.section !== challenge.section ? ` · ${sectionTitle(nextChallenge.section)}` : '' }} →
        </span>
        {{ nextChallenge.title }}
      </RouterLink>
    </div>
  </div>

  <!-- A guide -->
  <div v-else-if="guide && rendered" class="page project-page challenge-page">
    <div class="crumbs"><RouterLink to="/challenges">Coding Challenges</RouterLink> /</div>
    <h1 class="note-title">{{ guide.title }}</h1>
    <div class="note-body-wrap">
      <MarkdownBody :html="rendered.html" />
      <nav v-if="rendered.toc.length > 2" class="toc" aria-label="On this page">
        <div class="toc-title">On this page</div>
        <a v-for="h in rendered.toc" :key="h.id" :href="`#${h.id}`" :class="`toc-${h.depth}`">{{ h.text }}</a>
      </nav>
    </div>
    <div class="pager">
      <span></span>
      <RouterLink v-if="challengeSections[0]" :to="`/challenges/${challengeSections[0].slug}`" class="pager-link next">
        <span class="muted small">Start the challenges →</span>{{ challengeSections[0].title }}
      </RouterLink>
    </div>
  </div>

  <!-- A section: intro + its challenges -->
  <div v-else-if="section && rendered && !slug" class="page project-page challenge-page">
    <div class="crumbs"><RouterLink to="/challenges">Coding Challenges</RouterLink> /</div>
    <h1 class="note-title">{{ section.title }}</h1>
    <div class="challenge-section-body">
      <MarkdownBody :html="rendered.html" />
    </div>
    <h2 class="challenge-list-title">Challenges in this section</h2>
    <div class="topic-grid challenge-grid">
      <RouterLink
        v-for="c in section.challenges"
        :key="c.slug"
        :to="`/challenges/${section.slug}/${c.slug}`"
        class="topic-card link challenge-card"
      >
        <div class="project-card-top">
          <span class="topic-badge">{{ pad(c.order) }}</span>
          <span class="tag" :class="difficultyClass[c.difficulty]">{{ c.difficulty }}</span>
        </div>
        <h2>{{ c.title }}</h2>
        <p>{{ c.summary }}</p>
      </RouterLink>
    </div>
    <div class="pager">
      <RouterLink v-if="prevSection" :to="`/challenges/${prevSection.slug}`" class="pager-link">
        <span class="muted small">← Previous section</span>{{ prevSection.title }}
      </RouterLink>
      <span v-else></span>
      <RouterLink v-if="nextSection" :to="`/challenges/${nextSection.slug}`" class="pager-link next">
        <span class="muted small">Next section →</span>{{ nextSection.title }}
      </RouterLink>
    </div>
  </div>

  <!-- Overview -->
  <main v-else class="page challenges">
    <section class="hero">
      <h1>Coding Challenges</h1>
      <p class="lead">
        Interview-style problems grouped by pattern. Each challenge has its own page: a clear task, worked examples, then
        the solution broken into the same 8 steps, with code in JavaScript, Python, Swift and C#.
      </p>
      <p class="muted small">{{ challengeCount }} challenges in {{ challengeSections.length }} sections</p>
    </section>

    <section v-for="g in challengeGuides" :key="g.slug" class="challenge-start">
      <RouterLink :to="`/challenges/${g.slug}`" class="topic-card link challenge-guide">
        <span class="topic-badge">Start here</span>
        <h2>{{ g.title }}</h2>
        <p>{{ g.summary }}</p>
      </RouterLink>
    </section>

    <section v-for="s in challengeSections" :key="s.slug" class="project-group">
      <div class="project-group-head">
        <h2><RouterLink :to="`/challenges/${s.slug}`">{{ s.title }}</RouterLink></h2>
        <p class="muted small">{{ s.challenges.length }} {{ s.challenges.length === 1 ? 'challenge' : 'challenges' }}</p>
      </div>
      <div class="topic-grid challenge-grid">
        <RouterLink
          v-for="c in s.challenges"
          :key="c.slug"
          :to="`/challenges/${s.slug}/${c.slug}`"
          class="topic-card link challenge-card"
        >
          <div class="project-card-top">
            <span class="tag" :class="difficultyClass[c.difficulty]">{{ c.difficulty }}</span>
            <span v-if="c.leetcode" class="muted small">LeetCode {{ c.leetcode }}</span>
          </div>
          <h2>{{ c.title }}</h2>
          <p>{{ c.summary }}</p>
        </RouterLink>
      </div>
    </section>
  </main>
</template>
