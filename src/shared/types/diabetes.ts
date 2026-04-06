// ============================================================
// REGELWERK — patientenindividuell, versioniert
// ============================================================
export interface Regelwerk {
  metadata: {
    uuid: string;
    version: string;
    gueltig_ab: string;
    ersteller: string;
    ist_fallback: boolean;
    fallback_version: string;
    beschreibung: string;
    letzte_aenderung: string;
  };
  glukoseziel: {
    untere_grenze: number;
    obere_grenze: number;
    zielmittelwert: number;
  };
  ampelschwellen: {
    modus: 'absolut';
    gelb_untergrenze: number;
    gelb_obergrenze: number;
    rot_untergrenze: number;
    rot_obergrenze: number;
  };
  hypoglykaemie_schwellen: {
    orange: number;
    rot: number;
    dunkelrot: number;
  };
  basalinsulin: BasalInsulin[];
  bolusinsulin: BolusInsulin[];
  trend: {
    anstieg: number;
    stabil: number;
    abfall: number;
    faktor_zwei_messungen: number;
    bonus_zwei_anstiege: number;
    min: number;
    max: number;
  };
  governance: {
    vier_augen_pflicht: boolean;
    insulin_schrittgroesse: number;
  };
}

// ============================================================
// INSULIN
// ============================================================
export interface BasalInsulin {
  zeitpunkt: string;
  einheiten: number;
  praeparat: string;
}

export interface BolusInsulin {
  bz_von: number;
  bz_bis: number;
  einheiten: number;
  arzt_kontakt?: boolean;
}

// ============================================================
// BZ-WERT
// ============================================================
export interface BzWert {
  id?: string;
  patientId: string;
  patientName?: string;
  wert: number;
  einheit: 'mg/dl';
  messkontext: 'nuechtern' | 'postprandial' | 'vor_mahlzeit' | 'bedtime' | 'sonstige';
  messzeitpunkt: string;
  dokumentationszeitpunkt?: string;
  anmerkungen?: string;
  datum: string;
  uhrzeit: string;
  // Bewertung
  ampelStatus?: 'gruen' | 'gelb' | 'rot';
  hypoglykaemieStufe?: 'normal' | 'orange' | 'rot' | 'dunkelrot';
  dosisanzeige?: DosisAnzeige;
  trendwert?: number;
  // Audit
  erstelltVon: string;
  erstelltAm?: any;
  regelwerkVersion?: string;
  auditReferenz?: string;
}

// ============================================================
// DOSISANZEIGE — niemals "Empfehlung"
// ============================================================
export interface DosisAnzeige {
  einheiten: number;
  begruendung: string;
  arztKontakt: boolean;
}

// ============================================================
// AMPEL
// ============================================================
export interface AmpelStatus {
  status: 'gruen' | 'gelb' | 'rot';
  farbe: string;
  icon: string;
}

// ============================================================
// TREND
// ============================================================
export interface TrendErgebnis {
  wert: number;  // 0–20
  label: string;
  farbe: string;
}

// ============================================================
// INSULIN-SCHEMA (Vier-Augen-Prozess)
// ============================================================
export type SchemaStatus = 'entwurf' | 'eingereicht' | 'genehmigt' | 'aktiv' | 'archiviert' | 'verworfen' | 'abgelehnt';

export interface InsulinSchema {
  id?: string;
  patientId: string;
  patientName?: string;
  // Schema-Daten
  insulinName?: string;
  insulinTyp?: string;
  typ?: string;
  arzt?: string;
  arztName?: string;
  dosis?: {
    morgens?: number;
    mittags?: number;
    abends?: number;
    nachts?: number;
  };
  korrektur?: {
    abWert: number;
    proEinheit: number;
    maxDosis: number;
  };
  hinweise?: string;
  // Vier-Augen
  status: SchemaStatus;
  ersteller?: string;
  erstellerEmail?: string;
  freigeber?: string;
  freigeberEmail?: string;
  ablehnungsgrund?: string;
  // Versionierung
  version?: string;
  gueltigAb?: string;
  aktiv?: boolean;
  // Audit
  erstelltAm?: any;
  aktualisiertAm?: any;
  aenderungsgrund?: string;
}

// ============================================================
// AUDIT
// ============================================================
export interface AuditEintrag {
  id?: string;
  entityTyp: 'insulin_schema' | 'bz_wert' | 'regelwerk';
  entityId: string;
  aktion: string;
  alterWert?: any;
  neuerWert?: any;
  benutzer: string;
  zeitstempel: any;
  ip?: string;
}