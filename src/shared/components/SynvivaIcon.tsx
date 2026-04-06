import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../app/constants/colors';

interface SynvivaIconProps {
  size?: 'small' | 'medium' | 'large';
  color?: string;
}

const SIZES = {
  small: { fontSize: 18, letterSpacing: 1 },
  medium: { fontSize: 28, letterSpacing: 1.5 },
  large: { fontSize: 36, letterSpacing: 2 },
};

export function SynvivaIcon({ size = 'large', color = COLORS.white }: SynvivaIconProps) {
  const sizeStyle = SIZES[size];

  return (
    <View style={styles.container}>
      <Text style={[styles.text, { fontSize: sizeStyle.fontSize, letterSpacing: sizeStyle.letterSpacing, color }]}>
        SYNVIVA
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: 30,
  },
  text: {
    fontWeight: 'bold',
  },
});
