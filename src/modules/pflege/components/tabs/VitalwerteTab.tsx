import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { COLORS } from '../../../../app/constants/colors';
import { F } from '../../../../app/constants/fonts';

interface Props {
  patient: any;
  onVitalwerteModal: () => void;
}

const VitalwerteTab: React.FC<Props> = ({ patient, onVitalwerteModal }) => {
  const [verlauf, setVerlauf] = useState<any[]>([]);
  const [laden, setLaden] = useState(true);

  useEffect(() => {
    if (!patient?.id) return;
    const unsub = firestore()
      .collection('vitalwerte_verlauf')
      .where('patientId', '==', patient.id)
      .orderBy('erstelltAm', 'desc')
      .limit(10)
      .onSnapshot(
        snap => { setVerlauf(snap.docs.map(d => ({ id: d.id, ...d.data() }))); setLaden(false); },
        err => { console.error('VT:', err.message); setLaden(false); }
      );
    return () => unsub();
  }, [patient?.id]);

  const VITALWERTE = [
    { label: 'Blutdruck', wert: patient.vitalwerte?.blutdruck, icon: '❤️', einheit: 'mmHg' },
    { label: 'Blutzucker', wert: patient.vitalwerte?.blutzucker, icon: '💧', einheit: 'mg/dl' },
    { label: 'Temperatur', wert: patient.vitalwerte?.temperatur, icon: '🌡️', einheit: '°C' },
    { label: 'Puls', wert: patient.vitalwerte?.puls, icon: '🫀', einheit: '/min' },
    { label: 'Gewicht', wert: patient.vitalwerte?.gewicht, icon: '⚖️', einheit: 'kg' },
  ];

  return (
    <View>
      <View style={s.card}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={s.cardTitel}>Aktuelle Werte</Text>
          <TouchableOpacity
            style={{ backgroundColor: COLORS.danger, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
            onPress={onVitalwerteModal}
          >
            <Text style={{ color: COLORS.white, fontSize: F.xs, fontWeight: F.semibold, fontFamily: F.sans }}>+ Erfassen</Text>
          </TouchableOpacity>
        </View>
        {VITALWERTE.map((v, i) => (
          <TouchableOpacity key={i} style={s.zeile} onPress={onVitalwerteModal}>
            <Text style={{ fontSize: F.base, fontFamily: F.sans }}>{v.icon} {v.label}</Text>
            <Text style={{ fontSize: F.base, fontWeight: F.semibold, color: COLORS.primary, fontFamily: F.sans }}>
              {v.wert || '—'} {v.wert ? v.einheit : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={s.card}>
        <Text style={s.cardTitel}>Verlauf (letzte 10)</Text>
        {laden
          ? <ActivityIndicator color={COLORS.primary} />
          : verlauf.length === 0
          ? <Text style={{ color: COLORS.grayDark, textAlign: 'center', fontFamily: F.sans, padding: 16 }}>Noch keine Werte erfasst</Text>
          : verlauf.map((v, i) => (
            <View key={i} style={[s.zeile, { paddingVertical: 10 }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: F.sm, fontWeight: F.semibold, color: '#222', fontFamily: F.sans }}>{v.typ}: {v.wert} {v.einheit}</Text>
                <Text style={{ fontSize: F.xs, color: COLORS.grayDark, fontFamily: F.sans }}>{v.datum} · {v.uhrzeit} · {v.mitarbeiterName?.split(' ')[0]}</Text>
              </View>
              <View style={{ backgroundColor: v.bewertung === 'kritisch' ? COLORS.danger + '20' : COLORS.success + '20', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                <Text style={{ fontSize: F.xs, color: v.bewertung === 'kritisch' ? COLORS.danger : COLORS.success, fontWeight: F.bold, fontFamily: F.sans }}>
                  {v.bewertung === 'kritisch' ? '🚨' : '✓'}
                </Text>
              </View>
            </View>
          ))
        }
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  card: { backgroundColor: COLORS.white, margin: 12, marginBottom: 6, borderRadius: 14, padding: 16, elevation: 1, borderWidth: 0.5, borderColor: '#e2e8f0' },
  cardTitel: { fontSize: F.base, fontWeight: F.bold, color: COLORS.primary, fontFamily: F.sans, marginBottom: 12 },
  zeile: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f1f5f9' },
});

export default VitalwerteTab;