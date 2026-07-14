export type Phase = 'untap' | 'upkeep' | 'draw' | 'main1' | 'combat' | 'main2' | 'end'

export const PHASES: Phase[] = ['untap', 'upkeep', 'draw', 'main1', 'combat', 'main2', 'end']

export const PHASE_LABELS: Record<Phase, string> = {
  untap: 'Untap',
  upkeep: 'Upkeep',
  draw: 'Draw',
  main1: 'Main 1',
  combat: 'Combat',
  main2: 'Main 2',
  end: 'End',
}

export interface BattlefieldCard {
  instanceId: string
  cardId: string
  x: number
  y: number
  tapped: boolean
  faceDown: boolean
  counters: Record<string, number>
  zIndex: number
  isToken: boolean
  tokenLabel?: string
}

export interface PlayerGameState {
  uid: string
  displayName: string
  isSpectator: boolean
  connected: boolean
  life: number
  poison: number
  commanderDamage: Record<string, number>
  library: string[]
  hand: string[]
  graveyard: string[]
  exile: string[]
  command: string[]
  battlefield: Record<string, BattlefieldCard>
  mulligans: number
}

export interface StackItem {
  id: string
  controllerUid: string
  label: string
  createdAt: string
}

export interface ChatMessage {
  id: string
  uid: string
  displayName: string
  text: string
  at: string
  kind: 'chat' | 'dice' | 'system'
}

export interface TurnState {
  activePlayerUid: string | null
  phase: Phase
  turnNumber: number
}

export interface GameRoom {
  id: string
  code: string
  createdAt: string
  hostUid: string
  status: 'lobby' | 'playing'
  turn: TurnState
  players: Record<string, PlayerGameState>
  /** Keyed by id, not an array — matches Firebase Realtime Database's push()-key semantics. */
  stack: Record<string, StackItem>
  chat: Record<string, ChatMessage>
}

export function newBattlefieldCard(cardId: string, x: number, y: number, zIndex: number): BattlefieldCard {
  return {
    instanceId: crypto.randomUUID(),
    cardId,
    x,
    y,
    tapped: false,
    faceDown: false,
    counters: {},
    zIndex,
    isToken: false,
  }
}

export function newPlayerState(uid: string, displayName: string, isSpectator: boolean, startingLife = 20): PlayerGameState {
  return {
    uid,
    displayName,
    isSpectator,
    connected: true,
    life: startingLife,
    poison: 0,
    commanderDamage: {},
    library: [],
    hand: [],
    graveyard: [],
    exile: [],
    command: [],
    battlefield: {},
    mulligans: 0,
  }
}
