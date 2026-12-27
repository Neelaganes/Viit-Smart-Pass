import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './contexts/AuthContext.jsx'
import { RequestProvider } from './contexts/RequestContext.jsx'
import { ThemeProvider } from './contexts/ThemeContext.jsx'
import './app.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <RequestProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </RequestProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
)
