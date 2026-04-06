export interface Vitalwerte {
  blutdruck: string;
  blutzucker: string;
  temperatur: string;
  gewicht: string;
  puls?: string;
  sauerstoff?: string;
}

export interface VitalwertVerlauf {
  id: string;
  patientId: string;
  typ: string;
  wert: string;
  einheit: string;
  datum: string;
  uhrzeit: string;
  kritisch: boolean;
  gemessenVon: string;
  bemerkung?: string;
  erstelltAm?: any;
}

export interface Medikament {
  name: string;
  dosis: string;
  zeit: string;
  status: 'offen' | 'verabreicht';
  kategorie?: 'dauerhaft' | 'bedarfs' | 'akut';
  verabreichtVon?: string;
  verabreichtAm?: string;
}

export interface Wunde {
  id: string;
  patientId: string;
  wundart: string;
  lokalisation: string;
  status: 'neu' | 'stabil' | 'besserung' | 'verschlechtert' | 'infiziert' | 'abgeheilt';
  groesse?: string;
  tiefe?: string;
  beschreibung?: string;
  versorgung?: string;
  foto?: string;
  datum: string;
  dokumentiertVon: string;
  erstelltAm?: any;
}

export interface Sturzrisiko {
  punkte: number;
  risiko: 'normal' | 'auffaellig' | 'kritisch';
  faktoren: string[];
  letzteBewertung: string;
  bewertetVon: string;
}

export interface Pflegegrad {
  stufe: 1 | 2 | 3 | 4 | 5;
  gueltigAb: string;
  naechstePruefung?: string;
}

export interface Notfallkontakt {
  name: string;
  beziehung: string;
  telefon: string;
  erreichbar?: string;
}

export interface Patient {
  id: string;
  name: string;
  adresse?: string;
  geburtsdatum?: string;
  alter?: number;
  geschlecht?: 'maennlich' | 'weiblich' | 'divers';
  pflegegrad?: number;
  pflegegradDetails?: Pflegegrad;
  krankenkasse?: string;
  versichertennummer?: string;
  hausarzt?: string;
  hausarztTelefon?: string;
  foto?: string;
  warnungen: string[];
  vitalwerte: Vitalwerte;
  medikamente: Medikament[];
  wunden?: Wunde[];
  sturzrisiko?: Sturzrisiko;
  notfallkontakte?: Notfallkontakt[];
  diagnosen?: string[];
  allergien?: string[];
  notizen?: string;
  status?: 'aktiv' | 'inaktiv' | 'pause';
  letzterEinsatz?: string;
  naechsterEinsatz?: string;
  erstelltAm?: any;
  aktualisiertAm?: any;
}
