import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api, clearToken, getToken, setToken } from '@/lib/api'
import type { User } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const token = ref<string | null>(getToken())
  const loading = ref(false)
  const bootstrapping = ref(false)

  const isAuthenticated = computed(() => Boolean(token.value && user.value))
  const isTrainer = computed(() => user.value?.role === 'TRAINER' || user.value?.role === 'ADMIN')
  const isAdmin = computed(() => user.value?.role === 'ADMIN')
  const isEmployee = computed(() => user.value?.role === 'EMPLOYEE')

  async function login(workId: string, password: string) {
    loading.value = true
    try {
      const res = await api<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ workId, password }),
      })
      token.value = res.token
      user.value = res.user
      setToken(res.token)
    } finally {
      loading.value = false
    }
  }

  async function register(payload: {
    name: string
    workId: string
    ic: string
    department: string
    password: string
    role: 'EMPLOYEE' | 'TRAINER'
  }) {
    loading.value = true
    try {
      const res = await api<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      token.value = res.token
      user.value = res.user
      setToken(res.token)
    } finally {
      loading.value = false
    }
  }

  async function fetchMe() {
    if (!getToken()) return
    bootstrapping.value = true
    try {
      user.value = await api<User>('/api/auth/me')
      token.value = getToken()
    } finally {
      bootstrapping.value = false
    }
  }

  function logout() {
    user.value = null
    token.value = null
    clearToken()
  }

  return {
    user,
    token,
    loading,
    bootstrapping,
    isAuthenticated,
    isTrainer,
    isAdmin,
    isEmployee,
    login,
    register,
    fetchMe,
    logout,
  }
})
