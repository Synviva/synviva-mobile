import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
  Platform,
} from 'react-native';
import { COLORS } from '../../../app/constants/colors';
import { NACHRICHTEN } from '../../../app/constants/data';

interface NachrichtenScreenProps {
  currentUser: any;
  onShowKI: () => void;
  onZurueck: () => void;
}

type NachrichtenFilter = 'alle' | 'ungelesen' | 'team' | 'warnung' | 'arzt';

export function NachrichtenScreen({ currentUser, onShowKI, onZurueck }: NachrichtenScreenProps) {
  const [filter, setFilter] = useState<NachrichtenFilter>('alle');
  const [suchText, setSuchText] = useState('');

  const gefiltert = NACHRICHTEN.filter(n => {
    if (filter === 'ungelesen' && !n.ungelesen) return false;
    if (filter === 'team' && n.typ !== 'team') return false;
    if (filter === 'warnung' && n.typ !== 'warnung') return false;
    if (filter === 'arzt' && n.typ !== 'arzt') return false;
    if (suchText && !n.text.toLowerCase().includes(suchText.toLowerCase()) && !n.von.toLowerCase().includes(suchText.toLowerCase())) return false;
    return true;
  });

  const ungelesene = NACHRICHTEN.filter(n => n.ungelesen).length;

  const nachrichtFarbe = (typ: string) => {
    switch (typ) {
      case 'warnung': return COLORS.danger;
      case 'arzt': return COLORS.success;
      case 'system': return COLORS.warning;
      default: return COLORS.primary;
    }
  };

  const nachrichtIcon = (typ: string) => {
    switch (typ) {
      case 'warnung': return '⚠️';
      case 'arzt': return '🩺';
      case 'system': return '🔔';
      default: return '💬';
    }
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={onZurueck} style={s.backBtn}>
          <Text style={s.backText}>← Zurück</Text>
        </TouchableOpacity>
        <Text style={s.headerTitel}>💬 Nachrichten</Text>
        <TouchableOpacity onPress={onShowKI} style={s.kiBtn}>
          <Text style={{ fontSize: 18 }}>🤖</Text>
        </TouchableOpacity>
      </View>

      {/* Ungelesene Banner */}
      {ungelesene > 0 && (
        <View style={[s.banner, { backgroundColor: COLORS.primary }]}>
          <Text style={s.bannerText}>📬 {ungelesene} ungelesene Nachrichten</Text>
        </View>
      )}

      {/* Suche */}
      <View style={s.suchRow}>
        <TextInput
          style={s.suchInput}
          placeholder="🔍 Nachrichten durchsuchen..."
          placeholderTextColor="#999"
          value={suchText}
          onChangeText={setSuchText}
        />
      </View>

      {/* Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterRow}>
        {[
          { key: 'alle' as NachrichtenFilter, label: 'Alle', icon: '📨' },
          { key: 'ungelesen' as NachrichtenFilter, label: `Ungelesen (${ungelesene})`, icon: '🔴' },
          { key: 'team' as NachrichtenFilter, label: 'Team', icon: '👥' },
          { key: 'warnung' as NachrichtenFilter, label: 'Warnungen', icon: '⚠️' },
          { key: 'arzt' as NachrichtenFilter, label: 'Arzt', icon: '🩺' },
        ].map(f => (
          <TouchableOpacity
            key={f.key}
            style={[s.filterChip, filter === f.key && s.filterChipAktiv]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[s.filterText, filter === f.key && s.filterTextAktiv]}>
              {f.icon} {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* KI-Assistent Card */}
      <TouchableOpacity style={s.kiKarte} onPress={onShowKI}>
        <View style={[s.kiIcon, { backgroundColor: COLORS.purple }]}>
          <Text style={{ fontSize: 24 }}>🤖</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.kiTitel}>KI-Assistent</Text>
          <Text style={s.kiSub}>Fragen · Analysen · MD-konforme Empfehlungen</Text>
        </View>
        <Text style={{ color: '#bbb', fontSize: 18 }}>›</Text>
      </TouchableOpacity>

      {/* Nachrichten Liste */}
      <ScrollView style={s.scroll}>
        {gefiltert.length === 0 ? (
          <View style={s.leer}>
            <Text style={{ fontSize: 32 }}>📭</Text>
            <Text style={s.leerText}>Keine Nachrichten gefunden</Text>
          </View>
        ) : gefiltert.map((n, i) => (
          <TouchableOpacity
            key={i}
            style={[s.nachrichtKarte, n.ungelesen && { borderLeftWidth: 4, borderLeftColor: nachrichtFarbe(n.typ) }]}
            onPress={() => Alert.alert(`${nachrichtIcon(n.typ)} ${n.von}`, n.text)}
          >
            <View style={[s.nachrichtAvatar, { backgroundColor: nachrichtFarbe(n.typ) }]}>
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>{n.von[0]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={s.nachrichtVon}>{n.von}</Text>
                <Text style={s.nachrichtZeit}>{n.zeit}</Text>
              </View>
              <Text style={s.nachrichtText} numberOfLines={2}>{n.text}</Text>
              <View style={[s.typBadge, { backgroundColor: nachrichtFarbe(n.typ) + '20' }]}>
                <Text style={[s.typBadgeText, { color: nachrichtFarbe(n.typ) }]}>
                  {nachrichtIcon(n.typ)} {n.typ === 'team' ? 'Team' : n.typ === 'warnung' ? 'Warnung' : n.typ === 'arzt' ? 'Arzt' : 'System'}
                </Text>
              </View>
            </View>
            {n.ungelesen && <View style={s.ungelesen} />}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: COLORS.primary, paddingTop: Platform.OS === 'ios' ? 48 : 40, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitel: { fontSize: 20, fontWeight: 'bold', color: COLORS.white },
  backBtn: { padding: 4 },
  backText: { color: COLORS.white, fontSize: 15 },
  kiBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10 },
  banner: { paddingHorizontal: 14, paddingVertical: 8 },
  bannerText: { color: COLORS.white, fontSize: 12, fontWeight: 'bold' },
  suchRow: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: COLORS.white },
  suchInput: { backgroundColor: '#f0f0f0', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, color: COLORS.black },
  filterRow: { backgroundColor: COLORS.white, paddingHorizontal: 8, paddingBottom: 8, maxHeight: 50 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#f8f9fa', marginRight: 8 },
  filterChipAktiv: { backgroundColor: COLORS.primary + '20', borderColor: COLORS.primary },
  filterText: { fontSize: 12, color: '#666' },
  filterTextAktiv: { color: COLORS.primary, fontWeight: 'bold' },
  kiKarte: { backgroundColor: COLORS.white, margin: 12, marginBottom: 6, borderRadius: 14, padding: 14, elevation: 2, flexDirection: 'row', alignItems: 'center', gap: 12 },
  kiIcon: { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  kiTitel: { fontSize: 15, fontWeight: 'bold', color: COLORS.primary },
  kiSub: { fontSize: 12, color: '#888', marginTop: 2 },
  scroll: { flex: 1 },
  nachrichtKarte: { backgroundColor: COLORS.white, margin: 12, marginBottom: 0, marginTop: 6, borderRadius: 14, padding: 14, elevation: 2, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  nachrichtAvatar: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  nachrichtVon: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  nachrichtZeit: { fontSize: 11, color: '#999' },
  nachrichtText: { fontSize: 13, color: '#555', marginTop: 2 },
  typBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginTop: 6 },
  typBadgeText: { fontSize: 10, fontWeight: 'bold' },
  ungelesen: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.danger, marginTop: 4 },
  leer: { alignItems: 'center', padding: 40 },
  leerText: { fontSize: 14, color: COLORS.grayDark, marginTop: 8 },
});
