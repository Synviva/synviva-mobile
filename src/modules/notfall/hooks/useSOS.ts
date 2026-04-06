import { useState, useCallback } from 'react';
import { Alert, Linking } from 'react-native';
import firestore from '@react-native-firebase/firestore';

interface SOSAktion {
  icon: string;
  label: string;
  sub: string;
  farbe: string;
  telefon?: string;
}

const SOS_AKTIONEN: SOSAktion[] = [
  { icon: '📞', label: 'Notruf 112', sub: 'Rettungsdienst alarmieren', farbe: '#e24b4a', telefon: '112' },
  { icon: '👤', label: 'PDL informieren', sub: 'Malika Bouziane anrufen', farbe: '#e76f51' },
  { icon: '🩺', label: 'Arzt kontaktieren', sub: 'Dr. Müller anrufen', farbe: '#2c7da0' },
  { icon: '👨‍👩‍👧', label: 'Angehörige informieren', sub: 'Notfallkontakt anrufen', farbe: '#2a9d8f' },
  { icon: '📄', label: 'Notfall dokumentieren', sub: 'In Patientenakte eintragen', farbe: '#6d6875' },
];

export function useSOS(mitarbeiterEmail: string, mitarbeiterName: string) {
  const [showSOS, setShowSOS] = useState(false);
  const [notfallAktiv, setNotfallAktiv] = useState(false);

  const handleSOSAktion = useCallback(async (aktion: SOSAktion, patientName?: string) => {
    if (aktion.telefon) {
      Alert.alert(
        `${aktion.icon} ${aktion.label}`,
        `${aktion.sub}\n\nNotruf ${aktion.telefon} wählen?`,
        [
          {
            text: `📞 ${aktion.telefon} anrufen`,
            onPress: () => {
              Linking.openURL(`tel:${aktion.telefon}`).catch(() => {
                Alert.alert('Fehler', 'Telefonanruf konnte nicht gestartet werden.');
              });
            },
          },
          { text: 'Abbrechen', style: 'cancel' },
        ],
      );
    } else {
      Alert.alert(`${aktion.icon} ${aktion.label}`, aktion.sub);
    }
  }, []);

  const handleNotfallDokumentieren = useCallback(async (
    patientName: string,
    beschreibung: string,
    massnahmen: string,
  ) => {
    try {
      const datum = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      // Notfall in Dokumentation speichern
      await firestore().collection('dokumentationen').add({
        patientName,
        typ: 'notfall',
        typLabel: 'Notfalldokumentation',
        inhalt: beschreibung,
        massnahmen,
        datum,
        uhrzeit,
        erstelltVon: mitarbeiterEmail,
        erstelltVonName: mitarbeiterName,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      });

      // PDL-Meldung erstellen
      await firestore().collection('pdl_meldungen').add({
        typ: 'notfall',
        patient: patientName,
        meldung: `Notfall: ${beschreibung.substring(0, 100)}`,
        datum,
        status: 'offen',
        erstelltVon: mitarbeiterEmail,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      });

      // Kritische Übergabe erstellen
      await firestore().collection('uebergaben').add({
        von: mitarbeiterName,
        vonEmail: mitarbeiterEmail,
        an: 'PDL',
        datum,
        uhrzeit,
        inhalt: `🆘 NOTFALL bei ${patientName}: ${beschreibung}. Maßnahmen: ${massnahmen}`,
        patient: patientName,
        prioritaet: 'kritisch',
        gelesen: false,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      });

      Alert.alert('✅', 'Notfall dokumentiert — PDL wurde informiert!');
    } catch (error) {
      Alert.alert('Fehler', 'Notfall konnte nicht dokumentiert werden.');
    }
  }, [mitarbeiterEmail, mitarbeiterName]);

  return {
    showSOS,
    setShowSOS,
    notfallAktiv,
    setNotfallAktiv,
    sosAktionen: SOS_AKTIONEN,
    handleSOSAktion,
    handleNotfallDokumentieren,
  };
}
