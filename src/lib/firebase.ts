import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, signInAnonymously, onAuthStateChanged, type User } from 'firebase/auth'
import { getDatabase, type Database } from 'firebase/database'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export function isFirebaseConfigured(): boolean {
  return Boolean(config.apiKey && config.databaseURL && config.projectId)
}

let app: FirebaseApp | null = null
let dbInstance: Database | null = null

function getApp(): FirebaseApp {
  if (!app) app = initializeApp(config)
  return app
}

export function getDb(): Database {
  if (!dbInstance) dbInstance = getDatabase(getApp())
  return dbInstance
}

let currentUser: User | null = null
let authReady: Promise<User> | null = null

/** Resolves once an (anonymous) Firebase user is signed in. Persists across reloads via Firebase's local auth cache. */
export function ensureSignedIn(): Promise<User> {
  if (authReady) return authReady
  const auth = getAuth(getApp())
  authReady = new Promise((resolve, reject) => {
    onAuthStateChanged(auth, (user) => {
      if (user) {
        currentUser = user
        resolve(user)
      } else {
        signInAnonymously(auth).catch(reject)
      }
    })
  })
  return authReady
}

export function getCurrentUid(): string | null {
  return currentUser?.uid ?? null
}
