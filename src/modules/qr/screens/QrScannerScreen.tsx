import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, Platform, PermissionsAndroid,
} from 'react-native';
import { Camera, useCameraDevices, useCodeScanner } from 'react-native-vision-camera';
import Geolocation from 'react-native-geolocation-service';
import firestore from '@react-native-firebase/firestore';
import { COLORS } from '../../../app/constants/colors';

interface QrScannerScreenProps {
  currentUser: any;
  onClose: () => void;
}

type ScanStatus = 'scanning' | 'processing' | 'success' | 'error';

export function QrScannerScreen({ currentUser, onClose }: QrScannerScreenProps) {
  const [hasPermission, setHasPermission] = useState(false);
  const [status, setStatus] = useState<ScanStatus>('scanning');
  const [statusText, setStatusText] = useState('QR-Code scannen');
  const [offenerEinsatz, setOffenerEinsatz] = useState<any>(null);
  const scannedRef = useRef(false);
  const devices = useCameraDevices();
  const device = devices.find(d => d.position === 'back');

  useEffect(() => {
    requestPermissions();
    checkOffenerEinsatz();
  }, []);

  const requestPermissions = async () => {
    if (Platform.OS === 'android') {
      const camPerm = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        { title: 'Kamera', message: 'Synviva benoetigt Kamerazugriff zum QR-Scannen.', buttonPositive: 'OK' }
      );
      const locPerm = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        { title: 'Standort', message: 'Synviva benoetigt GPS fuer die Zeiterfassung.', buttonPositive: 'OK' }
      );
      setHasPermission(
        camPerm === PermissionsAndroid.RESULTS.GRANTED &&
        locPerm === PermissionsAndroid.RESULTS.GRANTED
      );
    } else {
      const cp = await Camera.requestCameraPermission();
      setHasPermission(cp === 'granted');
    }
  };

  const checkOffenerEinsatz = async () => {
    if (!currentUser?.email) return;
    try {
      const snap = await firestore()
        .collection('qr_einsaetze')
        .where('mitarbeiterEmail', '==', currentUser.email)
        .where('status', '==', 'aktiv')
        .orderBy('checkinAt', 'desc')
        .limit(1)
        .get();
      if (!snap.empty) {
        setOffenerEinsatz({ id: snap.docs[0].id, ...snap.docs[0].data() });
      }
    } catch {}
  };

  const getGPS = (): Promise<{ lat: number; lng: number } | null> => {
    return new Promise(resolve => {
      Geolocation.getCurrentPosition(
        pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
      );
    });
  };

  const parseQrCode = (data: string): { typ: string; patientId: string } | null => {
    try {
      // Format: synviva://patient/PATIENT_ID oder synviva://timetrack/PATIENT_ID
      if (data.startsWith('synviva://')) {
        const parts = data.replace('synviva://', '').split('/');
        if (parts.length >= 2) {
          return { typ: parts[0].toUpperCase(), patientId: parts[1] };
        }
      }
      // Fallback: direkte patientId
      if (data.length > 10) {
        return { typ: 'PATIENT', patientId: data };
      }
      return null;
    } catch {
      return null;
    }
  };

  const handleCheckin = async (patientId: string, gps: { lat: number; lng: number } | null) => {
    const datum = new Date().toLocaleDateString('de-DE');
    const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

    // Patient laden
    const patSnap = await firestore().collection('patienten').doc(patientId).get();
    const patient = patSnap.exists ? patSnap.data() : null;
    const patientName = patient?.name || 'Unbekannt';

    // Einsatz in Firestore anlegen
    await firestore().collection('qr_einsaetze').add({
      patientId,
      patientName,
      mitarbeiterEmail: currentUser.email,
      mitarbeiterName: currentUser.name || currentUser.email,
      checkinAt: firestore.FieldValue.serverTimestamp(),
      checkinDatum: datum,
      checkinUhrzeit: uhrzeit,
      gpsLat: gps?.lat || null,
      gpsLng: gps?.lng || null,
      gpsVerifiziert: gps !== null,
      status: 'aktiv',
      erstelltAm: firestore.FieldValue.serverTimestamp(),
    });

    setOffenerEinsatz({ patientId, patientName });
    setStatus('success');
    setStatusText('Eingecheckt bei ' + patientName + '\nUhrzeit: ' + uhrzeit);
  };

  const handleCheckout = async (gps: { lat: number; lng: number } | null) => {
    if (!offenerEinsatz) return;

    const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    const checkinTime = offenerEinsatz.checkinAt?.toDate?.() || new Date();
    const dauerMin = Math.round((Date.now() - checkinTime.getTime()) / 60000);

    await firestore().collection('qr_einsaetze').doc(offenerEinsatz.id).update({
      checkoutAt: firestore.FieldValue.serverTimestamp(),
      checkoutUhrzeit: uhrzeit,
      dauerMin,
      checkoutGpsLat: gps?.lat || null,
      checkoutGpsLng: gps?.lng || null,
      status: 'abgeschlossen',
    });

    setStatus('success');
    setStatusText(
      'Ausgecheckt bei ' + offenerEinsatz.patientName +
      '\nDauer: ' + dauerMin + ' Min\nUhrzeit: ' + uhrzeit
    );
    setOffenerEinsatz(null);
  };

  const codeScanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: async (codes) => {
      if (scannedRef.current || status !== 'scanning') return;
      const code = codes[0];
      if (!code?.value) return;

      scannedRef.current = true;
      setStatus('processing');
      setStatusText('Verarbeite...');

      try {
        const gps = await getGPS();
        const parsed = parseQrCode(code.value);

        if (!parsed) {
          setStatus('error');
          setStatusText('Unbekannter QR-Code');
          setTimeout(() => { setStatus('scanning'); setStatusText('QR-Code scannen'); scannedRef.current = false; }, 2000);
          return;
        }

        // Offener Einsatz -> Checkout
        if (offenerEinsatz && offenerEinsatz.patientId === parsed.patientId) {
          await handleCheckout(gps);
        } else {
          // Kein offener Einsatz oder anderer Patient -> Checkin
          if (offenerEinsatz) {
            Alert.alert(
              'Offener Einsatz',
              'Du hast noch einen offenen Einsatz bei ' + offenerEinsatz.patientName + '. Zuerst auschecken?',
              [
                { text: 'Abbrechen', onPress: () => { scannedRef.current = false; setStatus('scanning'); setStatusText('QR-Code scannen'); } },
                { text: 'Auschecken', onPress: async () => { await handleCheckout(gps); } },
              ]
            );
            return;
          }
          await handleCheckin(parsed.patientId, gps);
        }

        setTimeout(() => { onClose(); }, 2500);
      } catch (e: any) {
        setStatus('error');
        setStatusText('Fehler: ' + (e.message || 'Unbekannt'));
        setTimeout(() => { setStatus('scanning'); setStatusText('QR-Code scannen'); scannedRef.current = false; }, 2500);
      }
    },
  });

  if (!hasPermission) {
    return (
      <View style={s.container}>
        <View style={s.permissionBox}>
          <Text style={s.permissionTitle}>Berechtigung benoetigt</Text>
          <Text style={s.permissionText}>Kamera und GPS-Zugriff sind fuer den QR-Scanner erforderlich.</Text>
          <TouchableOpacity style={s.btn} onPress={requestPermissions}>
            <Text style={s.btnText}>Berechtigungen erteilen</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.btn, { backgroundColor: '#f5f5f5', marginTop: 8 }]} onPress={onClose}>
            <Text style={[s.btnText, { color: COLORS.grayDark }]}>Abbrechen</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={s.container}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ color: '#fff', marginTop: 12 }}>Kamera wird geladen...</Text>
      </View>
    );
  }

  const statusFarbe = status === 'success' ? COLORS.success : status === 'error' ? COLORS.danger : status === 'processing' ? COLORS.warning : COLORS.primary;

  return (
    <View style={s.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={status === 'scanning'}
        codeScanner={codeScanner}
      />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={onClose} style={s.closeBtn}>
          <Text style={s.closeText}>X</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>QR-Scanner</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Offener Einsatz Banner */}
      {offenerEinsatz && (
        <View style={s.offenerBanner}>
          <Text style={s.offenerText}>
            Aktiver Einsatz: {offenerEinsatz.patientName}
          </Text>
          <Text style={s.offenerSub}>QR-Code scannen zum Auschecken</Text>
        </View>
      )}

      {/* Scanner Rahmen */}
      <View style={s.scannerArea}>
        <View style={s.scannerFrame}>
          <View style={[s.corner, s.cornerTL]} />
          <View style={[s.corner, s.cornerTR]} />
          <View style={[s.corner, s.cornerBL]} />
          <View style={[s.corner, s.cornerBR]} />
          {status === 'processing' && (
            <ActivityIndicator size="large" color={COLORS.warning} />
          )}
          {status === 'success' && (
            <Text style={{ fontSize: 48, color: COLORS.success }}>OK</Text>
          )}
          {status === 'error' && (
            <Text style={{ fontSize: 48, color: COLORS.danger }}>!</Text>
          )}
        </View>
      </View>

      {/* Status Banner */}
      <View style={[s.statusBanner, { backgroundColor: statusFarbe }]}>
        <Text style={s.statusText}>{statusText}</Text>
      </View>

      {/* Info */}
      {!offenerEinsatz && status === 'scanning' && (
        <View style={s.infoBox}>
          <Text style={s.infoText}>QR-Code am Tuerschild des Patienten scannen</Text>
        </View>
      )}
    </View>
  );
}

const CORNER_SIZE = 24;
const CORNER_WIDTH = 3;

const s = StyleSheet.create({
  container:       { flex: 1, backgroundColor: '#000' },
  header:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Platform.OS === 'ios' ? 50 : 40, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: 'rgba(0,0,0,0.6)' },
  headerTitle:     { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  closeBtn:        { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  closeText:       { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  offenerBanner:   { backgroundColor: COLORS.success, padding: 12, alignItems: 'center' },
  offenerText:     { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  offenerSub:      { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  scannerArea:     { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scannerFrame:    { width: 240, height: 240, justifyContent: 'center', alignItems: 'center' },
  corner:          { position: 'absolute', width: CORNER_SIZE, height: CORNER_SIZE, borderColor: '#fff' },
  cornerTL:        { top: 0, left: 0, borderTopWidth: CORNER_WIDTH, borderLeftWidth: CORNER_WIDTH },
  cornerTR:        { top: 0, right: 0, borderTopWidth: CORNER_WIDTH, borderRightWidth: CORNER_WIDTH },
  cornerBL:        { bottom: 0, left: 0, borderBottomWidth: CORNER_WIDTH, borderLeftWidth: CORNER_WIDTH },
  cornerBR:        { bottom: 0, right: 0, borderBottomWidth: CORNER_WIDTH, borderRightWidth: CORNER_WIDTH },
  statusBanner:    { padding: 16, alignItems: 'center', margin: 16, borderRadius: 12 },
  statusText:      { color: '#fff', fontSize: 15, fontWeight: 'bold', textAlign: 'center' },
  infoBox:         { backgroundColor: 'rgba(0,0,0,0.6)', padding: 12, margin: 16, borderRadius: 10, alignItems: 'center' },
  infoText:        { color: 'rgba(255,255,255,0.8)', fontSize: 13, textAlign: 'center' },
  permissionBox:   { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  permissionTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  permissionText:  { color: 'rgba(255,255,255,0.7)', fontSize: 14, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  btn:             { backgroundColor: COLORS.primary, padding: 14, borderRadius: 12, width: '100%', alignItems: 'center' },
  btnText:         { color: '#fff', fontSize: 14, fontWeight: 'bold' },
});
