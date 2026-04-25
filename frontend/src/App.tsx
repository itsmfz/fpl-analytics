import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Dashboard } from './pages/Dashboard'
import { Players } from './pages/Players'
import { Fixtures } from './pages/Fixtures'
import { Squad } from './pages/Squad'
import { Analysis } from './pages/Analysis'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/"         element={<Dashboard />} />
          <Route path="/players"  element={<Players />} />
          <Route path="/fixtures" element={<Fixtures />} />
          <Route path="/squad"    element={<Squad />} />
          <Route path="/analysis" element={<Analysis />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
