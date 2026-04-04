import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Navigation } from './components/Navigation';
import { BackupReminder } from './components/BackupReminder';
import { DailyEntry } from './pages/DailyEntry';
import { CalendarPage } from './pages/CalendarPage';
import { MonthlyReport } from './pages/MonthlyReport';
import { HolidaySettings } from './pages/HolidaySettings';

export default function App() {
  return (
    <BrowserRouter>
      <div className="max-w-lg mx-auto min-h-svh bg-bg"
        style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 12px)' }}>
        <Routes>
          <Route path="/" element={<DailyEntry />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/report" element={<MonthlyReport />} />
          <Route path="/holidays" element={<HolidaySettings />} />
        </Routes>
        <BackupReminder />
        <Navigation />
      </div>
    </BrowserRouter>
  );
}
