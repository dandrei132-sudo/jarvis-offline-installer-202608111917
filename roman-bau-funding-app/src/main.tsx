import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './styles/global.css'
import { ensureSeeded } from './data/db'

// Seed the local database before the first render so pages never flash empty.
ensureSeeded()
  .catch((err: unknown) => {
    console.error('Nu am putut initializa baza de date locala:', err)
  })
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </StrictMode>,
    )
  })
