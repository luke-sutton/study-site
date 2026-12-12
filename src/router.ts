import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import NotesView from './views/NotesView.vue'
import QuizView from './views/QuizView.vue'
import FlashcardsView from './views/FlashcardsView.vue'
import BuildView from './views/BuildView.vue'
import ChallengesView from './views/ChallengesView.vue'
import TopicView from './views/TopicView.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/topics/:id', name: 'topic', component: TopicView },
    // Old Interview Prep notes now live under Coding Challenges
    { path: '/notes/interview-prep/:slug?', redirect: (to) => `/challenges/${to.params.slug ?? ''}` },
    { path: '/notes/:topic?/:page?', name: 'notes', component: NotesView },
    { path: '/quiz', name: 'quiz', component: QuizView },
    { path: '/flashcards/:topic?', name: 'flashcards', component: FlashcardsView },
    { path: '/build', name: 'build', component: BuildView },
    // The old Projects section became the Build an App guide
    { path: '/projects/:slug?', redirect: '/build' },
    { path: '/challenges/:section?/:slug?', name: 'challenges', component: ChallengesView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, _from, saved) {
    if (saved) return saved
    if (to.hash) return { el: to.hash, top: 80, behavior: 'smooth' }
    return { top: 0 }
  },
})
