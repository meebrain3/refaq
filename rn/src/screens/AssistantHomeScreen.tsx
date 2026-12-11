import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadIndex, loadRows } from '../api';
import { CategoryRow } from '../components/CategoryRow';
import { colors, fonts, radius } from '../theme';
import type { Stage, StageRow } from '../types';

// تاب المساعد: اختار المرحلة والفئة، وبعدها المساعد بيفتح جوه الفئة بنفس سياقها
export function AssistantHomeScreen({
  onOpenCategory,
}: {
  onOpenCategory: (stage: Stage, row: StageRow) => void;
}) {
  const [stages, setStages] = useState<Stage[]>([]);
  const [stage, setStage] = useState<Stage | null>(null);
  const [rows, setRows] = useState<StageRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    loadIndex()
      .then(({ data }) => {
        if (!alive) return;
        setStages(data.stages ?? []);
        setStage(data.stages?.[0] ?? null);
      })
      .catch(() => alive && setStages([]));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!stage) return undefined;
    let alive = true;
    setLoading(true);
    loadRows(stage.id)
      .then(({ data }) => alive && setRows(data[stage.id] ?? []))
      .catch(() => alive && setRows([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [stage]);

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
      <Text style={styles.title}>المساعد</Text>
      <Text style={styles.sub}>اختار المرحلة والفئة، واسأل عن أي موقف — الإجابة بتيجي بخطة عملية.</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {stages.map((s) => (
          <Pressable
            key={s.id}
            onPress={() => setStage(s)}
            style={[styles.chip, stage?.id === s.id && styles.chipOn]}
          >
            <Text style={[styles.chipText, stage?.id === s.id && styles.chipTextOn]}>{s.title}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {loading ? <ActivityIndicator color={colors.accent} style={styles.loader} /> : null}

      {rows.map((row, i) => (
        <CategoryRow key={row.file} row={row} index={i} onPress={() => stage && onOpenCategory(stage, row)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 18, paddingBottom: 40 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  sub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.inkSoft,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 22,
  },
  chips: { flexDirection: 'row-reverse', gap: 8, paddingBottom: 14 },
  chip: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.inkSoft, writingDirection: 'rtl' },
  chipTextOn: { color: '#fff', fontFamily: fonts.semi },
  loader: { marginVertical: 20 },
});
