import { useState, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import firestore from '@react-native-firebase/firestore';

interface PushSettings {
  nachrichten: boolean;
  vitalwerte: boolean;
  medikamente: boolean;
  dienstplan: boolean;
}

export function useMeinBereich(currentUser: any, dienstplan: any[]) {
  const [pushSettings, setPushSettings] = useState<PushSettings>({
    nachrichten: true,
    vitalwerte: true,
    medikamente: true,
    dienstplan: true,
  });
  const [biometrie, setBiometrie] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [schriftgroesse, setSchriftgroesse] = useState<'normal' | 'gross'>('normal');

  const meinDienstplan = useMemo(() =>
    dienstplan.filter(d => d.mitarbeiter_email === currentUser?.email),
    [dienstplan, currentUser],
  );

  const istAdmin = useMemo(() => currentUser?.rolle === 'admin', [currentUser]);

  const meinFoto = useMemo(() => {
    const fotos: Record<string, string> = {
      'bouziane@synviva.de': 'https://randomuser.me/api/portraits/women/32.jpg',
      'pflege@synviva.de': 'https://randomuser.me/api/portraits/women/44.jpg',
      'schmidt@synviva.de': 'https://randomuser.me/api/portraits/men/45.jpg',
      'weber@synviva.de': 'https://randomuser.me/api/portraits/women/55.jpg',
    };
    return currentUser?.email ? fotos[currentUser.email] || null : null;
  }, [currentUser]);

  const handlePushSetting = useCallback((key: keyof PushSettings, value: boolean) => {
    setPushSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  const handlePasswortAendern = useCallback(() => {
    Alert.alert('🔐 PIN ändern', 'Neue PIN eingeben', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Ändern',
        onPress: () => Alert.alert('✅', 'PIN-Änderung wird in der nächsten Version unterstützt.'),
      },
    ]);
  }, []);

  const handleDatenExport = useCallback(async () => {
    try {
      Alert.alert('📊 Datenexport', 'Welche Daten möchten Sie exportieren?', [
        {
          text: '📋 Meine Einsätze',
          onPress: () => Alert.alert('✅', 'Einsatz-Export wird vorbereitet...'),
        },
        {
          text: '📅 Mein Dienstplan',
          onPress: () => Alert.alert('✅', 'Dienstplan-Export wird vorbereitet...'),
        },
        { text: 'Abbrechen', style: 'cancel' },
      ]);
    } catch (_) {
      Alert.alert('Fehler', 'Export konnte nicht gestartet werden.');
    }
  }, []);

  const handleFeedback = useCallback(() => {
    Alert.alert('💬 Feedback', 'Wie können wir Synviva verbessern?', [
      { text: '⭐ Bewerten', onPress: () => Alert.alert('⭐', 'Danke für dein Feedback!') },
      { text: '🐛 Bug melden', onPress: () => Alert.alert('🐛', 'Bug-Report wird erstellt...') },
      { text: 'Abbrechen', style: 'cancel' },
    ]);
  }, []);

  return {
    pushSettings,
    handlePushSetting,
    biometrie,
    setBiometrie,
    darkMode,
    setDarkMode,
    schriftgroesse,
    setSchriftgroesse,
    meinDienstplan,
    istAdmin,
    meinFoto,
    handlePasswortAendern,
    handleDatenExport,
    handleFeedback,
  };
}
