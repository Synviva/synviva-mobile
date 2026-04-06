import React from 'react';
import { View, StatusBar } from 'react-native';
import { COLORS } from '../constants/colors';
import { LoadingScreen } from '../../shared/components/LoadingScreen';
import { LoginScreen } from '../../modules/auth/screens/LoginScreen';
import { useLogin } from '../../modules/auth/hooks/useLogin';
import { useAppData } from '../providers/AppProvider';
import { MainScreen } from '../screens/MainScreen';

export function RootNavigator() {
  const { mitarbeiter, loading } = useAppData();
  const login = useLogin(mitarbeiter);
  const istAdmin = login.currentUser?.rolle === 'admin';
  const meinFoto = login.currentUser?.email
    ? ({
        'bouziane@synviva.de': 'https://randomuser.me/api/portraits/women/32.jpg',
        'pflege@synviva.de': 'https://randomuser.me/api/portraits/women/44.jpg',
        'schmidt@synviva.de': 'https://randomuser.me/api/portraits/men/45.jpg',
        'weber@synviva.de': 'https://randomuser.me/api/portraits/women/55.jpg',
      } as Record<string, string>)[login.currentUser.email] || null
    : null;

  if (loading) return <LoadingScreen />;

  if (!login.loggedIn) {
    return (
      <LoginScreen
        mitarbeiter={mitarbeiter}
        filteredMA={login.filteredMA}
        currentUser={login.currentUser}
        nameInput={login.nameInput}
        pin={login.pin}
        showPin={login.showPin}
        showDropdown={login.showDropdown}
        loginError={login.loginError}
        onNameInput={login.setNameInput}
        onPin={login.setPin}
        onShowPin={login.setShowPin}
        onShowDropdown={login.setShowDropdown}
        onSelectMitarbeiter={login.selectMitarbeiter}
        onLogin={login.handleLogin}
        onBiometrie={() => {
          const { Alert } = require('react-native');
          Alert.alert('👆 Biometrie', `Face ID für ${login.currentUser?.name}`, [
            { text: '✅ Anmelden', onPress: () => login.handleLogin() },
            { text: 'Abbrechen', style: 'cancel' },
          ]);
        }}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#f5f5f5' }}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      <MainScreen
        currentUser={login.currentUser}
        loggedIn={login.loggedIn}
        handleLogout={login.handleLogout}
        istAdmin={istAdmin}
        meinFoto={meinFoto}
      />
    </View>
  );
}