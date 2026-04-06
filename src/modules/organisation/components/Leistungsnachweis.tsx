import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { COLORS } from '../../../app/constants/colors';

interface LeistungItem {
  id: string;
  name: string;
  code: string;
  status: string;
  patient: string;
}

interface LeistungsnachweisProps {
  leistungen: LeistungItem[];
  onQuittieren: (id: string) => void;
  onSchliessen: () => void;
}

export function Leistungsnachweis({ leistungen, onQuittieren, onSchliessen }: LeistungsnachweisProps) {
  const erledigt = leistungen.filter(l => l.status === 'erledigt').length;

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { backgroundColor: COLORS.success }]}>
        <TouchableOpacity onPress={onSchliessen} style={s.backBtn}>
          <Text style={s.backText}>← Zurück</Text>
        </TouchableOpacity>
        <Text style={s.headerTitel}>📋 Leistungsnachweis</Text>
        <View style={{ width: 80 }} />
      </View>

      <ScrollView style={s.scroll}>
        {/* Fortschritt */}
        <View style={[s.hinweis, { backgroundColor: COLORS.successLight }]}>
          <Text style={[s.hinweisText, { color: COLORS.success }]}>
            ✅ {erledigt} von {leistungen.length} Leistungen erbracht
          </Text>
        </View>

        {/* Fortschrittsbalken */}
        <View style={s.fortschrittContainer}>
          <View style={s.fortschrittBg}>
            <View style={[s.fortschrittBar, { width: `${leistungen.length > 0 ? (erledigt / leistungen.length) * 100 : 0}%` }]} />
          </View>
          <Text style={s.fortschrittText}>{leistungen.length > 0 ? Math.round((erledigt / leistungen.length) * 100) : 0}%</Text>
        </View>

        {/* Leistungen Liste */}
        {leistungen.map((l, i) => (
          <View key={i} style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.leistungName}>{l.name}</Text>
              <Text style={s.leistungPatient}>{l.patient}</Text>
              <View style={s.codeBadge}>
                <Text style={s.codeText}>{l.code}</Text>
              </View>
            </View>
            {l.status === 'erledigt' ? (
              <View style={s.erledigtBadge}>
                <Text style={s.erledigtText}>✅ Erbracht</Text>
              </View>
            ) : (
              <TouchableOpacity style={s.quittierenBtn} onPress={() => onQuittieren(l.id)}>
                <Text style={s.quittierenText}>Quittieren</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}

        {/* Zusammenfassung */}
        {erledigt === leistungen.length && leistungen.length > 0 && (
          <View style={[s.card, { backgroundColor: COLORS.successLight, alignItems: 'center', padding: 20 }]}>
            <Text style={{ fontSize: 32 }}>🎉</Text>
            <Text style={{ fontSize: 16, fontWeight: 'bold', color: COLORS.success, marginTop: 8 }}>
              Alle Leistungen erbracht!
            </Text>
            <Text style={{ fontSize: 12, color: COLORS.grayDark, marginTop: 4 }}>
              Bereit für Monatsquittierung
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { paddingTop: 40, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitel: { fontSize: 20, fontWeight: 'bold', color: COLORS.white },
  backBtn: { padding: 4 },
  backText: { color: COLORS.white, fontSize: 15 },
  scroll: { flex: 1 },
  hinweis: { flexDirection: 'row', alignItems: 'center', margin: 12, padding: 12, borderRadius: 10 },
  hinweisText: { flex: 1, fontSize: 13 },
  fortschrittContainer: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 12, marginBottom: 12, gap: 10 },
  fortschrittBg: { flex: 1, height: 8, backgroundColor: '#e0e0e0', borderRadius: 4, overflow: 'hidden' },
  fortschrittBar: { height: '100%', backgroundColor: COLORS.success, borderRadius: 4 },
  fortschrittText: { fontSize: 13, fontWeight: 'bold', color: COLORS.success, width: 40 },
  card: { backgroundColor: COLORS.white, margin: 12, marginTop: 0, marginBottom: 10, padding: 15, borderRadius: 14, elevation: 2 },
  leistungName: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  leistungPatient: { fontSize: 12, color: '#666', marginTop: 2 },
  codeBadge: { backgroundColor: COLORS.primaryLight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, alignSelf: 'flex-start', marginTop: 4 },
  codeText: { fontSize: 10, color: COLORS.primary, fontWeight: 'bold' },
  erledigtBadge: { backgroundColor: COLORS.successLight, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  erledigtText: { color: COLORS.success, fontWeight: 'bold', fontSize: 12 },
  quittierenBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  quittierenText: { color: COLORS.white, fontWeight: 'bold', fontSize: 12 },
});
