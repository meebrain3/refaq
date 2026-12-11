import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

export function Brand({ size = 34, tagline }: { size?: number; tagline?: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={[styles.brand, { fontSize: size }]}>
        براعم<Text style={styles.dot}>.</Text>
      </Text>
      {tagline ? <Text style={styles.tagline}>{tagline}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'flex-end' },
  brand: { fontFamily: fonts.bold, color: colors.accent, writingDirection: 'rtl' },
  dot: { color: colors.warm },
  tagline: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.inkSoft,
    marginTop: 6,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
