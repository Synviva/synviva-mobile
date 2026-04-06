 
import { useState, useCallback } from 'react';

export const usePatient = () => {
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientTab, setPatientTab] = useState('uebersicht');

  const openPatient = useCallback((patient: any) => {
    setSelectedPatient(patient);
    setPatientTab('uebersicht');
  }, []);

  const closePatient = useCallback(() => {
    setSelectedPatient(null);
    setPatientTab('uebersicht');
  }, []);

  return { selectedPatient, patientTab, setPatientTab, openPatient, closePatient };
};