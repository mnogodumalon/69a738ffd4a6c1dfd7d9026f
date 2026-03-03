import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import TrompetenVerwaltungPage from '@/pages/TrompetenVerwaltungPage';
import LaufbandEinstellungenPage from '@/pages/LaufbandEinstellungenPage';
import UebungseinheitenPage from '@/pages/UebungseinheitenPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="trompeten-verwaltung" element={<TrompetenVerwaltungPage />} />
          <Route path="laufband-einstellungen" element={<LaufbandEinstellungenPage />} />
          <Route path="uebungseinheiten" element={<UebungseinheitenPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}