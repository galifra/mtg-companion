import { ref, set, update, onValue, off } from 'firebase/database'
import type { GameRoom } from '../types/game'
import type { RealtimeAdapter } from './realtimeAdapter'
import { getDb } from './firebase'

export class FirebaseAdapter implements RealtimeAdapter {
  readonly mode = 'online' as const

  async createRoom(room: GameRoom): Promise<void> {
    await set(ref(getDb(), `rooms/${room.id}`), room)
  }

  subscribeRoom(roomId: string, cb: (room: GameRoom | null) => void): () => void {
    const roomRef = ref(getDb(), `rooms/${roomId}`)
    onValue(roomRef, (snapshot) => cb(snapshot.val()))
    return () => off(roomRef)
  }

  async updateRoom(roomId: string, patch: Record<string, unknown>): Promise<void> {
    await update(ref(getDb(), `rooms/${roomId}`), patch)
  }
}
