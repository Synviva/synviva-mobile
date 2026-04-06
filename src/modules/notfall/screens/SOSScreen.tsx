import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  RefreshControl,
  StyleSheet,
  Platform,
} from 'react-native';
import { COLORS } from '../../../app/constants/colors';

interface SOSAktion {
  icon: string;
  label: string;
  sub: string;
  farbe: string;
  telefon?: string;
}

interface SOSScreenProps {
  onZurueck: () => void;
  sosAktionen: SOSAktion[];
  onSOSAktion: (aktion: SOSAktion) => void;
  onNotfallDokumentieren: (patient: string, beschreibung: string, massnahmen: string) => void;
  patienten?: any[];
}

export function SOSScreen({
  onZurueck,
  sosAktionen,
  onSOSAktion,
  onNotfallDokumentieren,
  patienten = [],
}: SOSScreenProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [showDoku, setShowDoku] = useState(false);
  const [dokuPatient, setDokuPatient] = useState('');
  const [dokuBeschreibung, setDokuBeschreibung] = useState('');
  const [dokuMassnahmen, setDokuMassnahmen] = useState('');

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const handleDokuSpeichern = () => {
    if (!dokuPatient.trim()) { Alert.alert('Hinweis', 'Bitte Patient angeben.'); return; }
    if (!dokuBeschreibung.trim()) { Alert.alert('Hinweis', 'Bitte Notfall beschreiben.'); return; }

    onNotfallDokumentieren(dokuPatient.trim(), dokuBeschreibung.trim(), dokuMassnahmen.trim());
    setDokuPatient(''); setDokuBeschreibung(''); setDokuMassnahmen('');
    setShowDoku(false);
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { backgroundColor: COLORS.danger }]}>
        <TouchableOpacity onPress={onZurueck} style={s.backBtn}>
          <Text style={s.backText}>← Zurück</Text>
        </TouchableOpacity>
        <Text style={s.headerTitel}>🆘 Notfall</Text>
        <View style={{ width: 80 }} />
      </View>

      {/* Warnung Banner */}
      <View style={s.warnBanner}>
        <Text style={s.warnText}>⚡ Notfallprotokoll — Ruhe bewahren, systematisch handeln</Text>
      </View>

      <ScrollView style={s.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {/* SOS Aktionen */}
        {sosAktionen.map((item, i) => (
          <TouchableOpacity
            key={i}
            style={[s.sosBtn, { borderLeftColor: item.farbe }]}
            onPress={() => onSOSAktion(item)}
          >
            <View style={[s.sosIcon, { backgroundColor: item.farbe }]}>
              <Text style={{ fontSize: 24 }}>{item.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.sosBtnLabel}>{item.label}</Text>
              <Text style={s.sosBtnSub}>{item.sub}</Text>
            </View>
            <Text style={{ color: '#bbb', fontSize: 18 }}>›</Text>
          </TouchableOpacity>
        ))}

        {/* Notfall Dokumentation */}
        {!showDoku ? (
          <TouchableOpacity
            style={[s.dokuBtn, { backgroundColor: COLORS.danger }]}
            onPress={() => setShowDoku(true)}
          >
            <Text style={s.dokuBtnText}>📝 Notfall jetzt dokumentieren</Text>
          </TouchableOpacity>
        ) : (
          <View style={s.dokuCard}>
            <Text style={s.dokuTitel}>📝 Notfalldokumentation</Text>

            <Text style={s.label}>Patient</Text>
            {patienten.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                {patienten.map((p, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[s.patientChip, dokuPatient === p.name && s.patientChipAktiv]}
                    onPress={() => setDokuPatient(p.name)}
                  >
                    <Text style={[s.patientChipText, dokuPatient === p.name && s.patientChipTextAktiv]}>
                      {p.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : (
              <TextInput
                style={s.input}
                placeholder="Name des Patienten"
                placeholderTextColor="#999"
                value={dokuPatient}
                onChangeText={setDokuPatient}
              />
            )}

            <Text style={s.label}>Was ist passiert?</Text>
            <TextInput
              style={s.textArea}
              placeholder="Notfall beschreiben..."
              placeholderTextColor="#999"
              value={dokuBeschreibung}
              onChangeText={setDokuBeschreibung}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <Text style={s.label}>Eingeleitete Maßnahmen</Text>
            <TextInput
              style={s.textArea}
              placeholder="Erste Hilfe, Arzt verständigt, etc."
              placeholderTextColor="#999"
              value={dokuMassnahmen}
              onChangeText={setDokuMassnahmen}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <View style={s.dokuAktionen}>
              <TouchableOpacity style={s.abbrechenBtn} onPress={() => setShowDoku(false)}>
                <Text style={s.abbrechenText}>Abbrechen</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.speichernBtn} onPress={handleDokuSpeichern}>
                <Text style={s.speichernText}>🆘 Dokumentieren</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Checkliste */}
        <View style={s.checkCard}>
          <Text style={s.checkTitel}>✅ Notfall-Checkliste</Text>
          {[
            'Eigen- und Fremdgefährdung prüfen',
            'Bewusstsein und Atmung prüfen',
            'Notruf 112 absetzen (bei Bedarf)',
            'Erste Hilfe leisten',
            'PDL / Arzt informieren',
            'Angehörige verständigen',
            'Notfall dokumentieren',
          ].map((schritt, i) => (
            <View key={i} style={s.checkZeile}>
              <Text style={s.checkNr}>{i + 1}</Text>
              <Text style={s.checkText}>{schritt}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { paddingTop: Platform.OS === 'ios' ? 48 : 40, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitel: { fontSize: 20, fontWeight: 'bold', color: COLORS.white },
  backBtn: { padding: 4 },
  backText: { color: COLORS.white, fontSize: 15 },
  warnBanner: { backgroundColor: '#fff5f5', paddingHorizontal: 14, paddingVertical: 10 },
  warnText: { color: COLORS.danger, fontSize: 12, fontWeight: 'bold', textAlign: 'center' },
  scroll: { flex: 1 },
  sosBtn: { backgroundColor: COLORS.white, margin: 12, marginBottom: 0, marginTop: 6, borderRadius: 14, padding: 16, elevation: 2, flexDirection: 'row', alignItems: 'center', gap: 14, borderLeftWidth: 5 },
  sosIcon: { width: 52, height: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  sosBtnLabel: { fontSize: 16, fontWeight: 'bold', color: '#222' },
  sosBtnSub: { fontSize: 12, color: '#666', marginTop: 2 },
  dokuBtn: { margin: 12, padding: 16, borderRadius: 14, alignItems: 'center', elevation: 4 },
  dokuBtnText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
  dokuCard: { backgroundColor: COLORS.white, margin: 12, borderRadius: 14, padding: 16, elevation: 2 },
  dokuTitel: { fontSize: 16, fontWeight: 'bold', color: COLORS.danger, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#555', marginBottom: 6, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 10, fontSize: 14, color: COLORS.black, backgroundColor: '#f8f9fa' },
  textArea: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, fontSize: 14, color: COLORS.black, backgroundColor: '#f8f9fa', minHeight: 80 },
  patientChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#f8f9fa', marginRight: 8 },
  patientChipAktiv: { backgroundColor: COLORS.danger + '20', borderColor: COLORS.danger },
  patientChipText: { fontSize: 12, color: '#666' },
  patientChipTextAktiv: { color: COLORS.danger, fontWeight: 'bold' },
  dokuAktionen: { flexDirection: 'row', gap: 12, marginTop: 16 },
  abbrechenBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#f5f5f5', alignItems: 'center' },
  abbrechenText: { fontSize: 14, fontWeight: 'bold', color: COLORS.grayDark },
  speichernBtn: { flex: 2, padding: 14, borderRadius: 12, backgroundColor: COLORS.danger, alignItems: 'center' },
  speichernText: { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
  checkCard: { backgroundColor: COLORS.white, margin: 12, borderRadius: 14, padding: 16, elevation: 2, marginBottom: 24 },
  checkTitel: { fontSize: 15, fontWeight: 'bold', color: COLORS.primary, marginBottom: 12 },
  checkZeile: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  checkNr: { width: 24, height: 24, borderRadius: 12, backgroundColor: COLORS.primary, color: COLORS.white, fontSize: 12, fontWeight: 'bold', textAlign: 'center', lineHeight: 24, overflow: 'hidden' },
  checkText: { flex: 1, fontSize: 13, color: '#333' },
});
