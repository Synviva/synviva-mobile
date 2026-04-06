import { useState, useCallback, useMemo } from 'react';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

interface UseLoginReturn {
  // State
  currentUser: any;
  mitarbeiter: any[];
  nameInput: string;
  pin: string;
  showPin: boolean;
  showDropdown: boolean;
  loginError: string;
  loggedIn: boolean;
  filteredMA: any[];

  // Actions
  setNameInput: (text: string) => void;
  setPin: (pin: string) => void;
  setShowPin: (show: boolean) => void;
  setShowDropdown: (show: boolean) => void;
  selectMitarbeiter: (m: any) => void;
  handleLogin: () => void;
  handleLogout: () => void;
}

export function useLogin(mitarbeiter: any[]): UseLoginReturn {
  const [loggedIn, setLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [nameInput, setNameInput] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loginError, setLoginError] = useState('');

  const filteredMA = useMemo(() =>
    mitarbeiter.filter(m => m.name?.toLowerCase().includes(nameInput.toLowerCase())),
    [mitarbeiter, nameInput],
  );

  const handleNameInput = useCallback((text: string) => {
    setNameInput(text);
    setCurrentUser(null);
    setShowDropdown(true);
  }, []);

  const selectMitarbeiter = useCallback((m: any) => {
    setCurrentUser(m);
    setNameInput(m.name);
    setShowDropdown(false);
    setPin('');
  }, []);

  // PIN Login ohne Firebase Auth
  const handleLogin = useCallback(() => {
    if (!currentUser) {
      setLoginError('Bitte Mitarbeiter auswählen');
      return;
    }
    if (!pin || pin.trim() === '') {
      setLoginError('Bitte PIN eingeben');
      return;
    }
    if (String(currentUser.pin).trim() === String(pin).trim()) {
      setLoggedIn(true);
      setLoginError('');
    } else {
      setLoginError('PIN falsch!');
    }
  }, [currentUser, pin]);

  const handleLogout = useCallback(() => {
    auth().signOut();
    setLoggedIn(false);
    setCurrentUser(null);
    setNameInput('');
    setPin('');
    setLoginError('');
  }, []);

  return {
    currentUser,
    mitarbeiter,
    nameInput,
    pin,
    showPin,
    showDropdown,
    loginError,
    loggedIn,
    filteredMA,
    setNameInput: handleNameInput,
    setPin,
    setShowPin,
    setShowDropdown,
    selectMitarbeiter,
    handleLogin,
    handleLogout,
  };
}
