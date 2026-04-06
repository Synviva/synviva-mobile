import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../app/constants/colors';

interface StatusBannerProps {
  typ: 'warnung' | 'erfolg' | 'info' | 'kritisch';
  text: string;
  icon?: string;
}

const BANNER_FARBEN = {
  warnung: COLORS.warning,
  erfolg: COLORS.success,
  info: COLORS.primary,
  kritisch: COLORS.danger,
};

const BANNER_ICONS = {
  warnung: '⚠️',
  erfolg: '✅',
  info: 'ℹ️',
  kritisch: '🚨',
};

export function StatusBanner({ typ, text, icon }: StatusBannerProps) {
  return (
    <View style={[styles.banner, { backgroundColor: BANNER_FARBEN[typ] }]}>
      <Text style={styles.bannerText}>
        {icon || BANNER_ICONS[typ]} {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    paddingHorizontal: 14,
  },
  bannerText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
});
