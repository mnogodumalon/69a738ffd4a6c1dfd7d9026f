// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS } from '@/types/app';
import type { TrompetenVerwaltung, LaufbandEinstellungen, Uebungseinheiten } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://my.living-apps.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: string | null | undefined): string | null {
  if (!url) return null;
  // Extrahiere die letzten 24 Hex-Zeichen mit Regex
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error(await response.text());
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

/** Upload a file to LivingApps. Returns the file URL for use in record fields. */
export async function uploadFile(file: File | Blob, filename?: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file, filename ?? (file instanceof File ? file.name : 'upload'));
  const res = await fetch(`${API_BASE_URL}/files`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  if (!res.ok) throw new Error(`File upload failed: ${res.status}`);
  const data = await res.json();
  return data.url;
}

export class LivingAppsService {
  // --- TROMPETEN_VERWALTUNG ---
  static async getTrompetenVerwaltung(): Promise<TrompetenVerwaltung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.TROMPETEN_VERWALTUNG}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getTrompetenVerwaltungEntry(id: string): Promise<TrompetenVerwaltung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.TROMPETEN_VERWALTUNG}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createTrompetenVerwaltungEntry(fields: TrompetenVerwaltung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.TROMPETEN_VERWALTUNG}/records`, { fields });
  }
  static async updateTrompetenVerwaltungEntry(id: string, fields: Partial<TrompetenVerwaltung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.TROMPETEN_VERWALTUNG}/records/${id}`, { fields });
  }
  static async deleteTrompetenVerwaltungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.TROMPETEN_VERWALTUNG}/records/${id}`);
  }

  // --- LAUFBAND_EINSTELLUNGEN ---
  static async getLaufbandEinstellungen(): Promise<LaufbandEinstellungen[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.LAUFBAND_EINSTELLUNGEN}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getLaufbandEinstellungenEntry(id: string): Promise<LaufbandEinstellungen | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.LAUFBAND_EINSTELLUNGEN}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createLaufbandEinstellungenEntry(fields: LaufbandEinstellungen['fields']) {
    return callApi('POST', `/apps/${APP_IDS.LAUFBAND_EINSTELLUNGEN}/records`, { fields });
  }
  static async updateLaufbandEinstellungenEntry(id: string, fields: Partial<LaufbandEinstellungen['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.LAUFBAND_EINSTELLUNGEN}/records/${id}`, { fields });
  }
  static async deleteLaufbandEinstellungenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.LAUFBAND_EINSTELLUNGEN}/records/${id}`);
  }

  // --- UEBUNGSEINHEITEN ---
  static async getUebungseinheiten(): Promise<Uebungseinheiten[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.UEBUNGSEINHEITEN}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getUebungseinheitenEntry(id: string): Promise<Uebungseinheiten | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.UEBUNGSEINHEITEN}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createUebungseinheitenEntry(fields: Uebungseinheiten['fields']) {
    return callApi('POST', `/apps/${APP_IDS.UEBUNGSEINHEITEN}/records`, { fields });
  }
  static async updateUebungseinheitenEntry(id: string, fields: Partial<Uebungseinheiten['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.UEBUNGSEINHEITEN}/records/${id}`, { fields });
  }
  static async deleteUebungseinheitenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.UEBUNGSEINHEITEN}/records/${id}`);
  }

}