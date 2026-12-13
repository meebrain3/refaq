import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import StagePicker from './components/StagePicker.jsx'
import SituationList from './components/SituationList.jsx'
import CardView from './components/CardView.jsx'
import StageRoutine from './components/StageRoutine.jsx'
import AuthLanding from './components/AuthLanding.jsx'
import Privacy from './components/Privacy.jsx'
import BottomNav from './components/BottomNav.jsx'
import SpecialistPage from './components/SpecialistPage.jsx'
import VideosPage from './components/VideosPage.jsx'
import FavoritesPage from './components/FavoritesPage.jsx'
import AssistantPicker from './components/AssistantPicker.jsx'
import SignIn from './components/SignIn.jsx'
import { useSession } from './lib/api'

function RouteTransition({ children }) {
  const { pathname } = useLocation()
  return <div key={pathname} className="route-transition">{children}</div>
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

// شاشة تسجيل الدخول بتيجي قبل الواجهة: مفيش محتوى غير بعد ما الحساب يتأكد.
function Gate({ children }) {
  const { status, error } = useSession()

  if (status === 'loading') {
    return (
      <main className="screen">
        <div className="wrap">
          <p className="hint">بنتأكد من الحساب…</p>
        </div>
      </main>
    )
  }

  if (status === 'signed-in') {
    return (
      <>
        <RouteTransition>{children}</RouteTransition>
        <BottomNav />
      </>
    )
  }

  return <SignIn error={status === 'error' ? error : null} />
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/auth" element={<AuthLanding />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route
          path="/"
          element={
            <Gate>
              <StagePicker />
            </Gate>
          }
        />
        <Route
          path="/stage/:stageId"
          element={
            <Gate>
              <SituationList />
            </Gate>
          }
        />
        <Route
          path="/stage/:stageId/category/:categoryId"
          element={
            <Gate>
              <CardView />
            </Gate>
          }
        />
        <Route
          path="/stage/:stageId/card/:name"
          element={
            <Gate>
              <CardView />
            </Gate>
          }
        />
        <Route
          path="/stage/:stageId/routine"
          element={
            <Gate>
              <StageRoutine />
            </Gate>
          }
        />
        <Route
          path="/specialist"
          element={
            <Gate>
              <SpecialistPage />
            </Gate>
          }
        />
        <Route
          path="/videos"
          element={
            <Gate>
              <VideosPage />
            </Gate>
          }
        />
        <Route
          path="/favorites"
          element={
            <Gate>
              <FavoritesPage />
            </Gate>
          }
        />
        <Route
          path="/assistant"
          element={
            <Gate>
              <AssistantPicker />
            </Gate>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
