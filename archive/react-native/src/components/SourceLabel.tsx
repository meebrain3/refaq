import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { colors, fonts } from '../theme';

const LABELS: Record<string, string> = {
  'workers-ai': 'كلاود',
  content: 'محتوى',
  rule: 'قاعدة',
};

export function SourceLabel({ source }: { source?: string }) {
  const label = source ? LABELS[source] : '';
  if (!label) return null;
  return <Text style={styles.label}>{label}</Text>;
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.warm,
    marginTop: 6,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
