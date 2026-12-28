import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App'
import { SessionProvider } from './lib/session'
import './styles.css'

// En Netlify usamos rutas normales (hay redirect SPA en netlify.toml).
// Para alojamientos estáticos sin redirect, VITE_ROUTER=hash.
// Con Supabase es OBLIGATORIO BrowserRouter: el enlace mágico vuelve con los
// tokens en el hash (#access_token=…) y HashRouter se los comería.
const useHash =
  import.meta.env.VITE_ROUTER === 'hash' &&
  (import.meta.env.VITE_BACKEND ?? 'demo').toLowerCase() !== 'supabase'
const Router = useHash ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <SessionProvider>
        <App />
      </SessionProvider>
    </Router>
  </StrictMode>,
)
