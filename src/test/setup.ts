import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { useAuthStore } from '@/store/authStore'

afterEach(() => {
  cleanup()
  localStorage.clear()
  useAuthStore.setState({
    user: null,
    isAuthenticated: false,
    isSessionReady: true,
  })
})
