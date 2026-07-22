import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue'), meta: { guest: true } },
    { path: '/register', name: 'register', component: () => import('@/views/RegisterView.vue'), meta: { guest: true } },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('@/views/ForgotPasswordView.vue'),
      meta: { guest: true },
    },
    { path: '/profile', name: 'profile', component: () => import('@/views/ProfileView.vue'), meta: { auth: true } },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: () => import('@/views/AdminUsersView.vue'),
      meta: { auth: true, admin: true },
    },
    { path: '/modules', name: 'modules', component: () => import('@/views/ModulesView.vue'), meta: { auth: true } },
    { path: '/modules/:id', name: 'module', component: () => import('@/views/ModuleDetailView.vue'), meta: { auth: true } },
    {
      path: '/modules/:id/attempts',
      name: 'attempts',
      component: () => import('@/views/AttemptHistoryView.vue'),
      meta: { auth: true },
    },
    {
      path: '/modules/:id/quiz/results/:attemptId',
      name: 'quiz-results',
      component: () => import('@/views/QuizResultsView.vue'),
      meta: { auth: true },
    },
    {
      path: '/modules/:id/quiz/review/:attemptId',
      name: 'quiz-review',
      component: () => import('@/views/QuizReviewView.vue'),
      meta: { auth: true },
    },
    { path: '/modules/:id/quiz', name: 'quiz', component: () => import('@/views/QuizView.vue'), meta: { auth: true } },
    { path: '/dashboard', name: 'dashboard', component: () => import('@/views/DashboardView.vue'), meta: { auth: true } },
    {
      path: '/trainer/analytics',
      name: 'trainer-analytics',
      component: () => import('@/views/TrainerAnalyticsView.vue'),
      meta: { auth: true, trainer: true },
    },
    {
      path: '/reports',
      name: 'reports',
      component: () => import('@/views/ReportsView.vue'),
      meta: { auth: true, trainer: true },
    },
    { path: '/trainer', name: 'trainer', component: () => import('@/views/TrainerHomeView.vue'), meta: { auth: true, trainer: true } },
    {
      path: '/trainer/modules/:id/materials',
      name: 'trainer-materials',
      component: () => import('@/views/TrainerMaterialsView.vue'),
      meta: { auth: true, trainer: true },
    },
    {
      path: '/trainer/modules/:id/questions/:qid',
      name: 'trainer-question-edit',
      component: () => import('@/views/TrainerQuestionEditView.vue'),
      meta: { auth: true, trainer: true },
    },
    {
      path: '/trainer/modules/:id/questions',
      name: 'trainer-questions',
      component: () => import('@/views/TrainerQuestionsView.vue'),
      meta: { auth: true, trainer: true },
    },
    {
      path: '/trainer/modules/:id/gradebook',
      name: 'trainer-gradebook',
      component: () => import('@/views/TrainerGradebookView.vue'),
      meta: { auth: true, trainer: true },
    },
    {
      path: '/trainer/modules/:id',
      name: 'trainer-module',
      component: () => import('@/views/TrainerModuleView.vue'),
      meta: { auth: true, trainer: true },
    },
  ],
})
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.user && auth.token) {
    try {
      await auth.fetchMe()
    } catch {
      auth.logout()
    }
  }
  if (to.meta.auth && !auth.isAuthenticated) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.meta.guest && auth.isAuthenticated) return { name: 'dashboard' }
  if (to.meta.trainer && !auth.isTrainer) return { name: 'dashboard' }
  if (to.meta.admin && !auth.isAdmin) return { name: 'dashboard' }
  return true
})

export default router
