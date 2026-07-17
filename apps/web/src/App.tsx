import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from './modules/esocial/pages/DashboardPage';
import { EventTypePage } from './modules/esocial/pages/EventTypePage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/esocial" replace />} />
      <Route path="/esocial" element={<DashboardPage />} />
      <Route path="/esocial/:eventType" element={<EventTypePage />} />
    </Routes>
  );
}
