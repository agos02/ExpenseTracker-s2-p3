import {
  initializeApp,
  getApp,
  getApps,
} from 'firebase/app'

import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
} from 'firebase/auth'

// Configuración del mismo proyecto Firebase
// que utiliza React Native.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Si falta alguna variable (por ejemplo, no se cargaron en Vercel),
// lo avisamos claro en vez de fallar con un error raro de Firestore.
export const faltanVariablesFirebase = Object.entries(firebaseConfig)
  .filter(([, valor]) => !valor)
  .map(([clave]) => clave)

if (faltanVariablesFirebase.length > 0) {
  console.error(
    'Faltan variables VITE_FIREBASE_* en el build:',
    faltanVariablesFirebase
  )
}

// Evitamos inicializar Firebase más de una vez.
const appYaInicializada = getApps().length > 0

const app = appYaInicializada
  ? getApp()
  : initializeApp(firebaseConfig)

// En la PWA usamos caché persistente de Firestore.
// Esto permite guardar datos localmente en IndexedDB,
// incluso si cerramos y volvemos a abrir la página.
// Si el navegador no permite IndexedDB, usamos la caché en memoria.
function crearFirestore() {
  if (appYaInicializada) return getFirestore(app)

  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    })
  } catch (error) {
    console.error('No se pudo usar la caché en IndexedDB:', error)
    return getFirestore(app)
  }
}

export const db =
  faltanVariablesFirebase.length > 0 ? null : crearFirestore()

// Autenticación anónima, igual que en la app de React Native.
// Así las reglas de Firestore pueden pedir "request.auth != null"
// sin depender del modo de prueba, que vence.
export const auth =
  faltanVariablesFirebase.length > 0 ? null : getAuth(app)

// Espera a tener sesión (recuperada o nueva) y después llama a "listo".
// Si la sesión falla (por ejemplo, sin conexión), seguimos igual:
// Firestore puede funcionar desde la caché local.
export function esperarSesion(listo) {
  let avisado = false

  if (!auth) {
    listo()
    return () => {}
  }

  const avisar = () => {
    if (avisado) return
    avisado = true
    listo()
  }

  const cancelar = onAuthStateChanged(auth, (usuario) => {
    if (usuario) {
      avisar()
      return
    }

    signInAnonymously(auth).catch((error) => {
      console.error('Error al iniciar sesión anónima:', error)
      avisar()
    })
  })

  return cancelar
}
