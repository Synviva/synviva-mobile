import { useState, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import firestore from '@react-native-firebase/firestore';

interface Leistung {
  id: string;
  name: string;
  code: string;
  status: 'offen' | 'erledigt';
  patient: string;
  mitarbeiterEmail?: string;
  datum?: string;
  unterschrift?: string;
}

const LEISTUNGEN_INIT: Leistung[] = [
  { id: 'l1', name: 'Körperpflege', code: 'SGB XI §36', status: 'offen', patient: 'Erika Mustermann' },
  { id: 'l2', name: 'Medikamentengabe', code: 'SGB XI §36', status: 'offen', patient: 'Erika Mustermann' },
  { id: 'l3', name: 'Mobilisation', code: 'SGB XI §36', status: 'erledigt', patient: 'Hans Weber' },
  { id: 'l4', name: 'Verbandswechsel', code: 'SGB V §37', status: 'offen', patient: 'Hans Weber' },
];

export function useLeistung(mitarbeiterEmail?: string) {
  const [leistungen, setLeistungen] = useState<Leistung[]>(LEISTUNGEN_INIT);
  const [showLeistung, setShowLeistung] = useState(false);

  const offeneLeistungen = useMemo(() =>
    leistungen.filter(l => l.status === 'offen').length,
    [leistungen],
  );

  const erledigteLeistungen = useMemo(() =>
    leistungen.filter(l => l.status === 'erledigt').length,
    [leistungen],
  );

  const handleLeistungQuittieren = useCallback((id: string) => {
    Alert.alert('✅ Leistung quittieren', 'Leistung als erbracht markieren?', [
      {
        text: '✅ Bestätigen',
        onPress: async () => {
          setLeistungen(prev => prev.map(l => l.id === id ? { ...l, status: 'erledigt' } : l));

          try {
            const datum = new Date().toLocaleDateString('de-DE');
            const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

            await firestore().collection('leistungen').doc(id).update({
              status: 'erledigt',
              quittiertVon: mitarbeiterEmail || '',
              quittiertAm: firestore.FieldValue.serverTimestamp(),
              quittiertDatum: datum,
              quittiertUhrzeit: uhrzeit,
            });
          } catch (_) {
            // Lokaler State wurde bereits aktualisiert
          }

          Alert.alert('✅', 'Leistung quittiert!');
        },
      },
      { text: 'Abbrechen', style: 'cancel' },
    ]);
  }, [mitarbeiterEmail]);

  const leistungenFuerPatient = useCallback((patientName: string) =>
    leistungen.filter(l => l.patient === patientName),
    [leistungen],
  );

  return {
    leistungen,
    showLeistung,
    setShowLeistung,
    offeneLeistungen,
    erledigteLeistungen,
    handleLeistungQuittieren,
    leistungenFuerPatient,
  };
}
