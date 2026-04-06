import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
  Platform,
} from 'react-native';
import { COLORS } from '../../../app/constants/colors';

interface OrganisationScreenProps {
  currentUser: any;
  istAdmin: boolean;
  mitarbeiter: any[];
  patienten: any[];
  dienstplan: any[];
  meinDienstplan: any[];
  leistungen: any[];
  offeneLeistungen: number;
  onShowLeistung: () => void;
  onShowDienstplan: () => void;
}

type OrgTab = 'uebersicht' | 'dienstplan' | 'mitarbeiter' | 'berichte';

export function OrganisationScreen({
  currentUser,
  istAdmin,
  mitarbeiter,
  patienten,
  dienstplan,
  meinDienstplan,
  leistungen,
  offeneLeistungen,
  onShowLeistung,
  onShowDienstplan,
}: OrganisationScreenProps) {
  const [orgTab, setOrgTab] = useState<OrgTab>('uebersicht');

  const heute = new Date().toLocaleDateString('de-DE');
  const erledigteLeistungen = leistungen.filter(l => l.status === 'erledigt').length;

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitel}>📋 Organisation</Text>
        {istAdmin && (
          <View style={s.adminBadge}>
            <Text style={s.adminBadgeText}>PDL</Text>
          </View>
        )}
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabRow}>
        {[
          { key: 'uebersicht' as OrgTab, label: '📊 Übersicht' },
          { key: 'dienstplan' as OrgTab, label: '📅 Dienstplan' },
          { key: 'mitarbeiter' as OrgTab, label: '👥 Team' },
          { key: 'berichte' as OrgTab, label: '📈 Berichte' },
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[s.tab, orgTab === tab.key && s.tabAktiv]}
            onPress={() => setOrgTab(tab.key)}
          >
            <Text style={[s.tabText, orgTab === tab.key && s.tabTextAktiv]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={s.scroll}>
        {/* === Übersicht === */}
        {orgTab === 'uebersicht' && (
          <>
            {/* Tages-Statistik */}
            <View style={s.card}>
              <Text style={s.cardTitel}>📊 Tagesübersicht — {heute}</Text>
              <View style={s.statsGrid}>
                <View style={[s.statBox, { backgroundColor: COLORS.primaryLight }]}>
                  <Text style={[s.statZahl, { color: COLORS.primary }]}>{patienten.length}</Text>
                  <Text style={s.statLabel}>Patienten</Text>
                </View>
                <View style={[s.statBox, { backgroundColor: COLORS.successLight }]}>
                  <Text style={[s.statZahl, { color: COLORS.success }]}>{mitarbeiter.length}</Text>
                  <Text style={s.statLabel}>Mitarbeiter</Text>
                </View>
                <View style={[s.statBox, { backgroundColor: '#fff8e1' }]}>
                  <Text style={[s.statZahl, { color: '#e9a000' }]}>{offeneLeistungen}</Text>
                  <Text style={s.statLabel}>Offen</Text>
                </View>
                <View style={[s.statBox, { backgroundColor: COLORS.successLight }]}>
                  <Text style={[s.statZahl, { color: COLORS.success }]}>{erledigteLeistungen}</Text>
                  <Text style={s.statLabel}>Erledigt</Text>
                </View>
              </View>
            </View>

            {/* Schnell-Aktionen */}
            {[
              { titel: '📅 Dienstplan', sub: 'Schichten anzeigen & verwalten', farbe: COLORS.primary, aktion: onShowDienstplan },
              { titel: '📋 Leistungsnachweise', sub: `${offeneLeistungen} offen · ${erledigteLeistungen} erledigt`, farbe: COLORS.success, aktion: onShowLeistung },
              { titel: '👥 Mitarbeiter', sub: `${mitarbeiter.length} aktive Mitarbeiter`, farbe: COLORS.purple, aktion: () => setOrgTab('mitarbeiter') },
              { titel: '📊 Berichte', sub: 'Monatsauswertung & Export', farbe: COLORS.warning, aktion: () => setOrgTab('berichte') },
            ].map((item, i) => (
              <TouchableOpacity key={i} style={s.orgKarte} onPress={item.aktion}>
                <View style={[s.orgIcon, { backgroundColor: item.farbe + '20' }]}>
                  <Text style={{ fontSize: 28 }}>{item.titel.split(' ')[0]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.orgTitel}>{item.titel}</Text>
                  <Text style={s.orgSub}>{item.sub}</Text>
                </View>
                <Text style={{ color: '#bbb', fontSize: 18 }}>›</Text>
              </TouchableOpacity>
            ))}
          </>
        )}

        {/* === Dienstplan === */}
        {orgTab === 'dienstplan' && (
          <>
            <View style={[s.hinweis, { backgroundColor: COLORS.primaryLight }]}>
              <Text style={s.hinweisText}>📅 Dein persönlicher Dienstplan · Automatisch synchronisiert</Text>
            </View>
            {meinDienstplan.length === 0 ? (
              <View style={s.card}>
                <Text style={{ color: COLORS.grayDark, textAlign: 'center' }}>Kein Dienstplan verfügbar</Text>
              </View>
            ) : meinDienstplan.map((d, i) => (
              <View key={i} style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                <View style={s.dienstplanDatum}>
                  <Text style={{ color: COLORS.white, fontSize: 11 }}>{d.datum}</Text>
                  <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold', marginTop: 2 }}>{d.von}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#222' }}>{d.dienst}</Text>
                  <Text style={{ fontSize: 13, color: '#666', marginTop: 2 }}>{d.von} — {d.bis} Uhr</Text>
                </View>
              </View>
            ))}
            {istAdmin && (
              <TouchableOpacity style={[s.btn, { backgroundColor: COLORS.primary, margin: 12 }]}
                onPress={() => Alert.alert('📅 Dienstplan', 'An alle verteilen?', [
                  { text: '✅ Verteilen', onPress: () => Alert.alert('✅', 'Dienstplan verteilt!') },
                  { text: 'Abbrechen' },
                ])}>
                <Text style={s.btnText}>➕ Dienstplan erstellen & verteilen</Text>
              </TouchableOpacity>
            )}
          </>
        )}

        {/* === Mitarbeiter === */}
        {orgTab === 'mitarbeiter' && (
          <>
            <View style={[s.hinweis, { backgroundColor: COLORS.primaryLight }]}>
              <Text style={s.hinweisText}>👥 {mitarbeiter.length} Mitarbeiter im Team</Text>
            </View>
            {mitarbeiter.map((m, i) => (
              <TouchableOpacity key={i} style={s.maKarte}
                onPress={() => Alert.alert(`👤 ${m.name}`, `${m.email}\nRolle: ${m.rolle}\nKürzel: ${m.kuerzel}`)}>
                <View style={[s.maAvatar, { backgroundColor: COLORS.primary }]}>
                  <Text style={{ color: COLORS.white, fontWeight: 'bold', fontSize: 14 }}>{m.kuerzel || '?'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.maName}>{m.name}</Text>
                  <Text style={s.maRolle}>{m.rolle}</Text>
                </View>
                <Text style={{ color: '#bbb', fontSize: 18 }}>›</Text>
              </TouchableOpacity>
            ))}
          </>
        )}

        {/* === Berichte === */}
        {orgTab === 'berichte' && (
          <>
            <View style={s.card}>
              <Text style={s.cardTitel}>📈 Monatsauswertung</Text>
              {[
                { label: 'Leistungen gesamt', wert: `${leistungen.length}` },
                { label: 'Davon erledigt', wert: `${erledigteLeistungen}` },
                { label: 'Offene Leistungen', wert: `${offeneLeistungen}` },
                { label: 'Erfüllungsquote', wert: `${leistungen.length > 0 ? Math.round((erledigteLeistungen / leistungen.length) * 100) : 0}%` },
                { label: 'Aktive Patienten', wert: `${patienten.length}` },
                { label: 'Mitarbeiter im Dienst', wert: `${mitarbeiter.length}` },
              ].map((r, i) => (
                <View key={i} style={s.datenZeile}>
                  <Text style={s.datenLabel}>{r.label}:</Text>
                  <Text style={s.datenWert}>{r.wert}</Text>
                </View>
              ))}
            </View>
            {istAdmin && (
              <>
                <TouchableOpacity style={[s.btn, { backgroundColor: COLORS.primary, margin: 12, marginBottom: 6 }]}
                  onPress={() => Alert.alert('📊', 'Monatsbericht wird erstellt...')}>
                  <Text style={s.btnText}>📊 Monatsbericht exportieren</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.btn, { backgroundColor: COLORS.purple, margin: 12, marginTop: 6 }]}
                  onPress={() => Alert.alert('📋', 'Monatsquittierung...')}>
                  <Text style={s.btnText}>✍️ Monatsquittierung</Text>
                </TouchableOpacity>
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: COLORS.primary, paddingTop: Platform.OS === 'ios' ? 48 : 40, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitel: { fontSize: 20, fontWeight: 'bold', color: COLORS.white },
  adminBadge: { backgroundColor: COLORS.purple, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  adminBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: 'bold' },
  tabRow: { backgroundColor: COLORS.white, borderBottomWidth: 0.5, borderBottomColor: '#e0e0e0', maxHeight: 48 },
  tab: { paddingHorizontal: 14, paddingVertical: 13 },
  tabAktiv: { borderBottomWidth: 3, borderBottomColor: COLORS.primary },
  tabText: { fontSize: 12, color: '#999' },
  tabTextAktiv: { color: COLORS.primary, fontWeight: 'bold' },
  scroll: { flex: 1 },
  card: { backgroundColor: COLORS.white, margin: 12, marginTop: 0, marginBottom: 10, padding: 15, borderRadius: 14, elevation: 2 },
  cardTitel: { fontSize: 15, fontWeight: 'bold', color: COLORS.primary, marginBottom: 12 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statBox: { width: '47%', padding: 14, borderRadius: 12, alignItems: 'center' },
  statZahl: { fontSize: 24, fontWeight: 'bold' },
  statLabel: { fontSize: 11, color: '#666', marginTop: 4 },
  orgKarte: { backgroundColor: COLORS.white, margin: 12, marginBottom: 0, marginTop: 6, borderRadius: 14, padding: 16, elevation: 2, flexDirection: 'row', alignItems: 'center', gap: 14 },
  orgIcon: { width: 52, height: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  orgTitel: { fontSize: 15, fontWeight: 'bold', color: '#222' },
  orgSub: { fontSize: 12, color: '#666', marginTop: 2 },
  hinweis: { flexDirection: 'row', alignItems: 'center', margin: 12, padding: 12, borderRadius: 10 },
  hinweisText: { flex: 1, fontSize: 13, color: COLORS.primary },
  dienstplanDatum: { backgroundColor: COLORS.primary, padding: 12, borderRadius: 12, alignItems: 'center', minWidth: 60 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 12 },
  btnText: { color: COLORS.white, fontSize: 14, fontWeight: 'bold' },
  maKarte: { backgroundColor: COLORS.white, margin: 12, marginBottom: 0, marginTop: 6, borderRadius: 14, padding: 14, elevation: 2, flexDirection: 'row', alignItems: 'center', gap: 12 },
  maAvatar: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  maName: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  maRolle: { fontSize: 12, color: '#666', marginTop: 2 },
  datenZeile: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  datenLabel: { width: 150, fontSize: 12, color: '#888' },
  datenWert: { flex: 1, fontSize: 13, color: '#222', fontWeight: '500' },
});
