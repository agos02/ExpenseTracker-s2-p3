import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ExpensesProvider } from './context/ExpensesContext'
import './styles/index.css'
import App from './App.jsx'
import { registerSW } from 'virtual:pwa-register'

// Cada cuánto preguntamos si hay una versión nueva publicada (1 hora).
const INTERVALO_ACTUALIZACION = 60 * 60 * 1000

// Registramos el Service Worker. Con registerType 'autoUpdate',
// cuando detecta una versión nueva la activa y recarga la página sola.
registerSW({
  immediate: true,
  onRegisteredSW(urlServiceWorker, registro) {
    if (!registro) return

    const buscarActualizacion = () => {
      // Sin conexión no tiene sentido buscar (fallaría).
      if (!navigator.onLine) return
      registro.update()
    }

    // El navegador solo revisa el Service Worker al navegar, y una PWA
    // instalada casi nunca navega: por eso revisamos cada tanto...
    setInterval(buscarActualizacion, INTERVALO_ACTUALIZACION)

    // ...y cada vez que el usuario vuelve a abrir la app.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') buscarActualizacion()
    })
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ExpensesProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ExpensesProvider>
  </StrictMode>,
)
