import firestore from '@react-native-firebase/firestore';

// Grenzwerte für Vitalwerte-Bewertung (§ 75 SGB XI)
const GRENZWERTE = {
  blutzucker: { min: 70, max: 200, kritischMin: 50, kritischMax: 300, einheit: 'mg/dl' },
  blutdruck_sys: { min: 100, max: 140, kritischMin: 80, kritischMax: 180, einheit: 'mmHg' },
  blutdruck_dia: { min: 60, max: 90, kritischMin: 50, kritischMax: 110, einheit: 'mmHg' },
  temperatur: { min: 36.0, max: 37.5, kritischMin: 35.0, kritischMax: 39.5, einheit: '°C' },
  puls: { min: 60, max: 100, kritischMin: 40, kritischMax: 150, einheit: 'bpm' },
  sauerstoff: { min: 95, max: 100, kritischMin: 90, kritischMax: 100, einheit: '%' },
  gewicht: { aenderungProzent: 5, zeitraumTage: 30 },
} as const;

export type VitalwertParameter = keyof typeof GRENZWERTE;
export type BewertungStufe = 'normal' | 'auffaellig' | 'kritisch';

export interface BewertungErgebnis {
  stufe: BewertungStufe;
  meldung: string;
  parameter: string;
  wert: number;
  grenzwert: { min: number; max: number };
  icon: string;
  farbe: string;
}

const STUFE_CONFIG = {
  normal: { icon: '✅', farbe: '#2a9d8f' },
  auffaellig: { icon: '⚠️', farbe: '#e76f51' },
  kritisch: { icon: '🚨', farbe: '#e24b4a' },
};

/**
 * Bewertet einen einzelnen Vitalwert und gibt die Bewertungsstufe zurück.
 */
export function bewerteVitalwert(
  parameter: VitalwertParameter,
  wert: number,
): BewertungErgebnis {
  if (parameter === 'gewicht') {
    const config = STUFE_CONFIG.normal;
    return { stufe: 'normal', meldung: 'Gewicht wird über Verlauf bewertet', parameter, wert, grenzwert: { min: 0, max: 0 }, icon: config.icon, farbe: config.farbe };
  }

  const grenz = GRENZWERTE[parameter];
  const grenzwert = { min: grenz.min, max: grenz.max };

  if (wert <= grenz.kritischMin || wert >= grenz.kritischMax) {
    const config = STUFE_CONFIG.kritisch;
    return {
      stufe: 'kritisch',
      meldung: `${parameter} kritisch: ${wert} ${grenz.einheit} (Grenze: ${grenz.kritischMin}–${grenz.kritischMax})`,
      parameter, wert, grenzwert, icon: config.icon, farbe: config.farbe,
    };
  }

  if (wert < grenz.min || wert > grenz.max) {
    const config = STUFE_CONFIG.auffaellig;
    return {
      stufe: 'auffaellig',
      meldung: `${parameter} auffällig: ${wert} ${grenz.einheit} (Norm: ${grenz.min}–${grenz.max})`,
      parameter, wert, grenzwert, icon: config.icon, farbe: config.farbe,
    };
  }

  const config = STUFE_CONFIG.normal;
  return { stufe: 'normal', meldung: `${parameter} im Normbereich`, parameter, wert, grenzwert, icon: config.icon, farbe: config.farbe };
}

/**
 * Bewertet mehrere Vitalwerte gleichzeitig und gibt das kritischste Ergebnis zurück.
 */
export function bewerteAlleVitalwerte(
  werte: Partial<Record<VitalwertParameter, number>>,
): { ergebnisse: BewertungErgebnis[]; hoechsteStufe: BewertungStufe; kritischeWerte: BewertungErgebnis[] } {
  const ergebnisse: BewertungErgebnis[] = [];

  for (const [param, wert] of Object.entries(werte)) {
    if (wert !== undefined && wert !== null) {
      ergebnisse.push(bewerteVitalwert(param as VitalwertParameter, wert));
    }
  }

  const kritischeWerte = ergebnisse.filter(e => e.stufe === 'kritisch');
  const hoechsteStufe: BewertungStufe = kritischeWerte.length > 0
    ? 'kritisch'
    : ergebnisse.some(e => e.stufe === 'auffaellig')
      ? 'auffaellig'
      : 'normal';

  return { ergebnisse, hoechsteStufe, kritischeWerte };
}

/**
 * Bewertet Gewichtsverlauf: Warnung bei >5% Verlust in 30 Tagen.
 */
export function bewerteGewichtsverlauf(
  aktuellesGewicht: number,
  vorherigesGewicht: number,
): BewertungErgebnis {
  const aenderung = ((vorherigesGewicht - aktuellesGewicht) / vorherigesGewicht) * 100;
  const grenzwert = { min: -GRENZWERTE.gewicht.aenderungProzent, max: GRENZWERTE.gewicht.aenderungProzent };

  if (aenderung >= GRENZWERTE.gewicht.aenderungProzent) {
    const config = STUFE_CONFIG.kritisch;
    return {
      stufe: 'kritisch',
      meldung: `Gewichtsverlust ${aenderung.toFixed(1)}% in ${GRENZWERTE.gewicht.zeitraumTage} Tagen`,
      parameter: 'gewicht', wert: aktuellesGewicht, grenzwert, icon: config.icon, farbe: config.farbe,
    };
  }

  if (aenderung >= 3) {
    const config = STUFE_CONFIG.auffaellig;
    return {
      stufe: 'auffaellig',
      meldung: `Gewichtsveränderung ${aenderung.toFixed(1)}% — beobachten`,
      parameter: 'gewicht', wert: aktuellesGewicht, grenzwert, icon: config.icon, farbe: config.farbe,
    };
  }

  const config = STUFE_CONFIG.normal;
  return { stufe: 'normal', meldung: 'Gewicht stabil', parameter: 'gewicht', wert: aktuellesGewicht, grenzwert, icon: config.icon, farbe: config.farbe };
}

/**
 * Erstellt eine PDL-Meldung bei kritischen Werten (Auto-Eskalation).
 */
export async function erstellePdlMeldung(
  patient: string,
  bewertung: BewertungErgebnis,
  erstelltVon: string,
): Promise<void> {
  if (bewertung.stufe !== 'kritisch') return;

  const datum = new Date().toLocaleDateString('de-DE');
  await firestore().collection('pdl_meldungen').add({
    typ: bewertung.parameter,
    patient,
    meldung: bewertung.meldung,
    datum,
    status: 'offen',
    erstelltVon,
    erstelltAm: firestore.FieldValue.serverTimestamp(),
  });
}

/**
 * Erstellt PDL-Meldung + kritische Übergabe bei kritischen Werten.
 */
export async function eskaliereBeiKritisch(
  patient: string,
  bewertung: BewertungErgebnis,
  erstelltVon: string,
): Promise<void> {
  if (bewertung.stufe !== 'kritisch') return;

  const datum = new Date().toLocaleDateString('de-DE');
  const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

  await Promise.all([
    firestore().collection('pdl_meldungen').add({
      typ: bewertung.parameter,
      patient,
      meldung: bewertung.meldung,
      datum,
      status: 'offen',
      erstelltVon,
      erstelltAm: firestore.FieldValue.serverTimestamp(),
    }),
    firestore().collection('uebergaben').add({
      von: erstelltVon,
      an: 'PDL',
      datum,
      uhrzeit,
      inhalt: `${bewertung.icon} Kritischer Wert: ${bewertung.meldung}`,
      patient,
      prioritaet: 'kritisch',
      gelesen: false,
      erstelltAm: firestore.FieldValue.serverTimestamp(),
    }),
  ]);
}

/**
 * Bewertet Wundstatus: Verschlechterung löst Eskalation aus.
 */
export function bewerteWundstatus(
  aktuellerStatus: string,
  vorherigerStatus: string,
): { verschlechtert: boolean; meldung: string; eskalation: boolean } {
  const statusRang: Record<string, number> = {
    'abgeheilt': 0, 'besserung': 1, 'stabil': 2, 'verschlechtert': 3, 'infiziert': 4,
  };

  const aktRang = statusRang[aktuellerStatus] ?? 2;
  const vorRang = statusRang[vorherigerStatus] ?? 2;

  if (aktRang > vorRang) {
    const eskalation = aktuellerStatus === 'infiziert' || aktuellerStatus === 'verschlechtert';
    return {
      verschlechtert: true,
      meldung: `Wundstatus verschlechtert: ${vorherigerStatus} → ${aktuellerStatus}`,
      eskalation,
    };
  }
  return { verschlechtert: false, meldung: `Wundstatus: ${aktuellerStatus}`, eskalation: false };
}

/**
 * Bewertet Sturzrisiko basierend auf Faktoren.
 */
export function bewerteSturzrisiko(faktoren: {
  alter?: number;
  sturzHistorie?: boolean;
  medikamente?: boolean;
  mobilitaet?: 'selbststaendig' | 'eingeschraenkt' | 'immobil';
}): { risiko: BewertungStufe; punkte: number; meldung: string } {
  let punkte = 0;

  if (faktoren.alter && faktoren.alter >= 80) punkte += 2;
  else if (faktoren.alter && faktoren.alter >= 65) punkte += 1;
  if (faktoren.sturzHistorie) punkte += 3;
  if (faktoren.medikamente) punkte += 1;
  if (faktoren.mobilitaet === 'immobil') punkte += 2;
  else if (faktoren.mobilitaet === 'eingeschraenkt') punkte += 1;

  if (punkte >= 5) return { risiko: 'kritisch', punkte, meldung: `Hohes Sturzrisiko (${punkte} Punkte) — Sturzprophylaxe erforderlich` };
  if (punkte >= 3) return { risiko: 'auffaellig', punkte, meldung: `Erhöhtes Sturzrisiko (${punkte} Punkte) — Maßnahmen prüfen` };
  return { risiko: 'normal', punkte, meldung: `Normales Sturzrisiko (${punkte} Punkte)` };
}
