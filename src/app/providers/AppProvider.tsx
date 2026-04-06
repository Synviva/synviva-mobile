import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import firestore from '@react-native-firebase/firestore';

interface AppContextType {
  mitarbeiter: any[];
  patienten: any[];
  dienstplan: any[];
  loading: boolean;
}

const AppContext = createContext<AppContextType>({
  mitarbeiter: [],
  patienten: [],
  dienstplan: [],
  loading: true,
});

export function useAppData() {
  return useContext(AppContext);
}

interface AppProviderProps {
  children: React.ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  const [mitarbeiter, setMitarbeiter] = useState<any[]>([]);
  const [patienten, setPatienten] = useState<any[]>([]);
  const [dienstplan, setDienstplan] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubMA = firestore().collection('mitarbeiter').onSnapshot(snapshot => {
      setMitarbeiter(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubPA = firestore().collection('patienten').onSnapshot(snapshot => {
      setPatienten(snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        warnungen: doc.data().warnungen || [],
        vitalwerte: doc.data().vitalwerte || { blutdruck: '-', blutzucker: '-', temperatur: '-', gewicht: '-' },
        medikamente: doc.data().medikamente || [],
      })));
      setLoading(false);
    });
    const unsubDP = firestore().collection('dienstplan').onSnapshot(snapshot => {
      setDienstplan(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => { unsubMA(); unsubPA(); unsubDP(); };
  }, []);

  const value = useMemo(() => ({
    mitarbeiter, patienten, dienstplan, loading,
  }), [mitarbeiter, patienten, dienstplan, loading]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}
