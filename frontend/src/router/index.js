import { createRouter, createWebHistory } from 'vue-router'
import LandingView from '../views/LandingView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import DashboardView from '../views/DashboardView.vue'
import TransactionHistoryView from '../views/TransactionHistoryView.vue'
import ApiDocumentationView from '../views/ApiDocumentationView.vue'
import KasirCepatView from '../views/KasirCepatView.vue'
import { isLoggedIn } from '../services/api'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'landing', component: LandingView },
    { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/register', name: 'register', component: RegisterView, meta: { guestOnly: true } },
    { path: '/dashboard', name: 'dashboard', component: DashboardView, meta: { layout: 'app', requiresAuth: true } },
    { path: '/transactions', name: 'transactions', component: TransactionHistoryView, meta: { layout: 'app', requiresAuth: true } },
    { path: '/api-docs', name: 'api-docs', component: ApiDocumentationView, meta: { layout: 'app', requiresAuth: true } },
    { path: '/kasir-cepat', name: 'kasir-cepat', component: KasirCepatView, meta: { layout: 'app', requiresAuth: true } },
  ],
})

// Penjaga rute: halaman ber-meta requiresAuth hanya bisa dibuka kalau ada token.
router.beforeEach((to) => {
  const loggedIn = isLoggedIn()

  if (to.meta.requiresAuth && !loggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  // Sudah login tidak perlu lihat halaman login/register lagi.
  if (to.meta.guestOnly && loggedIn) {
    return { name: 'dashboard' }
  }

  return true
})

export default router
