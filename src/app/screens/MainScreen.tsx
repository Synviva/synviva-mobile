import React, { useState, useCallback } from 'react';
import { useAppData } from '../providers/AppProvider';
import { AppTabs, TabName } from '../navigation/AppTabs';
import { DashboardScreen } from '../../modules/dashboard/screens/DashboardScreen';
import firestore from '@react-native-firebase/firestore';
import { Alert } from 'react-native';

interface MainScreenProps {
  currentUser: any;
  loggedIn: boolean;
  handleLogout: () => void;
  istAdmin: boolean;
  meinFoto: string | null;
}

export function MainScreen({ currentUser, handleLogout, istAdmin, meinFoto }: MainScreenProps) {
  const { mitarbeiter, patienten, dienstplan } = useAppData();
  const [aktiveTab, setAktiveTab] = useState<TabName>('dashboard');
  const [aktiverBereich, setAktiverBereich] = useState('pflege');
  const [showFAB, setShowFAB] = useState(false);
  const [showSOS, setShowSOS] = useState(false);
  const [showKI, setShowKI] = useState(false);
  const [showLeistung, setShowLeistung] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [biometrie, setBiometrie] = useState(false);
  const [pushSettings, setPushSettings] = useState({ nachrichten: true, vitalwerte: true });
  const [einsaetze, setEinsaetze] = useState<any[]>([]);
  const [leistungen, setLeistungen] = useState<any[]>([]);

  const heute = new Date().toLocaleDateString('de-DE');

  const meinDienstplan = dienstplan.filter(
    (d: any) => d.mitarbeiter_email === currentUser?.email && d.datum === heute
  );

  const offeneEinsaetze = einsaetze.filter((e: any) => e.status !== 'erledigt').length;
  const ungelesene = 0;
  const offeneLeistungen = leistungen.filter((l: any) => l.status !== 'erledigt').length;
  const warnungen = patienten
    .filter((p: any) => (p.warnungen || []).length > 0)
    .flatMap((p: any) => p.warnungen.map((w: string) => ({ patient: p.name, warnung: w })));

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const handleLeistungQuittieren = async (id: string) => {
    try {
      await firestore().collection('leistungen').doc(id).update({
        status: 'erledigt',
        erledigtVon: currentUser?.email,
        erledigtAm: firestore.FieldValue.serverTimestamp(),
      });
    } catch (e) {
      Alert.alert('Fehler', 'Leistung konnte nicht quittiert werden.');
    }
  };

  const handleEinsatzStarten = async (id: string) => {
    try {
      await firestore().collection('einsaetze').doc(id).update({ status: 'aktiv' });
    } catch (e) {
      Alert.alert('Fehler', 'Einsatz konnte nicht gestartet werden.');
    }
  };

  return (
    <DashboardScreen
      currentUser={currentUser}
      istAdmin={istAdmin}
      meinFoto={meinFoto}
      mitarbeiter={mitarbeiter}
      patienten={patienten}
      handleLogout={handleLogout}
      refreshing={refreshing}
      aktiverBereich={aktiverBereich}
      setAktiverBereich={setAktiverBereich}
      aktiveTab={aktiveTab}
      setAktiveTab={setAktiveTab}
      setShowSOS={setShowSOS}
      setShowKI={setShowKI}
      showFAB={showFAB}
      setShowFAB={setShowFAB}
      setShowLeistung={setShowLeistung}
      einsaetze={einsaetze}
      leistungen={leistungen}
      pushSettings={pushSettings}
      setPushSettings={setPushSettings}
      biometrie={biometrie}
      setBiometrie={setBiometrie}
      meinDienstplan={meinDienstplan}
      offeneEinsaetze={offeneEinsaetze}
      ungelesene={ungelesene}
      offeneLeistungen={offeneLeistungen}
      warnungen={warnungen}
      handleLeistungQuittieren={handleLeistungQuittieren}
      handleEinsatzStarten={handleEinsatzStarten}
      onRefresh={onRefresh}
    />
  );
}