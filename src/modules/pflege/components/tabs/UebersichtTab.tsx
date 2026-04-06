import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../../../../app/constants/colors';
import { F } from '../../../../app/constants/fonts';

interface Props {
  patient: any;
  leistungen: any[];
  onUnterschrift: (titel: string, kontext: any) => void;
  onVitalwerte: () => void;
  onWunde: () => void;
  onUebergabe: () => void;
  onPflegeDoku: () => void;
}

const UebersichtTab: React.FC<Props> = ({
  patient, leistungen, onUnterschrift,
  onVitalwerte, onWunde, onUebergabe, onPflegeDoku
}) => (
  <View>
    <View style={s.card}>
      <Text style={s.cardTitel}>Stammdaten</Text>
      {[
        { label: 'Geburtsdatum', wert: patient.geburtsdatum },
        { label: 'Krankenkasse', wert: patient.kk },
        { label: 'Letzter Einsatz', wert: patient.letzterEinsatz },
        { label: 'Nächster Einsatz', wert: patient.naechsterEinsatz ? `Heute ${patient.naechsterEinsatz} Uhr` : 'Keiner geplant' },
      ].map((r, i) => (
        <View key={i} style={s.zeile}>
          <Text style={s.label}>{r.label}</Text>
          <Text style={s.wert}>{r.wert}</Text>
        </View>
      ))}
    </View>

    {leistungen.length > 0 && (
      <View style={s.card}>
        <Text style={s.cardTitel}>Heutige Leistungen</Text>
        {leistungen.map((l, i) => (
          <View key={l.id || i} style={[s.zeile, { alignItems: 'center', paddingVertical: 10 }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: F.base, fontWeight: F.semibold, color: '#222', fontFamily: F.sans }}>{l.name}</Text>
              <Text style={{ fontSize: F.xs, color: COLORS.primary, fontFamily: F.sans }}>{l.code}</Text>
            </View>
            {l.status === 'erledigt'
              ? <Text style={{ fontSize: F.sm, color: COLORS.success, fontWeight: F.semibold, fontFamily: F.sans }}>✓ Erledigt</Text>
              : <TouchableOpacity style={{ backgroundColor: COLORS.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => onUnterschrift(`Leistung: ${l.name}`, { typ: 'leistung', id: l.id })}>
                  <Text style={{ color: COLORS.white, fontSize: F.xs, fontWeight: F.semibold, fontFamily: F.sans }}>Quittieren</Text>
                </TouchableOpacity>
            }
          </View>
        ))}
      </View>
    )}

    <View style={s.card}>
      <Text style={s.cardTitel}>Schnellzugriff</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {[
          { icon: '💉', label: 'Vitalwerte', farbe: COLORS.danger, action: onVitalwerte },
          { icon: '🩹', label: 'Wunde', farbe: COLORS.warning, action: onWunde },
          { icon: '📖', label: 'Übergabe', farbe: COLORS.purple, action: onUebergabe },
          { icon: '🤖', label: 'KI-Doku', farbe: COLORS.purple, action: onPflegeDoku },
        ].map((item, i) => (
          <TouchableOpacity key={i} style={{ width: '47%', backgroundColor: '#f8fafc', borderRadius: 12, padding: 14, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#e2e8f0' }} onPress={item.action}>
            <Text style={{ fontSize: 26 }}>{item.icon}</Text>
            <Text style={{ fontSize: F.sm, color: item.farbe, fontWeight: F.semibold, fontFamily: F.sans }}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  </View>
);

const s = StyleSheet.create({
  card: { backgroundColor: COLORS.white, margin: 12, marginBottom: 6, borderRadius: 14, padding: 16, elevation: 1, borderWidth: 0.5, borderColor: '#e2e8f0' },
  cardTitel: { fontSize: F.base, fontWeight: F.bold, color: COLORS.primary, fontFamily: F.sans, marginBottom: 12 },
  zeile: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f1f5f9' },
  label: { fontSize: F.sm, color: COLORS.grayDark, fontFamily: F.sans },
  wert: { fontSize: F.sm, color: COLORS.black, fontFamily: F.sans, fontWeight: F.medium },
});

export default UebersichtTab;