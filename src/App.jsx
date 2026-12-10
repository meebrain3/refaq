import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import StagePicker from './components/StagePicker.jsx'
import SituationList from './components/SituationList.jsx'
import CardView from './components/CardView.jsx'
import StageRoutine from './components/StageRoutine.jsx'
import AuthLanding from './components/AuthLanding.jsx'
import Privacy from './components/Privacy.jsx'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<StagePicker />} />
        <Route path="/auth" element={<AuthLanding />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/stage/:stageId" element={<SituationList />} />
        <Route path="/stage/:stageId/card/:name" element={<CardView />} />
        <Route path="/stage/:stageId/routine" element={<StageRoutine />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
