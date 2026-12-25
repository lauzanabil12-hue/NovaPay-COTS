<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import '../assets/styles/dashboard.css'
import { clearSession, getCurrentUser, isLoggedIn } from '../services/api'

const router = useRouter()
const menuOpen = ref(false)

// Dibaca ulang tiap menu dibuka supaya ikut berubah setelah login/logout.
const sessionTick = ref(0)
const loggedIn = computed(() => {
  void sessionTick.value
  return isLoggedIn()
})
const currentUser = computed(() => {
  void sessionTick.value
  return getCurrentUser()
})

function toggleMenu() {
  sessionTick.value += 1
  menuOpen.value = !menuOpen.value
}

function handleLogout() {
  clearSession()
  sessionTick.value += 1
  menuOpen.value = false
  router.push('/login')
}

const mainMenu = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Kasir Cepat', to: '/kasir-cepat' },
  { label: 'Riwayat', to: '/transactions' },
  { label: 'Integrasi', to: '/api-docs' },
]

const guestMenu = [
  { label: 'Register', to: '/register' },
  { label: 'Login', to: '/login' },
]
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <button
        class="hamburger"
        type="button"
        aria-label="Buka menu navigasi"
        :aria-expanded="menuOpen"
        @click="toggleMenu"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      <RouterLink to="/dashboard" class="brand" aria-label="NovaPay">
        Nova<span>Pay</span>
      </RouterLink>
    </header>

    <div v-if="menuOpen" class="scrim" @click="menuOpen = false"></div>

    <aside v-if="menuOpen" class="sidebar" aria-label="Menu navigasi">
      <div class="sidebar-top">
        <div class="brand" aria-label="NovaPay">
          Nova<span>Pay</span>
        </div>

        <button
          class="close-menu"
          type="button"
          aria-label="Tutup menu"
          @click="menuOpen = false"
        >
          ×
        </button>
      </div>

      <nav class="navigation" aria-label="Navigasi utama">
        <p class="menu-heading">FITUR UTAMA</p>

        <RouterLink
          v-for="item in mainMenu"
          :key="item.to"
          :to="item.to"
          class="nav-item"
          exact-active-class="active"
          @click="menuOpen = false"
        >
          {{ item.label }}
        </RouterLink>

        <p class="menu-heading account-heading">AKUN</p>

        <template v-if="loggedIn">
          <p v-if="currentUser" class="nav-user">
            <span class="nav-user-name">{{ currentUser.name }}</span>
            <span class="nav-user-email">{{ currentUser.email }}</span>
          </p>

          <button class="nav-item nav-logout" type="button" @click="handleLogout">
            Keluar
          </button>
        </template>

        <template v-else>
          <RouterLink
            v-for="item in guestMenu"
            :key="item.to"
            :to="item.to"
            class="nav-item"
            exact-active-class="active"
            @click="menuOpen = false"
          >
            {{ item.label }}
          </RouterLink>
        </template>
      </nav>
    </aside>

    <main class="main-content">
      <slot />
    </main>

    <footer class="footer">
      © 2026 NovaPay
    </footer>
  </div>
</template>

<style scoped>
.nav-user {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0 0 8px;
  padding: 10px 13px;
  background: var(--primary-soft);
  border-radius: 12px;
}

.nav-user-name {
  color: #20314a;
  font: 800 13px var(--font-heading);
}

.nav-user-email {
  color: #8290a6;
  font: 600 11px var(--font-heading);
  word-break: break-all;
}

.nav-logout {
  cursor: pointer;
}

.nav-logout:hover {
  color: #b42318;
  background: #fef3f2;
}
</style>
