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

interface VitalwerteModalProps {
  sichtbar: boolean;
  onSchliessen: () => void;
  onGespeichert: () => void;
  patientId: string;
  patientName: string;
  mitarbeiterEmail: string;
}

const VITALWERT_TYPEN = [
  { key: 'blutdruck', label: 'Blutdruck', icon: '❤️', einheit: 'mmHg', placeholder: '120/80', farbe: COLORS.danger },
  { key: 'blutzucker', label: 'Blutzucker', icon: '💧', einheit: 'mg/dl', placeholder: '110', farbe: COLORS.warning, numerisch: true },
  { key: 'temperatur', label: 'Temperatur', icon: '🌡️', einheit: '°C', placeholder: '36.5', farbe: COLORS.primary, numerisch: true },
  { key: 'gewicht', label: 'Gewicht', icon: '⚖️', einheit: 'kg', placeholder: '72.5', farbe: COLORS.success, numerisch: true },
  { key: 'puls', label: 'Puls', icon: '💓', einheit: 'bpm', placeholder: '72', farbe: COLORS.purple, numerisch: true },
  { key: 'sauerstoff', label: 'SpO₂', icon: '🫁', einheit: '%', placeholder: '97', farbe: COLORS.primary, numerisch: true },
];

const BZ_GRENZWERTE = { kritischMin: 50, warnMin: 70, warnMax: 200, kritischMax: 300 };
const TEMP_GRENZWERTE = { kritischMin: 35.0, warnMax: 37.5, kritischMax: 39.5 };

export function VitalwerteModal({
  sichtbar,
  onSchliessen,
  onGespeichert,
  patientId,
  patientName,
  mitarbeiterEmail,
}: VitalwerteModalProps) {
  const [ausgewaehlterTyp, setAusgewaehlterTyp] = useState(VITALWERT_TYPEN[0]);
  const [wert, setWert] = useState('');
  const [bemerkung, setBemerkung] = useState('');
  const [saving, setSaving] = useState(false);

  const istKritisch = (): boolean => {
    const num = parseFloat(wert);
    if (isNaN(num)) return false;
    if (ausgewaehlterTyp.key === 'blutzucker') {
      return num <= BZ_GRENZWERTE.kritischMin || num >= BZ_GRENZWERTE.kritischMax;
    }
    if (ausgewaehlterTyp.key === 'temperatur') {
      return num <= TEMP_GRENZWERTE.kritischMin || num >= TEMP_GRENZWERTE.kritischMax;
    }
    return false;
  };

  const istAuffaellig = (): boolean => {
    const num = parseFloat(wert);
    if (isNaN(num)) return false;
    if (ausgewaehlterTyp.key === 'blutzucker') {
      return num < BZ_GRENZWERTE.warnMin || num > BZ_GRENZWERTE.warnMax;
    }
    if (ausgewaehlterTyp.key === 'temperatur') {
      return num > TEMP_GRENZWERTE.warnMax;
    }
    return false;
  };

  const handleSpeichern = async () => {
    if (!wert.trim()) {
      Alert.alert('Hinweis', 'Bitte Wert eingeben.');
      return;
    }

    setSaving(true);
    try {
      const datum = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      const kritisch = istKritisch();

      await firestore().collection('vitalwerte_verlauf').add({
        patientId,
        patientName,
        typ: ausgewaehlterTyp.key,
        wert: wert.trim(),
        einheit: ausgewaehlterTyp.einheit,
        bemerkung: bemerkung.trim(),
        datum,
        uhrzeit,
        kritisch,
        gemessenVon: mitarbeiterEmail,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      });

      // Bei kritischen Werten: PDL-Meldung + kritische Übergabe
      if (kritisch) {
        await firestore().collection('pdl_meldungen').add({
          typ: ausgewaehlterTyp.key,
          patient: patientName,
          meldung: `${ausgewaehlterTyp.label} kritisch: ${wert} ${ausgewaehlterTyp.einheit}`,
          datum,
          status: 'offen',
          erstelltVon: mitarbeiterEmail,
          erstelltAm: firestore.FieldValue.serverTimestamp(),
        });

        await firestore().collection('uebergaben').add({
          von: mitarbeiterEmail,
          an: 'PDL',
          datum,
          uhrzeit,
          inhalt: `Kritischer ${ausgewaehlterTyp.label}: ${wert} ${ausgewaehlterTyp.einheit} bei ${patientName}. Arzt informiert.`,
          patient: patientName,
          prioritaet: 'kritisch',
          gelesen: false,
          erstelltAm: firestore.FieldValue.serverTimestamp(),
        });
      }

      setWert('');
      setBemerkung('');
      onGespeichert();
      onSchliessen();
      Alert.alert(kritisch ? '🚨 Kritisch!' : '✅', kritisch
        ? `${ausgewaehlterTyp.label} ${wert} ${ausgewaehlterTyp.einheit} — PDL wurde informiert!`
        : 'Vitalwert gespeichert!');
    } catch (error) {
      Alert.alert('Fehler', 'Vitalwert konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={sichtbar} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.modal}>
          <View style={s.header}>
            <Text style={s.titel}>💉 Vitalwert erfassen</Text>
            <TouchableOpacity onPress={onSchliessen}>
              <Text style={s.schliessen}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={s.patientInfo}>Patient: {patientName}</Text>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Typ-Auswahl */}
            <Text style={s.label}>Vitalwert</Text>
            <View style={s.typGrid}>
              {VITALWERT_TYPEN.map(typ => (
                <TouchableOpacity
                  key={typ.key}
                  style={[s.typBtn, ausgewaehlterTyp.key === typ.key && { backgroundColor: typ.farbe + '20', borderColor: typ.farbe }]}
                  onPress={() => { setAusgewaehlterTyp(typ); setWert(''); }}
                >
                  <Text style={{ fontSize: 20 }}>{typ.icon}</Text>
                  <Text style={[s.typText, ausgewaehlterTyp.key === typ.key && { color: typ.farbe, fontWeight: 'bold' }]}>
                    {typ.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Wert-Eingabe */}
            <Text style={s.label}>{ausgewaehlterTyp.label} ({ausgewaehlterTyp.einheit})</Text>
            <View style={[s.wertRow, istKritisch() && s.wertRowKritisch, istAuffaellig() && !istKritisch() && s.wertRowWarnung]}>
              <Text style={{ fontSize: 28, marginRight: 8 }}>{ausgewaehlterTyp.icon}</Text>
              <TextInput
                style={s.wertInput}
                placeholder={ausgewaehlterTyp.placeholder}
                placeholderTextColor="#ccc"
                value={wert}
                onChangeText={setWert}
                keyboardType={ausgewaehlterTyp.numerisch ? 'decimal-pad' : 'default'}
                autoFocus
              />
              <Text style={s.einheit}>{ausgewaehlterTyp.einheit}</Text>
            </View>

            {istKritisch() && (
              <View style={[s.statusBanner, { backgroundColor: COLORS.danger + '15' }]}>
                <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: 'bold' }}>
                  🚨 Kritischer Wert — PDL wird automatisch informiert!
                </Text>
              </View>
            )}
            {istAuffaellig() && !istKritisch() && (
              <View style={[s.statusBanner, { backgroundColor: COLORS.warning + '15' }]}>
                <Text style={{ color: COLORS.warning, fontSize: 12, fontWeight: 'bold' }}>
                  ⚠️ Auffälliger Wert — bitte beobachten
                </Text>
              </View>
            )}

            {/* Bemerkung */}
            <Text style={s.label}>Bemerkung (optional)</Text>
            <TextInput
              style={s.bemerkungInput}
              placeholder="z.B. nüchtern, nach Belastung..."
              placeholderTextColor="#999"
              value={bemerkung}
              onChangeText={setBemerkung}
              multiline
              numberOfLines={2}
              textAlignVertical="top"
            />
          </ScrollView>

          {/* Aktionen */}
          <View style={s.aktionen}>
            <TouchableOpacity style={s.abbrechenBtn} onPress={onSchliessen}>
              <Text style={s.abbrechenText}>Abbrechen</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.speichernBtn, { backgroundColor: istKritisch() ? COLORS.danger : COLORS.success }, saving && { opacity: 0.5 }]}
              onPress={handleSpeichern}
              disabled={saving}
            >
              <Text style={s.speichernText}>{saving ? '⏳ Speichern...' : '✅ Speichern'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '85%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  titel: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  schliessen: { fontSize: 22, color: COLORS.grayDark, padding: 4 },
  patientInfo: { fontSize: 13, color: COLORS.grayDark, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#555', marginBottom: 8, marginTop: 12 },
  typGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typBtn: { width: '30%', alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#f8f9fa', gap: 4 },
  typText: { fontSize: 11, color: '#666' },
  wertRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderColor: '#ddd', borderRadius: 14, padding: 12, backgroundColor: '#f8f9fa' },
  wertRowKritisch: { borderColor: COLORS.danger, backgroundColor: COLORS.danger + '08' },
  wertRowWarnung: { borderColor: COLORS.warning, backgroundColor: COLORS.warning + '08' },
  wertInput: { flex: 1, fontSize: 28, fontWeight: 'bold', color: COLORS.black, textAlign: 'center' },
  einheit: { fontSize: 16, color: COLORS.grayDark, fontWeight: 'bold' },
  statusBanner: { padding: 10, borderRadius: 8, marginTop: 8 },
  bemerkungInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, fontSize: 14, color: COLORS.black, backgroundColor: '#f8f9fa', minHeight: 60 },
  aktionen: { flexDirection: 'row', gap: 12, marginTop: 16 },
  abbrechenBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#f5f5f5', alignItems: 'center' },
  abbrechenText: { fontSize: 14, fontWeight: 'bold', color: COLORS.grayDark },
  speichernBtn: { flex: 2, padding: 14, borderRadius: 12, alignItems: 'center' },
  speichernText: { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
});
