<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { topics, groupTopics, notesForTopic, questionCount, notes, questions, projects, challengeCount, flashcards, flashcardsForTopic } from '@/lib/content'
</script>

<template>
  <main class="page home">
    <section class="hero">
      <h1>Dev Notes.</h1>
      <p class="lead">
        Plain-English notes on the things a web developer needs, a quiz that picks random questions from the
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

    <section v-for="g in groupTopics(topics)" :key="g.group.id" class="topic-section" :aria-labelledby="`group-${g.group.id}`">
      <div class="topic-section-head">
        <h2 :id="`group-${g.group.id}`">{{ g.group.name }}</h2>
        <p>{{ g.group.description }}</p>
      </div>
      <div class="topic-grid">
        <RouterLink
          v-for="t in g.topics"
          :key="t.id"
          :to="`/topics/${t.id}`"
          class="topic-card link"
          :style="{ '--accent': t.color }"
        >
          <div class="topic-badge">{{ t.short }}</div>
          <h3>{{ t.name }}</h3>
          <p>{{ t.description }}</p>
          <div class="topic-card-meta">
            <span>{{ notesForTopic(t.id).length }} notes</span>
            <span v-if="questionCount(t.id)">{{ questionCount(t.id) }} questions</span>
            <span v-if="flashcardsForTopic(t.id).length">{{ flashcardsForTopic(t.id).length }} cards</span>
          </div>
        </RouterLink>
      </div>
    </section>
  </main>
</template>
