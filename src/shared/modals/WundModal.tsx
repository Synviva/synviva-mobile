import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { COLORS } from '../../app/constants/colors';
import { bewerteWundstatus } from '../../service/utils/bewertung';
import type { Wunde } from '../types/patient';

interface WundModalProps {
  sichtbar: boolean;
  onSchliessen: () => void;
  onGespeichert: () => void;
  patientId: string;
  patientName: string;
  mitarbeiterEmail: string;
  bestehendeWunde?: Wunde;
}

type WundStatus = 'neu' | 'stabil' | 'besserung' | 'verschlechtert' | 'infiziert' | 'abgeheilt';

const WUND_STATUS: { key: WundStatus; label: string; icon: string; farbe: string }[] = [
  { key: 'neu', label: 'Neu', icon: '🆕', farbe: COLORS.primary },
  { key: 'stabil', label: 'Stabil', icon: '➖', farbe: COLORS.grayDark },
  { key: 'besserung', label: 'Besserung', icon: '📈', farbe: COLORS.success },
  { key: 'verschlechtert', label: 'Verschlechtert', icon: '📉', farbe: COLORS.warning },
  { key: 'infiziert', label: 'Infiziert', icon: '🔴', farbe: COLORS.danger },
  { key: 'abgeheilt', label: 'Abgeheilt', icon: '✅', farbe: COLORS.success },
];

const LOKALISATIONEN = [
  'Sakral', 'Ferse links', 'Ferse rechts', 'Unterschenkel links', 'Unterschenkel rechts',
  'Oberschenkel links', 'Oberschenkel rechts', 'Rücken', 'Ellenbogen links', 'Ellenbogen rechts',
  'Hüfte links', 'Hüfte rechts', 'Sonstige',
];

const WUNDARTEN = ['Dekubitus', 'Ulcus cruris', 'Diabetisches Fußsyndrom', 'Chirurgische Wunde', 'Schürfwunde', 'Verbrennung', 'Sonstige'];

const DEKUBITUS_GRADE = ['Grad I (Rötung)', 'Grad II (Blase/Abschürfung)', 'Grad III (Tiefe Schädigung)', 'Grad IV (Knochen/Sehne sichtbar)'];

const EXSUDAT_TYPEN = ['Kein', 'Serös (klar)', 'Sanguinös (blutig)', 'Purulent (eitrig)', 'Gemischt'];

const WUNDRAND_TYPEN = ['Glatt', 'Unregelmäßig', 'Unterminiert', 'Mazeriert', 'Nekrotisch'];

const WUNDGRUND_TYPEN = ['Granulation (rot)', 'Fibrin (gelb)', 'Nekrose (schwarz)', 'Epithelgewebe (rosa)', 'Gemischt'];

export function WundModal({
  sichtbar,
  onSchliessen,
  onGespeichert,
  patientId,
  patientName,
  mitarbeiterEmail,
  bestehendeWunde,
}: WundModalProps) {
  const [wundart, setWundart] = useState(bestehendeWunde?.wundart || '');
  const [lokalisation, setLokalisation] = useState(bestehendeWunde?.lokalisation || '');
  const [status, setStatus] = useState<WundStatus>((bestehendeWunde?.status as WundStatus) || 'neu');
  const [groesse, setGroesse] = useState(bestehendeWunde?.groesse || '');
  const [tiefe, setTiefe] = useState(bestehendeWunde?.tiefe || '');
  const [beschreibung, setBeschreibung] = useState(bestehendeWunde?.beschreibung || '');
  const [versorgung, setVersorgung] = useState(bestehendeWunde?.versorgung || '');
  const [dekubitusGrad, setDekubitusGrad] = useState('');
  const [exsudat, setExsudat] = useState('');
  const [wundrand, setWundrand] = useState('');
  const [wundgrund, setWundgrund] = useState('');
  const [schmerz, setSchmerz] = useState('');
  const [geruch, setGeruch] = useState(false);
  const [saving, setSaving] = useState(false);

  const istEskalation = status === 'verschlechtert' || status === 'infiziert';
  const istDekubitus = wundart === 'Dekubitus';
  const istFolgedoku = !!bestehendeWunde;

  // Wundstatus-Bewertung bei Folgedokumentation
  const wundBewertung = istFolgedoku && bestehendeWunde
    ? bewerteWundstatus(status, bestehendeWunde.status)
    : null;

  const handleSpeichern = async () => {
    if (!wundart) { Alert.alert('Hinweis', 'Bitte Wundart auswählen.'); return; }
    if (!lokalisation) { Alert.alert('Hinweis', 'Bitte Lokalisation auswählen.'); return; }

    setSaving(true);
    try {
      const datum = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      const wundDaten = {
        patientId,
        patientName,
        wundart,
        lokalisation,
        status,
        groesse: groesse.trim(),
        tiefe: tiefe.trim(),
        beschreibung: beschreibung.trim(),
        versorgung: versorgung.trim(),
        dekubitusGrad: istDekubitus ? dekubitusGrad : '',
        exsudat,
        wundrand,
        wundgrund,
        schmerz: schmerz.trim(),
        geruch,
        datum,
        uhrzeit,
        dokumentiertVon: mitarbeiterEmail,
        istFolgedoku,
        vorherigerStatus: bestehendeWunde?.status || '',
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      };

      await firestore().collection('wunden').add(wundDaten);

      // Verschlechterung / Infektion: automatische Eskalation
      if (istEskalation || (wundBewertung && wundBewertung.eskalation)) {
        await Promise.all([
          firestore().collection('pdl_meldungen').add({
            typ: 'wunde',
            patient: patientName,
            meldung: `Wunde ${status}: ${wundart} (${lokalisation})${istDekubitus && dekubitusGrad ? ` — ${dekubitusGrad}` : ''} — Arzt informieren!`,
            datum,
            status: 'offen',
            erstelltVon: mitarbeiterEmail,
            erstelltAm: firestore.FieldValue.serverTimestamp(),
          }),
          firestore().collection('uebergaben').add({
            von: mitarbeiterEmail,
            an: 'PDL',
            datum,
            uhrzeit,
            inhalt: `🩹 Wunde ${status}: ${wundart} bei ${patientName} (${lokalisation}).${exsudat ? ` Exsudat: ${exsudat}.` : ''}${geruch ? ' Geruchsbildung!' : ''} Arzt muss informiert werden.`,
            patient: patientName,
            prioritaet: 'kritisch',
            gelesen: false,
            erstelltAm: firestore.FieldValue.serverTimestamp(),
          }),
        ]);
      }

      // Dekubitus Grad III/IV: immer eskalieren
      if (istDekubitus && (dekubitusGrad.includes('III') || dekubitusGrad.includes('IV'))) {
        await firestore().collection('pdl_meldungen').add({
          typ: 'dekubitus',
          patient: patientName,
          meldung: `Dekubitus ${dekubitusGrad} bei ${patientName} (${lokalisation}) — sofortige ärztliche Versorgung!`,
          datum,
          status: 'offen',
          erstelltVon: mitarbeiterEmail,
          erstelltAm: firestore.FieldValue.serverTimestamp(),
        });
      }

      // Reset
      setWundart(''); setLokalisation(''); setStatus('neu');
      setGroesse(''); setTiefe(''); setBeschreibung(''); setVersorgung('');
      setDekubitusGrad(''); setExsudat(''); setWundrand(''); setWundgrund('');
      setSchmerz(''); setGeruch(false);

      onGespeichert();
      onSchliessen();
      Alert.alert(
        istEskalation ? '🚨 Eskalation' : '✅',
        istEskalation
          ? `Wunde ${status} — PDL und Arzt werden informiert!`
          : 'Wunddokumentation gespeichert!',
      );
    } catch (error) {
      Alert.alert('Fehler', 'Wunddokumentation konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={sichtbar} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.modal}>
          <View style={s.header}>
            <Text style={s.titel}>🩹 {istFolgedoku ? 'Wundverlauf dokumentieren' : 'Neue Wunde dokumentieren'}</Text>
            <TouchableOpacity onPress={onSchliessen}>
              <Text style={s.schliessen}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={s.patientInfo}>Patient: {patientName}</Text>

          {istFolgedoku && bestehendeWunde && (
            <View style={[s.folgeInfo, { backgroundColor: COLORS.primaryLight }]}>
              <Text style={{ fontSize: 12, color: COLORS.primary }}>
                📋 Folgedoku: {bestehendeWunde.wundart} ({bestehendeWunde.lokalisation}) — bisheriger Status: {bestehendeWunde.status}
              </Text>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Wundart */}
            <Text style={s.label}>Wundart</Text>
            <View style={s.chipRow}>
              {WUNDARTEN.map(w => (
                <TouchableOpacity key={w} style={[s.chip, wundart === w && s.chipAktiv]} onPress={() => setWundart(w)}>
                  <Text style={[s.chipText, wundart === w && s.chipTextAktiv]}>{w}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Dekubitus-Grad */}
            {istDekubitus && (
              <>
                <Text style={s.label}>Dekubitus-Grad</Text>
                <View style={s.chipRow}>
                  {DEKUBITUS_GRADE.map(g => (
                    <TouchableOpacity key={g} style={[s.chip, dekubitusGrad === g && s.chipAktivRot]} onPress={() => setDekubitusGrad(g)}>
                      <Text style={[s.chipText, dekubitusGrad === g && s.chipTextRot]}>{g}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Lokalisation */}
            <Text style={s.label}>Lokalisation</Text>
            <View style={s.chipRow}>
              {LOKALISATIONEN.map(l => (
                <TouchableOpacity key={l} style={[s.chip, lokalisation === l && s.chipAktiv]} onPress={() => setLokalisation(l)}>
                  <Text style={[s.chipText, lokalisation === l && s.chipTextAktiv]}>{l}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Status */}
            <Text style={s.label}>Wundstatus</Text>
            <View style={s.statusGrid}>
              {WUND_STATUS.map(ws => (
                <TouchableOpacity
                  key={ws.key}
                  style={[s.statusBtn, status === ws.key && { backgroundColor: ws.farbe + '20', borderColor: ws.farbe }]}
                  onPress={() => setStatus(ws.key)}
                >
                  <Text style={{ fontSize: 16 }}>{ws.icon}</Text>
                  <Text style={[s.statusText, status === ws.key && { color: ws.farbe, fontWeight: 'bold' }]}>{ws.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {istEskalation && (
              <View style={[s.eskalationBanner, { backgroundColor: status === 'infiziert' ? COLORS.danger + '15' : COLORS.warning + '15' }]}>
                <Text style={{ color: status === 'infiziert' ? COLORS.danger : COLORS.warning, fontSize: 12, fontWeight: 'bold' }}>
                  🚨 {status === 'infiziert' ? 'Infektion erkannt — Arzt wird sofort informiert!' : 'Verschlechterung — PDL wird informiert!'}
                </Text>
              </View>
            )}

            {wundBewertung && wundBewertung.verschlechtert && (
              <View style={[s.eskalationBanner, { backgroundColor: COLORS.warning + '15' }]}>
                <Text style={{ color: COLORS.warning, fontSize: 12, fontWeight: 'bold' }}>
                  📉 {wundBewertung.meldung}
                </Text>
              </View>
            )}

            {/* Größe & Tiefe */}
            <View style={s.zweiSpalten}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Größe (cm)</Text>
                <TextInput style={s.smallInput} placeholder="z.B. 3x2" placeholderTextColor="#999"
                  value={groesse} onChangeText={setGroesse} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Tiefe (mm)</Text>
                <TextInput style={s.smallInput} placeholder="z.B. 5" placeholderTextColor="#999"
                  value={tiefe} onChangeText={setTiefe} keyboardType="decimal-pad" />
              </View>
            </View>

            {/* Wundgrund */}
            <Text style={s.label}>Wundgrund</Text>
            <View style={s.chipRow}>
              {WUNDGRUND_TYPEN.map(w => (
                <TouchableOpacity key={w} style={[s.chip, wundgrund === w && s.chipAktiv]} onPress={() => setWundgrund(w)}>
                  <Text style={[s.chipText, wundgrund === w && s.chipTextAktiv]}>{w}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Wundrand */}
            <Text style={s.label}>Wundrand</Text>
            <View style={s.chipRow}>
              {WUNDRAND_TYPEN.map(w => (
                <TouchableOpacity key={w} style={[s.chip, wundrand === w && s.chipAktiv]} onPress={() => setWundrand(w)}>
                  <Text style={[s.chipText, wundrand === w && s.chipTextAktiv]}>{w}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Exsudat */}
            <Text style={s.label}>Exsudat</Text>
            <View style={s.chipRow}>
              {EXSUDAT_TYPEN.map(e => (
                <TouchableOpacity key={e} style={[s.chip, exsudat === e && s.chipAktiv]} onPress={() => setExsudat(e)}>
                  <Text style={[s.chipText, exsudat === e && s.chipTextAktiv]}>{e}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Schmerz & Geruch */}
            <View style={s.zweiSpalten}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Schmerz (0-10)</Text>
                <TextInput style={s.smallInput} placeholder="z.B. 3" placeholderTextColor="#999"
                  value={schmerz} onChangeText={setSchmerz} keyboardType="numeric" maxLength={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Geruchsbildung</Text>
                <TouchableOpacity
                  style={[s.geruchBtn, geruch && { backgroundColor: COLORS.warning + '20', borderColor: COLORS.warning }]}
                  onPress={() => setGeruch(!geruch)}
                >
                  <Text style={[s.geruchText, geruch && { color: COLORS.warning, fontWeight: 'bold' }]}>
                    {geruch ? '⚠️ Ja' : '✅ Nein'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Beschreibung */}
            <Text style={s.label}>Wundbeschreibung</Text>
            <TextInput style={s.textArea} placeholder="Wundzustand, Beläge, Umgebungshaut..."
              placeholderTextColor="#999" value={beschreibung} onChangeText={setBeschreibung}
              multiline numberOfLines={3} textAlignVertical="top" />

            {/* Versorgung */}
            <Text style={s.label}>Durchgeführte Versorgung</Text>
            <TextInput style={s.textArea} placeholder="Reinigung, Verband, Materialien..."
              placeholderTextColor="#999" value={versorgung} onChangeText={setVersorgung}
              multiline numberOfLines={2} textAlignVertical="top" />
          </ScrollView>

          <View style={s.aktionen}>
            <TouchableOpacity style={s.abbrechenBtn} onPress={onSchliessen}>
              <Text style={s.abbrechenText}>Abbrechen</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.speichernBtn, { backgroundColor: istEskalation ? COLORS.danger : COLORS.success }, saving && { opacity: 0.5 }]}
              onPress={handleSpeichern} disabled={saving}
            >
              <Text style={s.speichernText}>{saving ? '⏳ Speichern...' : '✅ Dokumentieren'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '92%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  titel: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  schliessen: { fontSize: 22, color: COLORS.grayDark, padding: 4 },
  patientInfo: { fontSize: 13, color: COLORS.grayDark, marginBottom: 4 },
  folgeInfo: { padding: 10, borderRadius: 8, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#555', marginBottom: 8, marginTop: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#f8f9fa' },
  chipAktiv: { backgroundColor: COLORS.primary + '20', borderColor: COLORS.primary },
  chipAktivRot: { backgroundColor: COLORS.danger + '20', borderColor: COLORS.danger },
  chipText: { fontSize: 12, color: '#666' },
  chipTextAktiv: { color: COLORS.primary, fontWeight: 'bold' },
  chipTextRot: { color: COLORS.danger, fontWeight: 'bold' },
  statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statusBtn: { width: '30%', alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#f8f9fa', gap: 4 },
  statusText: { fontSize: 10, color: '#666' },
  eskalationBanner: { padding: 10, borderRadius: 8, marginTop: 8 },
  zweiSpalten: { flexDirection: 'row', gap: 12 },
  smallInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 10, fontSize: 14, color: COLORS.black, backgroundColor: '#f8f9fa' },
  geruchBtn: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, alignItems: 'center', backgroundColor: '#f8f9fa', marginTop: 4 },
  geruchText: { fontSize: 13, color: '#666' },
  textArea: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, fontSize: 14, color: COLORS.black, backgroundColor: '#f8f9fa', minHeight: 70 },
  aktionen: { flexDirection: 'row', gap: 12, marginTop: 16 },
  abbrechenBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#f5f5f5', alignItems: 'center' },
  abbrechenText: { fontSize: 14, fontWeight: 'bold', color: COLORS.grayDark },
  speichernBtn: { flex: 2, padding: 14, borderRadius: 12, alignItems: 'center' },
  speichernText: { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
});
