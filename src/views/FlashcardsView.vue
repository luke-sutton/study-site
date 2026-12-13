<script setup lang="ts">
// Flashcards: pick a topic, then flip through its cards one at a time in a random order.
// No settings. When the deck runs out it is reshuffled and keeps going until the user exits.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { codeLangByTopic, flashcardTopics, groupTopics, flashcardCount, loadFlashcards, totalFlashcards, topicById, type Flashcard } from '@/lib/content'
import { shuffle } from '@/lib/quiz'
import { highlight, renderInline } from '@/lib/markdown'

const route = useRoute()
const router = useRouter()

const topicId = computed(() => (route.params.topic as string) || '')
const topic = computed(() => (flashcardCount(topicId.value) ? topicById(topicId.value) : undefined))
/** The topic's cards, downloaded when it's opened */
const allCards = ref<Flashcard[]>([])

const deck = ref<Flashcard[]>([])
const index = ref(0)
const round = ref(1)
const flipped = ref(false)
const direction = ref<'next' | 'prev'>('next')

/** Shuffle the topic's cards, making sure the last card seen isn't shown again straight away. */
function newDeck(avoid?: Flashcard): Flashcard[] {
  const cards = shuffle(allCards.value)
  if (avoid && cards.length > 1 && cards[0]?.id === avoid.id) cards.push(cards.shift()!)
  return cards
}

watch(
  topicId,
  async (id) => {
    allCards.value = []
    deck.value = []
    index.value = 0
    round.value = 1
    flipped.value = false
    if (id && !topic.value) {
      router.replace('/flashcards')
      return
    }
    if (!topic.value) return
    const cards = await loadFlashcards(id)
    if (topicId.value !== id) return // the reader has moved on
    allCards.value = cards
    deck.value = newDeck()
    index.value = 0
    round.value = 1
    flipped.value = false
  },
  { immediate: true },
)

const card = computed(() => deck.value[index.value])
const codeHtml = computed(() => {
  const c = card.value
  if (!c?.code) return ''
  return highlight(c.code, c.lang ?? codeLangByTopic[c.topic] ?? 'plaintext')
})
const noteLink = computed(() => (card.value?.note ? `/notes/${card.value.topic}/${card.value.note}` : ''))

function flip() {
  flipped.value = !flipped.value
}
function next() {
  direction.value = 'next'
  flipped.value = false
  if (index.value < deck.value.length - 1) index.value++
  else {
    deck.value = newDeck(card.value)
    index.value = 0
    round.value++
  }
}
function prev() {
  if (index.value === 0) return
  direction.value = 'prev'
  flipped.value = false
  index.value--
}
function exit() {
  router.push('/flashcards')
}

// ---------- Keyboard: Space/Enter flip, arrows move, Escape exits ----------
function onKey(e: KeyboardEvent) {
  if (!topic.value || e.metaKey || e.ctrlKey || e.altKey) return
  const target = e.target as HTMLElement
  const onCard = target.classList.contains('flashcard')
  // Let focused buttons and links handle Space/Enter themselves
  if ((e.key === ' ' || e.key === 'Enter') && (onCard || !target.closest('button, a'))) {
    e.preventDefault()
    flip()
  } else if (e.key === 'ArrowRight') next()
  else if (e.key === 'ArrowLeft') prev()
  else if (e.key === 'Escape') exit()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

// ---------- Swipe left/right on touch screens ----------
let touchX = 0
let touchY = 0
let swiped = false
function onTouchStart(e: TouchEvent) {
  touchX = e.touches[0]?.clientX ?? 0
  touchY = e.touches[0]?.clientY ?? 0
  swiped = false
}
function onTouchEnd(e: TouchEvent) {
  const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX
  const dy = (e.changedTouches[0]?.clientY ?? 0) - touchY
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
  swiped = true
  if (dx < 0) next()
  else prev()
}
function onCardClick() {
  // A swipe also fires a click on some browsers; don't flip the new card
  if (swiped) {
    swiped = false
    return
  }
  flip()
}
</script>

<template>
  <!-- ================= DECK ================= -->
  <main v-if="topic && card" class="page flashcards-play" :style="{ '--accent': topic.color }">
    <div class="quiz-top">
      <button type="button" class="link-btn" @click="exit">← All topics</button>
      <span class="pill">{{ topic.name }}</span>
      <span class="muted">
        <span class="count-word">Card </span>{{ index + 1 }} of {{ deck.length }}<template v-if="round > 1"> · Round {{ round }}</template>
      </span>
    </div>
    <div class="progress"><div :style="{ width: `${((index + 1) / deck.length) * 100}%`, background: topic.color }"></div></div>

    <Transition :name="`deal-${direction}`" mode="out-in">
      <div
        :key="`${round}-${index}`"
        class="flashcard"
        :class="{ flipped }"
        role="button"
        tabindex="0"
        :aria-label="flipped ? 'Answer. Activate to show the question again.' : 'Question. Activate to show the answer.'"
        aria-live="polite"
        @click="onCardClick"
        @touchstart.passive="onTouchStart"
        @touchend="onTouchEnd"
      >
        <div class="flashcard-inner">
          <section class="flashcard-face front" :aria-hidden="flipped">
            <span class="face-label">Question</span>
            <div class="face-body">
              <p class="face-text" v-html="renderInline(card.front)"></p>
              <pre v-if="card.code" class="code"><code class="hljs" v-html="codeHtml"></code></pre>
            </div>
            <span class="face-hint muted small">Tap the card to see the answer</span>
          </section>
          <section class="flashcard-face back" :aria-hidden="!flipped">
            <span class="face-label">Answer</span>
            <div class="face-body">
              <p class="face-text" v-html="renderInline(card.back)"></p>
            </div>
            <span class="face-hint muted small">Tap to see the question again</span>
          </section>
        </div>
      </div>
    </Transition>

    <div class="flashcard-actions">
      <button type="button" class="btn" :disabled="index === 0" aria-label="Previous card" @click="prev">←<span class="btn-text"> Previous</span></button>
      <button type="button" class="btn btn-primary flip-btn" @click="flip">{{ flipped ? 'Show question' : 'Show answer' }}</button>
      <button type="button" class="btn" aria-label="Next card" @click="next"><span class="btn-text">Next </span>→</button>
    </div>
    <p class="flashcard-foot muted small">
      <RouterLink v-if="flipped && noteLink" :to="noteLink">Read more in the notes →</RouterLink>
      <span v-else class="kbd-hint"><kbd>Space</kbd> to flip, <kbd>←</kbd> <kbd>→</kbd> to move, <kbd>Esc</kbd> to exit</span>
    </p>
  </main>

  <!-- ================= TOPIC PICKER ================= -->
  <main v-else-if="topic" class="page flashcards-play"><p class="muted">Loading {{ topic.name }} cards…</p></main>
  <main v-else class="page flashcards">
    <section class="hero">
      <h1>Flashcards</h1>
      <p class="lead">
        Pick a topic and test your memory. Each card shows a question; tap it to flip it over and see the answer. The
        cards come in a random order and keep coming until you stop.
      </p>
      <p class="muted small">{{ totalFlashcards }} cards across {{ flashcardTopics.length }} topics</p>
    </section>

    <section
      v-for="g in groupTopics(flashcardTopics)"
      :key="g.group.id"
      class="topic-section"
      :aria-labelledby="`cards-${g.group.id}`"
    >
      <div class="topic-section-head">
        <h2 :id="`cards-${g.group.id}`">{{ g.group.name }}</h2>
        <p>{{ g.group.description }}</p>
      </div>
      <div class="topic-grid">
        <RouterLink
          v-for="t in g.topics"
          :key="t.id"
          :to="`/flashcards/${t.id}`"
          class="topic-card link flashcard-topic"
          :style="{ '--accent': t.color }"
        >
          <div class="project-card-top">
            <span class="topic-badge">{{ t.short }}</span>
            <span class="muted small">{{ flashcardCount(t.id) }} cards</span>
          </div>
          <h3>{{ t.name }}</h3>
          <p>{{ t.description }}</p>
        </RouterLink>
      </div>
    </section>
  </main>
</template>
