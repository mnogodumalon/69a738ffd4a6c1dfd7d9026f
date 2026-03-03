import type { Uebungseinheiten } from './app';

export type EnrichedUebungseinheiten = Uebungseinheiten & {
  verwendete_trompeteName: string;
  verwendete_laufband_einstellungName: string;
};
