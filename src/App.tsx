import { Navigate, Route, HashRouter, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { CollectionPage } from './pages/CollectionPage'
import { DecksPage } from './pages/DecksPage'
import { DeckEditorPage } from './pages/DeckEditorPage'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/collection" replace />} />
          <Route path="/collection" element={<CollectionPage />} />
          <Route path="/decks" element={<DecksPage />} />
          <Route path="/decks/:deckId" element={<DeckEditorPage />} />
          <Route path="*" element={<Navigate to="/collection" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
