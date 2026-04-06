import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../app/constants/colors';
import { F } from '../../app/constants/fonts';

interface SectionHeaderProps {
  titel: string;
  icon?: string;
  farbe?: string;
  aktion?: React.ReactNode;
}

export function SectionHeader({ titel, icon, farbe = COLORS.danger, aktion }: SectionHeaderProps) {
  return (
    <View style={styles.container}>
      <Text style={[styles.titel, { color: farbe }]}>
        {icon ? `${icon} ` : ''}{titel}
      </Text>
      {aktion && <View style={styles.aktion}>{aktion}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titel: {
    fontSize: F.sm,
    fontWeight: 'bold',
  },
  aktion: {
    flexShrink: 0,
  },
});
