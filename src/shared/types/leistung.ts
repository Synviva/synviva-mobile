export interface Leistung {
  id: string;
  name: string;
  code: string;
  status: 'offen' | 'erledigt';
  patient: string;
  mitarbeiterEmail?: string;
  datum?: string;
  unterschrift?: string;
  bemerkung?: string;
}

export interface Einsatz {
  id: string;
  patient: string;
  von: string;
  bis: string;
  status: 'offen' | 'aktiv' | 'erledigt';
  typ: 'pflege' | 'medikament' | 'wunde' | 'sonstiges';
  adresse: string;
  mitarbeiterEmail?: string;
  datum?: string;
}
