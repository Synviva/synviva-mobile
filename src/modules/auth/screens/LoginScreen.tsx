import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, Image, StatusBar, StyleSheet,
  Platform, Animated,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { COLORS } from '../../../app/constants/colors';
import { ROLLEN, MITARBEITER_FOTOS } from '../../../app/constants/data';

interface LoginScreenProps {
  mitarbeiter: any[];
  filteredMA: any[];
  currentUser: any;
  nameInput: string;
  pin: string;
  showPin: boolean;
  showDropdown: boolean;
  loginError: string;
  onNameInput: (text: string) => void;
  onPin: (pin: string) => void;
  onShowPin: (show: boolean) => void;
  onShowDropdown: (show: boolean) => void;
  onSelectMitarbeiter: (m: any) => void;
  onLogin: () => void;
  onBiometrie: () => void;
}

// Animierte Wellenlinie — Synviva Icon
function SynvivaWelle({ aktiv }: { aktiv: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (aktiv) {
      Animated.loop(
        Animated.timing(anim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: false,
        })
      ).start();
    } else {
      anim.stopAnimation();
      anim.setValue(0);
    }
  }, [aktiv]);

  // Wellen-Pfad — orientiert am Synviva Logo
  const wellenPfad = 'M0,12 C4,4 8,20 12,12 C16,4 20,20 24,12 C28,4 32,20 36,12 C40,4 44,20 48,12';

  return (
    <View style={sw.container}>
      <Svg width={48} height={24} viewBox="0 0 48 24">
        <Path
          d={wellenPfad}
          stroke={aktiv ? '#ffffff' : 'rgba(255,255,255,0.7)'}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      {aktiv && (
        <Text style={sw.syncText}>Sync...</Text>
      )}
    </View>
  );
}

const sw = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  syncText: { fontSize: 9, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
});

export function LoginScreen({
  mitarbeiter, filteredMA, currentUser,
  nameInput, pin, showPin, showDropdown, loginError,
  onNameInput, onPin, onShowPin, onShowDropdown,
  onSelectMitarbeiter, onLogin, onBiometrie,
}: LoginScreenProps) {
  const [syncing, setSyncing] = useState(false);
  const [aktiv, setAktiv] = useState(false);

  // Welle aktiviert sich wenn PIN eingegeben wird
  useEffect(() => {
    setAktiv(pin.length > 0 || syncing);
  }, [pin, syncing]);

  const handleSync = () => {
    setSyncing(true);
    setTimeout(() => setSyncing(false), 2000);
  };

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Top Bar mit Wellenlinie als Sync-Button */}
      <View style={s.topBar}>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={handleSync} style={s.syncBtn}>
          <SynvivaWelle aktiv={aktiv} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Logo */}
        <View style={s.logoBereich}>
          <Text style={s.titel}>SYNVIVA</Text>
          <Text style={s.untertitel}>Digitale Pflegedokumentation</Text>
        </View>

        {/* Login Card */}
        <View style={s.card}>
          <Text style={s.cardTitel}>Anmelden</Text>

          {/* Mitarbeiter */}
          <Text style={s.feldLabel}>Mitarbeiter</Text>
          <TouchableOpacity
            style={s.auswahlFeld}
            onPress={() => onShowDropdown(!showDropdown)}>
            {currentUser ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Image
                  source={{ uri: MITARBEITER_FOTOS[currentUser.email] || 'https://randomuser.me/api/portraits/men/1.jpg' }}
                  style={s.miniAvatar}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: 'bold', color: COLORS.black }}>{currentUser.name}</Text>
                  <Text style={{ fontSize: 11, color: COLORS.grayDark }}>{ROLLEN[currentUser.rolle]?.label}</Text>
                </View>
                <Text style={{ color: COLORS.grayDark }}>▼</Text>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TextInput
                  style={s.inputInline}
                  placeholder="Name eingeben..."
                  placeholderTextColor="#bbb"
                  value={nameInput}
                  onChangeText={onNameInput}
                  onFocus={() => onShowDropdown(true)}
                />
                <Text style={{ color: COLORS.grayDark }}>{showDropdown ? '▲' : '▼'}</Text>
              </View>
            )}
          </TouchableOpacity>

          {showDropdown && filteredMA.length > 0 && (
            <View style={s.dropdown}>
              <ScrollView nestedScrollEnabled style={{ maxHeight: 180 }}>
                {filteredMA.map(m => (
                  <TouchableOpacity
                    key={m.id}
                    style={s.dropdownItem}
                    onPress={() => onSelectMitarbeiter(m)}>
                    <Image
                      source={{ uri: MITARBEITER_FOTOS[m.email] || 'https://randomuser.me/api/portraits/men/1.jpg' }}
                      style={s.dropdownFoto}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={s.dropdownName}>{m.name}</Text>
                      <Text style={s.dropdownRolle}>{ROLLEN[m.rolle]?.label}</Text>
                    </View>
                    <View style={[s.badge, { backgroundColor: ROLLEN[m.rolle]?.farbe }]}>
                      <Text style={s.badgeText}>{m.kuerzel}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {showDropdown && filteredMA.length === 0 && nameInput.length > 0 && (
            <View style={[s.dropdown, { padding: 12 }]}>
              <Text style={{ color: COLORS.grayDark, textAlign: 'center' }}>Kein Mitarbeiter gefunden</Text>
            </View>
          )}

          {/* PIN */}
          <Text style={[s.feldLabel, { marginTop: 16 }]}>PIN</Text>
          <View style={s.pinFeld}>
            <Text style={{ fontSize: 16, marginRight: 8 }}>🔐</Text>
            <TextInput
              style={s.pinInput}
              placeholder="••••"
              placeholderTextColor="#bbb"
              value={pin}
              onChangeText={onPin}
              secureTextEntry={!showPin}
              keyboardType="numeric"
              maxLength={4}
            />
            <TouchableOpacity onPress={() => onShowPin(!showPin)} style={s.eyeBtn}>
              <Text style={{ fontSize: 18 }}>{showPin ? '🙈' : '👁️'}</Text>
            </TouchableOpacity>
          </View>

          {loginError ? <Text style={s.fehler}>{loginError}</Text> : null}

          <TouchableOpacity style={s.loginBtn} onPress={onLogin}>
            <Text style={s.loginBtnText}>Anmelden</Text>
          </TouchableOpacity>

          {currentUser && (
            <TouchableOpacity
              style={[s.loginBtn, { backgroundColor: '#f0f4ff', marginTop: 8 }]}
              onPress={onBiometrie}>
              <Text style={[s.loginBtnText, { color: COLORS.primary }]}>👆 Face ID / Touch ID</Text>
            </TouchableOpacity>
          )}

          <Text style={s.syncInfo}>
            {syncing ? '🔄 Synchronisiere...' : `🟢 ${mitarbeiter.length} Mitarbeiter · Echtzeit-Sync aktiv`}
          </Text>
        </View>

        <Text style={s.footer}>© 2026 SYNVIVA · Ambulante Pflege</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.primary },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 52 : 40,
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  syncBtn: { padding: 8, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 32 },
  logoBereich: { alignItems: 'center', marginBottom: 28, marginTop: 12 },
  titel: { fontSize: 34, fontWeight: 'bold', color: COLORS.white, letterSpacing: 4 },
  untertitel: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20, padding: 24,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  cardTitel: { fontSize: 20, fontWeight: 'bold', color: COLORS.black, marginBottom: 20 },
  feldLabel: { fontSize: 12, fontWeight: '600', color: '#888', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  auswahlFeld: {
    borderWidth: 1.5, borderColor: '#e8e8e8',
    borderRadius: 12, padding: 12,
    backgroundColor: '#fafafa',
  },
  inputInline: { flex: 1, fontSize: 15, color: COLORS.black, paddingVertical: 2 },
  miniAvatar: { width: 36, height: 36, borderRadius: 18 },
  dropdown: {
    backgroundColor: COLORS.white,
    borderWidth: 1, borderColor: '#e8e8e8',
    borderRadius: 12, marginTop: 4, elevation: 4,
  },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  dropdownFoto: { width: 36, height: 36, borderRadius: 18, marginRight: 10 },
  dropdownName: { fontSize: 14, fontWeight: 'bold', color: COLORS.black },
  dropdownRolle: { fontSize: 11, color: COLORS.grayDark, marginTop: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { color: COLORS.white, fontSize: 11, fontWeight: 'bold' },
  pinFeld: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#e8e8e8',
    borderRadius: 12, paddingHorizontal: 12,
    backgroundColor: '#fafafa',
  },
  pinInput: { flex: 1, fontSize: 22, paddingVertical: 10, color: COLORS.black, letterSpacing: 8 },
  eyeBtn: { padding: 6 },
  fehler: { color: COLORS.danger, fontSize: 12, marginTop: 8, textAlign: 'center' },
  loginBtn: {
    backgroundColor: COLORS.primary,
    padding: 15, borderRadius: 12,
    alignItems: 'center', marginTop: 20,
  },
  loginBtnText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
  syncInfo: { textAlign: 'center', fontSize: 11, color: '#bbb', marginTop: 16 },
  footer: { textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 24 },
});