import { useState, useEffect, useMemo, useCallback } from 'react';
import type { TrompetenVerwaltung, LaufbandEinstellungen, Uebungseinheiten } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [trompetenVerwaltung, setTrompetenVerwaltung] = useState<TrompetenVerwaltung[]>([]);
  const [laufbandEinstellungen, setLaufbandEinstellungen] = useState<LaufbandEinstellungen[]>([]);
  const [uebungseinheiten, setUebungseinheiten] = useState<Uebungseinheiten[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [trompetenVerwaltungData, laufbandEinstellungenData, uebungseinheitenData] = await Promise.all([
        LivingAppsService.getTrompetenVerwaltung(),
        LivingAppsService.getLaufbandEinstellungen(),
        LivingAppsService.getUebungseinheiten(),
      ]);
      setTrompetenVerwaltung(trompetenVerwaltungData);
      setLaufbandEinstellungen(laufbandEinstellungenData);
      setUebungseinheiten(uebungseinheitenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const trompetenVerwaltungMap = useMemo(() => {
    const m = new Map<string, TrompetenVerwaltung>();
    trompetenVerwaltung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [trompetenVerwaltung]);

  const laufbandEinstellungenMap = useMemo(() => {
    const m = new Map<string, LaufbandEinstellungen>();
    laufbandEinstellungen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [laufbandEinstellungen]);

  return { trompetenVerwaltung, setTrompetenVerwaltung, laufbandEinstellungen, setLaufbandEinstellungen, uebungseinheiten, setUebungseinheiten, loading, error, fetchAll, trompetenVerwaltungMap, laufbandEinstellungenMap };
}