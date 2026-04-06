# SYNVIVA MOBIL — Projektübergabe & Entwicklungsstand

> **Für neue Chat-Sessions:** Diese Datei + aktuellen `App.tsx` einfügen.
> Dann schreiben: *"Wir entwickeln die Synviva Mobil App. Hier ist der komplette Stand."*

---

## Projektübersicht

| Feld | Wert |
|---|---|
| **App-Name** | Synviva Mobil |
| **Zweck** | Pflegemanagement für ambulante Pflege (SGB XI / SGB V) |
| **Aktueller Stand** | APK v12 — BUILD SUCCESSFUL |
| **Projektpfad** | `C:\Users\Asslam\SynvivaMobil` |
| **APK-Pfad** | `C:\Users\Asslam\SynvivaMobil\android\app\build\outputs\apk\release\app-release.apk` |
| **Build-Befehl** | `cd C:\Users\Asslam\SynvivaMobil\android && gradlew assembleRelease` |
| **Keystore** | `C:\Users\Asslam\SynvivaMobil\android\synviva.keystore` (Alias: synviva) |

---

## Technischer Stack

| Technologie | Version / Detail |
|---|---|
| React Native | 0.84.1, TypeScript, Android |
| Firebase Projekt | `synviva-mobil`, europe-west3, Blaze Plan |
| Package | `com.synviva.mobil` |
| Firebase Auth | Anonym |
| Firebase Firestore | Echtzeit |
| Bibliotheken | @react-native-firebase/app, auth, firestore |
| Weitere | react-native-signature-canvas, react-native-svg |

---

## Test-Mitarbeiter

| E-Mail | PIN | Rolle |
|---|---|---|
| `bouziane@synviva.de` | 2465 | admin (PDL) |

---

## Firebase Collections

| Collection | Zweck |
|---|---|
| `mitarbeiter` | id, name, email, pin, rolle, kuerzel |
| `patienten` | id, name, foto, pflegegrad, kk, adresse, warnungen[], vitalwerte{}, medikamente[], diabetiker |
| `dienstplan` | id, mitarbeiter_email, datum, von, bis, dienst |
| `einsaetze` | id, patientName, mitarbeiterEmail, von, bis, datum, status, typ, adresse |
| `leistungen` | id, mitarbeiterEmail, datum, patientId, patientName, name, code, status, unterschrift |
| `vitalwerte_verlauf` | patientId, typ, wert, datum, uhrzeit, bewertung, massnahme |
| `wunden` | patientId, koerperstelle, groesse, verlauf, foto_url, eskaliert |
| `uebergaben` | patientId, prioritaet, kategorie, freitext, handlungsbedarf, eskaliert |
| `pdl_meldungen` | typ, patientName, abweichungen, gelesen |
| `dokumentationen` | KI-Pflegedokumentation, antworten, abweichungen |
| `insulin_schemata` | patientId, version, insulinTyp, arztName, gueltigAb, zielMin, zielMax, stufen[], aktiv |
| `bz_werte` | patientId, wert, messzeitpunkt, bewertung, empfehlung, einheiten, schemaId, gabeBestaetigt |
| `schema_protokoll` | Änderungsprotokoll für Insulin-Schemata |

**Firestore Indizes benötigt:**
- `leistungen`: mitarbeiterEmail (Asc) + datum (Asc)
- `einsaetze`: mitarbeiterEmail (Asc) + datum (Asc)

**Datum-Format:** `3.4.2026` — OHNE führende Null — `new Date().toLocaleDateString('de-DE')`

---

## App-Architektur

- **Navigation:** 3 Tabs OBEN (Dashboard · Organisation · Mein Bereich) — KEINE untere Navigation
- **SYNVIVA Header** = Logout-Button (mit Bestätigungsdialog)
- **FAB-Button** (unten rechts) — NIEMALS ÄNDERN

### Screens & Module

| Screen | Beschreibung |
|---|---|
| Login | PIN-basiert, Rate Limiting, Sperre |
| Dashboard | FAB, Schnellzugriff, Patientenliste, Nachrichten |
| Organisation | Tourenplan, Einsatzplan, Dienstplan, Leistungsnachweis, Urlaub, Übergabebuch, Zeiterfassung |
| Mein Bereich | Dokumente, Urkunden, Weiterbildungen, Gehalt, Gespräche, Einstellungen |
| Patientenakte | Tabs: Übersicht, Akte, Vitalwerte, Medikamente, Wunden, **Diabetes** (nur wenn diabetiker=true), Dokumentation |
| KI-Assistent | Chat-basiert mit Schnellanalyse |
| SOS Screen | Notruf, PDL, Arzt, Angehörige, Notfalldoku |

---

## Rollen & Berechtigungen

| Funktion | Pflegehelfer | Pflegefachkraft | PDL / Admin |
|---|---|---|---|
| BZ erfassen | ✅ | ✅ | ✅ |
| Vitalwerte erfassen | ✅ | ✅ | ✅ |
| Wunde dokumentieren | ✅ | ✅ | ✅ |
| Übergabe erstellen | ✅ | ✅ | ✅ |
| Insulin-Schema anlegen | ❌ | ❌ | ✅ |
| Insulin-Schema ändern | ❌ | ❌ | ✅ |
| Schema aktivieren | ❌ | ❌ | ✅ |

---

## Sicherheitslogik (NIEMALS ÄNDERN)

- Rate Limiting: max 5 Versuche, Sperre 30 Sek
- Sicherheits-Delay: 600ms gegen Brute-Force
- Logout via `finally` — State IMMER zurückgesetzt
- Firebase Auth Fehler blockieren nicht den Login (silent fallback)
- Alle async-Operationen mit try/catch

---

## Abgeschlossene Phasen

### APK v1–v5 (Phase 1–2)
Firebase-Setup, Login, Dashboard, Tab-Navigation, Leistungsnachweis, digitale Unterschrift, App-Icon, MD-konformer Leistungsnachweis.

### APK v6–v8 (Phase 3 teilweise)
Einsätze live aus Firebase, Firestore Index, sicherer Login (Rate Limiting), Roboto-Typographie, SYNVIVA als Logout-Button, Sync-Icon mit Animation.

### APK v9
- Leistungen live aus Firebase (Collection `leistungen`)
- Unterschriften in Firebase speichern (erledigtVon + erledigtAm ServerTimestamp)
- Seed-Funktion (Admin-Button in Einstellungen) via batch.commit()
- Patientenakte Übersicht zeigt patientenbezogene Leistungen

### APK v10
- **KI-Pflegedokumentation** (`PflegeDokuModal`): 6 strukturierte Fragen, Abweichungserkennung, PDL-Meldung bei kritisch, MD-konforme "Keine Abweichung"-Bestätigung
- Übergabebuch: strukturiert mit Priorität (Normal/Wichtig/Kritisch), Kategorie, live aus Firebase
- Monatsquittierung gesperrt bis Monatsende (§ 75 SGB XI)
- Collections: `dokumentationen`, `pdl_meldungen`, `uebergaben`

### APK v11
- **VitalwerteModal**: Öffnet sich immer (auch ohne Patient), Patienten-Dropdown im Modal
- **WundModal**: Körperstelle, Größe, Tiefe, Wundgrund, Verlauf, Maßnahme
- **UebergabeModal**: Priorität + Kategorie + Freitext + Handlungsbedarf
- FAB vollständig verknüpft mit echten Modals
- Collections: `vitalwerte_verlauf`, `wunden`

### APK v12 (aktuell — BUILD SUCCESSFUL)
**Insulin-Schema & Blutzucker-Kontrolllogik — vollständiges Modul:**

**Rollen & Berechtigungen** (technisch erzwungen):
- Schema anlegen/ändern/aktivieren: NUR PDL/Admin
- BZ erfassen: alle Rollen
- Kein Zugriff ohne Patientenkontext → klare Fehlermeldung

**InsulinSchemaForm** (nur Admin):
- Insulin-Typ, Arztname, Gültig-ab-Datum, Änderungsgrund (Pflicht bei Änderung)
- Zielbereich (zielMin/zielMax), Dosierungsstufen mit vonBZ/bisBZ/einheiten/arztAnrufen
- Versionierung: altes Schema wird deaktiviert, neue Version angelegt
- Änderungsprotokoll in `schema_protokoll`

**BzErfassungModal:**
- Patientenkontext erzwungen (Fehler wenn kein Patient)
- Live-Bewertung beim Eingeben (Farbe ändert sich)
- Schema-basierte Handlungsempfehlung: "Gemäß ärztlicher Anordnung → X Einheiten [InsulinTyp]"
- Bestätigung: "Gabe durchgeführt" oder "Arzt kontaktiert"
- Plausibilitätsprüfung (< 20 oder > 600 mg/dl → Warnung mit Bestätigung)
- Kritisch → PDL-Meldung + Übergabe KRITISCH automatisch
- Messzeitpunkt Pflichtfeld

**DiabetesTab** (in Patientenakte, nur wenn `diabetiker: true`):
- Aktives Schema mit Dosierungsübersicht
- BZ erfassen Button
- BZ-Verlauf letzte 10 Messungen
- Schema-Historie (alle Versionen)

**Firebase aktivieren:**
```
patienten/{id} → diabetiker: true
```

---

## Insulin-Schema Bewertungslogik

Die App übersetzt die ärztliche Anordnung — sie erfindet nichts:

| BZ-Wert | Arzt-Anordnung (Beispiel) |
|---|---|
| < 70 mg/dl | 🚨 Hypoglykämie — Arzt sofort anrufen |
| 70–150 mg/dl | 0 Einheiten |
| 151–200 mg/dl | 4 Einheiten Novorapid |
| 201–250 mg/dl | 6 Einheiten Novorapid |
| 251–300 mg/dl | 8 Einheiten Novorapid |
| > 300 mg/dl | 🚨 Hyperglykämie — Arzt sofort anrufen |

**Wichtig:** App entscheidet NICHT selbst. Sie zeigt nur was der Arzt bereits festgelegt hat.

---

## Offene Punkte (PENDING)

- [ ] Biometrie (react-native-biometrics)
- [ ] Push-Benachrichtigungen (FCM) — `npm install @react-native-firebase/messaging`
- [ ] Foto-Funktion Wunddokumentation (react-native-image-picker) — APK v13
- [ ] PDF-Export Leistungsnachweis — APK v13
- [ ] Offline-Persistence (Firebase enablePersistence)
- [ ] Startdatum-Sperre pro Patient (Feld `versorgungsBeginn` in Firestore)
- [ ] Ärztliche Freigabelogik für Insulin-Schema (optional)
- [ ] Google Play Store Veröffentlichung (25$ einmalig)
- [ ] Synviva Web Dashboard für PDL

---

## Wichtige Regeln für neue Chat-Sessions

1. SYNVIVA_PROJEKT.md + aktuellen App.tsx einfügen
2. **Immer kompletten Code liefern, niemals nur Ausschnitte!**
3. Datum-Format: `3.4.2026` (OHNE führende Null)
4. Dashboard FAB-Button NIEMALS ändern
5. Alle Sicherheitslogiken beibehalten
6. Navigation: 3 Tabs OBEN — nicht ändern

---

## Fachliche Grundregeln (§ 75 SGB XI)

- Startdatum-Sperre: Leistungen erst ab Versorgungsbeginn
- Quittierungslogik: Monatsabschluss als Voraussetzung
- Kritische Vitalwerte lösen automatisch PDL-Meldung + Übergabe KRITISCH aus
- Wunddokumentation: Verschlechterung → automatische Eskalation
- Insulin-Schema: Versionierung, Arztangabe, Änderungsgrund Pflicht
- Alle Eingaben revisionssicher mit Zeitstempel + Benutzerkennung

---

*Zuletzt aktualisiert: APK v12 — April 2026*
