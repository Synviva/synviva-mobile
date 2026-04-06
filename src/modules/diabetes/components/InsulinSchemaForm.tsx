import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  Modal, ScrollView, Alert, StyleSheet,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { COLORS } from '../../../app/constants/colors';
import type { InsulinSchema, BolusInsulin, BasalInsulin } from '../../../shared/types/diabetes';

interface InsulinSchemaFormProps {
  sichtbar: boolean;
  onSchliessen: () => void;
  onGespeichert: () => void;
  patientId: string;
  patientName: string;
  mitarbeiterEmail: string;
  mitarbeiterName: string;
  bestehendesSchema?: InsulinSchema;
}

export function InsulinSchemaForm({
  sichtbar, onSchliessen, onGespeichert,
  patientId, patientName,
  mitarbeiterEmail, mitarbeiterName,
  bestehendesSchema,
}: InsulinSchemaFormProps) {
  const istBearbeitung = !!bestehendesSchema;

  // Basis
  const [insulinName, setInsulinName] = useState(bestehendesSchema?.insulinName || '');
  const [arzt, setArzt] = useState(bestehendesSchema?.arzt || '');
  const [aenderungsgrund, setAenderungsgrund] = useState('');
  const [zielMin, setZielMin] = useState(String(bestehendesSchema?.dosis?.morgens || 80));
  const [zielMax, setZielMax] = useState(String(bestehendesSchema?.dosis?.abends || 160));

  // Basalinsulin
  const [basalZeitpunkt, setBasalZeitpunkt] = useState('22:00');
  const [basalEinheiten, setBasalEinheiten] = useState('');
  const [basalPraeparat, setBasalPraeparat] = useState('Lantus');

  // Bolusinsulin — 4 Stufen
  const [bolusZeilen, setBolusZeilen] = useState<BolusInsulin[]>(
    bestehendesSchema ? [] : [
      { bz_von: 0, bz_bis: 150, einheiten: 0 },
      { bz_von: 150, bz_bis: 200, einheiten: 2 },
      { bz_von: 200, bz_bis: 250, einheiten: 4 },
      { bz_von: 250, bz_bis: 999, einheiten: 0, arzt_kontakt: true },
    ]
  );

  const [saving, setSaving] = useState(false);

  const handleSpeichern = async () => {
    // Validierung
    if (!insulinName.trim()) {
      Alert.alert('Hinweis', 'Bitte Insulin-Name eingeben.'); return;
    }
    if (!arzt.trim()) {
      Alert.alert('Hinweis', 'Bitte verordnenden Arzt eingeben.'); return;
    }
    if (istBearbeitung && !aenderungsgrund.trim()) {
      Alert.alert('Hinweis', 'Bitte Änderungsgrund eingeben (Pflicht).'); return;
    }
    if (!basalEinheiten.trim()) {
      Alert.alert('Hinweis', 'Bitte Basalinsulin-Einheiten eingeben.'); return;
    }

    setSaving(true);
    try {
      const datum = new Date().toLocaleDateString('de-DE');
      const version = istBearbeitung
        ? incrementVersion(bestehendesSchema?.version || '1.0.0')
        : '1.0.0';

      const schemaDaten: Omit<InsulinSchema, 'id'> = {
        patientId,
        patientName,
        insulinName: insulinName.trim(),
        insulinTyp: insulinName.trim(),
        arzt: arzt.trim(),
        arztName: arzt.trim(),
        version,
        gueltigAb: datum,
        aktiv: false, // Erst nach Vier-Augen aktiv
        status: 'entwurf',
        ersteller: mitarbeiterName,
        erstellerEmail: mitarbeiterEmail,
        aenderungsgrund: aenderungsgrund.trim(),
        basalinsulin: [{
          zeitpunkt: basalZeitpunkt,
          einheiten: parseFloat(basalEinheiten),
          praeparat: basalPraeparat,
        }] as any,
        bolusinsulin: bolusZeilen as any,
        // Regelwerk-Felder
        metadata: {
          uuid: `${patientId}-${Date.now()}`,
          version,
          gueltig_ab: new Date().toISOString(),
          ersteller: arzt.trim(),
          ist_fallback: false,
          fallback_version: 'basis-1.0.0',
          beschreibung: `Schema für ${patientName}`,
          letzte_aenderung: new Date().toISOString(),
        } as any,
        glukoseziel: {
          untere_grenze: parseInt(zielMin) || 80,
          obere_grenze: parseInt(zielMax) || 160,
          zielmittelwert: Math.round(((parseInt(zielMin) || 80) + (parseInt(zielMax) || 160)) / 2),
        } as any,
        ampelschwellen: {
          modus: 'absolut',
          gelb_untergrenze: 70,
          gelb_obergrenze: 180,
          rot_untergrenze: 60,
          rot_obergrenze: 250,
        } as any,
        hypoglykaemie_schwellen: {
          orange: 75,
          rot: 60,
          dunkelrot: 40,
        } as any,
        trend: {
          anstieg: 10,
          stabil: 0,
          abfall: -10,
          faktor_zwei_messungen: 0.5,
          bonus_zwei_anstiege: 10,
          min: 0,
          max: 20,
        } as any,
        governance: {
          vier_augen_pflicht: true,
          insulin_schrittgroesse: 0.5,
        } as any,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
        aktualisiertAm: firestore.FieldValue.serverTimestamp(),
      };

      // Altes Schema archivieren
      if (istBearbeitung && bestehendesSchema?.id) {
        await firestore()
          .collection('insulin_schemata')
          .doc(bestehendesSchema.id)
          .update({ aktiv: false, status: 'archiviert' });
      }

      // Neues Schema speichern
      const docRef = await firestore().collection('insulin_schemata').add(schemaDaten);

      // Audit-Trail
      await firestore().collection('audit_trail').add({
        entityTyp: 'insulin_schema',
        entityId: docRef.id,
        aktion: istBearbeitung ? 'BEARBEITET' : 'ERSTELLT',
        neuerWert: schemaDaten,
        benutzer: mitarbeiterEmail,
        aenderungsgrund: aenderungsgrund.trim(),
        zeitstempel: firestore.FieldValue.serverTimestamp(),
      });

      // Schema-Protokoll
      await firestore().collection('schema_protokoll').add({
        schemaId: docRef.id,
        patientId,
        aktion: istBearbeitung ? 'VERSION_ERSTELLT' : 'SCHEMA_ERSTELLT',
        version,
        ersteller: mitarbeiterEmail,
        erstellerName: mitarbeiterName,
        aenderungsgrund: aenderungsgrund.trim(),
        datum,
        erstelltAm: firestore.FieldValue.serverTimestamp(),
      });

      onGespeichert();
      onSchliessen();
      Alert.alert(
        '✅ Entwurf gespeichert',
        `Schema v${version} wurde als Entwurf gespeichert.\n\nNächster Schritt: Vier-Augen-Freigabe durch zweite autorisierte Person erforderlich.`
      );
    } catch (error) {
      Alert.alert('Fehler', 'Schema konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  };

  const updateBolusZeile = (index: number, feld: keyof BolusInsulin, wert: any) => {
    const neu = [...bolusZeilen];
    neu[index] = { ...neu[index], [feld]: wert };
    setBolusZeilen(neu);
  };

  return (
    <Modal visible={sichtbar} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.modal}>
          <View style={s.header}>
            <Text style={s.titel}>
              💉 {istBearbeitung ? 'Schema bearbeiten' : 'Neues Insulin-Schema'}
            </Text>
            <TouchableOpacity onPress={onSchliessen}>
              <Text style={s.schliessen}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={s.patientInfo}>Patient: {patientName}</Text>

          {/* Vier-Augen Hinweis */}
          <View style={[s.banner, { backgroundColor: COLORS.warning + '20' }]}>
            <Text style={{ color: COLORS.warning, fontSize: 12, fontWeight: 'bold' }}>
              👁️ Vier-Augen-Pflicht: Schema wird als Entwurf gespeichert und muss von einer zweiten autorisierten Person freigegeben werden.
            </Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>

            {/* Basis */}
            <Text style={s.sectionTitle}>📋 Grunddaten</Text>

            <Text style={s.label}>Insulin-Präparat</Text>
            <TextInput
              style={s.input}
              placeholder="z.B. Novorapid, Lantus..."
              placeholderTextColor="#999"
              value={insulinName}
              onChangeText={setInsulinName}
            />

            <Text style={s.label}>Verordnender Arzt</Text>
            <TextInput
              style={s.input}
              placeholder="z.B. Dr. Müller"
              placeholderTextColor="#999"
              value={arzt}
              onChangeText={setArzt}
            />

            {/* Zielbereich */}
            <Text style={s.sectionTitle}>🎯 Glukose-Zielbereich</Text>
            <View style={s.zweiSpalten}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Untere Grenze (mg/dl)</Text>
                <TextInput
                  style={s.input}
                  placeholder="80"
                  placeholderTextColor="#999"
                  value={zielMin}
                  onChangeText={setZielMin}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Obere Grenze (mg/dl)</Text>
                <TextInput
                  style={s.input}
                  placeholder="160"
                  placeholderTextColor="#999"
                  value={zielMax}
                  onChangeText={setZielMax}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Basalinsulin */}
            <Text style={s.sectionTitle}>🌙 Basalinsulin</Text>
            <View style={s.zweiSpalten}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Zeitpunkt</Text>
                <TextInput
                  style={s.input}
                  placeholder="22:00"
                  placeholderTextColor="#999"
                  value={basalZeitpunkt}
                  onChangeText={setBasalZeitpunkt}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Einheiten (IE)</Text>
                <TextInput
                  style={s.input}
                  placeholder="z.B. 10"
                  placeholderTextColor="#999"
                  value={basalEinheiten}
                  onChangeText={setBasalEinheiten}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
            <Text style={s.label}>Präparat</Text>
            <TextInput
              style={s.input}
              placeholder="z.B. Lantus"
              placeholderTextColor="#999"
              value={basalPraeparat}
              onChangeText={setBasalPraeparat}
            />

            {/* Bolusinsulin */}
            <Text style={s.sectionTitle}>💉 Bolusinsulin (Dosisanzeige)</Text>
            <Text style={{ fontSize: 11, color: '#999', marginBottom: 8 }}>
              ⚕️ Ausschließlich Dosisanzeige gemäß ärztlicher Anordnung — keine Therapieempfehlung
            </Text>

            {bolusZeilen.map((zeile, i) => (
              <View key={i} style={s.bolusZeile}>
                <Text style={{ fontSize: 12, color: '#555', marginBottom: 4, fontWeight: 'bold' }}>
                  Stufe {i + 1}
                </Text>
                <View style={s.zweiSpalten}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.smallLabel}>Von (mg/dl)</Text>
                    <TextInput
                      style={s.smallInput}
                      value={String(zeile.bz_von)}
                      onChangeText={v => updateBolusZeile(i, 'bz_von', parseInt(v) || 0)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.smallLabel}>Bis (mg/dl)</Text>
                    <TextInput
                      style={s.smallInput}
                      value={String(zeile.bz_bis)}
                      onChangeText={v => updateBolusZeile(i, 'bz_bis', parseInt(v) || 0)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.smallLabel}>Einheiten</Text>
                    <TextInput
                      style={s.smallInput}
                      value={String(zeile.einheiten)}
                      onChangeText={v => updateBolusZeile(i, 'einheiten', parseFloat(v) || 0)}
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>
                <TouchableOpacity
                  style={[s.arztKontaktBtn, zeile.arzt_kontakt && s.arztKontaktBtnAktiv]}
                  onPress={() => updateBolusZeile(i, 'arzt_kontakt', !zeile.arzt_kontakt)}>
                  <Text style={[s.arztKontaktText, zeile.arzt_kontakt && { color: COLORS.danger }]}>
                    {zeile.arzt_kontakt ? '🚨 Arzt kontaktieren' : '➕ Arzt-Kontakt erforderlich?'}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}

            {/* Änderungsgrund (Pflicht bei Bearbeitung) */}
            {istBearbeitung && (
              <>
                <Text style={[s.sectionTitle, { color: COLORS.danger }]}>
                  ⚠️ Änderungsgrund (Pflichtfeld)
                </Text>
                <TextInput
                  style={[s.textArea, { borderColor: COLORS.danger }]}
                  placeholder="Warum wird das Schema geändert? (z.B. neue ärztliche Anordnung vom...)"
                  placeholderTextColor="#999"
                  value={aenderungsgrund}
                  onChangeText={setAenderungsgrund}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </>
            )}

            {!istBearbeitung && (
              <>
                <Text style={s.sectionTitle}>📝 Anmerkungen</Text>
                <TextInput
                  style={s.textArea}
                  placeholder="Optionale Anmerkungen zur Verordnung..."
                  placeholderTextColor="#999"
                  value={aenderungsgrund}
                  onChangeText={setAenderungsgrund}
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                />
              </>
            )}

            {/* Compliance */}
            <View style={s.complianceBox}>
              <Text style={s.complianceText}>
                ⚕️ Dieses Schema wird ausschließlich auf Basis ärztlicher Verordnung erstellt.
                Alle Änderungen werden vollständig auditiert und archiviert (§ 75 SGB XI).
                Aktivierung erst nach Vier-Augen-Freigabe.
              </Text>
            </View>

          </ScrollView>

          <View style={s.aktionen}>
            <TouchableOpacity style={s.abbrechenBtn} onPress={onSchliessen}>
              <Text style={s.abbrechenText}>Abbrechen</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.speichernBtn, saving && { opacity: 0.5 }]}
              onPress={handleSpeichern}
              disabled={saving}>
              <Text style={s.speichernText}>
                {saving ? '⏳ Speichern...' : '📋 Als Entwurf speichern'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function incrementVersion(version: string): string {
  const parts = version.split('.');
  parts[2] = String(parseInt(parts[2] || '0') + 1);
  return parts.join('.');
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '92%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  titel: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  schliessen: { fontSize: 22, color: COLORS.grayDark, padding: 4 },
  patientInfo: { fontSize: 13, color: COLORS.grayDark, marginBottom: 8 },
  banner: { padding: 10, borderRadius: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.primary, marginTop: 16, marginBottom: 8, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', paddingBottom: 4 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#555', marginBottom: 6, marginTop: 8 },
  smallLabel: { fontSize: 11, color: '#666', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, fontSize: 14, color: COLORS.black, backgroundColor: '#f8f9fa' },
  smallInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 8, fontSize: 13, color: COLORS.black, backgroundColor: '#f8f9fa' },
  zweiSpalten: { flexDirection: 'row', gap: 8 },
  bolusZeile: { backgroundColor: '#f8f9fa', padding: 12, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  arztKontaktBtn: { marginTop: 8, padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', alignItems: 'center' },
  arztKontaktBtnAktiv: { backgroundColor: COLORS.danger + '10', borderColor: COLORS.danger },
  arztKontaktText: { fontSize: 12, color: '#666' },
  textArea: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, fontSize: 14, color: COLORS.black, backgroundColor: '#f8f9fa', minHeight: 70 },
  complianceBox: { margin: 0, marginTop: 12, padding: 12, backgroundColor: '#fff8e1', borderRadius: 8, marginBottom: 8 },
  complianceText: { fontSize: 11, color: '#e9a000', textAlign: 'center' },
  aktionen: { flexDirection: 'row', gap: 12, marginTop: 16 },
  abbrechenBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#f5f5f5', alignItems: 'center' },
  abbrechenText: { fontSize: 14, fontWeight: 'bold', color: COLORS.grayDark },
  speichernBtn: { flex: 2, padding: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  speichernText: { fontSize: 14, fontWeight: 'bold', color: COLORS.white },
});