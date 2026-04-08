import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  Image, Alert, Switch, RefreshControl, StyleSheet, Platform, Modal,
} from 'react-native';
import { COLORS } from '../../../app/constants/colors';
import { ROLLEN, NACHRICHTEN } from '../../../app/constants/data';
import PatientDetailScreen from '../../pflege/screens/PatientDetailScreen';
import { VitalwerteModal } from '../../../shared/modals/VitalwerteModal';

import { QrScannerScreen } from '../../qr/screens/QrScannerScreen';
import { QrGeneratorModal } from '../../qr/modals/QrGeneratorModal';
import firestore from '@react-native-firebase/firestore';

interface DashboardScreenProps {
  currentUser: any;
  istAdmin: boolean;
  meinFoto: string | null;
  mitarbeiter: any[];
  patienten: any[];
  handleLogout: () => void;
  refreshing: boolean;
  aktiverBereich: string;
  setAktiverBereich: (b: string) => void;
  aktiveTab: string;
  setAktiveTab: (t: string) => void;
  setShowSOS: (v: boolean) => void;
  setShowKI: (v: boolean) => void;
  showFAB: boolean;
  setShowFAB: (v: boolean) => void;
  setShowLeistung: (v: boolean) => void;
  einsaetze: any[];
  leistungen: any[];
  pushSettings: any;
  setPushSettings: (fn: any) => void;
  biometrie: boolean;
  setBiometrie: (v: boolean) => void;
  meinDienstplan: any[];
  offeneEinsaetze: number;
  ungelesene: number;
  offeneLeistungen: number;
  warnungen: { patient: string; warnung: string }[];
  handleLeistungQuittieren: (id: string) => void;
  handleEinsatzStarten: (id: string) => void;
  onRefresh: () => void;
}

export function DashboardScreen({
  currentUser, istAdmin, meinFoto, mitarbeiter, patienten, handleLogout,
  refreshing, aktiverBereich, setAktiverBereich, aktiveTab, setAktiveTab,
  setShowSOS, setShowKI, showFAB, setShowFAB, setShowLeistung,
  einsaetze, leistungen, pushSettings, setPushSettings, biometrie, setBiometrie,
  meinDienstplan, offeneEinsaetze, ungelesene, offeneLeistungen, warnungen,
  handleLeistungQuittieren, handleEinsatzStarten, onRefresh,
}: DashboardScreenProps) {
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [showVitalwerte, setShowVitalwerte] = useState(false);
  const [showBZ, setShowBZ] = useState(false);
  const [showMedikamente, setShowMedikamente] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [showQrGenerator, setShowQrGenerator] = useState(false);

  const handleSeedSchema = async () => {
    try {
      await firestore().collection('insulin_schemata').add({
        patientId: 'NZNjaycHlQ8i8kYFZLNk',
        patientName: 'Hans Weber',
        insulinName: 'Novorapid',
        arzt: 'Dr. M\u00fcller',
        version: '1.0.0',
        aktiv: true,
        status: 'aktiv',
        gueltigAb: '5.4.2026',
        glukoseziel: { untere_grenze: 80, obere_grenze: 160, zielmittelwert: 120 },
        ampelschwellen: { modus: 'absolut', gelb_untergrenze: 70, gelb_obergrenze: 180, rot_untergrenze: 60, rot_obergrenze: 250 },
        hypoglykaemie_schwellen: { orange: 75, rot: 60, dunkelrot: 40 },
        metadata: { version: '1.0.0', ersteller: 'Dr. M\u00fcller', beschreibung: 'Schema f\u00fcr Hans Weber', ist_fallback: false },
        governance: { vier_augen_pflicht: true, insulin_schrittgroesse: 0.5 },
        basalinsulin: [{ zeitpunkt: '22:00', einheiten: 10, praeparat: 'Lantus' }],
        bolusinsulin: [
          { bz_von: 0, bz_bis: 150, einheiten: 0 },
          { bz_von: 150, bz_bis: 200, einheiten: 2 },
          { bz_von: 200, bz_bis: 250, einheiten: 4 },
          { bz_von: 250, bz_bis: 999, einheiten: 0, arzt_kontakt: true },
        ],
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      });
      Alert.alert('\u2705', 'Insulin-Schema f\u00fcr Hans Weber angelegt!');
    } catch (e: any) {
      Alert.alert('Fehler', e.message);
    }
  };

  if (selectedPatient) {
    return (
      <PatientDetailScreen
        patient={selectedPatient}
        currentUser={currentUser}
        leistungen={leistungen.filter((l: any) => l.patientId === selectedPatient.id)}
        onClose={() => setSelectedPatient(null)}
      />
    );
  }

  const TOP_NAV = [
    { id: 'pflege', label: 'Dashboard', icon: '\ud83c\udfe5' },
    { id: 'einsaetze', label: 'Eins\u00e4tze', icon: '\ud83d\ude99', badge: offeneEinsaetze },
    { id: 'kommunikation', label: 'Chat', icon: '\ud83d\udcac', badge: ungelesene },
    { id: 'organisation', label: 'Organisation', icon: '\ud83d\udccb' },
    { id: 'system', label: 'Mein Bereich', icon: '\ud83d\udc64' },
  ].filter(item => ROLLEN[currentUser?.rolle]?.bereiche.includes(item.id));

  return (
    <View style={s.container}>

      {/* HEADER */}
      <View style={s.headerBereich}>
        <View style={s.headerTop}>
          <TouchableOpacity
            onPress={() => Alert.alert('Abmelden', 'M\u00f6chten Sie sich wirklich abmelden?', [
              { text: 'Abbrechen', style: 'cancel' },
              { text: 'Abmelden', style: 'destructive', onPress: handleLogout },
            ])}
            style={s.synvivaBtn}>
            <Text style={s.synvivaTitel}>SYNVIVA</Text>
          </TouchableOpacity>
        </View>

        {/* Obere Navigation */}
        <View style={s.topNav}>
          {TOP_NAV.map(item => (
            <TouchableOpacity
              key={item.id}
              style={[s.topNavItem, aktiverBereich === item.id && s.topNavItemAktiv]}
              onPress={() => { setAktiverBereich(item.id); setAktiveTab('dashboard'); setShowFAB(false); }}>
              <View style={{ position: 'relative' }}>
                <Text style={s.topNavIcon}>{item.icon}</Text>
                {(item as any).badge > 0 && (
                  <View style={s.navBadge}>
                    <Text style={s.navBadgeText}>{(item as any).badge}</Text>
                  </View>
                )}
              </View>
              <Text style={[s.topNavText, aktiverBereich === item.id && s.topNavTextAktiv]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Online Banner */}
      <View style={[s.onlineBanner, { backgroundColor: COLORS.success }]}>
        <Text style={s.onlineBannerText}>\ud83d\udfe2 Online \u00b7 Firebase \u00b7 {mitarbeiter.length} MA \u00b7 {patienten.length} Patienten</Text>
      </View>

      {/* Content */}
      <View style={{ flex: 1 }}>
        <ScrollView style={s.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>

          {aktiverBereich === 'pflege' && (
            <>
              <View style={s.subTabBar}>
                {[
                  { id: 'dashboard', label: 'Dashboard', icon: '\ud83c\udfe5' },
                  { id: 'dienstplan', label: 'Dienstplan', icon: '\ud83d\udcc5' },
                  { id: 'leistungen', label: 'Leistungen', icon: '\ud83d\udccb' },
                ].map(tab => (
                  <TouchableOpacity key={tab.id} style={[s.subTab, aktiveTab === tab.id && s.subTabAktiv]}
                    onPress={() => setAktiveTab(tab.id)}>
                    <Text style={{ fontSize: 12 }}>{tab.icon}</Text>
                    <Text style={[s.subTabText, aktiveTab === tab.id && s.subTabTextAktiv]}>{tab.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {aktiveTab === 'dashboard' && (
                <>
                  <View style={[s.dashHero, { backgroundColor: COLORS.primary }]}>
                    <View style={s.dashHeroTop}>
                      {meinFoto
                        ? <Image source={{ uri: meinFoto }} style={s.dashFoto} />
                        : <View style={[s.dashFoto, { backgroundColor: ROLLEN[currentUser?.rolle]?.farbe, justifyContent: 'center', alignItems: 'center' }]}>
                            <Text style={{ color: COLORS.white, fontWeight: 'bold', fontSize: 16 }}>{currentUser?.kuerzel}</Text>
                          </View>
                      }
                      <View style={{ flex: 1 }}>
                        <Text style={s.dashGreeting}>Guten Tag, {currentUser?.name?.split(' ')[0]}! \ud83d\udc4b</Text>
                        <Text style={s.dashSub}>{ROLLEN[currentUser?.rolle]?.label}</Text>
                      </View>
                      <TouchableOpacity onPress={() => setShowKI(true)} style={s.kiBtn}>
                        <Text style={{ fontSize: 18 }}>\u2764\ufe0f</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={s.dashStats}>
                      <TouchableOpacity style={s.dashStat} onPress={() => setAktiverBereich('einsaetze')}>
                        <Text style={s.dashStatZahl}>{offeneEinsaetze}</Text>
                        <Text style={s.dashStatLabel}>Eins\u00e4tze</Text>
                      </TouchableOpacity>
                      <View style={s.dashDivider} />
                      <TouchableOpacity style={s.dashStat} onPress={() => setShowLeistung(true)}>
                        <Text style={[s.dashStatZahl, { color: offeneLeistungen > 0 ? '#ffcccc' : '#90e0c9' }]}>{offeneLeistungen}</Text>
                        <Text style={s.dashStatLabel}>Leistungen</Text>
                      </TouchableOpacity>
                      <View style={s.dashDivider} />
                      <TouchableOpacity style={s.dashStat} onPress={() => setAktiverBereich('kommunikation')}>
                        <Text style={[s.dashStatZahl, { color: ungelesene > 0 ? '#ffcccc' : '#90e0c9' }]}>{ungelesene}</Text>
                        <Text style={s.dashStatLabel}>Nachrichten</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {warnungen.length > 0 && (
                    <TouchableOpacity style={s.warnBlock} onPress={() => setShowKI(true)}>
                      <Text style={s.warnBlockTitel}>\ud83d\udd25 KI-Warnungen</Text>
                      {warnungen.map((w, i) => (
                        <View key={i} style={s.warnZeile}>
                          <Text style={{ fontSize: 14, color: COLORS.black }}>\u26a0\ufe0f <Text style={{ fontWeight: 'bold' }}>{w.patient}:</Text> {w.warnung}</Text>
                        </View>
                      ))}
                    </TouchableOpacity>
                  )}

                  <Text style={s.sektionTitel}>\ud83d\udc65 Meine Patienten</Text>
                  {patienten.map((p, i) => (
                    <TouchableOpacity key={i} style={[s.patientKarte, (p.warnungen || []).length > 0 && { borderLeftWidth: 4, borderLeftColor: COLORS.warning }]}
                      onPress={() => setSelectedPatient(p)}>
                      <Image source={{ uri: p.foto }} style={s.patientFoto} />
                      <View style={{ flex: 1 }}>
                        <Text style={s.patientName}>{p.name}</Text>
                        <Text style={s.patientSub}>PG {p.pflegegrad} \u00b7 {p.kk}</Text>
                        {p.naechsterEinsatz && <Text style={[s.patientSub, { color: COLORS.primary, fontWeight: '500' }]}>\u23f0 {p.naechsterEinsatz} Uhr</Text>}
                      </View>
                      <View style={{ alignItems: 'center', gap: 4 }}>
                        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: p.status === 'aktiv' ? COLORS.success : COLORS.grayDark }} />
                        <Text style={{ color: '#bbb', fontSize: 18 }}>\u276f</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </>
              )}

              {aktiveTab === 'dienstplan' && (
                <>
                  <View style={[s.hinweis, { backgroundColor: COLORS.primaryLight }]}>
                    <Text style={s.hinweisText}>\ud83d\udcc5 Dein pers\u00f6nlicher Dienstplan</Text>
                  </View>
                  {meinDienstplan.length === 0
                    ? <View style={s.card}><Text style={{ color: COLORS.grayDark, textAlign: 'center' }}>Kein Dienstplan verf\u00fcgbar</Text></View>
                    : meinDienstplan.map((d, i) => (
                      <View key={i} style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                        <View style={{ backgroundColor: COLORS.primary, padding: 12, borderRadius: 12, alignItems: 'center', minWidth: 60 }}>
                          <Text style={{ color: COLORS.white, fontSize: 11 }}>{d.datum}</Text>
                          <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold', marginTop: 2 }}>{d.von}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#222' }}>{d.dienst}</Text>
                          <Text style={{ fontSize: 13, color: '#666', marginTop: 2 }}>{d.von} \u2013 {d.bis} Uhr</Text>
                        </View>
                      </View>
                    ))
                  }
                </>
              )}

              {aktiveTab === 'leistungen' && (
                <>
                  <View style={[s.hinweis, { backgroundColor: COLORS.successLight }]}>
                    <Text style={[s.hinweisText, { color: COLORS.success }]}>\ud83d\udccb {leistungen.filter((l: any) => l.status === 'erledigt').length} von {leistungen.length} erbracht</Text>
                  </View>
                  {leistungen.map((l: any, i: number) => (
                    <View key={i} style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#222' }}>{l.name}</Text>
                        <Text style={{ fontSize: 12, color: '#666', marginTop: 2 }}>{l.patient}</Text>
                        <View style={{ backgroundColor: COLORS.primaryLight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, alignSelf: 'flex-start', marginTop: 4 }}>
                          <Text style={{ fontSize: 10, color: COLORS.primary, fontWeight: 'bold' }}>{l.code}</Text>
                        </View>
                      </View>
                      {l.status === 'erledigt'
                        ? <View style={{ backgroundColor: COLORS.successLight, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}>
                            <Text style={{ color: COLORS.success, fontWeight: 'bold', fontSize: 12 }}>\u2705 Erbracht</Text>
                          </View>
                        : <TouchableOpacity style={{ backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}
                            onPress={() => handleLeistungQuittieren(l.id)}>
                            <Text style={{ color: COLORS.white, fontWeight: 'bold', fontSize: 12 }}>Quittieren</Text>
                          </TouchableOpacity>
                      }
                    </View>
                  ))}
                </>
              )}
            </>
          )}

          {aktiverBereich === 'einsaetze' && (
            <>
              <View style={[s.hinweis, { backgroundColor: COLORS.primaryLight }]}>
                <Text style={s.hinweisText}>\ud83d\ude99 Heute: {einsaetze.length} Eins\u00e4tze \u00b7 {offeneEinsaetze} offen</Text>
              </View>
              {einsaetze.map((e, i) => (
                <View key={i} style={[s.einsatzKarte, { borderLeftColor: e.status === 'erledigt' ? COLORS.success : COLORS.primary }]}>
                  <View style={s.einsatzZeit}>
                    <Text style={s.einsatzVon}>{e.von}</Text>
                    <Text style={s.einsatzBis}>{e.bis}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.einsatzPatient}>{e.patient}</Text>
                    <Text style={s.einsatzAdresse}>{e.adresse}</Text>
                  </View>
                  {e.status === 'erledigt'
                    ? <Text style={{ fontSize: 28, color: COLORS.success }}>\u2705</Text>
                    : <TouchableOpacity style={s.startBtn} onPress={() => handleEinsatzStarten(e.id)}>
                        <Text style={s.startBtnText}>Start</Text>
                      </TouchableOpacity>
                  }
                </View>
              ))}
            </>
          )}

          {aktiverBereich === 'kommunikation' && (
            <>
              <TouchableOpacity style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]} onPress={() => setShowKI(true)}>
                <View style={[s.orgIcon, { backgroundColor: COLORS.purple }]}>
                  <Text style={{ fontSize: 24 }}>\ud83e\udd16</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardTitel}>KI-Assistent</Text>
                </View>
                <Text style={{ color: '#bbb', fontSize: 18 }}>\u276f</Text>
              </TouchableOpacity>
              {NACHRICHTEN.map((n, i) => (
                <TouchableOpacity key={i} style={[s.nachrichtKarte, n.ungelesen && { borderLeftWidth: 4, borderLeftColor: COLORS.primary }]}
                  onPress={() => Alert.alert(n.von, n.text)}>
                  <View style={[s.nachrichtAvatar, { backgroundColor: n.typ === 'warnung' ? COLORS.danger : n.typ === 'arzt' ? COLORS.success : COLORS.primary }]}>
                    <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>{n.von[0]}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#222' }}>{n.von}</Text>
                    <Text style={{ fontSize: 13, color: '#555', marginTop: 2 }} numberOfLines={2}>{n.text}</Text>
                  </View>
                  {n.ungelesen && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.danger, marginTop: 4 }} />}
                </TouchableOpacity>
              ))}
            </>
          )}

          {aktiverBereich === 'organisation' && (
            <>
              <View style={{ flexDirection: 'row', gap: 8, margin: 12, marginBottom: 8 }}>
                <TouchableOpacity onPress={() => setShowLeistung(true)} style={[s.schnellBtn, { backgroundColor: COLORS.primary }]}>
                  <Text style={{ fontSize: 16 }}>\ud83d\udccb</Text>
                  <Text style={{ color: COLORS.white, fontSize: 11, fontWeight: 'bold' }}>{offeneLeistungen} Leistungen</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowKI(true)} style={[s.schnellBtn, { backgroundColor: COLORS.purple }]}>
                  <Text style={{ fontSize: 16 }}>\u2764\ufe0f</Text>
                  <Text style={{ color: COLORS.white, fontSize: 11, fontWeight: 'bold' }}>KI-Assistent</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowSOS(true)} style={[s.schnellBtn, { backgroundColor: COLORS.danger }]}>
                  <Text style={{ fontSize: 16 }}>\ud83d\udea8</Text>
                  <Text style={{ color: COLORS.white, fontSize: 11, fontWeight: 'bold' }}>SOS</Text>
                </TouchableOpacity>
              </View>

              {[
                { titel: 'Dienstplan', farbe: COLORS.primary, aktion: () => { setAktiverBereich('pflege'); setAktiveTab('dienstplan'); } },
                { titel: 'Mitarbeiter', farbe: COLORS.purple, aktion: () => Alert.alert('Mitarbeiter') },
                { titel: 'Berichte', farbe: COLORS.success, aktion: () => Alert.alert('Berichte') },
                { titel: 'Leistungsnachweise', farbe: COLORS.primary, aktion: () => setShowLeistung(true) },
                ...(istAdmin ? [{ titel: 'QR-Codes', farbe: COLORS.primary, aktion: () => setShowQrGenerator(true) }] : []),
              ].map((item, i) => (
                <TouchableOpacity key={i} style={s.orgKarte} onPress={item.aktion}>
                  <View style={[s.orgIcon, { backgroundColor: item.farbe + '20' }]}>
                    <Text style={{ fontSize: 28 }}>{item.titel.split(' ')[0]}</Text>
                  </View>
                  <Text style={s.orgTitel}>{item.titel}</Text>
                  <Text style={{ color: '#bbb', fontSize: 18 }}>\u276f</Text>
                </TouchableOpacity>
              ))}
            </>
          )}

          {aktiverBereich === 'system' && (
            <>
              <View style={[s.profilHero, { backgroundColor: ROLLEN[currentUser?.rolle]?.farbe }]}>
                {meinFoto
                  ? <Image source={{ uri: meinFoto }} style={s.profilFoto} />
                  : <View style={[s.profilFoto, { backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center' }]}>
                      <Text style={{ color: COLORS.white, fontSize: 32, fontWeight: 'bold' }}>{currentUser?.kuerzel}</Text>
                    </View>
                }
                <Text style={s.profilName}>{currentUser?.name}</Text>
                <Text style={s.profilRolle}>{ROLLEN[currentUser?.rolle]?.label}</Text>
              </View>
              <View style={s.card}>
                {[
                  { label: 'E-Mail', wert: currentUser?.email },
                  { label: 'Rolle', wert: ROLLEN[currentUser?.rolle]?.label },
                  { label: 'K\u00fcrzel', wert: currentUser?.kuerzel },
                ].map((r, i) => (
                  <View key={i} style={s.datenZeile}>
                    <Text style={s.datenLabel}>{r.label}:</Text>
                    <Text style={s.datenWert}>{r.wert}</Text>
                  </View>
                ))}
                <View style={[s.card, { marginTop: 12 }]}>
                  <Text style={s.cardTitel}>\u2699\ufe0f Einstellungen</Text>
                  {[
                    { label: 'Push: Nachrichten', state: pushSettings.nachrichten, setter: (v: boolean) => setPushSettings((p: any) => ({ ...p, nachrichten: v })) },
                    { label: 'Push: Vitalwerte', state: pushSettings.vitalwerte, setter: (v: boolean) => setPushSettings((p: any) => ({ ...p, vitalwerte: v })) },
                    { label: 'Biometrische Anmeldung', state: biometrie, setter: setBiometrie },
                  ].map((item, i) => (
                    <View key={i} style={s.settingZeile}>
                      <Text style={s.settingLabel}>{item.label}</Text>
                      <Switch value={item.state} onValueChange={item.setter} trackColor={{ false: '#e0e0e0', true: COLORS.primary }} thumbColor={COLORS.white} />
                    </View>
                  ))}
                </View>
                {istAdmin && (
                  <TouchableOpacity
                    style={[s.btn, { backgroundColor: COLORS.primary, marginTop: 12 }]}
                    onPress={handleSeedSchema}>
                    <Text style={s.btnText}>\ud83e\ude78 Test-Schema Hans Weber</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[s.btn, { backgroundColor: COLORS.warning, marginTop: 12 }]}
                  onPress={() => Alert.alert('Abmelden', 'M\u00f6chten Sie sich wirklich abmelden?', [
                    { text: 'Abbrechen', style: 'cancel' },
                    { text: 'Abmelden', style: 'destructive', onPress: handleLogout },
                  ])}>
                  <Text style={s.btnText}>\ud83d\udeaa Abmelden</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </View>

      {/* FAB Menu */}
      {showFAB && (
        <View style={s.fabMenu}>
          {[
            { icon: 'QR', label: 'QR-Scan', farbe: COLORS.primary },
            { icon: 'Medikamente', label: 'Medikamente', farbe: COLORS.primary },
            { icon: 'Vitalwerte', label: 'Vitalwerte', farbe: COLORS.danger },
            { icon: 'BZ', label: 'Blutzucker', farbe: COLORS.warning },
            { icon: 'Leistung', label: 'Leistung', farbe: COLORS.purple },
          ].map((item, i) => (
            <TouchableOpacity key={i} style={[s.fabMenuItem, { backgroundColor: item.farbe }]}
              onPress={() => {
                setShowFAB(false);
                if (item.label === 'Leistung') setShowLeistung(true);
                else if (item.label === 'Vitalwerte') setShowVitalwerte(true);
                else if (item.label === 'Blutzucker') setShowBZ(true);
                else if (item.label === 'Medikamente') setShowMedikamente(true);
                else if (item.label === 'QR-Scan') setShowQR(true);
              }}>
              <Text style={{ fontSize: 18 }}>{item.icon}</Text>
              <Text style={s.fabMenuText}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <VitalwerteModal
        sichtbar={showVitalwerte}
        onSchliessen={() => setShowVitalwerte(false)}
        onGespeichert={() => {}}
        patientId={selectedPatient?.id || ''}
        patientName={selectedPatient?.name || ''}
        mitarbeiterEmail={currentUser?.email || ''}
      />

      

      <Modal visible={showMedikamente} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: COLORS.black }}>Medikamente</Text>
              <TouchableOpacity onPress={() => setShowMedikamente(false)}>
                <Text style={{ fontSize: 18, color: COLORS.grayDark, fontWeight: 'bold' }}>X</Text>
              </TouchableOpacity>
            </View>
            {selectedPatient ? (
              <ScrollView>
                <Text style={{ fontSize: 13, color: COLORS.grayDark, marginBottom: 12 }}>Patient: {selectedPatient.name}</Text>
                {(selectedPatient.medikamente || []).length === 0 ? (
                  <View style={{ padding: 24, alignItems: 'center', backgroundColor: '#f8f9fa', borderRadius: 12 }}>
                    <Text style={{ color: '#aaa', fontSize: 14 }}>Keine Medikamente hinterlegt</Text>
                  </View>
                ) : (
                  (selectedPatient.medikamente || []).map((m: any, i: number) => (
                    <View key={i} style={{ backgroundColor: '#f8f9fa', borderRadius: 12, padding: 14, marginBottom: 8, borderLeftWidth: 4, borderLeftColor: COLORS.primary }}>
                      <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#222' }}>{m.name}</Text>
                      <Text style={{ fontSize: 13, color: '#666', marginTop: 4 }}>{m.dosierung} {m.einheit} — {m.zeitpunkt}</Text>
                      {m.hinweis ? <Text style={{ fontSize: 12, color: COLORS.warning, marginTop: 4 }}>{m.hinweis}</Text> : null}
                    </View>
                  ))
                )}
              </ScrollView>
            ) : (
              <View style={{ padding: 24, alignItems: 'center', backgroundColor: '#f8f9fa', borderRadius: 12 }}>
                <Text style={{ color: '#aaa', fontSize: 14 }}>Bitte zuerst einen Patienten oeffnen</Text>
                <Text style={{ color: '#bbb', fontSize: 12, marginTop: 4 }}>Patient antippen, dann Medikamente aufrufen</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <QrGeneratorModal
        sichtbar={showQrGenerator}
        onSchliessen={() => setShowQrGenerator(false)}
        patienten={patienten}
        istAdmin={istAdmin}
        currentUser={currentUser}
      />

      {showQR && (
        <Modal visible={showQR} animationType="slide">
          <QrScannerScreen
            currentUser={currentUser}
            onClose={() => setShowQR(false)}
          />
        </Modal>
      )}

      <TouchableOpacity style={s.fab} onPress={() => setShowFAB(!showFAB)}>
        <Text style={{ fontSize: 22, color: COLORS.white }}>{showFAB ? '\u2716' : '+'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  headerBereich: { backgroundColor: COLORS.primary },
  headerTop: {
    paddingTop: Platform.OS === 'ios' ? 48 : 40,
    paddingBottom: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  synvivaBtn: { padding: 4 },
  synvivaTitel: { fontSize: 20, fontWeight: 'bold', color: COLORS.white, letterSpacing: 1 },
  headerBtn: { padding: 6 },
  topNav: { flexDirection: 'row', paddingHorizontal: 4, paddingBottom: 4 },
  topNavItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  topNavItemAktiv: { borderBottomColor: COLORS.white },
  topNavIcon: { fontSize: 20 },
  topNavText: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  topNavTextAktiv: { color: COLORS.white, fontWeight: 'bold' },
  navBadge: { position: 'absolute', top: -4, right: -8, backgroundColor: COLORS.danger, width: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  navBadgeText: { color: COLORS.white, fontSize: 9, fontWeight: 'bold' },
  onlineBanner: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4 },
  onlineBannerText: { color: COLORS.white, fontSize: 11 },
  subTabBar: { flexDirection: 'row', backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  subTab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  subTabAktiv: { borderBottomColor: COLORS.primary },
  subTabText: { fontSize: 12, color: COLORS.grayDark },
  subTabTextAktiv: { color: COLORS.primary, fontWeight: 'bold' },
  scroll: { flex: 1 },
  dashHero: { padding: 16 },
  dashHeroTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  dashFoto: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)' },
  dashGreeting: { fontSize: 17, fontWeight: 'bold', color: COLORS.white },
  dashSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  kiBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10 },
  dashStats: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: 12 },
  dashStat: { flex: 1, alignItems: 'center' },
  dashStatZahl: { fontSize: 24, fontWeight: 'bold', color: COLORS.white },
  dashStatLabel: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  dashDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.3)' },
  warnBlock: { backgroundColor: '#fff5f5', margin: 12, borderRadius: 12, padding: 12, borderLeftWidth: 4, borderLeftColor: COLORS.danger },
  warnBlockTitel: { fontSize: 13, fontWeight: 'bold', color: COLORS.danger, marginBottom: 8 },
  warnZeile: { marginBottom: 4 },
  sektionTitel: { fontSize: 14, fontWeight: 'bold', color: '#555', margin: 12, marginBottom: 6 },
  patientKarte: { backgroundColor: COLORS.white, margin: 12, marginBottom: 0, marginTop: 6, borderRadius: 14, padding: 14, elevation: 2, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  patientFoto: { width: 56, height: 56, borderRadius: 28 },
  patientName: { fontSize: 15, fontWeight: 'bold', color: '#222' },
  patientSub: { fontSize: 12, color: '#666', marginTop: 2 },
  card: { backgroundColor: COLORS.white, margin: 12, marginTop: 0, marginBottom: 10, padding: 15, borderRadius: 14, elevation: 2 },
  cardTitel: { fontSize: 15, fontWeight: 'bold', color: COLORS.primary, marginBottom: 12 },
  datenZeile: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  datenLabel: { width: 130, fontSize: 12, color: '#888' },
  datenWert: { flex: 1, fontSize: 13, color: '#222', fontWeight: '500' },
  hinweis: { flexDirection: 'row', alignItems: 'center', margin: 12, padding: 12, borderRadius: 10 },
  hinweisText: { flex: 1, fontSize: 13, color: COLORS.primary },
  einsatzKarte: { backgroundColor: COLORS.white, margin: 12, marginBottom: 0, marginTop: 6, borderRadius: 14, padding: 14, elevation: 2, flexDirection: 'row', alignItems: 'center', gap: 12, borderLeftWidth: 4 },
  einsatzZeit: { alignItems: 'center', width: 45 },
  einsatzVon: { fontSize: 14, fontWeight: 'bold', color: COLORS.primary },
  einsatzBis: { fontSize: 11, color: '#888' },
  einsatzPatient: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  einsatzAdresse: { fontSize: 12, color: '#666', marginTop: 2 },
  startBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  startBtnText: { color: COLORS.white, fontSize: 12, fontWeight: 'bold' },
  nachrichtKarte: { backgroundColor: COLORS.white, margin: 12, marginBottom: 0, marginTop: 6, borderRadius: 14, padding: 14, elevation: 2, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  nachrichtAvatar: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  orgKarte: { backgroundColor: COLORS.white, margin: 12, marginBottom: 0, marginTop: 6, borderRadius: 14, padding: 16, elevation: 2, flexDirection: 'row', alignItems: 'center', gap: 14 },
  orgIcon: { width: 52, height: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  orgTitel: { flex: 1, fontSize: 15, fontWeight: 'bold', color: '#222' },
  schnellBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, padding: 12, borderRadius: 12, justifyContent: 'center' },
  profilHero: { padding: 24, alignItems: 'center' },
  profilFoto: { width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)', marginBottom: 12 },
  profilName: { fontSize: 22, fontWeight: 'bold', color: COLORS.white },
  profilRolle: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 3 },
  settingZeile: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  settingLabel: { flex: 1, fontSize: 14, color: '#222', fontWeight: '500' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 12 },
  btnText: { color: COLORS.white, fontSize: 14, fontWeight: 'bold' },
  fab: { position: 'absolute', bottom: 60, right: 16, width: 46, height: 46, borderRadius: 23, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', elevation: 8 },
  fabMenu: { position: 'absolute', bottom: 115, right: 16, gap: 8 },
  fabMenuItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, elevation: 4 },
  fabMenuText: { color: COLORS.white, fontSize: 13, fontWeight: 'bold' },
});
