import { useState, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { EINSAETZE_INIT } from '../../../app/constants/data';

interface Einsatz {
  id: string;
  patient: string;
  von: string;
  bis: string;
  status: string;
  typ: string;
  adresse: string;
}

export function useEinsatz(mitarbeiterEmail?: string) {
  const [einsaetze, setEinsaetze] = useState<Einsatz[]>(EINSAETZE_INIT);

  const offeneEinsaetze = useMemo(() =>
    einsaetze.filter(e => e.status === 'offen').length,
    [einsaetze],
  );

  const erledigteEinsaetze = useMemo(() =>
    einsaetze.filter(e => e.status === 'erledigt').length,
    [einsaetze],
  );

  const handleEinsatzStarten = useCallback((id: string) => {
    const einsatz = einsaetze.find(e => e.id === id);
    if (!einsatz) return;

    Alert.alert('▶️ Starten', `${einsatz.patient}`, [
      {
        text: '▶️ Starten',
        onPress: async () => {
          setEinsaetze(prev => prev.map(x => x.id === id ? { ...x, status: 'erledigt' } : x));

          try {
            const datum = new Date().toLocaleDateString('de-DE');
            const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

            await firestore().collection('einsaetze').doc(id).update({
              status: 'erledigt',
              gestartetVon: mitarbeiterEmail || '',
              gestartetAm: firestore.FieldValue.serverTimestamp(),
              gestartetDatum: datum,
              gestartetUhrzeit: uhrzeit,
            });
          } catch (_) {
            // Lokaler State wurde bereits aktualisiert
          }
        },
      },
      { text: 'Abbrechen' },
    ]);
  }, [einsaetze, mitarbeiterEmail]);

  const handleEinsatzAbschliessen = useCallback(async (id: string, bemerkung?: string) => {
    setEinsaetze(prev => prev.map(x => x.id === id ? { ...x, status: 'erledigt' } : x));

    try {
      const datum = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      await firestore().collection('einsaetze').doc(id).update({
        status: 'erledigt',
        abgeschlossenVon: mitarbeiterEmail || '',
        abgeschlossenAm: firestore.FieldValue.serverTimestamp(),
        abgeschlossenDatum: datum,
        abgeschlossenUhrzeit: uhrzeit,
        bemerkung: bemerkung || '',
      });
    } catch (_) {
      // Lokaler State wurde bereits aktualisiert
    }
  }, [mitarbeiterEmail]);

  const naechsterEinsatz = useMemo(() => {
    const offene = einsaetze.filter(e => e.status === 'offen');
    return offene.length > 0 ? offene[0] : null;
  }, [einsaetze]);

  return {
    einsaetze,
    offeneEinsaetze,
    erledigteEinsaetze,
    naechsterEinsatz,
    handleEinsatzStarten,
    handleEinsatzAbschliessen,
  };
}
