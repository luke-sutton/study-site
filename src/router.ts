import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import NotesView from './views/NotesView.vue'
import QuizView from './views/QuizView.vue'
import ProjectsView from './views/ProjectsView.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/notes/:topic?/:page?', name: 'notes', component: NotesView },
    { path: '/quiz', name: 'quiz', component: QuizView },
    { path: '/projects/:slug?', name: 'projects', component: ProjectsView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, _from, saved) {
    if (saved) return saved
    if (to.hash) return { el: to.hash, top: 80, behavior: 'smooth' }
    return { top: 0 }
  },
})
