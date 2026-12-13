<script setup lang="ts">
// A topic's landing page: short description plus buttons to its notes, flashcards and quiz.
import { computed, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { topicById, notesForTopic, questionCount, flashcardCount } from '@/lib/content'

const route = useRoute()
const router = useRouter()
const topic = computed(() => topicById(route.params.id as string))

// Unknown topic in the URL → back to the home page
watch(topic, (t) => !t && router.replace('/'), { immediate: true })

const pages = computed(() => (topic.value ? notesForTopic(topic.value.id) : []))
const cardCount = computed(() => (topic.value ? flashcardCount(topic.value.id) : 0))
const quizCount = computed(() => (topic.value ? questionCount(topic.value.id) : 0))
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
</script>

<template>
  <main v-if="topic" class="page topic-page" :style="{ '--accent': topic.color }">
    <div class="crumbs"><RouterLink to="/">Home</RouterLink> /</div>

    <header class="topic-hero">
      <div class="topic-badge topic-badge-lg">{{ topic.short }}</div>
      <div>
        <h1>{{ topic.name }}</h1>
        <p class="lead">{{ topic.description }}</p>
      </div>
    </header>

    <nav class="topic-actions" aria-label="Study this topic">
      <RouterLink v-if="pages.length" :to="`/notes/${topic.id}`" class="topic-action">
        <span class="topic-action-icon" aria-hidden="true">📖</span>
        <span class="topic-action-title">Read the notes</span>
        <span class="topic-action-meta">{{ plural(pages.length, 'page') }}</span>
      </RouterLink>
      <RouterLink v-if="pages.length" :to="`/notes/${topic.id}/summary`" class="topic-action">
        <span class="topic-action-icon" aria-hidden="true">📝</span>
        <span class="topic-action-title">Topic summary</span>
        <span class="topic-action-meta">Key points on one page</span>
      </RouterLink>
      <RouterLink v-if="cardCount" :to="`/flashcards/${topic.id}`" class="topic-action">
        <span class="topic-action-icon" aria-hidden="true">🃏</span>
        <span class="topic-action-title">Flashcards</span>
        <span class="topic-action-meta">{{ plural(cardCount, 'card') }}</span>
      </RouterLink>
      <RouterLink v-if="quizCount" :to="{ path: '/quiz', query: { topics: topic.id } }" class="topic-action">
        <span class="topic-action-icon" aria-hidden="true">✅</span>
        <span class="topic-action-title">Take a quiz</span>
        <span class="topic-action-meta">{{ plural(quizCount, 'question') }}</span>
      </RouterLink>
    </nav>

    <section v-if="pages.length" class="topic-contents">
      <h2>What's covered</h2>
      <ol class="topic-contents-list">
        <li v-for="p in pages" :key="p.slug">
          <RouterLink :to="`/notes/${topic.id}/${p.slug}`">{{ p.title }}</RouterLink>
        </li>
      </ol>
    </section>
  </main>
</template>
