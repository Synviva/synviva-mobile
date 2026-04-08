import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, Modal,
  StyleSheet, ActivityIndicator, ScrollView, Alert,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { qrService } from '../services/QrService';
import { COLORS } from '../../../app/constants/colors';

interface QrGeneratorModalProps {
  sichtbar: boolean;
  onSchliessen: () => void;
  patienten: any[];
  istAdmin: boolean;
  currentUser: any;
}

export function QrGeneratorModal({
  sichtbar, onSchliessen, patienten, istAdmin, currentUser,
}: QrGeneratorModalProps) {
  const [generating, setGenerating]     = useState<string | null>(null);
  const [qrCodes, setQrCodes]           = useState<Record<string, string>>({});
  const [selectedPatient, setSelected]  = useState<any>(null);
  const [showQR, setShowQR]             = useState(false);

  useEffect(() => {
    if (sichtbar) loadQrCodes();
  }, [sichtbar]);

  const loadQrCodes = async () => {
    try {
      const { default: firestore } = await import('@react-native-firebase/firestore');
      const snap = await firestore().collection('qr_codes').get();
      const codes: Record<string, string> = {};
      snap.docs.forEach(d => {
        const data = d.data();
        if (data.aktiv === true || data.aktiv === 'true') codes[data.entityId] = data.qrValue;
      });
      setQrCodes(codes);
    } catch {}
  };

  const handleGenerate = async (patient: any) => {
    if (!istAdmin) return;
    setGenerating(patient.id);
    try {
      const result = await qrService.generateQr({
        typ:        'PATIENT',
        entityId:   patient.id,
        entityName: patient.name,
        erstelltVon: currentUser?.email || 'admin',
      });

      if (result.success && result.data) {
        setQrCodes(prev => ({ ...prev, [patient.id]: result.data!.qrValue }));
        Alert.alert('QR-Code erstellt', 'QR-Code fuer ' + patient.name + ' wurde erstellt.');
      } else {
        Alert.alert('Fehler', result.errorMsg || 'QR-Code konnte nicht erstellt werden.');
      }
    } finally {
      setGenerating(null);
    }
  };

  const handleRevoke = async (patient: any) => {
    Alert.alert(
      'QR-Code deaktivieren',
      'QR-Code fuer ' + patient.name + ' wirklich deaktivieren?',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Deaktivieren',
          style: 'destructive',
          onPress: async () => {
            const result = await qrService.revokeQr({
              entityId:  patient.id,
              typ:       'PATIENT',
              revokedBy: currentUser?.email || 'admin',
              grund:     'Manuell deaktiviert',
            });
            if (result.success) {
              const updated = { ...qrCodes };
              delete updated[patient.id];
              setQrCodes(updated);
              Alert.alert('Deaktiviert', 'QR-Code fuer ' + patient.name + ' wurde deaktiviert.');
            }
          },
        },
      ]
    );
  };

  const handleShowQR = (patient: any) => {
    setSelected(patient);
    setShowQR(true);
  };

  return (
    <Modal visible={sichtbar} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.modal}>

          {/* Header */}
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
              const hatQR      = !!qrCodes[p.id];
              const isLoading  = generating === p.id;

              return (
                <View key={i} style={s.patientZeile}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.patientName}>{p.name}</Text>
                    <Text style={s.patientSub}>PG {p.pflegegrad}</Text>
                    {hatQR && (
                      <View style={s.aktivBadge}>
                        <Text style={s.aktivText}>QR aktiv</Text>
                      </View>
                    )}
                  </View>

                  <View style={s.btnGruppe}>
                    {isLoading ? (
                      <ActivityIndicator color={COLORS.primary} />
                    ) : (
                      <>
                        {hatQR && (
                          <TouchableOpacity
                            style={[s.btn, { backgroundColor: COLORS.primary }]}
                            onPress={() => handleShowQR(p)}>
                            <Text style={s.btnText}>Anzeigen</Text>
                          </TouchableOpacity>
                        )}
                        {istAdmin && (
                          <TouchableOpacity
                            style={[s.btn, { backgroundColor: hatQR ? COLORS.success : COLORS.primary }]}
                            onPress={() => handleGenerate(p)}>
                            <Text style={s.btnText}>{hatQR ? 'Neu' : 'Erstellen'}</Text>
                          </TouchableOpacity>
                        )}
                        {hatQR && istAdmin && (
                          <TouchableOpacity
                            style={[s.btn, { backgroundColor: COLORS.danger }]}
                            onPress={() => handleRevoke(p)}>
                            <Text style={s.btnText}>Sperren</Text>
                          </TouchableOpacity>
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

      {/* QR-Code Anzeige Modal */}
      <Modal visible={showQR} animationType="fade" transparent>
        <View style={s.qrOverlay}>
          <View style={s.qrBox}>
            <Text style={s.qrTitel}>{selectedPatient?.name}</Text>
            <Text style={s.qrSub}>PG {selectedPatient?.pflegegrad}</Text>

            {selectedPatient && qrCodes[selectedPatient.id] && (
              <View style={s.qrContainer}>
                <QRCode
                  value={qrCodes[selectedPatient.id]}
                  size={220}
                  color={COLORS.black}
                  backgroundColor="white"
                />
              </View>
            )}

            <Text style={s.qrHinweis}>
              Diesen QR-Code am Tuerschild anbringen.
              Pflegekraft scannt beim Ankommen und Verlassen.
            </Text>

            <TouchableOpacity
              style={[s.btn, { backgroundColor: COLORS.primary, width: '100%', marginTop: 8 }]}
              onPress={() => setShowQR(false)}>
              <Text style={s.btnText}>Schliessen</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal:        { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  titel:        { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  closeBtn:     { padding: 4 },
  closeText:    { fontSize: 18, color: COLORS.grayDark, fontWeight: 'bold' },
  hinweis:      { backgroundColor: COLORS.warning + '15', padding: 10, borderRadius: 8, marginBottom: 12 },
  hinweisText:  { fontSize: 13, color: COLORS.warning, fontWeight: 'bold' },
  patientZeile: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#f8f9fa', marginBottom: 8, gap: 10 },
  patientName:  { fontSize: 14, fontWeight: 'bold', color: '#222' },
  patientSub:   { fontSize: 12, color: '#888', marginTop: 2 },
  aktivBadge:   { backgroundColor: COLORS.success + '20', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start', marginTop: 4 },
  aktivText:    { fontSize: 10, color: COLORS.success, fontWeight: 'bold' },
  btnGruppe:    { flexDirection: 'column', gap: 6, alignItems: 'flex-end' },
  btn:          { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, alignItems: 'center', minWidth: 80 },
  btnText:      { fontSize: 12, fontWeight: 'bold', color: '#fff' },
  qrOverlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  qrBox:        { backgroundColor: COLORS.white, borderRadius: 20, padding: 24, alignItems: 'center', width: '100%' },
  qrTitel:      { fontSize: 20, fontWeight: 'bold', color: COLORS.black, marginBottom: 4 },
  qrSub:        { fontSize: 13, color: '#888', marginBottom: 20 },
  qrContainer:  { padding: 16, backgroundColor: '#fff', borderRadius: 12, elevation: 4, marginBottom: 16 },
  qrHinweis:    { fontSize: 12, color: '#666', textAlign: 'center', lineHeight: 18, marginTop: 8 },
});
