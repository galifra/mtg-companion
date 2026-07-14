import { lazy, Suspense } from 'react'
import { Navigate, Route, HashRouter, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'

const CollectionPage = lazy(() => import('./pages/CollectionPage').then((m) => ({ default: m.CollectionPage })))
const DecksPage = lazy(() => import('./pages/DecksPage').then((m) => ({ default: m.DecksPage })))
const DeckEditorPage = lazy(() => import('./pages/DeckEditorPage').then((m) => ({ default: m.DeckEditorPage })))
const WishlistPage = lazy(() => import('./pages/WishlistPage').then((m) => ({ default: m.WishlistPage })))
const TradeBinderPage = lazy(() => import('./pages/TradeBinderPage').then((m) => ({ default: m.TradeBinderPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const LobbyPage = lazy(() => import('./pages/LobbyPage').then((m) => ({ default: m.LobbyPage })))
const GameRoomPage = lazy(() => import('./pages/GameRoomPage').then((m) => ({ default: m.GameRoomPage })))

function PageFallback() {
  return <div className="px-4 py-6 text-sm text-white/40">Loading…</div>
}

export default function App() {
  return (
    <HashRouter>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/collection" replace />} />
            <Route path="/collection" element={<CollectionPage />} />
            <Route path="/decks" element={<DecksPage />} />
            <Route path="/decks/:deckId" element={<DeckEditorPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/trade" element={<TradeBinderPage />} />
            <Route path="/play" element={<LobbyPage />} />
            <Route path="/play/:roomId" element={<GameRoomPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/collection" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  )
}
