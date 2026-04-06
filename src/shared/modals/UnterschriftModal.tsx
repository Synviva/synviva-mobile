import React, { useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, Modal, StyleSheet, Alert,
} from 'react-native';
import SignatureScreen from 'react-native-signature-canvas';
import firestore from '@react-native-firebase/firestore';
import { COLORS } from '../../app/constants/colors';

interface UnterschriftModalProps {
  sichtbar: boolean;
  onSchliessen: () => void;
  onGespeichert: (signaturBase64: string) => void;
  titel?: string;
  patient?: string;
  leistungId?: string;
  mitarbeiterEmail?: string;
}

export function UnterschriftModal({
  sichtbar, onSchliessen, onGespeichert,
  titel = 'Digitale Unterschrift', patient, leistungId, mitarbeiterEmail,
}: UnterschriftModalProps) {
  const signRef = useRef<any>(null);
  const [signatur, setSignatur] = useState<string | null>(null);

  const handleOK = (signature: string) => setSignatur(signature);
  const handleClear = () => { signRef.current?.clearSignature(); setSignatur(null); };

  const handleSpeichern = async () => {
    if (!signatur) { Alert.alert('Hinweis', 'Bitte zuerst unterschreiben.'); return; }
    try {
      if (leistungId) {
        const datum = new Date().toLocaleDateString('de-DE');
        const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        await firestore().collection('leistungen').doc(leistungId).update({
          unterschrift: signatur,
          unterschriebenAm: firestore.FieldValue.serverTimestamp(),
          unterschriebenVon: mitarbeiterEmail || '',
          quittiert: true,
          quittiertDatum: datum,
          quittiertUhrzeit: uhrzeit,
        });
      }
      onGespeichert(signatur);
      setSignatur(null);
      onSchliessen();
      Alert.alert('✅', 'Unterschrift gespeichert!');
    } catch (error) {
      Alert.alert('Fehler', 'Unterschrift konnte nicht gespeichert werden.');
    }
  };

  return (
    <Modal visible={sichtbar} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.modal}>
          <View style={s.header}>
            <Text style={s.titel}>✍️ {titel}</Text>
            <TouchableOpacity onPress={onSchliessen}>
              <Text style={s.schliessen}>✕</Text>
            </TouchableOpacity>
          </View>
          {patient && <Text style={s.patientInfo}>Patient: {patient}</Text>}
          <View style={s.signaturContainer}>
            <SignatureScreen
              ref={signRef}
              onOK={handleOK}
              onEmpty={() => setSignatur(null)}
              descriptionText=""
              clearText="Löschen"
              confirmText="Bestätigen"
              webStyle={`.m-signature-pad--footer { display: none; } .m-signature-pad { box-shadow: none; border: none; } body { background: #f8f9fa; }`}
              autoClear={false}
              imageType="image/png"
              style={s.signaturPad}
            />
          </View>
          <View style={s.hinweis}>
            <Text style={s.hinweisText}>
              Mit Ihrer Unterschrift bestätigen Sie die Erbringung der dokumentierten Leistung (§ 75 SGB XI).
            </Text>
          </View>
          <View style={s.aktionen}>
            <TouchableOpacity style={s.loeschenBtn} onPress={handleClear}>
              <Text style={s.loeschenText}>🗑️ Löschen</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.speichernBtn, !signatur && s.speichernBtnDisabled]}
              onPress={handleSpeichern}>
              <Text style={s.speichernText}>✅ Speichern</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  titel: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  schliessen: { fontSize: 22, color: COLORS.grayDark, padding: 4 },
  patientInfo: { fontSize: 13, color: COLORS.grayDark, marginBottom: 12 },
  signaturContainer: { height: 200, borderWidth: 1, borderColor: '#ddd', borderRadius: 12, overflow: 'hidden', backgroundColor: '#f8f9fa' },
  signaturPad: { flex: 1 },
  hinweis: { backgroundColor: COLORS.primaryLight, padding: 10, borderRadius: 8, marginTop: 12 },
  hinweisText: { fontSize: 11, color: COLORS.primary, textAlign: 'center' },
  aktionen: { flexDirection: 'row', gap: 12, marginTop: 16 },
  loeschenBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#f5f5f5', alignItems: 'center' },
  loeschenText: { fontSize: 14, fontWeight: 'bold', color: COLORS.grayDark },
  speichernBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: COLORS.success, alignItems: 'center' },
  speichernBtnDisabled: { opacity: 0.5 },
  speichernText: { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
});