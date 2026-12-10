<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { topics, notesForTopic, questionCount, notes, questions, projects, challengeCount, flashcards, flashcardsForTopic } from '@/lib/content'
</script>

<template>
  <main class="page home">
    <section class="hero">
      <h1>Learn it. Then prove it.</h1>
      <p class="lead">
        Plain-English notes on the things a modern web developer needs, a quiz that picks random questions from the
        topics you choose, flashcards to drill the key facts, step-by-step projects to put it all into practice, and coding challenges to get you
        interview-ready.
      </p>
      <div class="hero-actions">
        <RouterLink to="/notes" class="btn btn-primary">Read the notes</RouterLink>
        <RouterLink to="/quiz" class="btn">Take a quiz</RouterLink>
        <RouterLink to="/flashcards" class="btn">Flip some flashcards</RouterLink>
        <RouterLink to="/projects" class="btn">Build a project</RouterLink>
        <RouterLink to="/challenges" class="btn">Solve a challenge</RouterLink>
      </div>
      <p class="muted small">{{ topics.length }} topics · {{ notes.length }} note pages · {{ questions.length }} questions · {{ flashcards.length }} flashcards · {{ projects.length }} projects · {{ challengeCount }} coding challenges</p>
    </section>

    <section class="topic-grid">
      <RouterLink
        v-for="t in topics"
        :key="t.id"
        :to="`/topics/${t.id}`"
        class="topic-card link"
        :style="{ '--accent': t.color }"
      >
        <div class="topic-badge">{{ t.short }}</div>
        <h2>{{ t.name }}</h2>
        <p>{{ t.description }}</p>
        <div class="topic-card-meta">
          <span>{{ notesForTopic(t.id).length }} notes</span>
          <span v-if="questionCount(t.id)">{{ questionCount(t.id) }} questions</span>
          <span v-if="flashcardsForTopic(t.id).length">{{ flashcardsForTopic(t.id).length }} cards</span>
        </div>
      </RouterLink>
    </section>
  </main>
</template>
