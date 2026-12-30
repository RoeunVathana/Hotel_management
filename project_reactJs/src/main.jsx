import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './Page/style/global-ui.css'
import './Page/style/experience-ui.css'
import App from './App.jsx'
import ScrollToTop from './Page/ScrollToTop/ScrollToTop.jsx'
import { LanguageProvider } from './Page/i18n/LanguageContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <BrowserRouter>
        <ScrollToTop />
        <App />
      </BrowserRouter>
    </LanguageProvider>
  </StrictMode>,
)
