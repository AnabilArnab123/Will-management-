import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import DeathEvent from './Feature_8_DeathEvent/DeathEvent'
import AISummary from './Feature_11_AISummary/AISummary'
import LegalFlags from './Feature_12_LegalFlags/LegalFlags'
import './index.css'

function NavBar() {
  const loc = useLocation();
  const tabs = [
    { name: 'Death Event', path: '/death-event' },
    { name: 'AI Summary', path: '/ai-summary' },
    { name: 'Legal Flags', path: '/legal-flags' }
  ];
  return (
    <div className="bg-slate-900 border-b border-slate-800 p-4 flex justify-center gap-4 shadow-lg sticky top-0 z-50">
      {tabs.map(t => (
        <Link key={t.path} to={t.path} className={`px-4 py-2 rounded-md font-medium transition ${loc.pathname === t.path ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
          {t.name}
        </Link>
      ))}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-950 flex flex-col">
        <NavBar />
        <div className="flex-1">
          <Routes>
            <Route path="/death-event" element={<DeathEvent />} />
            <Route path="/ai-summary" element={<AISummary />} />
            <Route path="/legal-flags" element={<LegalFlags />} />
            <Route path="*" element={<Navigate to="/death-event" replace />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  )
}
