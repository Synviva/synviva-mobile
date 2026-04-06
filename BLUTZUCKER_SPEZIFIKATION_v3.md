# SYNVIVA — Blutzuckermodul Technische Spezifikation
## Version 3.0 FINAL PRO+ — Verbindlich für Implementierung
## Freigegeben: 5.4.2026

---

## 1. Systemcharakter & Rechtliche Einordnung

**Ausdrücklich nicht-therapieaktives Dokumentations- und Unterstützungssystem.**

- Trifft zu keinem Zeitpunkt eigenständige medizinische Entscheidungen
- Generiert keine imperativen Therapieanweisungen
- Löst keine automatisierten medizinischen Maßnahmen aus
- Medizinische Verantwortung verbleibt bei der Pflegefachkraft vor Ort
- Regulatorische Einordnung: Medizinprodukt Klasse I gemäß MDR (vorläufig)

### Rechtlicher Rahmen
- HKP-Richtlinie des GBA (Inkrafttreten 31.10.2023)
- Blutzuckermessung: Leistungsverzeichnis Nr. 11
- Subkutane Insulininjektion: Leistungsverzeichnis Nr. 18
- Alle Maßnahmen setzen ärztliche Verordnung voraus

---

## 2. Architekturprinzipien

**Kernprinzip:** Strikte Trennung zwischen stabiler Bewertungs-Engine und versioniertem Regelwerk.

```
Pflegekraft gibt BZ-Wert ein
  → POST /patienten/{id}/blutzucker
    → Engine lädt aktives Regelwerk (patientenindividuell)
    → bewerteGlukosestatus()    → Ampelfarbe
    → bewerteHypoglykaemie()    → Eskalationsstufe
    → bewerteInsulin()          → Dosisanzeige (keine Empfehlung!)
    → berechneTrend()           → 0–20 Punkte
    → generiereHinweise()       → dokumentarische Hinweise
    → auditiere()               → vollständiger Audit-Trail
  → Response: Status + Dosisanzeige + Trend + Hinweise
```

**Engine ist zuständig für:** Berechnung, API, Persistenz, Auditierung, Validierung
**Regelwerk enthält:** Zielbereiche, Schwellenwerte, Insulinschemata, Trendparameter, Governance

---

## 3. Blutzuckerbewertung (Ampellogik)

### Prioritätsregel: Rot vor Gelb vor Grün

| Status | Bedingung | Handlungsbedarf |
|--------|-----------|-----------------|
| 🟢 Grün | Innerhalb Zielbereich (inkl. untere Grenze) | Stabil, kein unmittelbarer Bedarf |
| 🟡 Gelb | Außerhalb Zielbereich, nicht im roten Bereich | Überprüfung + engmaschige Kontrolle |
| 🔴 Rot | Definierte Schwellenwerte im Regelwerk | Eskalation gemäß Stufe |

**Randbehandlung:** Untere Grenze inklusiv, obere Grenze exklusiv.

---

## 4. Hypoglykämie-Alarmierung

### Eskalationsstufen (patientenindividuell, ärztlich validiert)

| Stufe | Standardvorschlag | Farbe | Aktion |
|-------|------------------|-------|--------|
| Warnstufe | 75 mg/dl | 🟠 Orange | Dokumentationspflicht |
| Eskalationsstufe | 60 mg/dl | 🔴 Rot | Push + PDL-Meldung |
| Hochkritisch | 40 mg/dl | ⚫ Dunkelrot | Push + E-Mail PDL + E-Mail Arzt + Übergabe + Nachverfolgung |

**Wichtig:** Standardwerte entfalten keine Wirksamkeit ohne ärztliche Bestätigung.

### Nachverfolgung bei hochkritischen Ereignissen
- Dokumentarischer Timer: 10 Minuten
- Bei fehlender Dokumentation → Eintrag im QM-System
- Rein dokumentarischer Charakter — keine Alarmauslösung

### Hyperglykämie-Eskalation
- Ausschließlich auf Basis des ärztlichen Insulinschemas
- Werte > höchster definierter Bereich → Roter Alarm
- Werte im höchsten Bereich → Orangene Warnung
- Absolute obere Alarmgrenze nur auf ausdrückliche ärztliche Anordnung

---

## 5. Insulindokumentation

**Begriffsdefinition:** Ausschließlich "Dosisanzeige gemäß Regelwerk" — niemals "Empfehlung".

### Basalinsulin
- Feste Dosis zu definierten Zeitpunkten
- Unabhängig vom aktuellen BZ-Wert
- System erinnert an Applikationszeitpunkte
- Abweichungen müssen verpflichtend begründet werden

### Bolusinsulin
- Wertabhängiges Schema mit definierten BZ-Bereichen → Einheiten
- Optionale Kohlenhydrat- und Korrekturfaktoren
- Schemazeilen-Auswahl deterministisch:
  1. Engste zeitliche Zuordnung
  2. Schmalster BZ-Bereich
  3. Kleinste Zeilenkennung

### Dokumentationsfluss
- Basal und Bolus innerhalb eines gemeinsamen Flusses
- Strikt getrennt dokumentiert
- Jede Abweichung vollständig auditiert

---

## 6. Trendlogik

**Basis:** Maximal 3 zuletzt erfasste BZ-Messungen — ausschließlich chronologisch nach Messzeitpunkt sortiert.

### Segmentbewertung (diskret)
| Übergang | Wert |
|----------|------|
| Anstieg | +10 |
| Stabil | 0 |
| Abfall | −10 |

**Absolute Differenz in mg/dl hat keinen Einfluss auf Bewertung.**

### Algorithmus (verbindlich)

```
Schritt 1: n = Anzahl Messungen (max. 3)

Schritt 2: Rohwert Vraw
  n = 1 → Vraw = 0
  n = 2 → Vraw = 0,5 × T(E1→E2)
           kaufmännisch runden → +5, 0 oder −5
  n = 3 → Vraw = T(E1→E2) + T(E2→E3)

Schritt 3: Bonus B
  Nur wenn n = 3
  UND T(E1→E2) = +10
  UND T(E2→E3) = +10
  → B = +10, sonst B = 0

Schritt 4: Vsum = Vraw + B

Schritt 5: Vfinal = min(20, max(0, Vsum))
  Negative Werte → 0
  Obere Grenze → 20
```

### Golden Cases (verbindliche Unit-Tests)

| # | Situation | n | Vraw | B | Vsum | Vfinal |
|---|-----------|---|------|---|------|--------|
| A | Eine Messung | 1 | 0 | 0 | 0 | **0** |
| B | Zwei — Anstieg | 2 | 5 | 0 | 5 | **5** |
| C | Zwei — Abfall | 2 | −5 | 0 | −5 | **0** (Floor) |
| D | Drei — beide Anstiege | 3 | 20 | 10 | 30 | **20** (Cap) |
| E | Drei — Anstieg + Stabil | 3 | 10 | 0 | 10 | **10** |
| F | Drei — beide Abfälle | 3 | −20 | 0 | −20 | **0** (Floor) |

---

## 7. Regelwerk (JSON, versioniert, patientenindividuell)

```json
{
  "metadata": {
    "uuid": "uuid-v4",
    "version": "1.0.0",
    "gueltig_ab": "2026-04-05T00:00:00Z",
    "ersteller": "Dr. Müller",
    "ist_fallback": false,
    "fallback_version": "basis-1.0.0",
    "beschreibung": "Schema für Patient XY",
    "letzte_aenderung": "2026-04-05T00:00:00Z"
  },
  "glukoseziel": {
    "untere_grenze": 80,
    "obere_grenze": 160,
    "zielmittelwert": 120
  },
  "ampelschwellen": {
    "modus": "absolut",
    "gelb_untergrenze": 70,
    "gelb_obergrenze": 180,
    "rot_untergrenze": 60,
    "rot_obergrenze": 250
  },
  "hypoglykaemie_schwellen": {
    "orange": 75,
    "rot": 60,
    "dunkelrot": 40
  },
  "basalinsulin": [
    { "zeitpunkt": "22:00", "einheiten": 10, "praeparat": "Lantus" }
  ],
  "bolusinsulin": [
    { "bz_von": 0, "bz_bis": 150, "einheiten": 0 },
    { "bz_von": 150, "bz_bis": 200, "einheiten": 2 },
    { "bz_von": 200, "bz_bis": 250, "einheiten": 4 },
    { "bz_von": 250, "bz_bis": 999, "einheiten": 0, "arzt_kontakt": true }
  ],
  "trend": {
    "anstieg": 10,
    "stabil": 0,
    "abfall": -10,
    "faktor_zwei_messungen": 0.5,
    "bonus_zwei_anstiege": 10,
    "min": 0,
    "max": 20
  },
  "governance": {
    "vier_augen_pflicht": true,
    "insulin_schrittgroesse": 0.5
  }
}
```

---

## 8. Vier-Augen-Prozess (Insulinschema)

### Zustände
```
Entwurf → Eingereicht → Genehmigt → Aktiv → Archiviert
       ↘ Verworfen    ↘ Abgelehnt
```

**Regeln:**
- Ersteller und Freigeber dürfen NICHT identisch sein
- Aktivierung ausschließlich transaktional
- Vorherige aktive Version wird automatisch archiviert
- Jede Statusänderung vollständig auditiert (Zeitstempel, Benutzer, IP, alter/neuer Status)

---

## 9. KI-gestützte Anordnungsextraktion

- Foto der ärztlichen Anordnung hochladen
- KI extrahiert Schema als Vorschlag
- Autorisiertes Personal muss validieren und freigeben
- KI hat keinerlei eigenständige Entscheidungsbefugnis
- Finale Verantwortung beim Arzt / validierenden Mitarbeiter

---

## 10. API-Definition

### Authentifizierung
- Ausschließlich HTTPS
- JWT Bearer Token (8h Gültigkeit)

### Endpunkte

| Methode | Endpunkt | Beschreibung | Rolle |
|---------|----------|-------------|-------|
| POST | /auth/login | Login → JWT | Alle |
| POST | /patienten/{id}/blutzucker | BZ dokumentieren | Alle |
| POST | /offline/synchronisieren | Offline-Sync | Alle |
| GET | /patienten/{id}/regelwerk | Aktives Regelwerk | Alle |
| POST | /patienten/{id}/insulinschema | Schema-Entwurf | Arzt/PDL |
| PUT | /insulinschema/{id}/einreichen | Einreichen | Arzt/PDL |
| PUT | /insulinschema/{id}/genehmigen | Genehmigen/Ablehnen | Arzt/PDL |
| POST | /anordnungen/extrahieren | KI-Extraktion | Arzt/PDL |
| PUT | /anordnungen/{id}/validieren | Validieren | Arzt/PDL |

### POST /patienten/{id}/blutzucker — Request

```json
{
  "blutzuckerwert": 185,
  "messkontext": "postprandial",
  "messzeitpunkt": "2026-04-05T14:30:00+02:00",
  "dokumentationszeitpunkt": "2026-04-05T14:31:00+02:00",
  "anmerkungen": "Patient hat gut gegessen"
}
```

### POST /patienten/{id}/blutzucker — Response (201)

```json
{
  "blutzuckerEintragsId": 1234,
  "status": "gelb",
  "dosisAnzeige": {
    "einheiten": 4,
    "begruendung": "Gemäß ärztlicher Anordnung vom 1.4.2026, BZ 185 mg/dl"
  },
  "trendwert": 5,
  "kategorieScores": {
    "glukosestatus": 45,
    "trend": 25
  },
  "regelwerkVersion": "1.0.0",
  "alarmAusgeloest": false,
  "auditReferenz": "uuid-v4",
  "hinweise": [
    "BZ außerhalb Zielbereich — gemäß ärztlicher Anordnung"
  ]
}
```

### Offline-Synchronisation

**Prinzip:** Append-only — Messwerte werden niemals überschrieben.
**Idempotenz:** Eindeutiger Index über `geraeteKennung` + `clientMutationsId`.

### Ablehnungsgründe (maschinenlesbar)

| Code | Bedeutung |
|------|-----------|
| VALIDATION_ERROR | Validierungsfehler |
| PATIENT_UNKNOWN | Patient nicht gefunden |
| REGELWERK_INACTIVE | Kein aktives Regelwerk |
| DUPLICATE_MUTATION | Doppelte Mutation |
| TIMESTAMP_IN_FUTURE | Zeitstempel in Zukunft |
| CONFLICT_LOST | Konflikt verloren |
| UNAUTHORIZED_DEVICE | Nicht autorisiertes Gerät |

---

## 11. Fehlerbehandlung

| HTTP | Bedeutung |
|------|-----------|
| 400 | Validierungsfehler |
| 401 | Fehlende/ungültige Authentifizierung |
| 403 | Unzureichende Berechtigungen |
| 404 | Ressource nicht gefunden |
| 409 | Konflikt (doppelte Mutation / aktives Schema) |
| 500 | Interner Fehler |

---

## 12. Sicherheit & Compliance

| Anforderung | Umsetzung |
|-------------|-----------|
| Audit-Trail | Vollständig, manipulationssicher, unveränderbar |
| Aufbewahrung | ≥ 10 Jahre |
| Vier-Augen-Prinzip | Insulinschemata + Regelwerksänderungen |
| Offline | Lokal verschlüsselt + Sync bei Verbindung |
| Alarme | Nur Push + E-Mail — keine automatische Notruflösung |
| Kritische Hinweise | Nicht-imperativ, Verweis auf ärztliche Anordnung |

---

## 13. Umsetzungsreihenfolge (App)

| Schritt | Datei | Inhalt |
|---------|-------|--------|
| 1 | `services/utils/insulin.ts` | Erweiterte Dosisanzeige-Logik |
| 2 | `shared/types/diabetes.ts` | Erweiterte Typen |
| 3 | `modules/diabetes/hooks/useDiabetes.ts` | Schema + BZ-Verlauf |
| 4 | `modules/diabetes/components/DiabetesTab.tsx` | Vollständiger Tab |
| 5 | `modules/diabetes/components/BzErfassungModal.tsx` | BZ erfassen |
| 6 | `modules/diabetes/components/InsulinSchemaForm.tsx` | Schema-Verwaltung |
| 7 | Build + Test | Golden Cases als Unit-Tests |
