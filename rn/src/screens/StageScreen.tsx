import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadRows } from '../api';
import { num } from '../format';
import { BackBar } from '../components/BackBar';
import { CategoryRow } from '../components/CategoryRow';
import { colors, fonts } from '../theme';
import type { Stage, StageRow } from '../types';

export function StageScreen({
  stage,
  onBack,
  onOpenCategory,
}: {
  stage: Stage;
  onBack: () => void;
  onOpenCategory: (row: StageRow) => void;
}) {
  const [rows, setRows] = useState<StageRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadRows(stage.id)
      .then(({ data }) => alive && setRows(data[stage.id] ?? []))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [stage.id]);

  return (
    <View style={styles.screen}>
      <BackBar title={stage.title} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.meta}>
          {num(stage.cases)} موقف · {num(stage.categoryCount)} فئة
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {!rows.length && !error ? <ActivityIndicator color={colors.accent} style={styles.loader} /> : null}
        {rows.map((row, i) => (
          <CategoryRow key={row.file} row={row} index={i} onPress={() => onOpenCategory(row)} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  meta: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: colors.muted,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 14,
  },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, textAlign: 'right', writingDirection: 'rtl' },
  loader: { marginTop: 24 },
});
