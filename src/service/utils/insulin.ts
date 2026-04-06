import firestore from '@react-native-firebase/firestore';
import type { InsulinSchema, BzWert, Regelwerk, AmpelStatus, TrendErgebnis } from '../../shared/types/diabetes';

// ============================================================
// AMPELLOGIK — patientenindividuell nach Regelwerk
// ============================================================
export function bewerteAmpel(bz: number, regelwerk: Regelwerk): AmpelStatus {
  const s = regelwerk.ampelschwellen;

  // Priorität: Rot vor Gelb vor Grün
  if (bz < s.rot_untergrenze || bz >= s.rot_obergrenze) {
    return { status: 'rot', farbe: '#DC2626', icon: '🔴' };
  }
  if (bz < s.gelb_untergrenze || bz >= s.gelb_obergrenze) {
    return { status: 'gelb', farbe: '#F59E0B', icon: '🟡' };
  }
  return { status: 'gruen', farbe: '#16A34A', icon: '🟢' };
}

// ============================================================
// HYPOGLYKÄMIE-STUFEN
// ============================================================
export function bewerteHypoglykaemie(bz: number, regelwerk: Regelwerk): {
  stufe: 'normal' | 'orange' | 'rot' | 'dunkelrot';
  farbe: string;
  aktion: string;
} | null {
  const h = regelwerk.hypoglykaemie_schwellen;

  if (bz < h.dunkelrot) {
    return {
      stufe: 'dunkelrot',
      farbe: '#7F1D1D',
      aktion: 'Push + E-Mail PDL + E-Mail Arzt + Übergabe + Nachverfolgung',
    };
  }
  if (bz < h.rot) {
    return {
      stufe: 'rot',
      farbe: '#DC2626',
      aktion: 'Push + PDL-Meldung',
    };
  }
  if (bz < h.orange) {
    return {
      stufe: 'orange',
      farbe: '#EA580C',
      aktion: 'Dokumentationspflicht',
    };
  }
  return null;
}

// ============================================================
// TRENDLOGIK — exakt nach Spezifikation v3.0
// ============================================================
export function berechneTrend(messungen: number[]): TrendErgebnis {
  const n = Math.min(messungen.length, 3);

  if (n === 0) return { wert: 0, label: 'Keine Daten', farbe: '#888' };

  // Schritt 2: Rohwert Vraw
  let vraw = 0;

  const segment = (a: number, b: number): number => {
    if (b > a) return 10;   // Anstieg
    if (b < a) return -10;  // Abfall
    return 0;               // Stabil
  };

  if (n === 1) {
    vraw = 0;
  } else if (n === 2) {
    // 0.5 × T(E1→E2), kaufmännisch runden → +5, 0 oder -5
    const t = segment(messungen[0], messungen[1]);
    vraw = Math.round(0.5 * t); // gibt +5, 0 oder -5
  } else {
    // n === 3
    vraw = segment(messungen[0], messungen[1]) + segment(messungen[1], messungen[2]);
  }

  // Schritt 3: Bonus B
  let b = 0;
  if (n === 3) {
    const t1 = segment(messungen[0], messungen[1]);
    const t2 = segment(messungen[1], messungen[2]);
    if (t1 === 10 && t2 === 10) b = 10;
  }

  // Schritt 4+5: Vsum + Vfinal
  const vsum = vraw + b;
  const vfinal = Math.min(20, Math.max(0, vsum));

  // Label
  let label = 'Stabil';
  let farbe = '#16A34A';
  if (vfinal >= 15) { label = 'Stark steigend'; farbe = '#DC2626'; }
  else if (vfinal >= 10) { label = 'Steigend'; farbe = '#F59E0B'; }
  else if (vfinal === 0 && vraw < 0) { label = 'Fallend'; farbe = '#3B82F6'; }

  return { wert: vfinal, label, farbe };
}

// ============================================================
// DOSISANZEIGE — niemals "Empfehlung"
// ============================================================
export function berechneDosisanzeige(bz: number, regelwerk: Regelwerk): {
  einheiten: number;
  begruendung: string;
  arztKontakt: boolean;
} {
  const bolus = regelwerk.bolusinsulin;

  for (const zeile of bolus) {
    // untere Grenze inklusiv, obere Grenze exklusiv
    if (bz >= zeile.bz_von && bz < zeile.bz_bis) {
      return {
        einheiten: zeile.einheiten,
        begruendung: `Gemäß ärztlicher Anordnung, BZ ${bz} mg/dl`,
        arztKontakt: zeile.arzt_kontakt || false,
      };
    }
  }

  return {
    einheiten: 0,
    begruendung: 'Kein passendes Schema',
    arztKontakt: true,
  };
}

// ============================================================
// FIRESTORE — Regelwerk laden
// ============================================================
export async function ladeRegelwerk(patientId: string): Promise<Regelwerk | null> {
  try {
    const snap = await firestore()
      .collection('insulin_schemata')
      .where('patientId', '==', patientId)
      .where('aktiv', '==', true)
      .limit(1)
      .get();

    if (snap.empty) return null;
    return snap.docs[0].data() as Regelwerk;
  } catch {
    return null;
  }
}

// ============================================================
// FIRESTORE — BZ-Verlauf laden (max. 3 für Trend, mehr für Anzeige)
// ============================================================
export async function ladeBzVerlauf(patientId: string, limit = 10): Promise<BzWert[]> {
  try {
    const snap = await firestore()
      .collection('bz_werte')
      .where('patientId', '==', patientId)
      .orderBy('erstelltAm', 'desc')
      .limit(limit)
      .get();

    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as BzWert));
  } catch {
    return [];
  }
}

// ============================================================
// LEGACY — bleibt für Rückwärtskompatibilität
// ============================================================
export function bewerteBlutzucker(wert: number): { bewertung: string; farbe: string; icon: string } {
  if (wert < 70) return { bewertung: 'Hypoglykämie', farbe: '#DC2626', icon: '🚨' };
  if (wert <= 140) return { bewertung: 'normal', farbe: '#16A34A', icon: '✅' };
  if (wert <= 200) return { bewertung: 'erhöht', farbe: '#F59E0B', icon: '⚠️' };
  if (wert <= 300) return { bewertung: 'stark erhöht', farbe: '#EA580C', icon: '🔴' };
  return { bewertung: 'Hyperglykämie', farbe: '#7F1D1D', icon: '🚨' };
}

export async function ladeAktivesSchema(patientId: string): Promise<InsulinSchema | null> {
  return ladeRegelwerk(patientId) as Promise<InsulinSchema | null>;
}

export function bewerteBzTrend(werte: number[]): { trend: string; meldung: string } {
  const ergebnis = berechneTrend(werte);
  return { trend: ergebnis.wert >= 10 ? 'steigend' : ergebnis.wert === 0 ? 'stabil' : 'fallend', meldung: ergebnis.label };
}