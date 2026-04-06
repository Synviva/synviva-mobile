import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';
import { F } from '../constants/fonts';

export type TabName = 'dashboard' | 'organisation' | 'meinbereich';

interface AppTabsProps {
  aktiveTab: TabName;
  onTabChange: (tab: TabName) => void;
}

const TABS: { key: TabName; label: string; icon: string }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: '🏠' },
  { key: 'organisation', label: 'Organisation', icon: '📋' },
  { key: 'meinbereich', label: 'Mein Bereich', icon: '👤' },
];

export function AppTabs({ aktiveTab, onTabChange }: AppTabsProps) {
  return (
    <View style={styles.tabBar}>
      {TABS.map(tab => (
        <TouchableOpacity
          key={tab.key}
          style={[styles.tab, aktiveTab === tab.key && styles.tabActive]}
          onPress={() => onTabChange(tab.key)}
        >
          <Text style={styles.tabIcon}>{tab.icon}</Text>
          <Text style={[styles.tabLabel, aktiveTab === tab.key && styles.tabLabelActive]}>
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: COLORS.white,
  },
  tabIcon: {
    fontSize: F.lg,
  },
  tabLabel: {
    fontSize: F.xs,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  tabLabelActive: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
});
