import type { EnrichedUebungseinheiten } from '@/types/enriched';
import type { LaufbandEinstellungen, TrompetenVerwaltung, Uebungseinheiten } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: string | undefined, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface UebungseinheitenMaps {
  trompetenVerwaltungMap: Map<string, TrompetenVerwaltung>;
  laufbandEinstellungenMap: Map<string, LaufbandEinstellungen>;
}

export function enrichUebungseinheiten(
  uebungseinheiten: Uebungseinheiten[],
  maps: UebungseinheitenMaps
): EnrichedUebungseinheiten[] {
  return uebungseinheiten.map(r => ({
    ...r,
    verwendete_trompeteName: resolveDisplay(r.fields.verwendete_trompete, maps.trompetenVerwaltungMap, 'trompeten_name'),
    verwendete_laufband_einstellungName: resolveDisplay(r.fields.verwendete_laufband_einstellung, maps.laufbandEinstellungenMap, 'einstellungs_name'),
  }));
}
