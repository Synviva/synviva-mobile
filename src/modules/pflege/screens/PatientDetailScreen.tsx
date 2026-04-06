import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, StatusBar, Alert } from 'react-native';
import { COLORS } from '../../../app/constants/colors';
import { F } from '../../../app/constants/fonts';
import { useAppData } from '../../../app/providers/AppProvider';
import { UnterschriftModal } from '../../../shared/modals/UnterschriftModal';
import { VitalwerteModal } from '../../../shared/modals/VitalwerteModal';
import { WundModal } from '../../../shared/modals/WundModal';
import { UebergabeModal } from '../../../shared/modals/UebergabeModal';
import { PflegeDokuModal } from '../../../shared/modals/PflegeDokuModal';
import { BzErfassungModal } from '../../diabetes/components/BzErfassungModal';
import { InsulinSchemaForm } from '../../diabetes/components/InsulinSchemaForm';
import UebersichtTab from '../components/tabs/UebersichtTab';
import VitalwerteTab from '../components/tabs/VitalwerteTab';
import { DiabetesTab } from '../../diabetes/components/DiabetesTab';
import firestore from '@react-native-firebase/firestore';
import type { InsulinSchema, Regelwerk } from '../../../shared/types/diabetes';

interface Props {
  patient: any;
  currentUser: any;
  leistungen: any[];
  onClose: () => void;
}

const PatientDetailScreen: React.FC<Props> = ({ patient, currentUser, leistungen, onClose }) => {
  const { patienten } = useAppData();
  const [aktiveTab, setAktiveTab] = useState('uebersicht');
  const [unterschriftVisible, setUnterschriftVisible] = useState(false);
  const [unterschriftTitel, setUnterschriftTitel] = useState('');
  const [unterschriftKontext, setUnterschriftKontext] = useState<any>(null);
  const [vitalwerteVisible, setVitalwerteVisible] = useState(false);
  const [wundVisible, setWundVisible] = useState(false);
  const [uebergabeVisible, setUebergabeVisible] = useState(false);
  const [pflegeDokuVisible, setPflegeDokuVisible] = useState(false);
  const [bzErfassungVisible, setBzErfassungVisible] = useState(false);
  const [schemaFormVisible, setSchemaFormVisible] = useState(false);
  const [selectedSchema, setSelectedSchema] = useState<InsulinSchema | null>(null);
  const [aktuellesRegelwerk, setAktuellesRegelwerk] = useState<Regelwerk | null>(null);
  const [letzteWerte, setLetzteWerte] = useState<number[]>([]);

  const istAdmin = currentUser?.rolle === 'admin';

  const patientTabs = [
    { id: 'uebersicht', label: 'Übersicht' },
    { id: 'vitalwerte', label: 'Vitalwerte' },
    { id: 'medikamente', label: 'Medikamente' },
    { id: 'wunden', label: 'Wunden' },
    { id: 'akte', label: 'Akte' },
    { id: 'doku', label: 'Doku' },
    ...(patient.diabetiker ? [{ id: 'diabetes', label: '🩸 Diabetes' }] : []),
  ];

  const handleUnterschriftSave = async (signature: string) => {
    if (!unterschriftKontext) return;
    try {
      if (unterschriftKontext.typ === 'leistung') {
        await firestore().collection('leistungen').doc(unterschriftKontext.id).update({
          status: 'erledigt', unterschrift: signature,
          erledigtAm: firestore.FieldValue.serverTimestamp(),
          erledigtVon: currentUser?.email,
        });
      }
      setTimeout(() => { setUnterschriftVisible(false); Alert.alert('✓', 'Gespeichert.'); }, 400);
    } catch (err: any) { Alert.alert('Fehler', err.message); }
  };

  const renderTab = () => {
    switch (aktiveTab) {
      case 'uebersicht':
        return (
          <ScrollView style={{ flex: 1 }}>
            <UebersichtTab
              patient={patient}
              leistungen={leistungen}
              onUnterschrift={(titel, kontext) => {
                setUnterschriftTitel(titel);
                setUnterschriftKontext(kontext);
                setUnterschriftVisible(true);
              }}
              onVitalwerte={() => setVitalwerteVisible(true)}
              onWunde={() => setWundVisible(true)}
              onUebergabe={() => setUebergabeVisible(true)}
              onPflegeDoku={() => setPflegeDokuVisible(true)}
            />
          </ScrollView>
        );
      case 'vitalwerte':
        return (
          <ScrollView style={{ flex: 1 }}>
            <VitalwerteTab
              patient={patient}
              onVitalwerteModal={() => setVitalwerteVisible(true)}
            />
          </ScrollView>
        );
      case 'diabetes':
        return (
          <DiabetesTab
            patientId={patient.id}
            patientName={patient.name}
            mitarbeiterEmail={currentUser?.email || ''}
            mitarbeiterName={currentUser?.name || ''}
            istAdmin={istAdmin}
            onBzErfassen={(rw, werte) => {
              setAktuellesRegelwerk(rw);
              setLetzteWerte(werte);
              setBzErfassungVisible(true);
            }}
            onSchemaErstellen={() => {
              setSelectedSchema(null);
              setSchemaFormVisible(true);
            }}
            onSchemaBearbeiten={(schema: InsulinSchema) => {
              setSelectedSchema(schema);
              setSchemaFormVisible(true);
            }}
          />
        );
      case 'medikamente':
        return (
          <ScrollView style={{ flex: 1 }}>
            <View style={s.card}>
              <Text style={s.cardTitel}>Medikamente</Text>
              {(patient.medikamente || []).length === 0
                ? <Text style={{ color: COLORS.grayDark, fontFamily: F.sans, textAlign: 'center', padding: 16 }}>Keine Medikamente hinterlegt</Text>
                : (patient.medikamente || []).map((m: string, i: number) => (
                  <View key={i} style={s.zeile}>
                    <Text style={{ fontSize: F.base, color: COLORS.black, fontFamily: F.sans }}>{m}</Text>
                  </View>
                ))
              }
            </View>
          </ScrollView>
        );
      case 'wunden':
        return (
          <ScrollView style={{ flex: 1 }}>
            <TouchableOpacity style={{ margin: 12, backgroundColor: COLORS.warning, borderRadius: 14, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }} onPress={() => setWundVisible(true)}>
              <Text style={{ fontSize: 22 }}>🩹</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: F.md, fontWeight: F.bold, color: COLORS.white, fontFamily: F.sans }}>Wunde dokumentieren</Text>
                <Text style={{ fontSize: F.sm, color: 'rgba(255,255,255,0.85)', fontFamily: F.sans }}>DNQP-konform · Scoring-System</Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        );
      case 'akte':
        return (
          <ScrollView style={{ flex: 1 }}>
            <View style={s.card}>
              <Text style={s.cardTitel}>Digitale Patientenakte</Text>
              {[
                { label: 'Geburtsdatum', wert: patient.geburtsdatum },
                { label: 'Pflegegrad', wert: `PG ${patient.pflegegrad}` },
                { label: 'Krankenkasse', wert: patient.kk },
                { label: 'Adresse', wert: patient.adresse },
                { label: 'Letzter Einsatz', wert: patient.letzterEinsatz },
              ].map((r, i) => (
                <View key={i} style={s.zeile}>
                  <Text style={s.label}>{r.label}</Text>
                  <Text style={s.wert}>{r.wert}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        );
      case 'doku':
        return (
          <ScrollView style={{ flex: 1 }}>
            <TouchableOpacity style={{ margin: 12, backgroundColor: COLORS.purple, borderRadius: 14, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }} onPress={() => setPflegeDokuVisible(true)}>
              <Text style={{ fontSize: 22 }}>🤖</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: F.md, fontWeight: F.bold, color: COLORS.white, fontFamily: F.sans }}>KI-Dokumentation starten</Text>
                <Text style={{ fontSize: F.sm, color: 'rgba(255,255,255,0.85)', fontFamily: F.sans }}>MD-konform · Geführte Pflegedoku</Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        );
      default: return null;
    }
  };

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={patient.warnungen?.length > 0 ? COLORS.warning : COLORS.primary} />
      <View style={[s.header, { backgroundColor: patient.warnungen?.length > 0 ? COLORS.warning : COLORS.primary }]}>
        <TouchableOpacity onPress={onClose}><Text style={s.backText}>Zurück</Text></TouchableOpacity>
        <Text style={s.headerTitel}>{patient.name?.split(' ')[1] || patient.name}</Text>
        <View style={{ width: 80 }} />
      </View>
      <View style={[s.patientHero, { backgroundColor: patient.warnungen?.length > 0 ? COLORS.warning : COLORS.primary }]}>
        <Image source={{ uri: patient.foto }} style={s.patientFoto} />
        <View style={{ flex: 1 }}>
          <Text style={s.patientName}>{patient.name}</Text>
          <Text style={s.patientSub}>PG {patient.pflegegrad} · {patient.kk}</Text>
          <Text style={s.patientSub}>{patient.adresse}</Text>
        </View>
        {patient.diabetiker && (
          <View style={{ backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
            <Text style={{ color: COLORS.white, fontSize: F.xs, fontFamily: F.sans, fontWeight: F.bold }}>🩸 Diabetiker</Text>
          </View>
        )}
      </View>
      {patient.warnungen?.length > 0 && (
        <View style={{ backgroundColor: '#fff3cd', padding: 8, paddingHorizontal: 12 }}>
          <Text style={{ fontSize: F.xs, color: '#856404', fontFamily: F.sans, fontWeight: F.medium }}>⚠️ {patient.warnungen.join(' · ')}</Text>
        </View>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ backgroundColor: COLORS.white, borderBottomWidth: 0.5, borderBottomColor: '#e2e8f0', maxHeight: 44 }}>
        {patientTabs.map(tab => (
          <TouchableOpacity key={tab.id} style={[s.tab, aktiveTab === tab.id && s.tabAktiv]} onPress={() => setAktiveTab(tab.id)}>
            <Text style={[s.tabText, aktiveTab === tab.id && s.tabTextAktiv]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={{ flex: 1 }}>{renderTab()}</View>

      <UnterschriftModal
        sichtbar={unterschriftVisible}
        titel={unterschriftTitel}
        onGespeichert={handleUnterschriftSave}
        onSchliessen={() => setUnterschriftVisible(false)}
        leistungId={unterschriftKontext?.id}
        mitarbeiterEmail={currentUser?.email}
      />
      <VitalwerteModal
        sichtbar={vitalwerteVisible}
        onSchliessen={() => setVitalwerteVisible(false)}
        onGespeichert={() => setVitalwerteVisible(false)}
        patientId={patient.id}
        patientName={patient.name}
        mitarbeiterEmail={currentUser?.email || ''}
      />
      <WundModal
        sichtbar={wundVisible}
        onSchliessen={() => setWundVisible(false)}
        onGespeichert={() => setWundVisible(false)}
        patientId={patient.id}
        patientName={patient.name}
        mitarbeiterEmail={currentUser?.email || ''}
      />
      <UebergabeModal
        sichtbar={uebergabeVisible}
        onSchliessen={() => setUebergabeVisible(false)}
        onGespeichert={() => setUebergabeVisible(false)}
        mitarbeiterEmail={currentUser?.email || ''}
        mitarbeiterName={currentUser?.name || ''}
        patienten={patienten}
      />
      <PflegeDokuModal
        sichtbar={pflegeDokuVisible}
        onSchliessen={() => setPflegeDokuVisible(false)}
        onGespeichert={() => setPflegeDokuVisible(false)}
        patientId={patient.id}
        patientName={patient.name}
        mitarbeiterEmail={currentUser?.email || ''}
        mitarbeiterName={currentUser?.name || ''}
      />
      <BzErfassungModal
        sichtbar={bzErfassungVisible}
        onSchliessen={() => setBzErfassungVisible(false)}
        onGespeichert={() => setBzErfassungVisible(false)}
        patientId={patient.id}
        patientName={patient.name}
        mitarbeiterEmail={currentUser?.email || ''}
        mitarbeiterName={currentUser?.name || ''}
        istAdmin={istAdmin}
        regelwerk={aktuellesRegelwerk}
        letzteWerte={letzteWerte}
      />
      <InsulinSchemaForm
        sichtbar={schemaFormVisible}
        onSchliessen={() => setSchemaFormVisible(false)}
        onGespeichert={() => setSchemaFormVisible(false)}
        patientId={patient.id}
        patientName={patient.name}
        mitarbeiterEmail={currentUser?.email || ''}
        mitarbeiterName={currentUser?.name || ''}
        bestehendesSchema={selectedSchema || undefined}
      />
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { paddingTop: 40, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backText: { color: COLORS.white, fontSize: F.md, fontFamily: F.sans, fontWeight: F.medium },
  headerTitel: { color: COLORS.white, fontSize: F.lg, fontWeight: F.bold, fontFamily: F.sans },
  patientHero: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  patientFoto: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  patientName: { fontSize: F.md, fontWeight: F.bold, color: COLORS.white, fontFamily: F.sans },
  patientSub: { fontSize: F.xs, color: 'rgba(255,255,255,0.85)', fontFamily: F.sans, marginTop: 2 },
  tab: { paddingHorizontal: 16, paddingVertical: 12 },
  tabAktiv: { borderBottomWidth: 2.5, borderBottomColor: COLORS.primary },
  tabText: { fontSize: F.sm, color: COLORS.grayDark, fontFamily: F.sans, fontWeight: F.medium },
  tabTextAktiv: { color: COLORS.primary, fontWeight: F.semibold, fontFamily: F.sans },
  card: { backgroundColor: COLORS.white, margin: 12, borderRadius: 14, padding: 16, elevation: 1, borderWidth: 0.5, borderColor: '#e2e8f0' },
  cardTitel: { fontSize: F.base, fontWeight: F.bold, color: COLORS.primary, fontFamily: F.sans, marginBottom: 12 },
  zeile: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f1f5f9' },
  label: { fontSize: F.sm, color: COLORS.grayDark, fontFamily: F.sans },
  wert: { fontSize: F.sm, color: COLORS.black, fontFamily: F.sans, fontWeight: F.medium },
});

export default PatientDetailScreen;