import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './i18n'
import App from './App.tsx'
import { AuthProvider } from './auth/AuthProvider'
import { ProfileProvider } from './profile/ProfileProvider'
import { ThemeProvider } from './theme/ThemeProvider'

// After a new deploy the old page files are gone. If a lazy page cannot be downloaded
// for that reason, reload once to get the new version (the flag stops a reload loop).
window.addEventListener('vite:preloadError', () => {
  if (sessionStorage.getItem('dkompass_chunk_reload')) return
  sessionStorage.setItem('dkompass_chunk_reload', '1')
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <ProfileProvider>
          <App />
        </ProfileProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
)
