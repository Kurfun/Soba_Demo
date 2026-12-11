import { createRouter, createWebHistory } from 'vue-router'
import { restoreSession, state } from '../campus/store'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: () => import('../views/LandingView.vue') },
    { path: '/login', name: 'login', component: () => import('../views/LoginView.vue') },
    {
      path: '/app',
      name: 'app',
      component: () => import('../campus/CampusApp.vue'),
      meta: { requiresAuth: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to) {
    // Keep the landing page's in-page anchors (#discover, #about) working.
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

// The campus app needs a signed-in identity (a student or admin).
// 第一次進入時，先向後端確認登入 Cookie 是否仍有效（重新整理頁面也不會被登出）。
router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth) return
  await restoreSession()
  if (state.userId === null) return { name: 'login' }
})

export default router
