import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  Switch,
  Alert,
  StyleSheet,
  Platform,
} from 'react-native';
import { COLORS } from '../../../app/constants/colors';
import { ROLLEN } from '../../../app/constants/data';

interface MeinBereichScreenProps {
  currentUser: any;
  handleLogout: () => void;
  meinFoto: string | null;
  istAdmin: boolean;
  meinDienstplan: any[];
  pushSettings: {
    nachrichten: boolean;
    vitalwerte: boolean;
    medikamente: boolean;
    dienstplan: boolean;
  };
  onPushSetting: (key: string, value: boolean) => void;
  biometrie: boolean;
  onBiometrie: (value: boolean) => void;
  onPasswortAendern: () => void;
  onDatenExport: () => void;
  onFeedback: () => void;
}

type ProfilTab = 'profil' | 'dienstplan' | 'einstellungen' | 'info';

export function MeinBereichScreen({
  currentUser,
  handleLogout,
  meinFoto,
  istAdmin,
  meinDienstplan,
  pushSettings,
  onPushSetting,
  biometrie,
  onBiometrie,
  onPasswortAendern,
  onDatenExport,
  onFeedback,
}: MeinBereichScreenProps) {
  const [profilTab, setProfilTab] = useState<ProfilTab>('profil');

  const rolleInfo = ROLLEN[currentUser?.rolle];

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { backgroundColor: rolleInfo?.farbe || COLORS.primary }]}>
        <Text style={s.headerTitel}>👤 Mein Bereich</Text>
        {istAdmin && (
          <View style={s.adminBadge}>
            <Text style={s.adminBadgeText}>PDL</Text>
          </View>
        )}
      </View>

      {/* Profil Hero */}
      <View style={[s.profilHero, { backgroundColor: rolleInfo?.farbe || COLORS.primary }]}>
        {meinFoto ? (
          <Image source={{ uri: meinFoto }} style={s.profilFoto} />
        ) : (
          <View style={[s.profilFoto, { backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center' }]}>
            <Text style={{ color: COLORS.white, fontSize: 32, fontWeight: 'bold' }}>{currentUser?.kuerzel}</Text>
          </View>
        )}
        <Text style={s.profilName}>{currentUser?.name}</Text>
        <Text style={s.profilRolle}>{rolleInfo?.label}</Text>
        <Text style={s.profilEmail}>{currentUser?.email}</Text>
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabRow}>
        {[
          { key: 'profil' as ProfilTab, label: '👤 Profil' },
          { key: 'dienstplan' as ProfilTab, label: '📅 Dienstplan' },
          { key: 'einstellungen' as ProfilTab, label: '⚙️ Einstellungen' },
          { key: 'info' as ProfilTab, label: 'ℹ️ Info' },
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[s.tab, profilTab === tab.key && s.tabAktiv]}
            onPress={() => setProfilTab(tab.key)}
          >
            <Text style={[s.tabText, profilTab === tab.key && s.tabTextAktiv]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={s.scroll}>
        {/* === Profil === */}
        {profilTab === 'profil' && (
          <>
            <View style={s.card}>
              <Text style={s.cardTitel}>📋 Meine Daten</Text>
              {[
                { label: 'Name', wert: currentUser?.name },
                { label: 'E-Mail', wert: currentUser?.email },
                { label: 'Rolle', wert: rolleInfo?.label },
                { label: 'Kürzel', wert: currentUser?.kuerzel },
              ].map((r, i) => (
                <View key={i} style={s.datenZeile}>
                  <Text style={s.datenLabel}>{r.label}:</Text>
                  <Text style={s.datenWert}>{r.wert}</Text>
                </View>
              ))}
            </View>

            <View style={s.card}>
              <Text style={s.cardTitel}>🔐 Sicherheit</Text>
              <TouchableOpacity style={s.aktionZeile} onPress={onPasswortAendern}>
                <Text style={{ fontSize: 18, marginRight: 10 }}>🔑</Text>
                <Text style={s.aktionText}>PIN ändern</Text>
                <Text style={{ color: '#bbb', fontSize: 18 }}>›</Text>
              </TouchableOpacity>
              <View style={s.settingZeile}>
                <Text style={{ fontSize: 18, marginRight: 10 }}>👆</Text>
                <Text style={s.settingLabel}>Biometrische Anmeldung</Text>
                <Switch value={biometrie} onValueChange={onBiometrie} trackColor={{ false: '#e0e0e0', true: COLORS.primary }} thumbColor={COLORS.white} />
              </View>
            </View>

            <View style={s.card}>
              <Text style={s.cardTitel}>📊 Meine Statistik</Text>
              <View style={s.statsGrid}>
                <View style={[s.statBox, { backgroundColor: COLORS.primaryLight }]}>
                  <Text style={[s.statZahl, { color: COLORS.primary }]}>{meinDienstplan.length}</Text>
                  <Text style={s.statLabel}>Schichten</Text>
                </View>
                <View style={[s.statBox, { backgroundColor: COLORS.successLight }]}>
                  <Text style={[s.statZahl, { color: COLORS.success }]}>0</Text>
                  <Text style={s.statLabel}>Urlaubstage</Text>
                </View>
              </View>
            </View>
          </>
        )}

        {/* === Dienstplan === */}
        {profilTab === 'dienstplan' && (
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
          </>
        )}

        {/* === Einstellungen === */}
        {profilTab === 'einstellungen' && (
          <>
            <View style={s.card}>
              <Text style={s.cardTitel}>🔔 Push-Benachrichtigungen</Text>
              {[
                { key: 'nachrichten', label: 'Nachrichten', icon: '💬' },
                { key: 'vitalwerte', label: 'Kritische Vitalwerte', icon: '💉' },
                { key: 'medikamente', label: 'Medikamenten-Erinnerung', icon: '💊' },
                { key: 'dienstplan', label: 'Dienstplan-Änderungen', icon: '📅' },
              ].map((item, i) => (
                <View key={i} style={s.settingZeile}>
                  <Text style={{ fontSize: 16, marginRight: 8 }}>{item.icon}</Text>
                  <Text style={s.settingLabel}>{item.label}</Text>
                  <Switch
                    value={(pushSettings as any)[item.key]}
                    onValueChange={(v) => onPushSetting(item.key, v)}
                    trackColor={{ false: '#e0e0e0', true: COLORS.primary }}
                    thumbColor={COLORS.white}
                  />
                </View>
              ))}
            </View>

            <View style={s.card}>
              <Text style={s.cardTitel}>📊 Daten</Text>
              <TouchableOpacity style={s.aktionZeile} onPress={onDatenExport}>
                <Text style={{ fontSize: 18, marginRight: 10 }}>📥</Text>
                <Text style={s.aktionText}>Meine Daten exportieren</Text>
                <Text style={{ color: '#bbb', fontSize: 18 }}>›</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* === Info === */}
        {profilTab === 'info' && (
          <>
            <View style={s.card}>
              <Text style={s.cardTitel}>ℹ️ App-Information</Text>
              {[
                { label: 'App', wert: 'Synviva Mobil' },
                { label: 'Version', wert: 'APK v12' },
                { label: 'Paket', wert: 'com.synviva.mobil' },
                { label: 'Backend', wert: 'Firebase (europe-west3)' },
                { label: 'Plattform', wert: Platform.OS === 'ios' ? 'iOS' : 'Android' },
              ].map((r, i) => (
                <View key={i} style={s.datenZeile}>
                  <Text style={s.datenLabel}>{r.label}:</Text>
                  <Text style={s.datenWert}>{r.wert}</Text>
                </View>
              ))}
            </View>

            <View style={s.card}>
              <Text style={s.cardTitel}>📜 Compliance</Text>
              <Text style={s.complianceText}>
                Diese App erfüllt die Anforderungen nach § 75 SGB XI für die ambulante Pflegedokumentation.
                Alle Daten werden DSGVO-konform in der EU (europe-west3) gespeichert.
              </Text>
            </View>

            <TouchableOpacity style={[s.btn, { backgroundColor: COLORS.primary, margin: 12, marginBottom: 6 }]} onPress={onFeedback}>
              <Text style={s.btnText}>💬 Feedback senden</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Abmelden */}
        <TouchableOpacity style={[s.btn, { backgroundColor: COLORS.warning, margin: 12, marginBottom: 30 }]} onPress={handleLogout}>
          <Text style={s.btnText}>🚪 Abmelden</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { paddingTop: Platform.OS === 'ios' ? 48 : 40, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitel: { fontSize: 20, fontWeight: 'bold', color: COLORS.white },
  adminBadge: { backgroundColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  adminBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: 'bold' },
  profilHero: { padding: 24, alignItems: 'center' },
  profilFoto: { width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)', marginBottom: 12 },
  profilName: { fontSize: 22, fontWeight: 'bold', color: COLORS.white },
  profilRolle: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 3 },
  profilEmail: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  tabRow: { backgroundColor: COLORS.white, borderBottomWidth: 0.5, borderBottomColor: '#e0e0e0', maxHeight: 48 },
  tab: { paddingHorizontal: 14, paddingVertical: 13 },
  tabAktiv: { borderBottomWidth: 3, borderBottomColor: COLORS.primary },
  tabText: { fontSize: 12, color: '#999' },
  tabTextAktiv: { color: COLORS.primary, fontWeight: 'bold' },
  scroll: { flex: 1 },
  card: { backgroundColor: COLORS.white, margin: 12, marginTop: 0, marginBottom: 10, padding: 15, borderRadius: 14, elevation: 2 },
  cardTitel: { fontSize: 15, fontWeight: 'bold', color: COLORS.primary, marginBottom: 12 },
  datenZeile: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  datenLabel: { width: 100, fontSize: 12, color: '#888' },
  datenWert: { flex: 1, fontSize: 13, color: '#222', fontWeight: '500' },
  settingZeile: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  settingLabel: { flex: 1, fontSize: 14, color: '#222', fontWeight: '500' },
  aktionZeile: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  aktionText: { flex: 1, fontSize: 14, color: '#222' },
  statsGrid: { flexDirection: 'row', gap: 10 },
  statBox: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center' },
  statZahl: { fontSize: 24, fontWeight: 'bold' },
  statLabel: { fontSize: 11, color: '#666', marginTop: 4 },
  hinweis: { flexDirection: 'row', alignItems: 'center', margin: 12, padding: 12, borderRadius: 10 },
  hinweisText: { flex: 1, fontSize: 13, color: COLORS.primary },
  dienstplanDatum: { backgroundColor: COLORS.primary, padding: 12, borderRadius: 12, alignItems: 'center', minWidth: 60 },
  complianceText: { fontSize: 12, color: '#555', lineHeight: 18 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 12 },
  btnText: { color: COLORS.white, fontSize: 14, fontWeight: 'bold' },
});
