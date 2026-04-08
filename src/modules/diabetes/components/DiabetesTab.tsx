import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { COLORS } from '../../../app/constants/colors';
import { useDiabetes } from '../hooks/useDiabetes';
import type { InsulinSchema } from '../../../shared/types/diabetes';

interface DiabetesTabProps {
  patientId: string;
  patientName: string;
  mitarbeiterEmail: string;
  mitarbeiterName: string;
  istAdmin: boolean;
  onBzErfassen: (regelwerk: any, letzteWerte: number[]) => void;
  onSchemaErstellen: () => void;
  onSchemaBearbeiten: (schema: InsulinSchema) => void;
}

export function DiabetesTab({
  patientId, patientName, mitarbeiterEmail, mitarbeiterName, istAdmin,
  onBzErfassen, onSchemaErstellen, onSchemaBearbeiten,
}: DiabetesTabProps) {
  const {
    regelwerk, bzVerlauf, aktivesSchema, schemaHistorie,
    ampel, trend, durchschnitt, imZielbereich, anzahlKritisch,
    loading,
  } = useDiabetes(patientId, patientName);

  const letzteWerte = bzVerlauf.slice(0, 3).map(b => b.wert).reverse();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ color: COLORS.grayDark, marginTop: 8 }}>Regelwerk wird geladen...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={s.container}>

      {/* Aktueller BZ + Ampel */}
      <View style={s.card}>
        <Text style={s.cardTitel}>Blutzucker aktuell</Text>
        <View style={s.bzAktuell}>
          <View style={[s.bzWertBox, ampel && { borderColor: ampel.farbe }]}>
            <Text style={[s.bzWert, ampel && { color: ampel.farbe }]}>
              {bzVerlauf.length > 0 ? bzVerlauf[0].wert : '--'}
            </Text>
            <Text style={s.bzEinheit}>mg/dl</Text>
          </View>
          {ampel && (
            <View style={[s.ampelBadge, { backgroundColor: ampel.farbe + '20' }]}>
              <Text style={{ color: ampel.farbe, fontSize: 12, fontWeight: 'bold' }}>
                {ampel.status === 'gruen' ? 'Im Zielbereich' :
                  ampel.status === 'gelb' ? 'Ausserhalb Zielbereich' : 'Kritisch'}
              </Text>
            </View>
          )}
          {trend && (
            <View style={[s.trendBadge, { backgroundColor: trend.farbe + '15' }]}>
              <Text style={{ color: trend.farbe, fontSize: 12, fontWeight: 'bold' }}>
                Trend: {trend.label} ({trend.wert}/20)
              </Text>
            </View>
          )}
        </View>
        <TouchableOpacity
          style={[s.btn, { backgroundColor: COLORS.primary, marginTop: 8 }]}
          onPress={() => onBzErfassen(regelwerk, letzteWerte)}>
          <Text style={s.btnText}>BZ-Wert erfassen</Text>
        </TouchableOpacity>
      </View>

      {/* Statistik */}
      {bzVerlauf.length > 0 && (
        <View style={s.card}>
          <Text style={s.cardTitel}>BZ-Statistik ({bzVerlauf.length} Messungen)</Text>
          <View style={s.statsRow}>
            <View style={s.statBox}>
              <Text style={[s.statZahl, { color: COLORS.primary }]}>{durchschnitt}</Text>
              <Text style={s.statLabel}>Ø mg/dl</Text>
            </View>
            <View style={s.statBox}>
              <Text style={[s.statZahl, { color: imZielbereich >= 70 ? COLORS.success : COLORS.warning }]}>
                {imZielbereich}%
              </Text>
              <Text style={s.statLabel}>Im Ziel</Text>
            </View>
            <View style={s.statBox}>
              <Text style={[s.statZahl, { color: anzahlKritisch > 0 ? COLORS.danger : COLORS.success }]}>
                {anzahlKritisch}
              </Text>
              <Text style={s.statLabel}>Kritisch</Text>
            </View>
          </View>
          {regelwerk && (
            <View style={s.zielbereich}>
              <Text style={{ fontSize: 11, color: '#666' }}>
                Zielbereich: {regelwerk.glukoseziel.untere_grenze}--{regelwerk.glukoseziel.obere_grenze} mg/dl
              </Text>
            </View>
          )}
          <Text style={[s.label, { marginTop: 12 }]}>Letzte Messungen</Text>
          {bzVerlauf.slice(0, 7).map((bz, i) => (
            <View key={i} style={s.verlaufZeile}>
              <Text style={s.verlaufDatum}>{bz.datum} {bz.uhrzeit}</Text>
              <Text style={s.verlaufKontext}>{bz.messkontext}</Text>
              <Text style={[s.verlaufWert, {
                color: bz.ampelStatus === 'rot' ? COLORS.danger :
                  bz.ampelStatus === 'gelb' ? '#F59E0B' : COLORS.success,
              }]}>{bz.wert}</Text>
              {bz.dosisanzeige && (
                <Text style={{ fontSize: 11, color: COLORS.primary, fontWeight: 'bold' }}>
                  {bz.dosisanzeige.arztKontakt ? 'Arzt' : bz.dosisanzeige.einheiten + ' IE'}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Insulin-Schema */}
      <View style={s.card}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={s.cardTitel}>Insulin-Schema</Text>
          {istAdmin && aktivesSchema && (
            <TouchableOpacity
              style={s.bearbeitenBtn}
              onPress={() => onSchemaBearbeiten(aktivesSchema)}>
              <Text style={s.bearbeitenText}>Bearbeiten</Text>
            </TouchableOpacity>
          )}
        </View>
        {aktivesSchema ? (
          <>
            <View style={s.schemaHeader}>
              <View style={[s.schemaBadge, { backgroundColor: COLORS.success + '20' }]}>
                <Text style={{ color: COLORS.success, fontSize: 11, fontWeight: 'bold' }}>Aktiv</Text>
              </View>
              <Text style={s.schemaName}>{aktivesSchema.insulinName || aktivesSchema.insulinTyp}</Text>
            </View>
            <Text style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>
              Arzt: {aktivesSchema.arzt || aktivesSchema.arztName} · v{aktivesSchema.version || '1.0'}
            </Text>
            {regelwerk?.basalinsulin && regelwerk.basalinsulin.length > 0 && (
              <>
                <Text style={s.label}>Basalinsulin</Text>
                {regelwerk.basalinsulin.map((b: any, i: number) => (
                  <View key={i} style={s.insulinZeile}>
                    <Text style={{ fontSize: 13, color: '#444' }}>{b.zeitpunkt}</Text>
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: COLORS.primary }}>{b.einheiten} IE {b.praeparat}</Text>
                  </View>
                ))}
              </>
            )}
            {regelwerk?.bolusinsulin && regelwerk.bolusinsulin.length > 0 && (
              <>
                <Text style={[s.label, { marginTop: 12 }]}>Bolusinsulin (Dosisanzeige)</Text>
                {regelwerk.bolusinsulin.map((b: any, i: number) => (
                  <View key={i} style={[s.insulinZeile, b.arzt_kontakt && { backgroundColor: COLORS.danger + '10' }]}>
                    <Text style={{ fontSize: 12, color: '#666' }}>{b.bz_von}--{b.bz_bis} mg/dl</Text>
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: b.arzt_kontakt ? COLORS.danger : COLORS.primary }}>
                      {b.arzt_kontakt ? 'Arzt kontaktieren' : b.einheiten + ' IE'}
                    </Text>
                  </View>
                ))}
              </>
            )}
            <View style={s.complianceHinweis}>
              <Text style={s.complianceText}>
                Dosisanzeige gemaess aerztlicher Anordnung - keine Therapieempfehlung
              </Text>
            </View>
          </>
        ) : (
          <View style={s.keinSchema}>
            <Text style={s.keinSchemaText}>Kein aktives Insulin-Schema</Text>
            {istAdmin && (
              <TouchableOpacity
                style={[s.btn, { backgroundColor: COLORS.primary, marginTop: 12 }]}
                onPress={onSchemaErstellen}>
                <Text style={s.btnText}>Schema erstellen</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {schemaHistorie.length > 1 && (
        <View style={s.card}>
          <Text style={s.cardTitel}>Schema-Historie</Text>
          {schemaHistorie.map((schema, i) => (
            <View key={i} style={s.historieZeile}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#222' }}>
                  {schema.insulinName || schema.insulinTyp} v{schema.version}
                </Text>
                <Text style={{ fontSize: 11, color: '#888' }}>{schema.gueltigAb}</Text>
              </View>
              <View style={[s.statusBadge, { backgroundColor: schema.aktiv ? COLORS.success + '20' : '#f0f0f0' }]}>
                <Text style={{ fontSize: 10, color: schema.aktiv ? COLORS.success : '#888', fontWeight: 'bold' }}>
                  {schema.aktiv ? 'Aktiv' : schema.status}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  card: { backgroundColor: COLORS.white, margin: 12, marginTop: 0, marginBottom: 10, padding: 15, borderRadius: 14, elevation: 2 },
  cardTitel: { fontSize: 15, fontWeight: 'bold', color: COLORS.primary, marginBottom: 4 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#555', marginBottom: 6 },
  bzAktuell: { alignItems: 'center', marginBottom: 12, gap: 8 },
  bzWertBox: { borderWidth: 2, borderColor: '#ddd', borderRadius: 16, paddingHorizontal: 24, paddingVertical: 12, alignItems: 'center' },
  bzWert: { fontSize: 42, fontWeight: 'bold', color: COLORS.black },
  bzEinheit: { fontSize: 14, color: COLORS.grayDark },
  ampelBadge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  trendBadge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statBox: { flex: 1, backgroundColor: '#f8f9fa', padding: 12, borderRadius: 12, alignItems: 'center' },
  statZahl: { fontSize: 22, fontWeight: 'bold' },
  statLabel: { fontSize: 10, color: '#888', marginTop: 2 },
  zielbereich: { backgroundColor: COLORS.primaryLight, padding: 8, borderRadius: 8, marginTop: 8, alignItems: 'center' },
  verlaufZeile: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0', gap: 8 },
  verlaufDatum: { fontSize: 11, color: '#888', width: 90 },
  verlaufKontext: { fontSize: 11, color: '#aaa', flex: 1 },
  verlaufWert: { fontSize: 16, fontWeight: 'bold', width: 45, textAlign: 'right' },
  schemaHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  schemaBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  schemaName: { fontSize: 16, fontWeight: 'bold', color: '#222' },
  insulinZeile: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 8, borderRadius: 8, marginBottom: 4, backgroundColor: '#f8f9fa' },
  keinSchema: { alignItems: 'center', padding: 20 },
  keinSchemaText: { fontSize: 14, color: COLORS.grayDark, marginTop: 8 },
  historieZeile: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  complianceHinweis: { marginTop: 8, padding: 10, backgroundColor: '#fff8e1', borderRadius: 8 },
  complianceText: { fontSize: 11, color: '#e9a000', textAlign: 'center' },
  bearbeitenBtn: { backgroundColor: COLORS.primary + '15', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: COLORS.primary },
  bearbeitenText: { fontSize: 12, color: COLORS.primary, fontWeight: 'bold' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 12 },
  btnText: { color: COLORS.white, fontSize: 14, fontWeight: 'bold' },
});
