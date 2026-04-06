import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { COLORS } from '../../app/constants/colors';

interface UebergabeModalProps {
  sichtbar: boolean;
  onSchliessen: () => void;
  onGespeichert: () => void;
  mitarbeiterEmail: string;
  mitarbeiterName: string;
  patienten?: any[];
}

type Prioritaet = 'normal' | 'wichtig' | 'kritisch';

const PRIORITAETEN: { key: Prioritaet; label: string; farbe: string; icon: string }[] = [
  { key: 'normal', label: 'Normal', farbe: COLORS.success, icon: '🟢' },
  { key: 'wichtig', label: 'Wichtig', farbe: COLORS.warning, icon: '🟡' },
  { key: 'kritisch', label: 'Kritisch', farbe: COLORS.danger, icon: '🔴' },
];

export function UebergabeModal({
  sichtbar,
  onSchliessen,
  onGespeichert,
  mitarbeiterEmail,
  mitarbeiterName,
  patienten = [],
}: UebergabeModalProps) {
  const [inhalt, setInhalt] = useState('');
  const [prioritaet, setPrioritaet] = useState<Prioritaet>('normal');
  const [selectedPatient, setSelectedPatient] = useState<string>('');
  const [empfaenger, setEmpfaenger] = useState('PDL');
  const [saving, setSaving] = useState(false);

  const handleSpeichern = async () => {
    if (!inhalt.trim()) {
      Alert.alert('Hinweis', 'Bitte Übergabeinhalt eingeben.');
      return;
    }

    setSaving(true);
    try {
      const datum = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      await firestore().collection('uebergaben').add({
        von: mitarbeiterName,
        vonEmail: mitarbeiterEmail,
        an: empfaenger,
        datum,
        uhrzeit,
        inhalt: inhalt.trim(),
        patient: selectedPatient || '',
        prioritaet,
        gelesen: false,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      });

      // Bei kritischer Priorität: automatische PDL-Meldung
      if (prioritaet === 'kritisch') {
        await firestore().collection('pdl_meldungen').add({
          typ: 'uebergabe',
          patient: selectedPatient || 'Allgemein',
          meldung: `Kritische Übergabe von ${mitarbeiterName}: ${inhalt.trim().substring(0, 100)}`,
          datum,
          status: 'offen',
          erstelltVon: mitarbeiterEmail,
          erstelltAm: firestore.FieldValue.serverTimestamp(),
        });
      }

      setInhalt('');
      setPrioritaet('normal');
      setSelectedPatient('');
      setEmpfaenger('PDL');
      onGespeichert();
      onSchliessen();
      Alert.alert('✅', 'Übergabe gespeichert!');
    } catch (error) {
      Alert.alert('Fehler', 'Übergabe konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  };

  const handleSchliessen = () => {
    if (inhalt.trim()) {
      Alert.alert('Verwerfen?', 'Die Eingabe geht verloren.', [
        { text: 'Verwerfen', style: 'destructive', onPress: () => { setInhalt(''); onSchliessen(); } },
        { text: 'Weiter bearbeiten' },
      ]);
    } else {
      onSchliessen();
    }
  };

  return (
    <Modal visible={sichtbar} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.modal}>
          <View style={s.header}>
            <Text style={s.titel}>📋 Übergabe erstellen</Text>
            <TouchableOpacity onPress={handleSchliessen}>
              <Text style={s.schliessen}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Priorität */}
            <Text style={s.label}>Priorität</Text>
            <View style={s.prioritaetRow}>
              {PRIORITAETEN.map(p => (
                <TouchableOpacity
                  key={p.key}
                  style={[s.prioritaetBtn, prioritaet === p.key && { backgroundColor: p.farbe + '20', borderColor: p.farbe }]}
                  onPress={() => setPrioritaet(p.key)}
                >
                  <Text style={{ fontSize: 14 }}>{p.icon}</Text>
                  <Text style={[s.prioritaetText, prioritaet === p.key && { color: p.farbe, fontWeight: 'bold' }]}>
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Patient (optional) */}
            {patienten.length > 0 && (
              <>
                <Text style={s.label}>Patient (optional)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.patientenRow}>
                  <TouchableOpacity
                    style={[s.patientChip, !selectedPatient && s.patientChipAktiv]}
                    onPress={() => setSelectedPatient('')}
                  >
                    <Text style={[s.patientChipText, !selectedPatient && s.patientChipTextAktiv]}>Allgemein</Text>
                  </TouchableOpacity>
                  {patienten.map((p, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[s.patientChip, selectedPatient === p.name && s.patientChipAktiv]}
                      onPress={() => setSelectedPatient(p.name)}
                    >
                      <Text style={[s.patientChipText, selectedPatient === p.name && s.patientChipTextAktiv]}>
                        {p.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {/* Empfänger */}
            <Text style={s.label}>An</Text>
            <View style={s.empfaengerRow}>
              {['PDL', 'Nachtdienst', 'Frühdienst', 'Alle'].map(e => (
                <TouchableOpacity
                  key={e}
                  style={[s.empfaengerChip, empfaenger === e && s.empfaengerChipAktiv]}
                  onPress={() => setEmpfaenger(e)}
                >
                  <Text style={[s.empfaengerChipText, empfaenger === e && s.empfaengerChipTextAktiv]}>
                    {e}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Inhalt */}
            <Text style={s.label}>Übergabeinhalt</Text>
            <TextInput
              style={s.textArea}
              placeholder="Was muss die nächste Schicht wissen?"
              placeholderTextColor="#999"
              value={inhalt}
              onChangeText={setInhalt}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />

            <Text style={s.zeichenInfo}>{inhalt.length} Zeichen</Text>
          </ScrollView>

          {/* Aktionen */}
          <View style={s.aktionen}>
            <TouchableOpacity style={s.abbrechenBtn} onPress={handleSchliessen}>
              <Text style={s.abbrechenText}>Abbrechen</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.speichernBtn, saving && s.speichernBtnDisabled]}
              onPress={handleSpeichern}
              disabled={saving}
            >
              <Text style={s.speichernText}>
                {saving ? '⏳ Speichern...' : '✅ Übergabe senden'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  schliessen: {
    fontSize: 22,
    color: COLORS.grayDark,
    padding: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#555',
    marginBottom: 8,
    marginTop: 12,
  },
  prioritaetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  prioritaetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f8f9fa',
  },
  prioritaetText: {
    fontSize: 12,
    color: '#666',
  },
  patientenRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  patientChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f8f9fa',
    marginRight: 8,
  },
  patientChipAktiv: {
    backgroundColor: COLORS.primary + '20',
    borderColor: COLORS.primary,
  },
  patientChipText: {
    fontSize: 12,
    color: '#666',
  },
  patientChipTextAktiv: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  empfaengerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  empfaengerChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f8f9fa',
  },
  empfaengerChipAktiv: {
    backgroundColor: COLORS.purple + '20',
    borderColor: COLORS.purple,
  },
  empfaengerChipText: {
    fontSize: 12,
    color: '#666',
  },
  empfaengerChipTextAktiv: {
    color: COLORS.purple,
    fontWeight: 'bold',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: COLORS.black,
    backgroundColor: '#f8f9fa',
    minHeight: 120,
  },
  zeichenInfo: {
    fontSize: 11,
    color: '#999',
    textAlign: 'right',
    marginTop: 4,
  },
  aktionen: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  abbrechenBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
  },
  abbrechenText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.grayDark,
  },
  speichernBtn: {
    flex: 2,
    padding: 14,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  speichernBtnDisabled: {
    opacity: 0.5,
  },
  speichernText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.white,
  },
});
