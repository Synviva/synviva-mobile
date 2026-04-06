import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS } from '../../app/constants/colors';

interface LoadingScreenProps {
  nachricht?: string;
  untertitel?: string;
}

export function LoadingScreen({
  nachricht = 'Synviva wird geladen...',
  untertitel = 'Verbinde mit Firebase...',
}: LoadingScreenProps) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={COLORS.white} />
      <Text style={styles.nachricht}>{nachricht}</Text>
      <Text style={styles.untertitel}>{untertitel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
  },
  nachricht: {
    color: COLORS.white,
    marginTop: 16,
    fontSize: 16,
  },
  untertitel: {
    color: 'rgba(255,255,255,0.7)',
    marginTop: 8,
    fontSize: 12,
  },
});
