import Peer, { type DataConnection } from 'peerjs'
import { exportBackup, restoreBackup, type BackupFile } from './backup'

const PEER_PREFIX = 'the-stack-sync-'
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O/1/I/L — avoids ambiguous reads

export function generatePairingCode(): string {
  let code = ''
  for (let i = 0; i < 6; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  return code
}

export type SyncStatus = 'idle' | 'waiting' | 'connecting' | 'exchanging' | 'done' | 'error'

export interface SyncSession {
  onStatus: (status: SyncStatus, message: string) => void
  destroy: () => void
}

function wireConnection(conn: DataConnection, onStatus: SyncSession['onStatus']): void {
  let sentDone = false
  let receivedCount: number | null = null

  function maybeFinish() {
    if (sentDone && receivedCount != null) {
      onStatus('done', `Synced. Received ${receivedCount} record${receivedCount === 1 ? '' : 's'} from the other device.`)
      setTimeout(() => conn.close(), 500)
    }
  }

  conn.on('open', async () => {
    onStatus('exchanging', 'Connected — exchanging data…')
    const backup = await exportBackup()
    conn.send(JSON.stringify(backup))
    sentDone = true
    maybeFinish()
  })

  conn.on('data', async (raw) => {
    try {
      const parsed = JSON.parse(String(raw)) as BackupFile
      const { restored } = await restoreBackup(parsed)
      receivedCount = restored
      maybeFinish()
    } catch (e) {
      onStatus('error', e instanceof Error ? e.message : 'Failed to apply data from the other device.')
    }
  })

  conn.on('close', () => {
    // No-op: 'done' status was already reported when both sides finished.
  })

  conn.on('error', (err) => {
    onStatus('error', err.message || 'Connection error.')
  })
}

export function hostSync(code: string, onStatus: SyncSession['onStatus']): SyncSession {
  const peer = new Peer(PEER_PREFIX + code.toUpperCase())

  peer.on('open', () => onStatus('waiting', `Share code ${code} with your other device.`))
  peer.on('connection', (conn) => wireConnection(conn, onStatus))
  peer.on('error', (err) => onStatus('error', err.type === 'unavailable-id' ? 'That code is already in use — try again.' : err.message))

  return {
    onStatus,
    destroy: () => peer.destroy(),
  }
}

export function joinSync(code: string, onStatus: SyncSession['onStatus']): SyncSession {
  const peer = new Peer()

  peer.on('open', () => {
    onStatus('connecting', 'Connecting…')
    const conn = peer.connect(PEER_PREFIX + code.toUpperCase(), { reliable: true })
    conn.on('error', (err) => onStatus('error', err.message || 'Connection error.'))
    wireConnection(conn, onStatus)
  })
  peer.on('error', (err) =>
    onStatus('error', err.type === 'peer-unavailable' ? 'No device is waiting with that code.' : err.message),
  )

  return {
    onStatus,
    destroy: () => peer.destroy(),
  }
}
