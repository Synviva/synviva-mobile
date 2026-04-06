import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  Modal, ScrollView, Alert, StyleSheet, ActivityIndicator,
} from 'react-native';
import { COLORS } from '../../../app/constants/colors';
import {
  bewerteAmpel,
  bewerteHypoglykaemie,
  berechneDosisanzeige,
  berechneTrend,
} from '../../../service/utils/insulin';
import type { Regelwerk, BzWert } from '../../../shared/types/diabetes';
import firestore from '@react-native-firebase/firestore';

interface BzErfassungModalProps {
  sichtbar: boolean;
  onSchliessen: () => void;
  onGespeichert: () => void;
  patientId: string;
  patientName: string;
  mitarbeiterEmail: string;
  mitarbeiterName: string;
  istAdmin: boolean;
  regelwerk: Regelwerk | null;
  letzteWerte: number[];
}

type Messkontext = BzWert['messkontext'];

const MESSKONTEXTE: { key: Messkontext; label: string; icon: string }[] = [
  { key: 'nuechtern', label: 'Nüchtern', icon: '🌅' },
  { key: 'vor_mahlzeit', label: 'Vor Mahlzeit', icon: '🍽️' },
  { key: 'postprandial', label: 'Nach Mahlzeit', icon: '✅' },
  { key: 'bedtime', label: 'Schlafenszeit', icon: '🌙' },
  { key: 'sonstige', label: 'Sonstige', icon: '📋' },
];

export function BzErfassungModal({
  sichtbar, onSchliessen, onGespeichert,
  patientId, patientName, mitarbeiterEmail, mitarbeiterName,
  regelwerk, letzteWerte,
}: BzErfassungModalProps) {
  const [wertInput, setWertInput] = useState('');
  const [messkontext, setMesskontext] = useState<Messkontext>('nuechtern');
  const [anmerkungen, setAnmerkungen] = useState('');
  const [saving, setSaving] = useState(false);

  const wert = parseFloat(wertInput);
  const wertGueltig = !isNaN(wert) && wert > 0 && wert < 1000;

  // Live-Bewertung
  const ampel = wertGueltig && regelwerk ? bewerteAmpel(wert, regelwerk) : null;
  const hypo = wertGueltig && regelwerk ? bewerteHypoglykaemie(wert, regelwerk) : null;
  const dosis = wertGueltig && regelwerk ? berechneDosisanzeige(wert, regelwerk) : null;
  const trendWerte = [...letzteWerte.slice(-2), wert].filter(v => !isNaN(v));
  const trend = wertGueltig ? berechneTrend(trendWerte) : null;

  const handleSpeichern = async () => {
    if (!wertGueltig) {
      Alert.alert('Hinweis', 'Bitte gültigen BZ-Wert eingeben (1–999 mg/dl).');
      return;
    }

    setSaving(true);
    try {
      const datum = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      const bzDaten = {
        patientId,
        patientName,
        wert,
        einheit: 'mg/dl',
        messkontext,
        anmerkungen: anmerkungen.trim(),
        datum,
        uhrzeit,
        messzeitpunkt: new Date().toISOString(),
        ampelStatus: ampel?.status || 'gruen',
        hypoglykaemieStufe: hypo?.stufe || 'normal',
        dosisanzeige: dosis || null,
        trendwert: trend?.wert || 0,
        erstelltVon: mitarbeiterEmail,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
        regelwerkVersion: regelwerk?.metadata?.version || 'kein-schema',
      };

      await firestore().collection('bz_werte').add(bzDaten);

      // Audit
      await firestore().collection('audit_trail').add({
        entityTyp: 'bz_wert',
        aktion: 'ERSTELLT',
        neuerWert: bzDaten,
        benutzer: mitarbeiterEmail,
        zeitstempel: firestore.FieldValue.serverTimestamp(),
      });

      // Eskalation
      if (hypo) {
        await firestore().collection('pdl_meldungen').add({
          typ: 'hypoglykaemie',
          patient: patientName,
          meldung: `Hypoglykämie (${hypo.stufe}): BZ ${wert} mg/dl`,
          datum,
          status: 'offen',
          erstelltVon: mitarbeiterEmail,
          erstelltAm: firestore.FieldValue.serverTimestamp(),
        });

        if (hypo.stufe === 'dunkelrot') {
          await firestore().collection('uebergaben').add({
            von: mitarbeiterEmail,
            an: 'PDL',
            datum,
            uhrzeit,
            inhalt: `🚨 HOCHKRITISCH: BZ ${wert} mg/dl bei ${patientName} — Arzt sofort informieren!`,
            patient: patientName,
            prioritaet: 'kritisch',
            gelesen: false,
            erstelltAm: firestore.FieldValue.serverTimestamp(),
          });
        }
      }

      // Reset
      setWertInput('');
      setAnmerkungen('');
      setMesskontext('nuechtern');
      onGespeichert();
      onSchliessen();

      // Ergebnis anzeigen
      if (hypo?.stufe === 'dunkelrot') {
        Alert.alert('🚨 HOCHKRITISCH', `BZ ${wert} mg/dl\nArzt sofort informieren!\nPDL wurde benachrichtigt.`);
      } else if (hypo?.stufe === 'rot') {
        Alert.alert('🔴 Kritisch', `BZ ${wert} mg/dl\nPDL wurde informiert.`);
      } else if (hypo?.stufe === 'orange') {
        Alert.alert('🟠 Warnung', `BZ ${wert} mg/dl\nEngmaschige Kontrolle erforderlich.`);
      } else if (ampel?.status === 'rot') {
        Alert.alert('🔴 Hyperglykämie', `BZ ${wert} mg/dl\n${dosis?.arztKontakt ? 'Arzt kontaktieren!' : `Dosisanzeige: ${dosis?.einheiten} IE`}`);
      } else {
        Alert.alert('✅ Gespeichert', `BZ ${wert} mg/dl dokumentiert.${dosis && !dosis.arztKontakt ? `\nDosisanzeige: ${dosis.einheiten} IE` : ''}`);
      }
    } catch (e: any) {
      Alert.alert('Fehler', e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={sichtbar} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.modal}>
          <View style={s.header}>
            <Text style={s.titel}>💧 BZ-Wert erfassen</Text>
            <TouchableOpacity onPress={onSchliessen}>
              <Text style={s.schliessen}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={s.patientInfo}>Patient: {patientName}</Text>

          {!regelwerk && (
            <View style={[s.banner, { backgroundColor: COLORS.warning + '20' }]}>
              <Text style={{ color: COLORS.warning, fontSize: 12, fontWeight: 'bold' }}>
                ⚠️ Kein aktives Regelwerk — nur Dokumentation möglich
              </Text>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Messkontext */}
            <Text style={s.label}>Messkontext</Text>
            <View style={s.kontextRow}>
              {MESSKONTEXTE.map(k => (
                <TouchableOpacity
                  key={k.key}
                  style={[s.kontextBtn, messkontext === k.key && s.kontextBtnAktiv]}
                  onPress={() => setMesskontext(k.key)}>
                  <Text style={{ fontSize: 18 }}>{k.icon}</Text>
                  <Text style={[s.kontextText, messkontext === k.key && s.kontextTextAktiv]}>
                    {k.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* BZ-Eingabe */}
            <Text style={s.label}>BZ-Wert (mg/dl)</Text>
            <View style={[s.wertRow,
              ampel?.status === 'rot' && s.wertRowRot,
              ampel?.status === 'gelb' && s.wertRowGelb,
              ampel?.status === 'gruen' && s.wertRowGruen,
            ]}>
              <Text style={{ fontSize: 28, marginRight: 8 }}>💧</Text>
              <TextInput
                style={s.wertInput}
                placeholder="z.B. 120"
                placeholderTextColor="#ccc"
                value={wertInput}
                onChangeText={setWertInput}
                keyboardType="numeric"
                autoFocus
                maxLength={3}
              />
              <Text style={s.einheit}>mg/dl</Text>
            </View>

            {/* Live-Ampel */}
            {ampel && wertGueltig && (
              <View style={[s.banner, { backgroundColor: ampel.farbe + '20' }]}>
                <Text style={{ color: ampel.farbe, fontSize: 13, fontWeight: 'bold' }}>
                  {ampel.icon} {ampel.status === 'gruen' ? 'Im Zielbereich' :
                    ampel.status === 'gelb' ? 'Außerhalb Zielbereich' : '🚨 Kritischer Wert!'}
                </Text>
              </View>
            )}

            {/* Hypo-Warnung */}
            {hypo && (
              <View style={[s.banner, { backgroundColor: '#7F1D1D20' }]}>
                <Text style={{ color: '#7F1D1D', fontSize: 12, fontWeight: 'bold' }}>
                  🚨 Hypoglykämie ({hypo.stufe}): {hypo.aktion}
                </Text>
              </View>
            )}

            {/* Trend */}
            {trend && wertGueltig && letzteWerte.length > 0 && (
              <View style={[s.banner, { backgroundColor: trend.farbe + '15' }]}>
                <Text style={{ color: trend.farbe, fontSize: 12, fontWeight: 'bold' }}>
                  📈 Trend: {trend.label} ({trend.wert}/20)
                </Text>
              </View>
            )}

            {/* Dosisanzeige */}
            {dosis && wertGueltig && regelwerk && (
              <View style={[s.dosisBox, { backgroundColor: dosis.arztKontakt ? COLORS.danger + '10' : COLORS.primary + '10' }]}>
                <Text style={s.dosisTitle}>💉 Dosisanzeige gemäß ärztlicher Anordnung</Text>
                {dosis.arztKontakt ? (
                  <Text style={{ color: COLORS.danger, fontSize: 18, fontWeight: 'bold' }}>
                    🚨 Arzt kontaktieren
                  </Text>
                ) : (
                  <Text style={{ color: COLORS.primary, fontSize: 24, fontWeight: 'bold' }}>
                    {dosis.einheiten} Einheiten IE
                  </Text>
                )}
                <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                  {dosis.begruendung}
                </Text>
                <Text style={{ fontSize: 10, color: '#999', marginTop: 4, fontStyle: 'italic' }}>
                  ⚕️ Keine Therapieempfehlung — gemäß ärztlicher Anordnung
                </Text>
              </View>
            )}

            {/* Zielbereich Info */}
            {regelwerk && (
              <View style={s.regelwerkInfo}>
                <Text style={{ fontSize: 11, color: '#666' }}>
                  🎯 Zielbereich: {regelwerk.glukoseziel.untere_grenze}–{regelwerk.glukoseziel.obere_grenze} mg/dl · v{regelwerk.metadata?.version}
                </Text>
              </View>
            )}

            {/* Anmerkungen */}
            <Text style={s.label}>Anmerkungen (optional)</Text>
            <TextInput
              style={s.textArea}
              placeholder="z.B. nüchtern, nach Belastung..."
              placeholderTextColor="#999"
              value={anmerkungen}
              onChangeText={setAnmerkungen}
              multiline
              numberOfLines={2}
              textAlignVertical="top"
            />
          </ScrollView>

          <View style={s.aktionen}>
            <TouchableOpacity style={s.abbrechenBtn} onPress={onSchliessen}>
              <Text style={s.abbrechenText}>Abbrechen</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.speichernBtn,
                { backgroundColor: ampel?.status === 'rot' ? COLORS.danger : COLORS.success },
                (!wertGueltig || saving) && { opacity: 0.5 },
              ]}
              onPress={handleSpeichern}
              disabled={!wertGueltig || saving}>
              {saving
                ? <ActivityIndicator color={COLORS.white} />
                : <Text style={s.speichernText}>✅ Dokumentieren</Text>
              }
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '90%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  titel: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  schliessen: { fontSize: 22, color: COLORS.grayDark, padding: 4 },
  patientInfo: { fontSize: 13, color: COLORS.grayDark, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#555', marginBottom: 8, marginTop: 12 },
  banner: { padding: 10, borderRadius: 8, marginTop: 8 },
  kontextRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kontextBtn: { alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#f8f9fa', minWidth: 80, gap: 4 },
  kontextBtnAktiv: { backgroundColor: COLORS.primary + '20', borderColor: COLORS.primary },
  kontextText: { fontSize: 11, color: '#666' },
  kontextTextAktiv: { color: COLORS.primary, fontWeight: 'bold' },
  wertRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderColor: '#ddd', borderRadius: 14, padding: 12, backgroundColor: '#f8f9fa' },
  wertRowRot: { borderColor: COLORS.danger, backgroundColor: COLORS.danger + '08' },
  wertRowGelb: { borderColor: '#F59E0B', backgroundColor: '#F59E0B08' },
  wertRowGruen: { borderColor: COLORS.success, backgroundColor: COLORS.success + '08' },
  wertInput: { flex: 1, fontSize: 32, fontWeight: 'bold', color: COLORS.black, textAlign: 'center' },
  einheit: { fontSize: 16, color: COLORS.grayDark, fontWeight: 'bold' },
  dosisBox: { padding: 14, borderRadius: 12, marginTop: 8, alignItems: 'center' },
  dosisTitle: { fontSize: 12, fontWeight: 'bold', color: '#555', marginBottom: 8 },
  textArea: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, fontSize: 14, color: COLORS.black, backgroundColor: '#f8f9fa', minHeight: 60 },
  regelwerkInfo: { marginTop: 8, padding: 8, backgroundColor: '#f8f9fa', borderRadius: 8 },
  aktionen: { flexDirection: 'row', gap: 12, marginTop: 16 },
  abbrechenBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#f5f5f5', alignItems: 'center' },
  abbrechenText: { fontSize: 14, fontWeight: 'bold', color: COLORS.grayDark },
  speichernBtn: { flex: 2, padding: 14, borderRadius: 12, alignItems: 'center' },
  speichernText: { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
});