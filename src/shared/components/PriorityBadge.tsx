import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../app/constants/colors';

interface PriorityBadgeProps {
  label: string;
  farbe?: string;
  textFarbe?: string;
  anzahl?: number;
}

export function PriorityBadge({ label, farbe, textFarbe = COLORS.white, anzahl }: PriorityBadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: farbe || COLORS.primary }]}>
      <Text style={[styles.badgeText, { color: textFarbe }]}>
        {anzahl !== undefined ? anzahl : label}
      </Text>
    </View>
  );
}

/** Kleiner Zähler-Badge (z.B. für Navigation-Icons) */
export function CountBadge({ anzahl }: { anzahl: number }) {
  if (anzahl <= 0) return null;
  return (
    <View style={styles.countBadge}>
      <Text style={styles.countBadgeText}>{anzahl}</Text>
    </View>
  );
}

/** Status-Badge für Medikamente / Leistungen */
export function StatusBadge({ status }: { status: 'offen' | 'erledigt' | 'ausstehend' }) {
  const config = {
    offen: { bg: '#fff8e1', farbe: '#e9a000', label: 'Offen' },
    erledigt: { bg: COLORS.successLight, farbe: COLORS.success, label: 'Erledigt' },
    ausstehend: { bg: '#fff8e1', farbe: '#e9a000', label: 'Ausstehend' },
  };
  const c = config[status];

  return (
    <View style={[styles.statusBadge, { backgroundColor: c.bg }]}>
      <Text style={[styles.statusBadgeText, { color: c.farbe }]}>{c.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  countBadge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: COLORS.danger,
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: 'bold',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
});
