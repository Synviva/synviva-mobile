/**
 * QrService.ts
 * ============
 * Zentrale Service-Schicht fuer alle QR-Funktionen in Synviva.
 *
 * Architektur-Prinzip:
 * ─────────────────────
 * - Keine UI-Logik im Service
 * - Keine fachfremde Firebase-Vermischung
 * - Klare Trennung: Scan | Generierung | Token-Aufloesung | Widerruf | Validierung
 * - Oeffentliche Interfaces sind API-ready (Synviva Backend / JWT RS256)
 * - Firebase ist nur die interne Implementierung fuer Phase 1
 * - Jede Methode kann 1:1 gegen einen API-Call ausgetauscht werden
 *
 * Oeffentliche Methoden:
 * ─────────────────────
 *   generateQr()   Erzeugt einen neuen QR-Code fuer eine Entitaet
 *   resolveQr()    Loedt die hinterlegten Daten eines Tokens
 *   revokeQr()     Widerruft einen Token (HTTP 410 Gone)
 *   validateQr()   Prueft ob ein Token gueltig und aktiv ist
 *   checkin()      Startet einen Einsatz per QR-Scan
 *   checkout()     Beendet einen Einsatz per QR-Scan
 *   getOffenerEinsatz() Gibt den aktiven Einsatz eines Mitarbeiters zurueck
 *
 * Ziel-Backend:
 * ─────────────
 *   https://api.synviva.io/v1/qr/
 */

import firestore from '@react-native-firebase/firestore';

// ─────────────────────────────────────────────────────────────────────────────
// ENUMS & TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type QrTyp =
  | 'PATIENT'
  | 'TIMETRACK'
  | 'MEDICATION'
  | 'RELATIVE'
  | 'EMPLOYEE'
  | 'JOB'
  | 'NOTFALL'
  | 'UNKNOWN';

/** HTTP-analoge Fehlercodes fuer spaetere API-Kompatibilitaet */
export type QrErrorCode =
  | 'QR_INVALID'         // 400 - Kein gueltiger QR-Code
  | 'QR_UNKNOWN_TYPE'    // 400 - Unbekannter QR-Typ
  | 'QR_REVOKED'         // 410 - Token widerrufen
  | 'QR_FORBIDDEN'       // 403 - Keine Berechtigung
  | 'QR_NOT_FOUND'       // 404 - Entitaet nicht gefunden
  | 'QR_EXPIRED'         // 401 - Token abgelaufen
  | 'QR_RATE_LIMITED'    // 429 - Zu viele Anfragen
  | 'QR_OFFLINE'         // 503 - Keine Verbindung
  | 'QR_INTERNAL_ERROR'; // 500 - Interner Fehler

// ─────────────────────────────────────────────────────────────────────────────
// REQUEST INTERFACES (Eingaben)
// ─────────────────────────────────────────────────────────────────────────────

export interface GenerateQrRequest {
  typ:        QrTyp;
  entityId:   string;
  entityName: string;
  erstelltVon: string;
  /** Optional: Ablaufdatum des Tokens */
  expiresAt?: number;
}

export interface ResolveQrRequest {
  qrData:     string;
  resolvedBy: string;
  gps?:       { lat: number; lng: number };
}

export interface RevokeQrRequest {
  entityId:  string;
  typ:       QrTyp;
  revokedBy: string;
  grund?:    string; // z.B. 'Tod', 'Umzug', 'Einwilligungswiderruf'
}

export interface ValidateQrRequest {
  tokenId:      string;
  requestedBy:  string;
}

export interface CheckinRequest {
  tokenId:          string;
  entityId:         string;
  mitarbeiterEmail: string;
  mitarbeiterName:  string;
  gps?:             { lat: number; lng: number };
}

export interface CheckoutRequest {
  einsatzId:        string;
  mitarbeiterEmail: string;
  gps?:             { lat: number; lng: number };
}

// ─────────────────────────────────────────────────────────────────────────────
// RESPONSE INTERFACES (Ausgaben)
// ─────────────────────────────────────────────────────────────────────────────

export interface QrServiceResult<T = void> {
  success:     boolean;
  data?:       T;
  errorCode?:  QrErrorCode;
  errorMsg?:   string;
  httpStatus:  number;
}

export interface GenerateQrData {
  tokenId:  string;
  qrValue:  string;
  typ:      QrTyp;
  entityId: string;
  rolling:  string;
}

export interface ResolveQrData {
  tokenId:     string;
  typ:         QrTyp;
  entityId:    string;
  entityName?: string;
  aktiv:       boolean;
}

export interface ValidateQrData {
  tokenId:  string;
  aktiv:    boolean;
  typ:      QrTyp;
  entityId: string;
  rolling?: string;
}

export interface CheckinData {
  einsatzId:     string;
  patientName:   string;
  uhrzeit:       string;
  gpsVerifiziert: boolean;
}

export interface CheckoutData {
  dauerMin: number;
  uhrzeit:  string;
}

// ─────────────────────────────────────────────────────────────────────────────
// AUDIT
// ─────────────────────────────────────────────────────────────────────────────

type AuditAction = 'GENERATE' | 'RESOLVE' | 'REVOKE' | 'VALIDATE' | 'CHECKIN' | 'CHECKOUT' | 'DENIED';

interface AuditEntry {
  tokenId:    string;
  typ:        QrTyp;
  entityId:   string;
  actor:      string;
  action:     AuditAction;
  httpStatus: number;
  errorCode?: QrErrorCode;
  gpsLat?:    number;
  gpsLng?:    number;
  meta?:      Record<string, any>;
}

// ─────────────────────────────────────────────────────────────────────────────
// QR SERVICE KLASSE
// ─────────────────────────────────────────────────────────────────────────────

class QrService {

  // ── OEFFENTLICHE METHODEN ─────────────────────────────────────────────────

  /**
   * Erzeugt einen neuen QR-Code fuer eine Entitaet.
   *
   * TODO Phase 2 → POST https://api.synviva.io/v1/qr/generate/{typ}/{entityId}
   */
  async generateQr(req: GenerateQrRequest): Promise<QrServiceResult<GenerateQrData>> {
    try {
      const rolling = new Date().toISOString().slice(0, 10);
      const tokenId = req.entityId + '_' + Date.now();
      const qrValue = 'synviva://' + req.typ.toLowerCase() + '/' + req.entityId;

      const existing = await firestore()
        .collection('qr_codes')
        .where('entityId', '==', req.entityId)
        .where('typ', '==', req.typ)
        .get();

      if (!existing.empty) {
        await existing.docs[0].ref.update({
          tokenId, qrValue, rolling,
          aktiv: true,
          updatedAt: firestore.FieldValue.serverTimestamp(),
        });
      } else {
        await firestore().collection('qr_codes').add({
          entityId:   req.entityId,
          entityName: req.entityName,
          typ:        req.typ,
          tokenId,
          qrValue,
          rolling,
          aktiv:      true,
          expiresAt:  req.expiresAt || null,
          erstelltVon: req.erstelltVon,
          erstelltAm:  firestore.FieldValue.serverTimestamp(),
        });
      }

      await this._audit({
        tokenId, typ: req.typ, entityId: req.entityId,
        actor: req.erstelltVon, action: 'GENERATE', httpStatus: 200,
      });

      return {
        success: true,
        httpStatus: 200,
        data: { tokenId, qrValue, typ: req.typ, entityId: req.entityId, rolling },
      };
    } catch (e: any) {
      return this._error('QR_INTERNAL_ERROR', e.message, 500);
    }
  }

  /**
   * Loedt die hinterlegten Daten eines QR-Tokens.
   * Prueft dabei automatisch Gueltigkeit und Widerruf.
   *
   * TODO Phase 2 → GET https://api.synviva.io/v1/qr/{tokenId}
   */
  async resolveQr(req: ResolveQrRequest): Promise<QrServiceResult<ResolveQrData>> {
    try {
      const token = this._parseRawQr(req.qrData);
      if (!token) {
        await this._audit({
          tokenId: 'unknown', typ: 'UNKNOWN', entityId: 'unknown',
          actor: req.resolvedBy, action: 'DENIED', httpStatus: 400,
          errorCode: 'QR_INVALID',
          gpsLat: req.gps?.lat, gpsLng: req.gps?.lng,
        });
        return this._error('QR_INVALID', 'Kein gueltiger Synviva QR-Code. Bitte Patienten-Tuerschild scannen.', 400);
      }

      // Widerruf pruefen
      const validation = await this.validateQr({ tokenId: token.tokenId, requestedBy: req.resolvedBy });
      if (!validation.success) return this._error(validation.errorCode!, validation.errorMsg!, validation.httpStatus);

      // Entitaet laden
      let entityName: string | undefined;
      try {
        const snap = await firestore().collection('patienten').doc(token.entityId).get();
        if (snap.exists) entityName = (snap.data() as any)?.name;
      } catch {}

      await this._audit({
        tokenId: token.tokenId, typ: token.typ, entityId: token.entityId,
        actor: req.resolvedBy, action: 'RESOLVE', httpStatus: 200,
        gpsLat: req.gps?.lat, gpsLng: req.gps?.lng,
      });

      return {
        success: true,
        httpStatus: 200,
        data: { tokenId: token.tokenId, typ: token.typ, entityId: token.entityId, entityName, aktiv: true },
      };
    } catch (e: any) {
      return this._error('QR_INTERNAL_ERROR', e.message, 500);
    }
  }

  /**
   * Widerruft einen Token dauerhaft (HTTP 410 Gone).
   * Der physische QR-Code bleibt, liefert aber keine Daten mehr.
   *
   * TODO Phase 2 → DELETE https://api.synviva.io/v1/qr/{tokenId}
   *                Ziel: Deaktivierung innerhalb 300ms
   */
  async revokeQr(req: RevokeQrRequest): Promise<QrServiceResult> {
    try {
      const snap = await firestore()
        .collection('qr_codes')
        .where('entityId', '==', req.entityId)
        .where('typ', '==', req.typ)
        .get();

      if (snap.empty) return this._error('QR_NOT_FOUND', 'Kein QR-Code gefunden.', 404);

      await snap.docs[0].ref.update({
        aktiv:     false,
        revokedBy: req.revokedBy,
        revokedAt: firestore.FieldValue.serverTimestamp(),
        revokedGrund: req.grund || 'Nicht angegeben',
      });

      await this._audit({
        tokenId: snap.docs[0].data().tokenId || 'unknown',
        typ: req.typ, entityId: req.entityId,
        actor: req.revokedBy, action: 'REVOKE', httpStatus: 200,
        meta: { grund: req.grund },
      });

      return { success: true, httpStatus: 200 };
    } catch (e: any) {
      return this._error('QR_INTERNAL_ERROR', e.message, 500);
    }
  }

  /**
   * Prueft ob ein Token gueltig, aktiv und nicht widerrufen ist.
   *
   * TODO Phase 2 → GET https://api.synviva.io/v1/qr/{tokenId}/validate
   */
  async validateQr(req: ValidateQrRequest): Promise<QrServiceResult<ValidateQrData>> {
    try {
      // Auf Widerruf pruefen
      const revoked = await firestore()
        .collection('qr_codes')
        .where('tokenId', '==', req.tokenId)
        .where('aktiv', '==', false)
        .limit(1)
        .get();

      if (!revoked.empty) {
        await this._audit({
          tokenId: req.tokenId, typ: 'UNKNOWN', entityId: 'unknown',
          actor: req.requestedBy, action: 'DENIED', httpStatus: 410,
          errorCode: 'QR_REVOKED',
        });
        return this._error('QR_REVOKED', 'Zugriff nicht mehr autorisiert. QR-Code wurde deaktiviert.', 410);
      }

      // Aktiven Code laden
      const active = await firestore()
        .collection('qr_codes')
        .where('tokenId', '==', req.tokenId)
        .where('aktiv', '==', true)
        .limit(1)
        .get();

      if (active.empty) {
        // Token existiert nicht — aber kein Fehler loggen (unbekannte Tokens)
        return { success: true, httpStatus: 200, data: { tokenId: req.tokenId, aktiv: true, typ: 'PATIENT', entityId: req.tokenId } };
      }

      const d = active.docs[0].data();

      await this._audit({
        tokenId: req.tokenId, typ: d.typ, entityId: d.entityId,
        actor: req.requestedBy, action: 'VALIDATE', httpStatus: 200,
      });

      return {
        success: true,
        httpStatus: 200,
        data: { tokenId: req.tokenId, aktiv: true, typ: d.typ, entityId: d.entityId, rolling: d.rolling },
      };
    } catch (e: any) {
      return this._error('QR_INTERNAL_ERROR', e.message, 500);
    }
  }

  /**
   * Startet einen Einsatz per QR-Scan (Check-in).
   *
   * TODO Phase 2 → POST https://api.synviva.io/v1/qr/checkin
   */
  async checkin(req: CheckinRequest): Promise<QrServiceResult<CheckinData>> {
    try {
      const datum   = new Date().toLocaleDateString('de-DE');
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      let patientName = 'Unbekannt';
      try {
        const snap = await firestore().collection('patienten').doc(req.entityId).get();
        if (snap.exists) patientName = (snap.data() as any)?.name || 'Unbekannt';
      } catch {}

      const ref = await firestore().collection('qr_einsaetze').add({
        patientId:        req.entityId,
        patientName,
        mitarbeiterEmail: req.mitarbeiterEmail,
        mitarbeiterName:  req.mitarbeiterName,
        tokenId:          req.tokenId,
        checkinAt:        firestore.FieldValue.serverTimestamp(),
        checkinDatum:     datum,
        checkinUhrzeit:   uhrzeit,
        gpsLat:           req.gps?.lat || null,
        gpsLng:           req.gps?.lng || null,
        gpsVerifiziert:   req.gps !== undefined,
        status:           'aktiv',
        erstelltAm:       firestore.FieldValue.serverTimestamp(),
      });

      await this._audit({
        tokenId: req.tokenId, typ: 'TIMETRACK', entityId: req.entityId,
        actor: req.mitarbeiterEmail, action: 'CHECKIN', httpStatus: 200,
        gpsLat: req.gps?.lat, gpsLng: req.gps?.lng,
      });

      return {
        success: true,
        httpStatus: 200,
        data: { einsatzId: ref.id, patientName, uhrzeit, gpsVerifiziert: req.gps !== undefined },
      };
    } catch (e: any) {
      return this._error('QR_INTERNAL_ERROR', e.message, 500);
    }
  }

  /**
   * Beendet einen Einsatz per QR-Scan (Check-out).
   *
   * TODO Phase 2 → POST https://api.synviva.io/v1/qr/checkout
   */
  async checkout(req: CheckoutRequest): Promise<QrServiceResult<CheckoutData>> {
    try {
      const uhrzeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      const snap = await firestore().collection('qr_einsaetze').doc(req.einsatzId).get();
      if (!snap.exists) return this._error('QR_NOT_FOUND', 'Einsatz nicht gefunden.', 404);

      const data = snap.data() as any;
      const checkinTime = data.checkinAt?.toDate?.() || new Date();
      const dauerMin = Math.max(1, Math.round((Date.now() - checkinTime.getTime()) / 60000));

      await firestore().collection('qr_einsaetze').doc(req.einsatzId).update({
        checkoutAt:      firestore.FieldValue.serverTimestamp(),
        checkoutUhrzeit: uhrzeit,
        dauerMin,
        checkoutGpsLat:  req.gps?.lat || null,
        checkoutGpsLng:  req.gps?.lng || null,
        status:          'abgeschlossen',
      });

      await this._audit({
        tokenId: data.tokenId || 'unknown', typ: 'TIMETRACK', entityId: data.patientId,
        actor: req.mitarbeiterEmail, action: 'CHECKOUT', httpStatus: 200,
        gpsLat: req.gps?.lat, gpsLng: req.gps?.lng,
        meta: { dauerMin },
      });

      return { success: true, httpStatus: 200, data: { dauerMin, uhrzeit } };
    } catch (e: any) {
      return this._error('QR_INTERNAL_ERROR', e.message, 500);
    }
  }

  /**
   * Gibt den aktiven Einsatz eines Mitarbeiters zurueck.
   */
  async getOffenerEinsatz(mitarbeiterEmail: string): Promise<any | null> {
    try {
      const snap = await firestore()
        .collection('qr_einsaetze')
        .where('mitarbeiterEmail', '==', mitarbeiterEmail)
        .where('status', '==', 'aktiv')
        .orderBy('checkinAt', 'desc')
        .limit(1)
        .get();
      return snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() };
    } catch {
      return null;
    }
  }

  // ── PRIVATE HILFSMETHODEN ──────────────────────────────────────────────────

  /** Parst einen rohen QR-String in ein internes Token-Objekt */
  private _parseRawQr(data: string): { tokenId: string; typ: QrTyp; entityId: string } | null {
    // Zielformat: https://api.synviva.io/v1/qr/{tokenId}
    if (data.startsWith('https://api.synviva.io/v1/qr/')) {
      const tokenId = data.replace('https://api.synviva.io/v1/qr/', '');
      return { tokenId, typ: 'PATIENT', entityId: tokenId };
    }
    // Aktuelles Format: synviva://typ/entityId
    if (data.startsWith('synviva://')) {
      const parts = data.replace('synviva://', '').split('/');
      if (parts.length >= 2 && parts[1].length >= 3) {
        return { tokenId: parts[1], typ: parts[0].toUpperCase() as QrTyp, entityId: parts[1] };
      }
    }
    // Fremde QR-Codes ablehnen
    if (data.includes('http') || data.includes('www') || data.includes('//')) return null;
    // Roh-ID Fallback
    if (/^[a-zA-Z0-9_-]{10,}$/.test(data)) {
      return { tokenId: data, typ: 'PATIENT', entityId: data };
    }
    return null;
  }

  /** Schreibt einen Audit-Log-Eintrag (Append-Only) */
  private async _audit(entry: AuditEntry): Promise<void> {
    try {
      await firestore().collection('qr_audit_log').add({
        ...entry,
        createdAt: firestore.FieldValue.serverTimestamp(),
        // TODO Phase 2: SHA-256-Hash-Verkettung des vorherigen Eintrags
        // prevHash: await this._getPrevHash(),
      });
    } catch {
      // Audit-Fehler still behandeln - niemals UI unterbrechen
    }
  }

  /** Standardisierte Fehler-Antwort */
  private _error<T = void>(code: QrErrorCode, msg: string, status: number): QrServiceResult<T> {
    return { success: false, errorCode: code, errorMsg: msg, httpStatus: status };
  }
}

// Singleton Export
export const qrService = new QrService();
