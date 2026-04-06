import { COLORS } from './colors';

export const ROLLEN: Record<string, { label: string; farbe: string; bereiche: string[] }> = {
  admin: { label: 'PDL / Administrator', farbe: COLORS.purple, bereiche: ['pflege', 'einsaetze', 'kommunikation', 'organisation', 'system'] },
  pflegefachkraft: { label: 'Pflegefachkraft', farbe: COLORS.primary, bereiche: ['pflege', 'einsaetze', 'kommunikation', 'system'] },
  pflegehelfer: { label: 'Pflegehelfer', farbe: COLORS.success, bereiche: ['pflege', 'einsaetze', 'system'] },
};

export const MITARBEITER_FOTOS: Record<string, string> = {
  'bouziane@synviva.de': 'https://randomuser.me/api/portraits/women/32.jpg',
  'pflege@synviva.de': 'https://randomuser.me/api/portraits/women/44.jpg',
  'schmidt@synviva.de': 'https://randomuser.me/api/portraits/men/45.jpg',
  'weber@synviva.de': 'https://randomuser.me/api/portraits/women/55.jpg',
};

export const EINSAETZE_INIT = [
  { id: 'e1', patient: 'Erika Mustermann', von: '08:00', bis: '09:00', status: 'offen', typ: 'pflege', adresse: 'Musterstraße 1' },
  { id: 'e2', patient: 'Hans Weber', von: '09:30', bis: '10:15', status: 'offen', typ: 'pflege', adresse: 'Hauptstraße 5' },
  { id: 'e3', patient: 'Erika Mustermann', von: '12:00', bis: '12:30', status: 'offen', typ: 'medikament', adresse: 'Musterstraße 1' },
  { id: 'e4', patient: 'Hans Weber', von: '15:00', bis: '15:45', status: 'offen', typ: 'pflege', adresse: 'Hauptstraße 5' },
];

export const NACHRICHTEN = [
  { id: 'n1', von: 'Malika Bouziane', text: 'Bitte Tour T1 morgen früh übernehmen!', zeit: '09:15', ungelesen: true, typ: 'team' },
  { id: 'n2', von: 'System', text: '⚠️ Kritisch: Erika Mustermann BZ 285 mg/dl', zeit: '08:30', ungelesen: true, typ: 'warnung' },
  { id: 'n3', von: 'Dr. Müller', text: 'Insulindosis bei Frau Mustermann anpassen', zeit: '07:45', ungelesen: false, typ: 'arzt' },
  { id: 'n4', von: 'Anna Pflege', text: 'Bin beim Patienten — dauert länger', zeit: '07:30', ungelesen: false, typ: 'team' },
];

export const KI_RISIKEN = [
  { trigger: 'gewicht', titel: '⚖️ Gewichtsverlust erkannt', massnahmen: ['Ernährungsprotokoll starten', 'Arzt informieren', 'Beratungsprotokoll erstellen'], protokoll: 'Ernährungsmanagement' },
  { trigger: 'sturz', titel: '🚨 Sturzrisiko erkannt', massnahmen: ['Sturzprophylaxe einleiten', 'Arzt informieren', 'Angehörige informieren'], protokoll: 'Sturzprophylaxe' },
  { trigger: 'wunde', titel: '🩹 Wundveränderung erkannt', massnahmen: ['Wunddokumentation aktualisieren', 'Arzt informieren', 'Wundversorgung anpassen'], protokoll: 'Wundmanagement' },
  { trigger: 'blutzucker', titel: '💉 Blutzucker kritisch', massnahmen: ['Arzt sofort informieren', 'Insulindosis prüfen', 'Notfallprotokoll starten'], protokoll: 'Diabetesmanagement' },
];
