import { useState, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { NACHRICHTEN, KI_RISIKEN, EINSAETZE_INIT } from '../../../app/constants/data';

interface UseDashboardProps {
  currentUser: any;
  patienten: any[];
  dienstplan: any[];
}

export function useDashboard({ currentUser, patienten, dienstplan }: UseDashboardProps) {
  // === UI State ===
  const [refreshing, setRefreshing] = useState(false);
  const [aktiverBereich, setAktiverBereich] = useState('pflege');
  const [aktiveTab, setAktiveTab] = useState('dashboard');
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientTab, setPatientTab] = useState('uebersicht');
  const [showSOS, setShowSOS] = useState(false);
  const [showKI, setShowKI] = useState(false);
  const [showFAB, setShowFAB] = useState(false);
  const [showLeistung, setShowLeistung] = useState(false);

  // === KI State ===
  const [kiInput, setKiInput] = useState('');
  const [kiMessages, setKiMessages] = useState([
    { rolle: 'ki', text: 'Guten Morgen! Ich bin dein KI-Assistent. Heute hast du 4 Einsätze. Frau Mustermann hat erhöhten Blutzucker — soll ich den Arzt informieren?' }
  ]);

  // === Daten State ===
  const [einsaetze, setEinsaetze] = useState(EINSAETZE_INIT);
  const [pushSettings, setPushSettings] = useState({ nachrichten: true, vitalwerte: true, medikamente: true, dienstplan: true });
  const [biometrie, setBiometrie] = useState(false);
  const [leistungen, setLeistungen] = useState([
    { id: 'l1', name: 'Körperpflege', code: 'SGB XI §36', status: 'offen', patient: 'Erika Mustermann' },
    { id: 'l2', name: 'Medikamentengabe', code: 'SGB XI §36', status: 'offen', patient: 'Erika Mustermann' },
    { id: 'l3', name: 'Mobilisation', code: 'SGB XI §36', status: 'erledigt', patient: 'Hans Weber' },
    { id: 'l4', name: 'Verbandswechsel', code: 'SGB V §37', status: 'offen', patient: 'Hans Weber' },
  ]);

  // === Berechnete Werte ===
  const meinDienstplan = useMemo(() =>
    dienstplan.filter(d => d.mitarbeiter_email === currentUser?.email),
    [dienstplan, currentUser],
  );
  const offeneEinsaetze = useMemo(() => einsaetze.filter(e => e.status === 'offen').length, [einsaetze]);
  const ungelesene = useMemo(() => NACHRICHTEN.filter(n => n.ungelesen).length, []);
  const offeneLeistungen = useMemo(() => leistungen.filter(l => l.status === 'offen').length, [leistungen]);
  const warnungen = useMemo(() =>
    patienten.flatMap(p => (p.warnungen || []).map((w: string) => ({ patient: p.name, warnung: w }))),
    [patienten],
  );

  // === Aktionen ===
  const handleKiSenden = useCallback(() => {
    if (!kiInput.trim()) return;
    const frage = kiInput.toLowerCase();
    let antwort = '🤖 Ich analysiere die Daten...';
    const risiko = KI_RISIKEN.find(r => frage.includes(r.trigger));
    if (risiko) {
      antwort = `⚠️ ${risiko.titel}\n\nEmpfohlene Maßnahmen:\n${risiko.massnahmen.map(m => `• ${m}`).join('\n')}\n\n📋 Beratungsprotokoll "${risiko.protokoll}" wird erstellt.\n✅ PDL und Arzt werden informiert.`;
    } else if (frage.includes('einsatz')) {
      antwort = `📅 Heute ${offeneEinsaetze} offene Einsätze.`;
    } else if (frage.includes('medikament')) {
      antwort = '💊 Ausstehend: Metformin 500mg (08:00) · Aspirin 100mg (09:30)';
    }
    setKiMessages(prev => [...prev, { rolle: 'user', text: kiInput }, { rolle: 'ki', text: antwort }]);
    setKiInput('');
  }, [kiInput, offeneEinsaetze]);

  const handleLeistungQuittieren = useCallback((id: string) => {
    Alert.alert('✅ Leistung quittieren', 'Leistung als erbracht markieren?', [
      { text: '✅ Bestätigen', onPress: () => {
        setLeistungen(prev => prev.map(l => l.id === id ? { ...l, status: 'erledigt' } : l));
        Alert.alert('✅', 'Leistung quittiert!');
      }},
      { text: 'Abbrechen', style: 'cancel' },
    ]);
  }, []);

  const handleEinsatzStarten = useCallback((id: string) => {
    setEinsaetze(prev => prev.map(x => x.id === id ? { ...x, status: 'erledigt' } : x));
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const closePatient = useCallback(() => {
    setSelectedPatient(null);
    setPatientTab('uebersicht');
  }, []);

  return {
    // UI State
    refreshing,
    aktiverBereich, setAktiverBereich,
    aktiveTab, setAktiveTab,
    selectedPatient, setSelectedPatient,
    patientTab, setPatientTab,
    showSOS, setShowSOS,
    showKI, setShowKI,
    showFAB, setShowFAB,
    showLeistung, setShowLeistung,

    // KI
    kiInput, setKiInput,
    kiMessages,
    handleKiSenden,

    // Daten
    einsaetze,
    leistungen,
    pushSettings, setPushSettings,
    biometrie, setBiometrie,

    // Berechnete Werte
    meinDienstplan,
    offeneEinsaetze,
    ungelesene,
    offeneLeistungen,
    warnungen,

    // Aktionen
    handleLeistungQuittieren,
    handleEinsatzStarten,
    onRefresh,
    closePatient,
  };
}
