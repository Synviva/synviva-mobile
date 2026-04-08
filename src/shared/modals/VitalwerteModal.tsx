import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  StyleSheet,
  ActivityIndicator,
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
  { key: 'blutdruck',  label: 'Blutdruck',  icon: 'RR',   einheit: 'mmHg', placeholder: '120/80', farbe: COLORS.danger,  numerisch: false },
  { key: 'puls',       label: 'Puls',        icon: 'HF',   einheit: 'bpm',  placeholder: '72',     farbe: COLORS.purple, numerisch: true  },
  { key: 'temperatur', label: 'Temperatur',  icon: 'Temp', einheit: 'C',    placeholder: '36.5',   farbe: COLORS.primary,numerisch: true  },
  { key: 'gewicht',    label: 'Gewicht',     icon: 'KG',   einheit: 'kg',   placeholder: '72.5',   farbe: COLORS.success,numerisch: true  },
  { key: 'sauerstoff', label: 'SpO2',        icon: 'O2',   einheit: '%',    placeholder: '97',     farbe: COLORS.primary,numerisch: true  },
];

const GRENZWERTE: Record<string, { warnMin?: number; warnMax?: number; kritischMin?: number; kritischMax?: number }> = {
  puls:       { warnMin: 50,   warnMax: 100,  kritischMin: 40,   kritischMax: 130  },
  temperatur: { warnMin: 36.0, warnMax: 37.5, kritischMin: 35.0, kritischMax: 39.5 },
  gewicht:    { warnMin: 40,   warnMax: 150                                         },
  sauerstoff: { warnMin: 94,   warnMax: 100,  kritischMin: 90,   kritischMax: 100  },
};

type Ampel = 'gruen' | 'gelb' | 'rot' | 'neutral';

function getAmpel(key: string, wertStr: string): Ampel {
  const num = parseFloat(wertStr.replace(',', '.'));
  if (isNaN(num)) return 'neutral';
  const g = GRENZWERTE[key];
  if (!g) return 'neutral';
  if (
    (g.kritischMin !== undefined && num <= g.kritischMin) ||
    (g.kritischMax !== undefined && num >= g.kritischMax)
  ) return 'rot';
  if (
    (g.warnMin !== undefined && num < g.warnMin) ||
    (g.warnMax !== undefined && num > g.warnMax)
  ) return 'gelb';
  return 'gruen';
}

function ampelFarbe(ampel: Ampel): string {
  if (ampel === 'rot')   return COLORS.danger;
  if (ampel === 'gelb')  return COLORS.warning;
  if (ampel === 'gruen') return COLORS.success;
  return '#ddd';
}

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
  const [verlauf, setVerlauf] = useState<any[]>([]);
  const [verlaufLaden, setVerlaufLaden] = useState(false);

  useEffect(() => {
    if (!sichtbar || !patientId) return;
    setVerlaufLaden(true);
    const unsub = firestore()
      .collection('vitalwerte_verlauf')
      .where('patientId', '==', patientId)
      .where('typ', '==', ausgewaehlterTyp.key)
      .orderBy('erstelltAm', 'desc')
      .limit(5)
      .onSnapshot(
        snap => {
          setVerlauf(snap.docs.map(d => ({ id: d.id, ...d.data() })));
          setVerlaufLaden(false);
        },
        () => setVerlaufLaden(false)
      );
    return () => unsub();
  }, [sichtbar, patientId, ausgewaehlterTyp.key]);

  const ampel = ausgewaehlterTyp.numerisch ? getAmpel(ausgewaehlterTyp.key, wert) : 'neutral';
  const istKritisch   = ampel === 'rot';
  const istAuffaellig = ampel === 'gelb';

  const handleSpeichern = async () => {
    if (!wert.trim()) {
      Alert.alert('Hinweis', 'Bitte Wert eingeben.');
      return;
    }
    setSaving(true);
    try {
      const datum   = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      await firestore().collection('vitalwerte_verlauf').add({
        patientId,
        patientName,
        typ:      ausgewaehlterTyp.key,
        label:    ausgewaehlterTyp.label,
        wert:     wert.trim(),
        einheit:  ausgewaehlterTyp.einheit,
        bemerkung: bemerkung.trim(),
        datum,
        uhrzeit,
        ampel,
        kritisch: istKritisch,
        gemessenVon: mitarbeiterEmail,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      });

      if (istKritisch) {
        await firestore().collection('pdl_meldungen').add({
          typ:     ausgewaehlterTyp.key,
          patient: patientName,
          meldung: ausgewaehlterTyp.label + ' kritisch: ' + wert + ' ' + ausgewaehlterTyp.einheit,
          datum,
          status:  'offen',
          erstelltVon: mitarbeiterEmail,
          erstelltAm: firestore.FieldValue.serverTimestamp(),
        });
        await firestore().collection('uebergaben').add({
          von:   mitarbeiterEmail,
          an:    'PDL',
          datum,
          uhrzeit,
          inhalt: 'Kritischer ' + ausgewaehlterTyp.label + ': ' + wert + ' ' + ausgewaehlterTyp.einheit + ' bei ' + patientName + '. Arzt informiert.',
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
      Alert.alert(
        istKritisch ? 'Achtung' : 'Gespeichert',
        istKritisch
          ? ausgewaehlterTyp.label + ' ' + wert + ' ' + ausgewaehlterTyp.einheit + ' - Bitte Massnahmen einleiten!'
          : ausgewaehlterTyp.label + ' erfolgreich gespeichert.'
      );
    } catch {
      Alert.alert('Fehler', 'Vitalwert konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  };

  const borderFarbe = istKritisch ? COLORS.danger : istAuffaellig ? COLORS.warning : '#ddd';
  const hintergrund = istKritisch ? COLORS.danger + '08' : istAuffaellig ? COLORS.warning + '08' : '#f8f9fa';

  return (
    <Modal visible={sichtbar} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.modal}>

          <View style={s.header}>
            <Text style={s.titel}>Vitalwert erfassen</Text>
            <TouchableOpacity onPress={onSchliessen} style={s.schliessenBtn}>
              <Text style={s.schliessen}>X</Text>
            </TouchableOpacity>
          </View>

          <Text style={s.patientInfo}>Patient: {patientName}</Text>

          <ScrollView showsVerticalScrollIndicator={false}>

            <Text style={s.label}>Vitalwert auswaehlen</Text>
            <View style={s.typGrid}>
              {VITALWERT_TYPEN.map(typ => (
                <TouchableOpacity
                  key={typ.key}
                  style={[
                    s.typBtn,
                    ausgewaehlterTyp.key === typ.key && {
                      backgroundColor: typ.farbe + '20',
                      borderColor: typ.farbe,
                    },
                  ]}
                  onPress={() => { setAusgewaehlterTyp(typ); setWert(''); }}>
                  <Text style={[s.typIcon, { color: typ.farbe }]}>{typ.icon}</Text>
                  <Text style={[
                    s.typText,
                    ausgewaehlterTyp.key === typ.key && { color: typ.farbe, fontWeight: 'bold' },
                  ]}>
                    {typ.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={s.label}>{ausgewaehlterTyp.label} ({ausgewaehlterTyp.einheit})</Text>
            <View style={[s.wertRow, { borderColor: borderFarbe, backgroundColor: hintergrund }]}>
              <Text style={[s.typIconGross, { color: ausgewaehlterTyp.farbe }]}>{ausgewaehlterTyp.icon}</Text>
              <TextInput
                style={s.wertInput}
                placeholder={ausgewaehlterTyp.placeholder}
                placeholderTextColor="#ccc"
                value={wert}
                onChangeText={(text) => {
                  if (ausgewaehlterTyp.key === 'blutdruck') {
                    const digits = text.replace(/[^0-9]/g, '');
                    if (digits.length <= 3) {
                      setWert(digits);
                    } else {
                      setWert(digits.slice(0, 3) + '/' + digits.slice(3, 6));
                    }
                  } else {
                    setWert(text);
                  }
                }}
                keyboardType={ausgewaehlterTyp.numerisch ? 'decimal-pad' : 'default'}
                autoFocus
              />
              <Text style={s.einheit}>{ausgewaehlterTyp.einheit}</Text>
            </View>

            {istKritisch && (
              <View style={[s.statusBanner, { backgroundColor: COLORS.danger + '15' }]}>
                <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: 'bold' }}>
                  Kritischer Wert - Bitte sofort Massnahmen einleiten!
                </Text>
              </View>
            )}
            {istAuffaellig && !istKritisch && (
              <View style={[s.statusBanner, { backgroundColor: COLORS.warning + '15' }]}>
                <Text style={{ color: COLORS.warning, fontSize: 12, fontWeight: 'bold' }}>
                  Auffaelliger Wert - bitte beobachten
                </Text>
              </View>
            )}
            {ampel === 'gruen' && wert.length > 0 && (
              <View style={[s.statusBanner, { backgroundColor: COLORS.success + '15' }]}>
                <Text style={{ color: COLORS.success, fontSize: 12, fontWeight: 'bold' }}>
                  Wert im Normbereich
                </Text>
              </View>
            )}

            <Text style={s.label}>Bemerkung (optional)</Text>
            <TextInput
              style={s.bemerkungInput}
              placeholder="z.B. nuechtern, nach Belastung..."
              placeholderTextColor="#999"
              value={bemerkung}
              onChangeText={setBemerkung}
              multiline
              numberOfLines={2}
              textAlignVertical="top"
            />

            <Text style={s.label}>Letzte Messungen</Text>
            {verlaufLaden ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 12 }} />
            ) : verlauf.length === 0 ? (
              <View style={s.verlaufLeer}>
                <Text style={{ color: '#aaa', fontSize: 13 }}>Noch keine Messungen vorhanden</Text>
              </View>
            ) : (
              verlauf.map((v, i) => (
                <View key={i} style={[s.verlaufZeile, i === 0 && s.verlaufZeileNeu]}>
                  <View style={[s.verlaufAmpel, { backgroundColor: ampelFarbe(v.ampel || 'neutral') }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.verlaufWert}>{v.wert} {v.einheit}</Text>
                    {v.bemerkung ? <Text style={s.verlaufBemerkung}>{v.bemerkung}</Text> : null}
                  </View>
                  <Text style={s.verlaufDatum}>{v.datum} {v.uhrzeit}</Text>
                </View>
              ))
            )}

          </ScrollView>

          <View style={s.aktionen}>
            <TouchableOpacity style={s.abbrechenBtn} onPress={onSchliessen}>
              <Text style={s.abbrechenText}>Abbrechen</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                s.speichernBtn,
                { backgroundColor: istKritisch ? COLORS.danger : COLORS.success },
                saving && { opacity: 0.5 },
              ]}
              onPress={handleSpeichern}
              disabled={saving}>
              <Text style={s.speichernText}>{saving ? 'Speichern...' : 'Speichern'}</Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay:          { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal:            { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '90%' },
  header:           { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  titel:            { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  schliessenBtn:    { padding: 4 },
  schliessen:       { fontSize: 18, color: COLORS.grayDark, fontWeight: 'bold' },
  patientInfo:      { fontSize: 13, color: COLORS.grayDark, marginBottom: 12 },
  label:            { fontSize: 13, fontWeight: 'bold', color: '#555', marginBottom: 8, marginTop: 12 },
  typGrid:          { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typBtn:           { width: '30%', alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#f8f9fa', gap: 4 },
  typIcon:          { fontSize: 14, fontWeight: 'bold' },
  typIconGross:     { fontSize: 18, fontWeight: 'bold', marginRight: 8 },
  typText:          { fontSize: 11, color: '#666' },
  wertRow:          { flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderRadius: 14, padding: 12 },
  wertInput:        { flex: 1, fontSize: 28, fontWeight: 'bold', color: COLORS.black, textAlign: 'center' },
  einheit:          { fontSize: 16, color: COLORS.grayDark, fontWeight: 'bold' },
  statusBanner:     { padding: 10, borderRadius: 8, marginTop: 8 },
  bemerkungInput:   { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, fontSize: 14, color: COLORS.black, backgroundColor: '#f8f9fa', minHeight: 60 },
  verlaufLeer:      { padding: 16, backgroundColor: '#f8f9fa', borderRadius: 12, alignItems: 'center' },
  verlaufZeile:     { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  verlaufZeileNeu:  { backgroundColor: '#f0f9ff', borderRadius: 8, paddingHorizontal: 8 },
  verlaufAmpel:     { width: 10, height: 10, borderRadius: 5 },
  verlaufWert:      { fontSize: 15, fontWeight: 'bold', color: '#222' },
  verlaufBemerkung: { fontSize: 11, color: '#888', marginTop: 1 },
  verlaufDatum:     { fontSize: 11, color: '#aaa' },
  aktionen:         { flexDirection: 'row', gap: 12, marginTop: 16 },
  abbrechenBtn:     { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#f5f5f5', alignItems: 'center' },
  abbrechenText:    { fontSize: 14, fontWeight: 'bold', color: COLORS.grayDark },
  speichernBtn:     { flex: 2, padding: 14, borderRadius: 12, alignItems: 'center' },
  speichernText:    { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
});
