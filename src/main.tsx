import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/kalam/latin-300.css'
import '@fontsource/kalam/latin-400.css'
import '@fontsource/kalam/latin-700.css'
import '@fontsource/caveat/latin-600.css'
import '@fontsource/caveat/latin-700.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import './styles/base.css'
import './styles/cover.css'
import './styles/book.css'
import './styles/pages.css'
import './styles/items.css'
import './styles/sheet.css'
import './styles/stats.css'
import './styles/goals.css'
import './styles/art.css'
import './styles/covers.css'
import { AuthProvider } from './auth/AuthProvider'
import { App } from './App'
import { setupInstallPrompt } from './lib/pwa'

setupInstallPrompt()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)
