export interface Uebergabe {
  id: string;
  von: string;
  an: string;
  datum: string;
  uhrzeit: string;
  inhalt: string;
  patient?: string;
  prioritaet: 'normal' | 'wichtig' | 'kritisch';
  gelesen: boolean;
  erstelltAm?: any; // firestore.FieldValue.serverTimestamp()
}

export interface PdlMeldung {
  id: string;
  typ: string;
  patient: string;
  meldung: string;
  datum: string;
  status: 'offen' | 'bearbeitet';
  erstelltVon: string;
  erstelltAm?: any;
}
