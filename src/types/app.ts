// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface TrompetenVerwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    trompeten_name?: string;
    hersteller?: string;
    seriennummer?: string;
    kaufdatum?: string; // Format: YYYY-MM-DD oder ISO String
    notizen?: string;
  };
}

export interface LaufbandEinstellungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    einstellungs_name?: string;
    geschwindigkeit?: number;
    steigung?: number;
    geplante_dauer?: number;
    schwierigkeitsgrad?: 'leicht' | 'mittel' | 'schwer' | 'sehr_schwer';
    einstellungs_notizen?: string;
  };
}

export interface Uebungseinheiten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    session_datum?: string; // Format: YYYY-MM-DD oder ISO String
    verwendete_trompete?: string; // applookup -> URL zu 'TrompetenVerwaltung' Record
    verwendete_laufband_einstellung?: string; // applookup -> URL zu 'LaufbandEinstellungen' Record
    tatsaechliche_dauer?: number;
    leistungs_bewertung?: 'sehr_gut' | 'gut' | 'befriedigend' | 'ausreichend' | 'mangelhaft';
    session_notizen?: string;
  };
}

export const APP_IDS = {
  TROMPETEN_VERWALTUNG: '69a738e5e88bb8b48c7d580f',
  LAUFBAND_EINSTELLUNGEN: '69a738eec9068798416ff8b2',
  UEBUNGSEINHEITEN: '69a738efaae391b32ade5820',
} as const;

// Helper Types for creating new records
export type CreateTrompetenVerwaltung = TrompetenVerwaltung['fields'];
export type CreateLaufbandEinstellungen = LaufbandEinstellungen['fields'];
export type CreateUebungseinheiten = Uebungseinheiten['fields'];