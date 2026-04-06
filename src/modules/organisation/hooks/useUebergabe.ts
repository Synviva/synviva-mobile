import { useState, useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import firestore from '@react-native-firebase/firestore';

interface Uebergabe {
  id: string;
  von: string;
  an: string;
  datum: string;
  uhrzeit: string;
  inhalt: string;
  patient: string;
  prioritaet: 'normal' | 'wichtig' | 'kritisch';
  gelesen: boolean;
}

export function useUebergabe(mitarbeiterEmail: string) {
  const [uebergaben, setUebergaben] = useState<Uebergabe[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUebergabeModal, setShowUebergabeModal] = useState(false);

  // Echtzeit-Listener für Übergaben
  useEffect(() => {
    if (!mitarbeiterEmail) return;

    const heute = new Date().toLocaleDateString('de-DE');

    const unsub = firestore()
      .collection('uebergaben')
      .where('datum', '==', heute)
      .orderBy('erstelltAm', 'desc')
      .onSnapshot(
        snapshot => {
          setUebergaben(
            snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Uebergabe)),
          );
          setLoading(false);
        },
        () => setLoading(false),
      );

    return () => unsub();
  }, [mitarbeiterEmail]);

  const handleUebergabeGelesen = useCallback(async (id: string) => {
    try {
      await firestore().collection('uebergaben').doc(id).update({
        gelesen: true,
        gelesenVon: mitarbeiterEmail,
        gelesenAm: firestore.FieldValue.serverTimestamp(),
      });

      setUebergaben(prev =>
        prev.map(u => u.id === id ? { ...u, gelesen: true } : u),
      );
    } catch (_) {
      Alert.alert('Fehler', 'Übergabe konnte nicht als gelesen markiert werden.');
    }
  }, [mitarbeiterEmail]);

  const handleUebergabeErstellen = useCallback(async (
    inhalt: string,
    empfaenger: string,
    prioritaet: 'normal' | 'wichtig' | 'kritisch',
    patient?: string,
  ) => {
    try {
      const datum = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      await firestore().collection('uebergaben').add({
        von: mitarbeiterEmail,
        an: empfaenger,
        datum,
        uhrzeit,
        inhalt: inhalt.trim(),
        patient: patient || '',
        prioritaet,
        gelesen: false,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      });

      // Bei kritischer Priorität: automatische PDL-Meldung
      if (prioritaet === 'kritisch') {
        await firestore().collection('pdl_meldungen').add({
          typ: 'uebergabe',
          patient: patient || 'Allgemein',
          meldung: `Kritische Übergabe: ${inhalt.trim().substring(0, 100)}`,
          datum,
          status: 'offen',
          erstelltVon: mitarbeiterEmail,
          erstelltAm: firestore.FieldValue.serverTimestamp(),
        });
      }

      Alert.alert('✅', 'Übergabe gesendet!');
    } catch (_) {
      Alert.alert('Fehler', 'Übergabe konnte nicht erstellt werden.');
    }
  }, [mitarbeiterEmail]);

  const ungeleseneUebergaben = uebergaben.filter(u => !u.gelesen).length;
  const kritischeUebergaben = uebergaben.filter(u => u.prioritaet === 'kritisch' && !u.gelesen);

  return {
    uebergaben,
    loading,
    showUebergabeModal,
    setShowUebergabeModal,
    ungeleseneUebergaben,
    kritischeUebergaben,
    handleUebergabeGelesen,
    handleUebergabeErstellen,
  };
}
