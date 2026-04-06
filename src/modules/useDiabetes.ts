import { useState, useEffect } from 'react';
import firestore from '@react-native-firebase/firestore';

export const useDiabetes = (patientId: string | undefined) => {
  const [aktivesSchema, setAktivesSchema] = useState<any>(null);
  const [bzVerlauf, setBzVerlauf] = useState<any[]>([]);
  const [schemaLaden, setSchemaLaden] = useState(true);
  const [bzLaden, setBzLaden] = useState(true);

  useEffect(() => {
    if (!patientId) return;
    setSchemaLaden(true);
    const unsub = firestore()
      .collection('insulin_schemata')
      .where('patientId', '==', patientId)
      .where('aktiv', '==', true)
      .limit(1)
      .onSnapshot(
        snap => { setAktivesSchema(snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() }); setSchemaLaden(false); },
        err => { console.error('Schema:', err.message); setSchemaLaden(false); }
      );
    return () => unsub();
  }, [patientId]);

  useEffect(() => {
    if (!patientId) return;
    setBzLaden(true);
    const unsub = firestore()
      .collection('bz_werte')
      .where('patientId', '==', patientId)
      .orderBy('erstelltAm', 'desc')
      .limit(10)
      .onSnapshot(
        snap => { setBzVerlauf(snap.docs.map(d => ({ id: d.id, ...d.data() }))); setBzLaden(false); },
        err => { console.error('BZ:', err.message); setBzLaden(false); }
      );
    return () => unsub();
  }, [patientId]);

  return { aktivesSchema, bzVerlauf, schemaLaden, bzLaden };
};