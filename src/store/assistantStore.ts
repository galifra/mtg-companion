import { create } from 'zustand'
import { callAssistant } from '../lib/assistant'
import { applyAssistantActions } from '../lib/applyAssistantActions'
import { useCollectionStore } from './collectionStore'
import { useDeckStore } from './deckStore'
import { useWishlistStore } from './wishlistStore'
import type { ActionLogEntry, ChatMessage } from '../types/assistant'

interface DisplayMessage extends ChatMessage {
  actionLog?: ActionLogEntry[]
  error?: string
}

interface AssistantState {
  open: boolean
  sending: boolean
  messages: DisplayMessage[]
  toggle: () => void
  send: (text: string) => Promise<void>
}

async function ensureDataLoaded() {
  const tasks: Promise<unknown>[] = []
  if (useCollectionStore.getState().entries.length === 0) tasks.push(useCollectionStore.getState().init())
  if (useDeckStore.getState().decks.length === 0) tasks.push(useDeckStore.getState().initDecks())
  if (useWishlistStore.getState().entries.length === 0) tasks.push(useWishlistStore.getState().init())
  await Promise.all(tasks)
}

export const useAssistantStore = create<AssistantState>((set, get) => ({
  open: false,
  sending: false,
  messages: [],

  toggle: () => set((s) => ({ open: !s.open })),

  send: async (text) => {
    const trimmed = text.trim()
    if (!trimmed || get().sending) return

    await ensureDataLoaded()

    const history = [...get().messages, { role: 'user' as const, content: trimmed }]
    set({ messages: history, sending: true })

    const res = await callAssistant(history.map(({ role, content }) => ({ role, content })))

    if (res.error) {
      set((s) => ({
        messages: [...s.messages, { role: 'assistant', content: res.reply || 'Something went wrong.', error: res.error }],
        sending: false,
      }))
      return
    }

    const actionLog = res.actions.length ? await applyAssistantActions(res.actions) : undefined

    set((s) => ({
      messages: [...s.messages, { role: 'assistant', content: res.reply || '(no reply)', actionLog }],
      sending: false,
    }))
  },
}))
