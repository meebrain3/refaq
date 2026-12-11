import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadIndex } from '../api';
import { StageCard } from '../components/StageCard';
import { colors, fonts } from '../theme';
import type { Stage } from '../types';

// قايمة المراحل — البانر بعرض الشاشة كامل وبنسبته، وكل بانر عليه حركة خفيفة
export function StagesListScreen({ onOpenStage }: { onOpenStage: (stage: Stage) => void }) {
  const [stages, setStages] = useState<Stage[]>([]);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadIndex()
      .then(({ data, offline: cached }) => {
        if (!alive) return;
        setStages(data.stages ?? []);
        setOffline(cached);
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
      <Text style={styles.title}>المراحل</Text>
      <Text style={styles.sub}>اختار عمر الطفل عشان تشوف المواقف والفئات المناسبة</Text>
      {offline ? <Text style={styles.offline}>بتشوف نسخة محفوظة على التليفون</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!stages.length && !error ? <ActivityIndicator color={colors.accent} style={styles.loader} /> : null}
      {stages.map((stage, i) => (
        <StageCard key={stage.id} stage={stage} index={i} onPress={() => onOpenStage(stage)} />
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
    marginBottom: 16,
    lineHeight: 22,
  },
  offline: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.warm,
    backgroundColor: colors.warmSoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
    alignSelf: 'flex-end',
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, textAlign: 'right', writingDirection: 'rtl' },
  loader: { marginTop: 24 },
});
