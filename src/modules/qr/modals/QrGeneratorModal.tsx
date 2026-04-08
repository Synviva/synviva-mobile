import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, Modal,
  StyleSheet, ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { COLORS } from '../../../app/constants/colors';

interface QrGeneratorModalProps {
  sichtbar: boolean;
  onSchliessen: () => void;
  patienten: any[];
  istAdmin: boolean;
}

export function QrGeneratorModal({
  sichtbar, onSchliessen, patienten, istAdmin,
}: QrGeneratorModalProps) {
  const [generating, setGenerating] = useState<string | null>(null);
  const [qrCodes, setQrCodes] = useState<Record<string, string>>({});

  useEffect(() => {
    if (sichtbar) loadQrCodes();
  }, [sichtbar]);

  const loadQrCodes = async () => {
    try {
      const snap = await firestore().collection('qr_codes').get();
      const codes: Record<string, string> = {};
      snap.docs.forEach(d => {
        const data = d.data();
        codes[data.patientId] = data.qrValue;
      });
      setQrCodes(codes);
    } catch {}
  };

  const generateQrCode = async (patient: any) => {
    setGenerating(patient.id);
    try {
      const qrValue = 'synviva://patient/' + patient.id;
      const existing = await firestore()
        .collection('qr_codes')
        .where('patientId', '==', patient.id)
        .get();

      if (!existing.empty) {
        await existing.docs[0].ref.update({
          qrValue,
          aktiv: true,
          updatedAt: firestore.FieldValue.serverTimestamp(),
        });
      } else {
        await firestore().collection('qr_codes').add({
          patientId: patient.id,
          patientName: patient.name,
          qrValue,
          typ: 'PATIENT',
          aktiv: true,
          erstelltAm: firestore.FieldValue.serverTimestamp(),
        });
      }

      setQrCodes(prev => ({ ...prev, [patient.id]: qrValue }));
      Alert.alert('QR-Code erstellt', 'QR-Code fuer ' + patient.name + ' wurde gespeichert.\nWert: ' + qrValue);
    } catch (e: any) {
      Alert.alert('Fehler', e.message);
    } finally {
      setGenerating(null);
    }
  };

  const deactivateQrCode = async (patient: any) => {
    try {
      const snap = await firestore()
        .collection('qr_codes')
        .where('patientId', '==', patient.id)
        .get();
      if (!snap.empty) {
        await snap.docs[0].ref.update({ aktiv: false });
        const updated = { ...qrCodes };
        delete updated[patient.id];
        setQrCodes(updated);
        Alert.alert('Deaktiviert', 'QR-Code fuer ' + patient.name + ' wurde deaktiviert.');
      }
    } catch (e: any) {
      Alert.alert('Fehler', e.message);
    }
  };

  return (
    <Modal visible={sichtbar} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.modal}>
          <View style={s.header}>
            <Text style={s.titel}>QR-Codes verwalten</Text>
            <TouchableOpacity onPress={onSchliessen} style={s.closeBtn}>
              <Text style={s.closeText}>X</Text>
            </TouchableOpacity>
          </View>

          {!istAdmin && (
            <View style={s.hinweis}>
              <Text style={s.hinweisText}>Nur Administratoren koennen QR-Codes erstellen.</Text>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false}>
            {patienten.map((p, i) => {
              const hatQr = !!qrCodes[p.id];
              const isGenerating = generating === p.id;
              return (
                <View key={i} style={s.patientZeile}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.patientName}>{p.name}</Text>
                    <Text style={s.patientSub}>PG {p.pflegegrad}</Text>
                    {hatQr && (
                      <Text style={s.qrWert} numberOfLines={1}>{qrCodes[p.id]}</Text>
                    )}
                  </View>
                  <View style={{ gap: 6 }}>
                    {isGenerating ? (
                      <ActivityIndicator color={COLORS.primary} />
                    ) : (
                      <>
                        {istAdmin && (
                          <TouchableOpacity
                            style={[s.btn, { backgroundColor: hatQr ? COLORS.success : COLORS.primary }]}
                            onPress={() => generateQrCode(p)}>
                            <Text style={s.btnText}>{hatQr ? 'Neu' : 'Erstellen'}</Text>
                          </TouchableOpacity>
                        )}
                        {hatQr && istAdmin && (
                          <TouchableOpacity
                            style={[s.btn, { backgroundColor: COLORS.danger }]}
                            onPress={() => deactivateQrCode(p)}>
                            <Text style={s.btnText}>Deakt.</Text>
                          </TouchableOpacity>
                        )}
                        {!hatQr && !istAdmin && (
                          <View style={[s.btn, { backgroundColor: '#f0f0f0' }]}>
                            <Text style={[s.btnText, { color: '#aaa' }]}>Kein QR</Text>
                          </View>
                        )}
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal:       { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  titel:       { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  closeBtn:    { padding: 4 },
  closeText:   { fontSize: 18, color: COLORS.grayDark, fontWeight: 'bold' },
  hinweis:     { backgroundColor: COLORS.warning + '15', padding: 10, borderRadius: 8, marginBottom: 12 },
  hinweisText: { fontSize: 13, color: COLORS.warning, fontWeight: 'bold' },
  patientZeile:{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#f8f9fa', marginBottom: 8, gap: 12 },
  patientName: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  patientSub:  { fontSize: 12, color: '#888', marginTop: 2 },
  qrWert:      { fontSize: 10, color: COLORS.primary, marginTop: 3 },
  btn:         { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, alignItems: 'center', minWidth: 70 },
  btnText:     { fontSize: 12, fontWeight: 'bold', color: '#fff' },
});
