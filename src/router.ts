import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import NotesView from './views/NotesView.vue'
import QuizView from './views/QuizView.vue'
import FlashcardsView from './views/FlashcardsView.vue'
import BuildView from './views/BuildView.vue'
import ChallengesView from './views/ChallengesView.vue'
import TopicView from './views/TopicView.vue'

/** Where an old /notes/dotnet/<page> link now lives */
function dotnetPage(page: string): string {
  const mvc: Record<string, string> = {
    'mvc-apps': 'pages-and-routing',
    'razor-views': 'razor-views',
    'forms-and-validation': 'forms-and-validation',
  }
  if (page in mvc) return `/notes/dotnet-mvc/${mvc[page]}`
  return page ? `/notes/dotnet-api/${page}` : '/notes/dotnet-api'
}

/** Vue notes pages that were merged or renamed when the topic became task-based */
const VUE_MOVED: Record<string, string> = {
  'templates-and-directives': 'showing-data',
  reactivity: 'state-and-reactivity',
  'computed-and-watchers': 'state-and-reactivity',
  'slots-and-provide-inject': 'components',
  'lifecycle-and-template-refs': 'components',
  'vue-router': 'pages-and-routing',
  pinia: 'pinia-stores',
  'tooling-and-performance': 'caching-and-performance',
  'form-and-input-validation': 'forms-and-validation',
  'apis-and-real-time': 'calling-apis',
  'serialisation-and-deserialisation': 'calling-apis',
  'environment-variables-and-configuration': 'configuration-and-environments',
  'logging-and-error-handling': 'errors-and-logging',
  'caching-data': 'caching-and-performance',
  'security-and-authentication': 'sign-in-and-security',
  'deployment-and-devops': 'build-and-deploy',
  'common-tasks': '',
}

/** .NET API notes pages that were merged or renamed when the topic became task-based */
const DOTNET_API_MOVED: Record<string, string> = {
  'dependency-injection-and-middleware': 'services-and-dependency-injection',
  'minimal-apis': 'endpoints-and-routing',
  'controller-apis': 'endpoints-and-routing',
  'configuration-and-environment-variables': 'configuration-and-environments',
  logging: 'errors-and-logging',
  'serialisation-and-deserialisation': 'requests-and-responses',
  'entity-framework-core': 'database-with-ef-core',
  'calling-stored-procedures': 'stored-procedures',
  'security-and-authentication': 'sign-in-and-security',
  caching: 'caching-and-performance',
  'background-services': 'background-jobs-files-and-email',
  'files-and-email': 'background-jobs-files-and-email',
  'apis-and-real-time': 'calling-other-apis',
  'deployment-and-devops': 'build-and-deploy',
  'common-tasks': '',
}

/** .NET MVC notes pages that were merged or renamed when the topic became task-based */
const DOTNET_MVC_MOVED: Record<string, string> = {
  'dependency-injection-and-middleware': 'services-and-dependency-injection',
  'controllers-and-routing': 'pages-and-routing',
  'configuration-and-environment-variables': 'configuration-and-environments',
  logging: 'errors-and-logging',
  'entity-framework-core': 'database-with-ef-core',
  'calling-stored-procedures': 'stored-procedures',
  'security-and-authentication': 'sign-in-and-security',
  caching: 'caching-and-performance',
  'background-services': 'background-jobs-files-and-email',
  'files-and-email': 'background-jobs-files-and-email',
  'deployment-and-devops': 'build-and-deploy',
  'common-tasks': '',
}

/** Umbraco notes pages that were merged or renamed when the topic became task-based */
const UMBRACO_MOVED: Record<string, string> = {
  'document-types-and-data-types': 'content-modelling',
  'razor-templates-and-views': 'templates-and-partials',
  'block-list-and-block-grid': 'block-lists-and-grids',
  'querying-published-content': 'querying-content',
  'surface-controllers-and-forms': 'forms-and-validation',
  'members-and-protected-content': 'sign-in-and-security',
  'performance-caching-and-security': 'caching-and-performance',
  'deployment-and-environments': 'build-and-deploy',
  'common-tasks': '',
}

/** A redirect route for a topic's moved pages (old section anchors no longer exist, so the hash is dropped) */
function movedPages(topic: string, moved: Record<string, string>) {
  return {
    path: `/notes/${topic}/:page(${Object.keys(moved).join('|')})`,
    redirect: (to: { params: Record<string, unknown> }) => ({
      path: `/notes/${topic}/${moved[String(to.params.page)]}`.replace(/\/$/, ''),
      hash: '',
    }),
  }
}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/topics/dotnet', redirect: '/topics/dotnet-api' },
    { path: '/topics/:id', name: 'topic', component: TopicView },
    // Old Interview Prep notes now live under Coding Challenges
    { path: '/notes/interview-prep/:slug?', redirect: (to) => `/challenges/${to.params.slug ?? ''}` },
    // The old .NET topic was split into .NET API and .NET MVC
    { path: '/notes/dotnet/:page?', redirect: (to) => dotnetPage(String(to.params.page ?? '')) },
    { path: '/flashcards/dotnet', redirect: '/flashcards/dotnet-api' },
    // Pages renamed or merged when framework topics became task-based
    movedPages('vue', VUE_MOVED),
    movedPages('dotnet-api', DOTNET_API_MOVED),
    movedPages('dotnet-mvc', DOTNET_MVC_MOVED),
    movedPages('umbraco', UMBRACO_MOVED),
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
