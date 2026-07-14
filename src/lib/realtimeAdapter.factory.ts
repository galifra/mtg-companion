import type { RealtimeAdapter } from './realtimeAdapter'
import { LocalAdapter } from './realtimeAdapter.local'
import { FirebaseAdapter } from './realtimeAdapter.firebase'
import { isFirebaseConfigured } from './firebase'

let instance: RealtimeAdapter | null = null

/**
 * Importing FirebaseAdapter doesn't initialize the Firebase SDK — that only happens
 * lazily inside its methods (via getDb()/ensureSignedIn()), which are only ever called
 * when isFirebaseConfigured() is true. So it's safe to pick the adapter synchronously.
 */
export function getAdapter(): RealtimeAdapter {
  if (!instance) {
    instance = isFirebaseConfigured() ? new FirebaseAdapter() : new LocalAdapter()
  }
  return instance
}
