import { useState, useEffect, useCallback } from 'react';
import firestore from '@react-native-firebase/firestore';
import {
  ladeRegelwerk,
  ladeBzVerlauf,
  berechneTrend,
  bewerteAmpel,
  bewerteHypoglykaemie,
  berechneDosisanzeige,
} from '../../../service/utils/insulin';
import type {
  Regelwerk,
  BzWert,
  AmpelStatus,
  TrendErgebnis,
  InsulinSchema,
} from '../../../shared/types/diabetes';

interface UseDiabetesReturn {
  // Daten
  regelwerk: Regelwerk | null;
  bzVerlauf: BzWert[];
  aktivesSchema: InsulinSchema | null;
  schemaHistorie: InsulinSchema[];
  // Berechnungen
  ampel: AmpelStatus | null;
  trend: TrendErgebnis | null;
  durchschnitt: number;
  imZielbereich: number;
  anzahlKritisch: number;
  // Status
  loading: boolean;
  saving: boolean;
  error: string | null;
  // Aktionen
  bzErfassen: (daten: BzErfassungDaten) => Promise<boolean>;
  reload: () => void;
}

export interface BzErfassungDaten {
  wert: number;
  messkontext: BzWert['messkontext'];
  anmerkungen?: string;
  messzeitpunkt?: string;
  mitarbeiterEmail: string;
  mitarbeiterName: string;
}

export function useDiabetes(patientId: string, patientName: string): UseDiabetesReturn {
  const [regelwerk, setRegelwerk] = useState<Regelwerk | null>(null);
  const [bzVerlauf, setBzVerlauf] = useState<BzWert[]>([]);
  const [aktivesSchema, setAktivesSchema] = useState<InsulinSchema | null>(null);
  const [schemaHistorie, setSchemaHistorie] = useState<InsulinSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  // Daten laden
  useEffect(() => {
    if (!patientId) return;
    setLoading(true);

    Promise.all([
      ladeRegelwerk(patientId),
      ladeBzVerlauf(patientId, 20),
      ladeAktivesSchemaFirestore(patientId),
      ladeSchemaHistorie(patientId),
    ]).then(([rw, verlauf, schema, historie]) => {
      setRegelwerk(rw);
      setBzVerlauf(verlauf);
      setAktivesSchema(schema);
      setSchemaHistorie(historie);
      setLoading(false);
    }).catch(err => {
      setError(err.message);
      setLoading(false);
    });
  }, [patientId, reloadTrigger]);

  // Berechnungen
  const letzteWerte = bzVerlauf.slice(0, 3).map(b => b.wert).reverse();
  const ampel = regelwerk && bzVerlauf.length > 0
    ? bewerteAmpel(bzVerlauf[0].wert, regelwerk)
    : null;
  const trend = letzteWerte.length > 0 ? berechneTrend(letzteWerte) : null;
  const durchschnitt = bzVerlauf.length > 0
    ? Math.round(bzVerlauf.reduce((a, b) => a + b.wert, 0) / bzVerlauf.length)
    : 0;
  const zielMin = regelwerk?.glukoseziel.untere_grenze || 80;
  const zielMax = regelwerk?.glukoseziel.obere_grenze || 160;
  const imZielbereich = bzVerlauf.length > 0
    ? Math.round((bzVerlauf.filter(b => b.wert >= zielMin && b.wert < zielMax).length / bzVerlauf.length) * 100)
    : 0;
  const anzahlKritisch = bzVerlauf.filter(b => {
    if (!regelwerk) return false;
    const s = regelwerk.ampelschwellen;
    return b.wert < s.rot_untergrenze || b.wert >= s.rot_obergrenze;
  }).length;

  // BZ erfassen
  const bzErfassen = useCallback(async (daten: BzErfassungDaten): Promise<boolean> => {
    if (!regelwerk) {
      setError('Kein aktives Regelwerk');
      return false;
    }

    setSaving(true);
    try {
      const datum = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      const messzeitpunkt = daten.messzeitpunkt || new Date().toISOString();

      const ampelErgebnis = bewerteAmpel(daten.wert, regelwerk);
      const hypoErgebnis = bewerteHypoglykaemie(daten.wert, regelwerk);
      const dosisErgebnis = berechneDosisanzeige(daten.wert, regelwerk);
      const trendWerte = bzVerlauf.slice(0, 2).map(b => b.wert).reverse();
      trendWerte.push(daten.wert);
      const trendErgebnis = berechneTrend(trendWerte);

      const auditReferenz = `audit-${Date.now()}-${patientId}`;

      const bzDaten: Omit<BzWert, 'id'> = {
        patientId,
        patientName,
        wert: daten.wert,
        einheit: 'mg/dl',
        messkontext: daten.messkontext,
        messzeitpunkt,
        dokumentationszeitpunkt: new Date().toISOString(),
        anmerkungen: daten.anmerkungen || '',
        datum,
        uhrzeit,
        ampelStatus: ampelErgebnis.status,
        hypoglykaemieStufe: hypoErgebnis?.stufe || 'normal',
        dosisanzeige: dosisErgebnis,
        trendwert: trendErgebnis.wert,
        erstelltVon: daten.mitarbeiterEmail,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
        regelwerkVersion: regelwerk.metadata.version,
        auditReferenz,
      };

      await firestore().collection('bz_werte').add(bzDaten);

      // Audit-Trail
      await firestore().collection('audit_trail').add({
        entityTyp: 'bz_wert',
        entityId: auditReferenz,
        aktion: 'ERSTELLT',
        neuerWert: bzDaten,
        benutzer: daten.mitarbeiterEmail,
        zeitstempel: firestore.FieldValue.serverTimestamp(),
      });

      // Hypoglykämie-Eskalation
      if (hypoErgebnis) {
        await eskalierePdl(
          hypoErgebnis.stufe,
          daten.wert,
          patientName,
          daten.mitarbeiterEmail,
          datum,
          uhrzeit,
        );
      }

      setReloadTrigger(t => t + 1);
      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  }, [regelwerk, bzVerlauf, patientId, patientName]);

  const reload = useCallback(() => setReloadTrigger(t => t + 1), []);

  return {
    regelwerk, bzVerlauf, aktivesSchema, schemaHistorie,
    ampel, trend, durchschnitt, imZielbereich, anzahlKritisch,
    loading, saving, error,
    bzErfassen, reload,
  };
}

// ============================================================
// HILFSFUNKTIONEN
// ============================================================
async function ladeAktivesSchemaFirestore(patientId: string): Promise<InsulinSchema | null> {
  try {
    const snap = await firestore()
      .collection('insulin_schemata')
      .where('patientId', '==', patientId)
      .where('aktiv', '==', true)
      .limit(1)
      .get();
    if (snap.empty) return null;
    return { id: snap.docs[0].id, ...snap.docs[0].data() } as InsulinSchema;
  } catch { return null; }
}

async function ladeSchemaHistorie(patientId: string): Promise<InsulinSchema[]> {
  try {
    const snap = await firestore()
      .collection('insulin_schemata')
      .where('patientId', '==', patientId)
      .orderBy('erstelltAm', 'desc')
      .limit(10)
      .get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as InsulinSchema));
  } catch { return []; }
}

async function eskalierePdl(
  stufe: string,
  wert: number,
  patientName: string,
  mitarbeiterEmail: string,
  datum: string,
  uhrzeit: string,
): Promise<void> {
  const basis = {
    typ: 'hypoglykaemie',
    patient: patientName,
    wert,
    stufe,
    datum,
    status: 'offen',
    erstelltVon: mitarbeiterEmail,
    erstelltAm: firestore.FieldValue.serverTimestamp(),
  };

  await firestore().collection('pdl_meldungen').add({
    ...basis,
    meldung: `Hypoglykämie (${stufe}): BZ ${wert} mg/dl bei ${patientName}`,
  });

  if (stufe === 'dunkelrot') {
    await firestore().collection('uebergaben').add({
      von: mitarbeiterEmail,
      an: 'PDL',
      datum,
      uhrzeit,
      inhalt: `🚨 HOCHKRITISCH: BZ ${wert} mg/dl bei ${patientName} — Arzt sofort informieren!`,
      patient: patientName,
      prioritaet: 'kritisch',
      gelesen: false,
      erstelltAm: firestore.FieldValue.serverTimestamp(),
    });
  }
}