# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Synviva Mobil is a React Native mobile app for ambulatory care management (SGB XI / SGB V — German healthcare regulations). It uses Firebase (Firestore, Auth, Storage) as its backend. The app is German-language throughout.

**Package:** `com.synviva.mobil` | **Current:** APK v12 | **Firebase region:** europe-west3

## Commands

```bash
# Development
npm start                  # Start Metro dev server
npm run android            # Build and run on Android device/emulator
npm run ios                # Build and run on iOS simulator

# Quality
npm run lint               # ESLint
npm test                   # Jest tests

# Release APK
cd android && gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

## Architecture

### Single-file monolith

The entire app lives in **App.tsx** (~2500 lines). All screens, modals, components, and state are in this one file. There is no `src/` directory, no separate component files, and no navigation library — tabs are rendered via conditional logic on `aktiveTab` state.

### State management

All state is `useState` hooks in the root `App` component. No Redux, no Context API. Key state groups:
- **Auth:** `loggedIn`, `currentUser`, `pin`, `loginError`, rate-limiting counters
- **Data:** `mitarbeiter`, `patienten`, `dienstplan`, `einsaetze`, `leistungen` (all from Firestore real-time listeners)
- **UI:** `aktiveTab`, `selectedPatient`, `patientTab`, modal visibility flags

### Firebase real-time listeners

Data is loaded via `firestore().collection(...).onSnapshot()` inside `useEffect` hooks. Queries on `einsaetze` and `leistungen` filter by `mitarbeiterEmail` + `datum` (requires composite Firestore indexes).

### Authentication

Anonymous Firebase Auth with PIN validation against `mitarbeiter` collection. Rate limiting: 5 attempts max, 30-second lockout, 600ms delay per attempt.

## Critical Rules — Do Not Break

1. **Navigation:** 3 tabs at the TOP (Dashboard, Organisation, Mein Bereich) — never change to bottom tabs
2. **FAB button** (bottom-right floating action button) — never modify its position or behavior
3. **Date format:** `3.4.2026` (no leading zeros) — always use `new Date().toLocaleDateString('de-DE')`
4. **Security logic:** Rate limiting, logout via `finally` block with full state reset, try/catch on all async ops — do not alter
5. **Audit trail:** All writes must include timestamps (`firestore.FieldValue.serverTimestamp()`) and user identification
6. **Insulin schema:** App displays doctor-prescribed dosages only — it never generates medical decisions

## Role-Based Access

Three roles: `pflegehelfer`, `pflegefachkraft`, `admin` (PDL). Insulin schema create/edit/activate is admin-only. All other features are available to all roles.

## Firebase Collections

Key collections: `mitarbeiter`, `patienten`, `dienstplan`, `einsaetze`, `leistungen`, `vitalwerte_verlauf`, `wunden`, `uebergaben`, `pdl_meldungen`, `dokumentationen`, `insulin_schemata`, `bz_werte`, `schema_protokoll`.

**Required composite indexes:** `leistungen` and `einsaetze` both need `(mitarbeiterEmail Asc, datum Asc)`.

## Design Tokens

Colors are defined inline in App.tsx. Primary: `#2c7da0`, Success: `#2a9d8f`, Warning: `#e76f51`, Danger: `#e24b4a`. Font sizes use an `F` object (xs:11 through 3xl:28). Font family: Roboto (Android) / System (iOS).

## Key Dependencies

- `@react-native-firebase/*` (app, auth, firestore, storage, messaging) — core backend
- `react-native-signature-canvas` — digital signature capture for service records
- `react-native-svg` — SVG icons and graphics
- `react-native-webview` — required by signature canvas

## Compliance Context

The app follows German care documentation standards (§ 75 SGB XI). Critical vital values auto-trigger PDL alerts and critical handover entries. Wound deterioration triggers automatic escalation. Monthly sign-off (Monatsquittierung) is locked until month-end.
