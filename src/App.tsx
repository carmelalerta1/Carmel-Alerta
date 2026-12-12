import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom'

const Router = import.meta.env.VITE_PREVIEW ? MemoryRouter : BrowserRouter
import { AppProvider } from './state/AppContext'
import { LangProvider } from './lib/i18n'
import Layout from './components/Layout'
import MapPage from './pages/MapPage'
import ReportPage from './pages/ReportPage'
import RewardsPage from './pages/RewardsPage'
import NewsPage from './pages/NewsPage'
import HomePage from './pages/HomePage'
import RecyclePage from './pages/RecyclePage'
import ArrivePage from './pages/ArrivePage'
import ServicesPage from './pages/ServicesPage'
import NeighbourhoodReportPage from './pages/NeighbourhoodReportPage'
import AgendaPage from './pages/AgendaPage'
import TransparencyPage from './pages/TransparencyPage'
import ProfilePage from './pages/ProfilePage'
import ModerationPage from './pages/ModerationPage'
import AuthPage from './pages/AuthPage'
import AlertsPage from './pages/AlertsPage'
import GuidePage from './pages/GuidePage'

export default function App() {
  return (
    <Router>
      <AppProvider>
        <LangProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="mapa" element={<MapPage />} />
            <Route path="guia" element={<GuidePage />} />
            <Route path="agenda" element={<AgendaPage />} />
            <Route path="reciclar" element={<RecyclePage />} />
            <Route path="com-arribar" element={<ArrivePage />} />
            <Route path="serveis" element={<ServicesPage />} />
            <Route path="transparencia" element={<TransparencyPage />} />
            <Route path="informe" element={<NeighbourhoodReportPage />} />
            <Route path="avisos" element={<AlertsPage />} />
            <Route path="reportar" element={<ReportPage />} />
            <Route path="comerc" element={<RewardsPage />} />
            <Route path="noticies" element={<NewsPage />} />
            <Route path="perfil" element={<ProfilePage />} />
            <Route path="moderacio" element={<ModerationPage />} />
            <Route path="acces" element={<AuthPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
        </LangProvider>
      </AppProvider>
    </Router>
  )
}
