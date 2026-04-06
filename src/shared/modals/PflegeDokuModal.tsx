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

interface PflegeDokuModalProps {
  sichtbar: boolean;
  onSchliessen: () => void;
  onGespeichert: () => void;
  patientId: string;
  patientName: string;
  mitarbeiterEmail: string;
  mitarbeiterName: string;
}

type DokuTyp = 'pflegebericht' | 'verlauf' | 'beratung' | 'sturzprotokoll' | 'ernaehrung' | 'notiz';

const DOKU_TYPEN: { key: DokuTyp; label: string; icon: string; farbe: string }[] = [
  { key: 'pflegebericht', label: 'Pflegebericht', icon: '📝', farbe: COLORS.primary },
  { key: 'verlauf', label: 'Verlaufsdoku', icon: '📊', farbe: COLORS.success },
  { key: 'beratung', label: 'Beratungsprotokoll', icon: '🗣️', farbe: COLORS.purple },
  { key: 'sturzprotokoll', label: 'Sturzprotokoll', icon: '🚨', farbe: COLORS.danger },
  { key: 'ernaehrung', label: 'Ernährungsprotokoll', icon: '🍽️', farbe: COLORS.warning },
  { key: 'notiz', label: 'Notiz', icon: '📌', farbe: COLORS.grayDark },
];

const ABWEICHUNGEN = [
  'Keine Auffälligkeiten',
  'Patient verweigert Maßnahme',
  'Zustandsveränderung beobachtet',
  'Sturzereignis',
  'Schmerzangabe',
  'Hautzustandsveränderung',
  'Verhaltensveränderung',
];

export function PflegeDokuModal({
  sichtbar,
  onSchliessen,
  onGespeichert,
  patientId,
  patientName,
  mitarbeiterEmail,
  mitarbeiterName,
}: PflegeDokuModalProps) {
  const [dokuTyp, setDokuTyp] = useState<DokuTyp>('pflegebericht');
  const [inhalt, setInhalt] = useState('');
  const [abweichung, setAbweichung] = useState('Keine Auffälligkeiten');
  const [massnahmen, setMassnahmen] = useState('');
  const [saving, setSaving] = useState(false);

  const istAuffaellig = abweichung !== 'Keine Auffälligkeiten';
  const istKritisch = dokuTyp === 'sturzprotokoll' || abweichung === 'Sturzereignis';

  const handleSpeichern = async () => {
    if (!inhalt.trim()) {
      Alert.alert('Hinweis', 'Bitte Dokumentationsinhalt eingeben.');
      return;
    }

    setSaving(true);
    try {
      const datum = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      const typInfo = DOKU_TYPEN.find(t => t.key === dokuTyp)!;

      await firestore().collection('dokumentationen').add({
        patientId,
        patientName,
        typ: dokuTyp,
        typLabel: typInfo.label,
        inhalt: inhalt.trim(),
        abweichung,
        massnahmen: massnahmen.trim(),
        datum,
        uhrzeit,
        erstelltVon: mitarbeiterEmail,
        erstelltVonName: mitarbeiterName,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      });

      // Sturzprotokoll oder kritische Abweichung: PDL-Meldung
      if (istKritisch) {
        await firestore().collection('pdl_meldungen').add({
          typ: dokuTyp,
          patient: patientName,
          meldung: dokuTyp === 'sturzprotokoll'
            ? `Sturzereignis bei ${patientName} dokumentiert`
            : `${abweichung} bei ${patientName}`,
          datum,
          status: 'offen',
          erstelltVon: mitarbeiterEmail,
          erstelltAm: firestore.FieldValue.serverTimestamp(),
        });
      }

      // Auffällige Abweichung: Übergabe erstellen
      if (istAuffaellig) {
        await firestore().collection('uebergaben').add({
          von: mitarbeiterName,
          vonEmail: mitarbeiterEmail,
          an: 'Nächste Schicht',
          datum,
          uhrzeit,
          inhalt: `${typInfo.label}: ${abweichung} bei ${patientName}. ${massnahmen.trim() ? 'Maßnahmen: ' + massnahmen.trim() : ''}`,
          patient: patientName,
          prioritaet: istKritisch ? 'kritisch' : 'wichtig',
          gelesen: false,
          erstelltAm: firestore.FieldValue.serverTimestamp(),
        });
      }

      setInhalt(''); setAbweichung('Keine Auffälligkeiten');
      setMassnahmen(''); setDokuTyp('pflegebericht');
      onGespeichert();
      onSchliessen();
      Alert.alert('✅', `${typInfo.label} gespeichert!`);
    } catch (error) {
      Alert.alert('Fehler', 'Dokumentation konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={sichtbar} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.modal}>
          <View style={s.header}>
            <Text style={s.titel}>📄 Pflegedokumentation</Text>
            <TouchableOpacity onPress={onSchliessen}>
              <Text style={s.schliessen}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={s.patientInfo}>Patient: {patientName} · {mitarbeiterName}</Text>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Dokumentationstyp */}
            <Text style={s.label}>Dokumentationstyp</Text>
            <View style={s.typGrid}>
              {DOKU_TYPEN.map(typ => (
                <TouchableOpacity
                  key={typ.key}
                  style={[s.typBtn, dokuTyp === typ.key && { backgroundColor: typ.farbe + '20', borderColor: typ.farbe }]}
                  onPress={() => setDokuTyp(typ.key)}
                >
                  <Text style={{ fontSize: 18 }}>{typ.icon}</Text>
                  <Text style={[s.typText, dokuTyp === typ.key && { color: typ.farbe, fontWeight: 'bold' }]}>
                    {typ.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Abweichung */}
            <Text style={s.label}>Beobachtung / Abweichung</Text>
            <View style={s.chipRow}>
              {ABWEICHUNGEN.map(a => (
                <TouchableOpacity
                  key={a}
                  style={[s.chip, abweichung === a && (a === 'Keine Auffälligkeiten' ? s.chipAktivGruen : s.chipAktivRot)]}
                  onPress={() => setAbweichung(a)}
                >
                  <Text style={[s.chipText, abweichung === a && (a === 'Keine Auffälligkeiten' ? s.chipTextGruen : s.chipTextRot)]}>
                    {a}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {istKritisch && (
              <View style={[s.eskalationBanner, { backgroundColor: COLORS.danger + '15' }]}>
                <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: 'bold' }}>
                  🚨 Kritisches Ereignis — PDL wird automatisch informiert!
                </Text>
              </View>
            )}

            {/* Inhalt */}
            <Text style={s.label}>Dokumentation</Text>
            <TextInput
              style={s.textArea}
              placeholder="Pflegeverlauf, Beobachtungen, durchgeführte Maßnahmen..."
              placeholderTextColor="#999"
              value={inhalt}
              onChangeText={setInhalt}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />

            {/* Maßnahmen bei Abweichung */}
            {istAuffaellig && (
              <>
                <Text style={s.label}>Eingeleitete Maßnahmen</Text>
                <TextInput
                  style={s.textArea}
                  placeholder="Welche Maßnahmen wurden eingeleitet?"
                  placeholderTextColor="#999"
                  value={massnahmen}
                  onChangeText={setMassnahmen}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </>
            )}

            <Text style={s.zeichenInfo}>{inhalt.length} Zeichen</Text>
          </ScrollView>

          <View style={s.aktionen}>
            <TouchableOpacity style={s.abbrechenBtn} onPress={onSchliessen}>
              <Text style={s.abbrechenText}>Abbrechen</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.speichernBtn, saving && { opacity: 0.5 }]}
              onPress={handleSpeichern} disabled={saving}
            >
              <Text style={s.speichernText}>{saving ? '⏳ Speichern...' : '✅ Dokumentieren'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '90%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  titel: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  schliessen: { fontSize: 22, color: COLORS.grayDark, padding: 4 },
  patientInfo: { fontSize: 13, color: COLORS.grayDark, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#555', marginBottom: 8, marginTop: 12 },
  typGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typBtn: { width: '30%', alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#f8f9fa', gap: 4 },
  typText: { fontSize: 10, color: '#666', textAlign: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#f8f9fa' },
  chipAktivGruen: { backgroundColor: COLORS.success + '20', borderColor: COLORS.success },
  chipAktivRot: { backgroundColor: COLORS.warning + '20', borderColor: COLORS.warning },
  chipText: { fontSize: 12, color: '#666' },
  chipTextGruen: { color: COLORS.success, fontWeight: 'bold' },
  chipTextRot: { color: COLORS.warning, fontWeight: 'bold' },
  eskalationBanner: { padding: 10, borderRadius: 8, marginTop: 8 },
  textArea: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, fontSize: 14, color: COLORS.black, backgroundColor: '#f8f9fa', minHeight: 100 },
  zeichenInfo: { fontSize: 11, color: '#999', textAlign: 'right', marginTop: 4 },
  aktionen: { flexDirection: 'row', gap: 12, marginTop: 16 },
  abbrechenBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#f5f5f5', alignItems: 'center' },
  abbrechenText: { fontSize: 14, fontWeight: 'bold', color: COLORS.grayDark },
  speichernBtn: { flex: 2, padding: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  speichernText: { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
});
